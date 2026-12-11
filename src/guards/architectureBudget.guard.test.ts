import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const tempDirs: string[] = [];

type ArchitectureReport = {
  counts: {
    productionFiles: number;
    unresolvedInternal: number;
    runtimeFiles: number;
    sharedFeatureEdges: number;
  };
  cycles: {
    files: string[][];
    modules: string[][];
    runtimeFiles: string[][];
    runtimeModules: string[][];
  };
  crossFeatureEdges: Array<{ from: string; to: string }>;
  sharedFeatureEdges: Array<{ from: string; to: string; line: number }>;
  featureModules: string[];
  files: Array<{ file: string; lines: number; fanIn: number; fanOut: number }>;
  modules: Array<{ id: string; files: number }>;
  unresolvedInternal: Array<{ file: string; line: number; specifier: string }>;
  violations: string[];
};

type ArchitectureBudget = {
  version: number;
  scan: { minProductionFiles: number };
  limits: { unresolvedInternalImports: number; runtimeCycles: number };
  allowedCrossFeatureEdges: Record<string, string[]>;
  allowedCycles: { files: string[][]; modules: string[][]; runtimeModules: string[][] };
  files: Record<string, { maxLines?: number; maxFanIn?: number; maxFanOut?: number }>;
  modules: Record<string, { maxFiles: number }>;
};

type ArchitectureModule = {
  collectArchitecture: (root: string) => ArchitectureReport;
  evaluateBudget: (report: ArchitectureReport, budget: ArchitectureBudget) => string[];
  evaluateHeadroom: (report: ArchitectureReport, budget: ArchitectureBudget) => string[];
  stronglyConnectedComponents: (nodes: string[], adjacency: Map<string, Set<string>>) => string[][];
};

let architecture: ArchitectureModule;

afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

beforeAll(async () => {
  const moduleUrl = new URL('../../scripts/check-architecture.mjs', import.meta.url).href;
  architecture = await import(moduleUrl) as ArchitectureModule;
});

function createSourceFixture() {
  const root = mkdtempSync(path.join(os.tmpdir(), 'pokerlab-architecture-'));
  tempDirs.push(root);
  const write = (relativePath: string, content: string) => {
    const absolutePath = path.join(root, relativePath);
    mkdirSync(path.dirname(absolutePath), { recursive: true });
    writeFileSync(absolutePath, content);
  };
  write('src/main.tsx', "import { app } from './app';\nconst text = \"import './not-real.js'\";\nvoid app; void text;\n");
  write('src/app.ts', "import { alpha } from '@/features/alpha';\nimport './styles.css';\nimport './missing';\n// import './comment-only';\nexport const app = alpha;\n");
  write('src/styles.css', 'body{}');
  write('src/features/alpha/index.ts', "import { beta } from '../beta';\nexport const alpha = beta;\n");
  write('src/features/alpha/extra.ts', 'export const extra = 1;\n');
  write('src/features/beta/index.ts', "import { alpha } from '../alpha';\nexport const beta = alpha;\n");
  write('src/features/alpha/ignored.test.ts', "import './missing-test';\n");
  write('src/test-utils/ignored.ts', "import './missing-test-util';\n");
  write('src/types.d.ts', "import './missing-declaration';\n");
  return root;
}

function createBudget(): ArchitectureBudget {
  return {
    version: 1,
    scan: { minProductionFiles: 1 },
    limits: { unresolvedInternalImports: 0, runtimeCycles: 0 },
    allowedCrossFeatureEdges: { alpha: ['beta'], beta: [] },
    allowedCycles: {
      files: [['src/features/alpha/index.ts', 'src/features/beta/index.ts']],
      modules: [['feature:alpha', 'feature:beta']],
      runtimeModules: [['feature:alpha', 'feature:beta']],
    },
    files: {
      'src/features/alpha/index.ts': { maxLines: 1, maxFanIn: 1, maxFanOut: 0 },
    },
    modules: { 'feature:alpha': { maxFiles: 1 }, 'feature:beta': { maxFiles: 1 } },
  };
}

