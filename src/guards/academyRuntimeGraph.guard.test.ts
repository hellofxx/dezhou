import { describe, expect, it } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { stripComments } from '@/test-utils/admissionGraph';

/**
 * 学院内容生产/运行时分层守卫。
 *
 * - 生成脚本、全量内容 barrel、完整数据查询器与 content key 枚举器不得从 main 运行时可达；
 * - 课程正文/题库/块/实践映射与课程文案 JSON 构成内容子图，唯一入口是四个 generated registry
 *   的动态 import；内容子图内部的静态依赖允许存在（如 HU Level 文件引用额外章）；
 * - 任何运行时文件直接静态 import 内容叶子，或绕过 registry 动态 import 内容叶子，均失败。
 */

const REPO_ROOT = fileURLToPath(new URL('../../', import.meta.url));
const SRC_DIR = path.join(REPO_ROOT, 'src');
const ENTRY = 'src/main.tsx';

const GENERATED_REGISTRIES = new Set([
  'src/features/strategy-academy/data/lessons/contentLoaders.generated.ts',
  'src/features/theory-academy/data/levels/contentLoaders.generated.ts',
  'src/i18n/academyContentBundles.generated.ts',
  'src/i18n/theoryContentBundles.generated.ts',
]);

const TOOL_FILES = [
  'scripts/generate-academy-manifest.mjs',
  'scripts/generate-theory-manifest.mjs',
  'src/test-utils/contentKeyEntries.ts',
];

const FULL_BARRELS_AND_FULL_QUERIES = [
  'src/features/strategy-academy/data/courses.ts',
  'src/features/strategy-academy/data/levels/index.ts',
  'src/features/strategy-academy/data/lessons/variants/index.ts',
  'src/features/strategy-academy/data/lessons/variants/standard/index.ts',
  'src/features/strategy-academy/data/lessons/variants/short-deck/index.ts',
  'src/features/strategy-academy/data/lessons/variants/heads-up/index.ts',
  'src/features/strategy-academy/data/lessons/variants/standard/quizBank/index.ts',
  'src/features/strategy-academy/data/lessons/variants/heads-up/quizBank/index.ts',
  'src/features/strategy-academy/data/localLessons/index.ts',
  'src/features/strategy-academy/utils/courseProgress.ts',
  'src/features/theory-academy/data/levels/index.ts',
  'src/features/theory-academy/data/levels/variants/index.ts',
  'src/features/theory-academy/data/levels/variants/standard/index.ts',
  'src/features/theory-academy/data/levels/variants/short-deck/index.ts',
  'src/features/theory-academy/data/levels/variants/heads-up/index.ts',
  'src/features/theory-academy/data/levels/variants/standard/quizBank/index.ts',
  'src/features/theory-academy/data/levels/variants/standard/blocks/index.ts',
  'src/features/theory-academy/data/levels/variants/heads-up/quizBank/index.ts',
  'src/features/theory-academy/data/levels/variants/heads-up/blocks/index.ts',
  'src/features/theory-academy/utils/theoryProgress.ts',
];

const STRATEGY_PAYLOAD_RE = new RegExp(
  [
    '^src/features/strategy-academy/data/lessons/variants/standard/standardLevel\\d+[ab]?\\.ts$',
    '^src/features/strategy-academy/data/lessons/variants/standard/quizBank/(?!index\\.ts$).+\\.ts$',
    '^src/features/strategy-academy/data/lessons/variants/short-deck/shortDeckLevel\\d+\\.ts$',
    '^src/features/strategy-academy/data/lessons/variants/heads-up/lessons/.+\\.ts$',
    '^src/features/strategy-academy/data/lessons/variants/heads-up/quizBank/(?!index\\.ts$).+\\.ts$',
    '^src/features/strategy-academy/data/localLessons/(?!index\\.ts$).+\\.ts$',
  ].join('|'),
);

