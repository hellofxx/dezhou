import { describe, expect, it } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parser } from 'typescript-eslint';
import { isTestPath, normalizePath, stripComments } from '@/test-utils/admissionGraph';

const SRC_DIR = fileURLToPath(new URL('../', import.meta.url));
const ROOT = path.resolve(SRC_DIR, '..');

type VariantScope = 'course' | 'training' | 'session';

interface VariantHolder {
  id: string;
  scope: VariantScope;
  module: string;
  store: string;
  markers: readonly string[];
  actions: readonly string[];
  writePattern: RegExp;
  writers: readonly string[];
}

/**
 * 六个 holder 按作用域分立，不合并 store：
 * - course：策略/理论课程上下文，由 CourseHub canonical 切换并同步；
 * - training：progress 活动 ELO、range 题库镜像、pot-odds 计算器上下文；
 * - session：GTO 每次训练前配置，不反向改写课程或训练 holder。
 */
const HOLDERS: readonly VariantHolder[] = [
  {
    id: 'progress-training',
    scope: 'training',
    module: 'progress',
    store: 'src/features/progress/store.ts',
    markers: ['activeVariant: PokerVariant', 'currentGameVariant: GameVariant', 'switchActiveVariant:', 'setGameVariant:'],
    actions: ['switchActiveVariant', 'setGameVariant'],
    writePattern: /switchActiveVariant:\s*\([^)]*\)\s*=>\s*(?:set|useProgressStore)|setGameVariant:\s*\(variant\)\s*=>\s*set\(\{\s*currentGameVariant|progressCommands\.switchActiveVariant\s*\(|useProgressStore\(\(s\)\s*=>\s*s\.(?:setGameVariant|switchActiveVariant)\)/,
    writers: [
      'src/features/progress/store.ts',
      'src/features/progress/api.ts',
      'src/features/progress/components/settings/useDataManagement.ts',
      'src/features/progress/components/settings/sections/GameStreakSection.tsx',
      'src/features/progress/components/stats/VariantEloOverview.tsx',
      'src/features/range-trainer/components/RangeTrainerHome.tsx',
    ],
  },
  {
    id: 'strategy-course',
    scope: 'course',
    module: 'strategy-academy',
    store: 'src/features/strategy-academy/store.ts',
    markers: ['activeVariant: PokerVariant', 'switchVariant:'],
    actions: ['switchVariant'],
    writePattern: /switchVariant:\s*\(variant\)|useAcademyStore\(\(s\)\s*=>\s*s\.switchVariant\)|switchAcademyVariant\(variant\)|next\.activeVariant\s*=/,
    writers: [
      'src/features/strategy-academy/store.ts',
      'src/features/strategy-academy/components/CourseHub.tsx',
      'src/features/strategy-academy/utils/persistMigrate.ts',
    ],
  },
  {
    id: 'theory-course',
    scope: 'course',
    module: 'theory-academy',
    store: 'src/features/theory-academy/store.ts',
    markers: ['progress: TheoryProgress', 'switchVariant:'],
    actions: ['switchVariant'],
    writePattern: /switchVariant:\s*\(variant\)|useTheoryStore\.getState\(\)\.switchVariant|\.switchVariant\?\.\(/,
    writers: [
      'src/features/theory-academy/store.ts',
      'src/features/theory-academy/store.bootstrap.ts',
      'src/features/strategy-academy/components/CourseHub.tsx',
    ],
  },
  {
    id: 'range-training-mirror',
    scope: 'training',
    module: 'range-trainer',
    store: 'src/features/range-trainer/store.ts',
    markers: ['gameVariant: GameVariant', 'setGameVariant:'],
    actions: ['setGameVariant'],
    writePattern: /setGameVariant:\s*\(variant\)|useRangeTrainerStore\(\(state\)\s*=>\s*state\.setGameVariant\)|\bsetGameVariant\(variant\)/,
    writers: [
      'src/features/range-trainer/store.ts',
      'src/features/range-trainer/hooks/useRangeVariantSync.ts',
      'src/features/range-trainer/components/RangeTrainerHome.tsx',
    ],
  },
  {
    id: 'pot-odds-training',
    scope: 'training',
    module: 'pot-odds',
    store: 'src/features/pot-odds/store.ts',
    markers: ['oddsState: OddsCalculatorState', 'setGameVariant:'],
    actions: ['setGameVariant'],
    writePattern: /setGameVariant:\s*\(variant\)|usePotOddsStore\(\(s\)\s*=>\s*s\.setGameVariant\)|\bsetGameVariant\(v\.value\)/,
    writers: [
      'src/features/pot-odds/store.ts',
      'src/features/pot-odds/components/OddsCalculator.tsx',
    ],
  },
  {
    id: 'gto-session',
    scope: 'session',
    module: 'gto-simulator',
    store: 'src/features/gto-simulator/store.ts',
    markers: ['config: ScenarioConfig', 'setConfig:'],
    actions: ['setConfig'],
    writePattern: /setConfig:\s*\(partial\)|setConfig\(\{\s*gameVariant\s*:/,
    writers: [
      'src/features/gto-simulator/store.ts',
      'src/features/gto-simulator/components/ScenarioSetup.tsx',
    ],
  },
];

const ACTION_OWNERS = new Map<string, Set<string>>();
for (const holder of HOLDERS) {
  for (const action of holder.actions) {
    const owners = ACTION_OWNERS.get(action) ?? new Set<string>();
    for (const writer of holder.writers) owners.add(writer);
    ACTION_OWNERS.set(action, owners);
  }
}

interface AstNode {
  type: string;
  name?: string;
  property?: AstNode;
  callee?: AstNode;
  key?: AstNode;
  properties?: AstNode[];
  loc?: { start: { line: number } };
  [key: string]: unknown;
}

function isAstNode(value: unknown): value is AstNode {
  return typeof value === 'object' && value !== null &&
    'type' in value && typeof (value as { type?: unknown }).type === 'string';
}

type ParseForESLint = (
  source: string,
  options: {
    filePath: string;
    sourceType: 'module';
    ecmaFeatures?: { jsx?: boolean };
  },
) => { ast: unknown };

const parseForESLint = parser.parseForESLint as ParseForESLint;

function holderActionReferences(source: string, file: string): Array<{ action: string; line: number }> {
  const { ast } = parseForESLint(source, {
    filePath: file,
    sourceType: 'module',
    ecmaFeatures: { jsx: file.endsWith('.tsx') },
  });
  const references = new Map<string, number>();
  const visit = (value: unknown): void => {
    if (Array.isArray(value)) {
      for (const item of value) visit(item);
      return;
    }
    if (!isAstNode(value)) return;
    const memberAction = ['MemberExpression', 'OptionalMemberExpression'].includes(value.type)
      ? value.property?.name
      : undefined;
    const callAction = value.type === 'CallExpression' && value.callee?.type === 'Identifier'
      ? value.callee.name
      : undefined;
    const destructuredActions = value.type === 'ObjectPattern'
      ? (value.properties ?? []).map((property) => property.key?.name)
      : [];
    for (const action of [memberAction, callAction, ...destructuredActions]) {
      if (action && ACTION_OWNERS.has(action)) references.set(action, value.loc?.start.line ?? 1);
    }
    for (const child of Object.values(value)) visit(child);
  };
  visit(ast);
  return [...references].map(([action, line]) => ({ action, line }))
    .toSorted((a, b) => a.action.localeCompare(b.action) || a.line - b.line);
}

function walk(dir: string, collected: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, collected);
    else if (/\.tsx?$/.test(entry.name) && !entry.name.endsWith('.d.ts')) collected.push(full);
  }
  return collected;
}

const allFiles = walk(SRC_DIR).map((file) => normalizePath(path.relative(ROOT, file)));
const productionFiles = allFiles.filter((file) => !isTestPath(file) && !file.startsWith('src/test-utils/'));
const sourceOf = (file: string) => stripComments(fs.readFileSync(path.join(ROOT, file), 'utf8'));
const actionReferences = productionFiles.flatMap((file) =>
  holderActionReferences(sourceOf(file), file).map((reference) => ({ ...reference, file })),
);

function scannedFiles(holder: VariantHolder): string[] {
  return productionFiles.filter((file) =>
    file.startsWith(`src/features/${holder.module}/`) || holder.writers.includes(file),
  );
}

describe('变体状态所有权', () => {
  it('扫描面自检：覆盖六个模块与全部生产写入点', () => {
    expect(productionFiles.length).toBeGreaterThan(700);
    for (const holder of HOLDERS) {
      expect(productionFiles).toContain(holder.store);
      expect(holder.writers.every((file) => productionFiles.includes(file))).toBe(true);
    }
  });

  it('恰好六个独立 holder，课程/训练/会话三种作用域齐备', () => {
    expect(HOLDERS).toHaveLength(6);
    expect(new Set(HOLDERS.map((holder) => holder.store)).size).toBe(6);
    expect(new Set(HOLDERS.map((holder) => holder.scope))).toEqual(new Set(['course', 'training', 'session']));
    expect(HOLDERS.filter((holder) => holder.scope === 'course')).toHaveLength(2);
    expect(HOLDERS.filter((holder) => holder.scope === 'training')).toHaveLength(3);
    expect(HOLDERS.filter((holder) => holder.scope === 'session')).toHaveLength(1);
  });

  it.each(HOLDERS)('$id 的 holder 形状与合法写入/同步文件不漂移', (holder) => {
    const source = sourceOf(holder.store);
    for (const marker of holder.markers) expect(source, holder.store).toContain(marker);

    const actualWriters = scannedFiles(holder)
      .filter((file) => holder.writePattern.test(sourceOf(file)))
      .sort();
    expect(actualWriters, holder.id).toEqual([...holder.writers].sort());
  });

  it('AST 引用自检：可选链命中，注释与字符串不误报', () => {
    const references = holderActionReferences([
      "// registry.switchVariant('standard');",
      "const text = \"registry.switchVariant('short-deck')\";",
      "registry?.switchVariant?.('heads-up');",
      "other.setGameVariant('standard');",
    ].join('\n'), 'variant.ts');
    expect(references).toEqual([
      { action: 'setGameVariant', line: 4 },
      { action: 'switchVariant', line: 3 },
    ]);
    expect(ACTION_OWNERS.get('switchVariant')?.has('src/features/help-center/escape.ts')).toBe(false);
  });

  it('全部生产文件中的 holder action 引用只能来自登记写入口', () => {
    expect(actionReferences.length).toBeGreaterThan(8);
    for (const action of ACTION_OWNERS.keys()) {
      expect(actionReferences.some((reference) => reference.action === action), action).toBe(true);
    }
    const unauthorized = actionReferences
      .filter((reference) => !ACTION_OWNERS.get(reference.action)?.has(reference.file))
      .map((reference) => `${reference.file}:${reference.line} -> ${reference.action}`);
    expect(unauthorized).toEqual([]);
  });

  it('生产代码禁止绕过 holder action 直接 setState 或赋值变体字段', () => {
    const directSetState = productionFiles.filter((file) =>
      /\.setState\s*\(\s*(?:\(\s*\w+\s*\)\s*=>\s*)?\(\s*\{[^}]{0,500}?\b(?:activeVariant|currentGameVariant|gameVariant)\s*:/.test(sourceOf(file)),
    );
    expect(directSetState).toEqual([]);

    // 仅 holder 自身与 persist 迁移允许直接字段赋值；备份 sanitizer 的 patch 不算 store 写入。
    const propertyAssignments = productionFiles.filter((file) =>
      /\b(?:s|next|state|store|config|progress|oddsState)\.(?:activeVariant|currentGameVariant|gameVariant)\s*=(?!=)/.test(sourceOf(file)),
    );
    expect(propertyAssignments.sort()).toEqual([
      'src/features/progress/store.ts',
      'src/features/strategy-academy/utils/persistMigrate.ts',
    ].sort());
  });
});