describe('架构扫描与预算证据', () => {
  it('Tarjan SCC 返回环且忽略无环节点', () => {
    const adjacency = new Map([
      ['a', new Set(['b'])],
      ['b', new Set(['a', 'c'])],
      ['c', new Set<string>()],
    ]);
    expect(architecture.stronglyConnectedComponents(['a', 'b', 'c'], adjacency)).toEqual([['a', 'b']]);
  });

  it('扫描生产 TS/TSX，忽略测试/声明/文本假 import，未解析内部 import 失败', () => {
    const report = architecture.collectArchitecture(createSourceFixture());
    expect(report.counts.productionFiles).toBe(5);
    expect(report.unresolvedInternal).toEqual([
      { file: 'src/app.ts', line: 3, specifier: './missing', kind: 'static-import' },
    ]);
    expect(report.cycles.runtimeFiles).toEqual([
      ['src/features/alpha/index.ts', 'src/features/beta/index.ts'],
    ]);
    expect(report.cycles.files).toContainEqual([
      'src/features/alpha/index.ts',
      'src/features/beta/index.ts',
    ]);
    expect(report.crossFeatureEdges.map(({ from, to }) => `${from}->${to}`)).toContain('alpha->beta');
    expect(report.crossFeatureEdges.map(({ from, to }) => `${from}->${to}`)).toContain('beta->alpha');
  });

  it('预算同时拦截运行时环、未批准跨 feature 边、fan-in/out、行数与模块文件数', () => {
    const report = architecture.collectArchitecture(createSourceFixture());
    const violations = architecture.evaluateBudget(report, createBudget());
    expect(violations.some((item) => item.includes('未解析内部 import'))).toBe(true);
    expect(violations.some((item) => item.includes('运行时文件循环超预算'))).toBe(true);
    expect(violations.some((item) => item.includes('beta -> alpha'))).toBe(true);
    expect(violations.some((item) => item.includes('fanIn 超预算'))).toBe(true);
    expect(violations.some((item) => item.includes('fanOut 超预算'))).toBe(true);
    expect(violations.some((item) => item.includes('lines 超预算'))).toBe(true);
    expect(violations.some((item) => item.includes('文件数超预算'))).toBe(true);
  });

  it('非字面量动态 import 不能被静默排除', () => {
    const root = createSourceFixture();
    writeFileSync(path.join(root, 'src', 'dynamic.ts'), "export const load = (name: string) => import(name);\n");
    const report = architecture.collectArchitecture(root);
    expect(report.unresolvedInternal).toContainEqual({
      file: 'src/dynamic.ts',
      line: 1,
      specifier: '<non-literal>',
      kind: 'dynamic-import',
    });
  });

  it('运行时入口缺失必须失败，不能静默产出空图', () => {
    const root = createSourceFixture();
    rmSync(path.join(root, 'src', 'main.tsx'));
    expect(() => architecture.collectArchitecture(root)).toThrow('运行时入口不存在: src/main.tsx');
  });

  it('shared 经别名或相对路径依赖 feature 均被拦截', () => {
    const root = createSourceFixture();
    mkdirSync(path.join(root, 'src/shared/utils'), { recursive: true });
    writeFileSync(path.join(root, 'src/shared/utils/alias.ts'), "export { alpha } from '@/features/alpha';\n");
    writeFileSync(path.join(root, 'src/shared/utils/relative.ts'), "import '../../features/alpha';\n");
    const report = architecture.collectArchitecture(root);
    expect(report.counts.sharedFeatureEdges).toBe(2);
    expect(report.sharedFeatureEdges.map((edge) => edge.from)).toEqual([
      'src/shared/utils/alias.ts',
      'src/shared/utils/relative.ts',
    ]);
    const violations = architecture.evaluateBudget(report, createBudget());
    expect(violations.filter((item) => item.includes('shared 禁止依赖 feature'))).toHaveLength(2);
  });

  it('feature 集合与模块预算双向一致，空新目录也不能绕过', () => {
    const root = createSourceFixture();
    mkdirSync(path.join(root, 'src/features/gamma'));
    const report = architecture.collectArchitecture(root);
    const budget = createBudget();
    budget.modules = { 'feature:alpha': { maxFiles: 1 }, 'feature:ghost': { maxFiles: 1 } };
    const violations = architecture.evaluateBudget(report, budget);
    expect(violations).toContainEqual(expect.stringContaining('缺少预算: feature:beta, feature:gamma'));
    expect(violations).toContainEqual(expect.stringContaining('多余预算: feature:ghost'));
  });
});