const THEORY_PAYLOAD_RE = new RegExp(
  [
    '^src/features/theory-academy/data/levels/variants/(?:standard/standardLevel\\d+|short-deck/shortDeckLevel\\d+|heads-up/headsUpLevel\\d+)\\.ts$',
    '^src/features/theory-academy/data/levels/variants/(?:standard|heads-up)/chapters/.+\\.ts$',
    '^src/features/theory-academy/data/levels/variants/(?:standard|heads-up)/quizBank/(?!index\\.ts$|apply).+\\.ts$',
    '^src/features/theory-academy/data/levels/variants/(?:standard|heads-up)/blocks/(?!index\\.ts$|apply).+\\.ts$',
    '^src/features/theory-academy/data/levels/variants/(?:standard|short-deck|heads-up)/(?:chapterPracticeMap|chapterMeta)\\.ts$',
  ].join('|'),
);

const LOCALE_PAYLOAD_RE =
  /^src\/i18n\/locales\/(?:zh|en)\/(?:academy-course|theory-content)\/.+\.json$/;

function toPosix(filePath: string): string {
  return filePath.split(path.sep).join('/');
}

function walk(dirPath: string, collected: string[] = []): string[] {
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      if (!['node_modules', 'dist', '.git'].includes(entry.name)) walk(fullPath, collected);
    } else if (/\.(?:ts|tsx|json)$/.test(entry.name) && !entry.name.endsWith('.d.ts')) {
      collected.push(toPosix(path.relative(REPO_ROOT, fullPath)));
    }
  }
  return collected;
}

const ALL_FILES = walk(SRC_DIR);
const FILE_SET = new Set(ALL_FILES);
const GRAPH_FILES = ALL_FILES.filter(
  (file) =>
    !/\.(?:test|spec)\.(?:ts|tsx)$/.test(file) &&
    !file.startsWith('src/guards/') &&
    !file.startsWith('src/i18n/locales/'),
);

interface Edge {
  from: string;
  to: string;
  specifier: string;
  kind: 'static' | 'dynamic';
  line: number;
}

function resolveSpecifier(fromFile: string, specifier: string): string | null {
  const base = specifier.startsWith('@/')
    ? `src/${specifier.slice(2)}`
    : specifier.startsWith('.')
      ? path.posix.normalize(path.posix.join(path.posix.dirname(fromFile), specifier))
      : null;
  if (!base) return null;
  const candidates = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    `${base}.json`,
    `${base}/index.ts`,
    `${base}/index.tsx`,
  ];
  return candidates.find((candidate) => FILE_SET.has(candidate)) ?? null;
}

const STATIC_REFERENCE_RE =
  /(?:import|export)\s+(?:type\s+)?(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]/g;
const DYNAMIC_REFERENCE_RE = /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g;

function scanReferences(file: string): Array<{ specifier: string; kind: Edge['kind']; line: number }> {
  const source = stripComments(fs.readFileSync(path.join(REPO_ROOT, file), 'utf8'));
  const references: Array<{ specifier: string; kind: Edge['kind']; line: number }> = [];
  const add = (specifier: string, kind: Edge['kind'], index: number, statement: string) => {
    if (kind === 'static' && /^(?:import|export)\s+type\b/.test(statement)) return;
    references.push({
      specifier,
      kind,
      line: source.slice(0, index).split('\n').length,
    });
  };

  STATIC_REFERENCE_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = STATIC_REFERENCE_RE.exec(source))) {
    add(match[1]!, 'static', match.index, match[0]);
  }
  DYNAMIC_REFERENCE_RE.lastIndex = 0;
  while ((match = DYNAMIC_REFERENCE_RE.exec(source))) {
    add(match[1]!, 'dynamic', match.index, match[0]);
  }
  return references;
}

const EDGES: Edge[] = GRAPH_FILES.flatMap((file) =>
  scanReferences(file).flatMap((reference) => {
    const target = resolveSpecifier(file, reference.specifier);
    return target
      ? [{ from: file, to: target, specifier: reference.specifier, kind: reference.kind, line: reference.line }]
      : [];
  }),
);