describe('架构门禁接线与仓库预算', () => {
  it('verify 首先执行 arch:check，parallel runner 与 verify 命令集合一致', () => {
    const pkg = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8')) as {
      scripts: Record<string, string>;
    };
    expect(pkg.scripts['arch:check']).toBe('node scripts/check-architecture.mjs');
    expect(pkg.scripts.verify?.startsWith('pnpm arch:check && ')).toBe(true);
    const verifyCommands = [...pkg.scripts.verify!.matchAll(/pnpm ([\w:-]+)/g)].map((match) => match[1]!);
    const parallel = readFileSync(path.join(ROOT, 'scripts', 'parallel-verify.ps1'), 'utf8');
    const parallelCommands = [...parallel.matchAll(/Name = '([^']+)';\s+Cmd = 'pnpm ([\w:-]+)'/g)]
      .map((match) => ({ name: match[1], command: match[2] }));
    expect(parallelCommands.map(({ name, command }) => ({ name, command: `pnpm ${command}` })))
      .toEqual(verifyCommands.map((command) => ({ name: command, command: `pnpm ${command}` })));
    const scanner = readFileSync(path.join(ROOT, 'scripts', 'check-architecture.mjs'), 'utf8');
    expect(scanner).toContain("path.join(ROOT, '.playwright', 'architecture', 'report.json')");
  });

  it('预算保留 progress/store.ts 行数棘轮，跨 feature 白名单与 ESLint 同源', async () => {
    const budget = JSON.parse(readFileSync(path.join(ROOT, 'architecture-budget.json'), 'utf8')) as ArchitectureBudget;
    // 1263 = 实际 1202 行 × ADR-0007 授予的 +5% 行数余量带（2026-12-12 一次性再基线）。
    // 行数硬约束另由 src/guards/line-count-guard.test.ts 的 allowlist（1202，只减不增）独立把关。
    expect(budget.files['src/features/progress/store.ts']?.maxLines).toBe(1263);
    expect(budget.limits).toEqual({ unresolvedInternalImports: 0, runtimeCycles: 0 });

    const configUrl = new URL('../../eslint.config.js', import.meta.url).href;
    const config = await import(configUrl) as { ALLOWED_CROSS_IMPORTS: Record<string, string[]> };
    expect(budget.allowedCrossFeatureEdges).toEqual(config.ALLOWED_CROSS_IMPORTS);
    const featureModules = readdirSync(path.join(ROOT, 'src', 'features'), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .toSorted();
    expect(Object.keys(budget.allowedCrossFeatureEdges).toSorted()).toEqual(featureModules);
  });

  it('真实仓库扫描通过并产出可复验报告', () => {
    execFileSync(process.execPath, ['scripts/check-architecture.mjs'], { cwd: ROOT, stdio: 'pipe' });
    const report = JSON.parse(readFileSync(
      path.join(ROOT, '.playwright', 'architecture', 'report.json'),
      'utf8',
    )) as ArchitectureReport;
    expect(report.counts.productionFiles).toBeGreaterThanOrEqual(750);
    expect(report.counts.unresolvedInternal).toBe(0);
    expect(report.sharedFeatureEdges).toEqual([]);
    expect(report.cycles.runtimeFiles).toEqual([]);
    const budget = JSON.parse(readFileSync(path.join(ROOT, 'architecture-budget.json'), 'utf8')) as ArchitectureBudget;
    expect(report.featureModules).toEqual(Object.keys(budget.modules).toSorted());
    expect(report.cycles.runtimeModules).toEqual(budget.allowedCycles.runtimeModules);
    expect(report.violations).toEqual([]);
  }, 60_000);
});

describe('余量告警（只告警不失败）', () => {
  const report = {
    files: [
      { file: 'src/features/alpha/store.ts', lines: 300, fanIn: 4, fanOut: 6 },
      { file: 'src/shared/utils/cn.ts', lines: 7, fanIn: 114, fanOut: 0 },
    ],
    modules: [{ id: 'feature:alpha', files: 5 }],
  } as unknown as ArchitectureReport;

  const budget = {
    files: {
      'src/features/alpha/store.ts': { maxLines: 300, maxFanOut: 6, maxFanIn: 4 },
      'src/shared/utils/cn.ts': { maxFanIn: 114 },
    },
    modules: { 'feature:alpha': { maxFiles: 5 } },
  } as unknown as ArchitectureBudget;

  it('余量耗尽（实际等于上限）触发告警', () => {
    const warnings = architecture.evaluateHeadroom(report, budget);
    expect(warnings).toContainEqual(expect.stringContaining('余量告警: src/features/alpha/store.ts lines 300/300'));
    expect(warnings).toContainEqual(expect.stringContaining('余量告警: src/features/alpha/store.ts fanOut 6/6'));
    expect(warnings).toContainEqual(expect.stringContaining('余量告警: feature:alpha 文件数 5/5'));
  });

  it('复用型 fan-in 到登记值不告警（由棘轮锁要求登记）', () => {
    expect(architecture.evaluateHeadroom(report, budget).some((warning) => warning.includes('fanIn'))).toBe(false);
  });

  it('ADR-0007 余量带内不告警', () => {
    const banded = {
      files: [{ file: 'src/features/alpha/store.ts', lines: 300, fanIn: 4, fanOut: 6 }],
      modules: [{ id: 'feature:alpha', files: 5 }],
    } as unknown as ArchitectureReport;
    const bandedBudget = {
      files: { 'src/features/alpha/store.ts': { maxLines: 315, maxFanOut: 7 } },
      modules: { 'feature:alpha': { maxFiles: 6 } },
    } as unknown as ArchitectureBudget;

    expect(architecture.evaluateHeadroom(banded, bandedBudget)).toEqual([]);
  });

  it('真实仓库 warnings 与 violations 分离，告警不改变通过结论', () => {
    execFileSync(process.execPath, ['scripts/check-architecture.mjs'], { cwd: ROOT, stdio: 'pipe' });
    const real = JSON.parse(readFileSync(
      path.join(ROOT, '.playwright', 'architecture', 'report.json'),
      'utf8',
    )) as { violations: string[]; warnings: string[] };

    expect(Array.isArray(real.warnings)).toBe(true);
    for (const warning of real.warnings) expect(warning.startsWith('余量告警: ')).toBe(true);
    expect(real.violations).toEqual([]);
  }, 60_000);
});