function runtimeReachable(): Set<string> {
  const reachable = new Set<string>();
  const queue = [ENTRY];
  while (queue.length > 0) {
    const file = queue.shift();
    if (!file || reachable.has(file)) continue;
    reachable.add(file);
    for (const edge of EDGES) {
      if (edge.from === file && !reachable.has(edge.to)) queue.push(edge.to);
    }
  }
  return reachable;
}

const REACHABLE = runtimeReachable();
const PAYLOAD_FILES = ALL_FILES.filter(
  (file) =>
    !/\.(?:test|spec)\.(?:ts|tsx)$/.test(file) &&
    (STRATEGY_PAYLOAD_RE.test(file) || THEORY_PAYLOAD_RE.test(file) || LOCALE_PAYLOAD_RE.test(file)),
);
const PAYLOAD_SET = new Set(PAYLOAD_FILES);

function contentBoundaryViolations(): string[] {
  const violations: string[] = [];
  for (const edge of EDGES) {
    if (!PAYLOAD_SET.has(edge.to) || !REACHABLE.has(edge.from) || !REACHABLE.has(edge.to)) continue;
    if (GENERATED_REGISTRIES.has(edge.from)) {
      if (edge.kind !== 'dynamic') violations.push(`${edge.from}:${edge.line} 静态导入内容 → ${edge.to}`);
      continue;
    }
    if (!PAYLOAD_SET.has(edge.from)) {
      violations.push(`${edge.from}:${edge.line} 绕过生成 registry → ${edge.to}`);
    }
  }
  return violations;
}

describe('学院内容运行时图（生产/工具分层）', () => {
  it('扫描面自检：生产图、内容叶子与四个 registry 均达到下限', () => {
    expect(GRAPH_FILES.length).toBeGreaterThan(500);
    expect(PAYLOAD_FILES.filter((file) => STRATEGY_PAYLOAD_RE.test(file)).length).toBeGreaterThan(40);
    expect(PAYLOAD_FILES.filter((file) => THEORY_PAYLOAD_RE.test(file)).length).toBeGreaterThan(80);
    expect(PAYLOAD_FILES.filter((file) => LOCALE_PAYLOAD_RE.test(file)).length).toBeGreaterThan(80);
    for (const registry of GENERATED_REGISTRIES) expect(FILE_SET.has(registry), registry).toBe(true);
  });

  it('生成脚本、全量 barrel/完整查询器与 content key 枚举器零运行时可达', () => {
    for (const tool of TOOL_FILES) expect(fs.existsSync(path.join(REPO_ROOT, tool)), tool).toBe(true);
    const forbidden = [...TOOL_FILES, ...FULL_BARRELS_AND_FULL_QUERIES].filter((file) =>
      REACHABLE.has(file),
    );
    expect(forbidden).toEqual([]);
    const toolReferences = GRAPH_FILES.flatMap(scanReferences).filter(
      (reference) =>
        reference.specifier.includes('generate-academy-manifest') ||
        reference.specifier.includes('generate-theory-manifest'),
    );
    expect(toolReferences).toEqual([]);
  });

  it('四个生成 registry 全部运行时可达，且各自至少动态加载一个内容叶子', () => {
    for (const registry of GENERATED_REGISTRIES) {
      expect(REACHABLE.has(registry), registry).toBe(true);
      expect(
        EDGES.some(
          (edge) => edge.from === registry && edge.kind === 'dynamic' && PAYLOAD_SET.has(edge.to),
        ),
        registry,
      ).toBe(true);
    }
  });

  it('全部内容叶子均从生成 registry 动态进入内容子图', () => {
    const unreachable = PAYLOAD_FILES.filter((file) => !REACHABLE.has(file));
    expect(unreachable).toEqual([]);
    expect(contentBoundaryViolations()).toEqual([]);
  });
});
