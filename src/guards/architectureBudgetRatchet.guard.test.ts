import { beforeAll, describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * 架构预算棘轮锁（architecture-budget.baseline.json ↔ architecture-budget.json）。
 *
 * 背景：预算文件本身就是门禁的事实源，可在同一 commit 里被随手放宽——实测自创建
 * commit 1ab7509（2026-11-29）以来 5 次变更全部是上调、0 次收紧，与 budget 自述的
 * 「只允许在评审后收紧」矛盾。本守卫把批准上限移到独立台账文件，预算与台账必须逐项相等：
 * - 放宽（预算 > 台账）失败：复杂度型须先在 docs/DECISIONS.md 记 ADR，复用型须登记新值 + reason + date。
 * - 未同步收紧（预算 < 台账）同样失败：台账条目失效即红，防止台账与预算长期漂移。
 * - 缺项 / 多项 / 指标未声明失败。
 *
 * 纯函数 evaluateRatchet 由 scripts/check-architecture.mjs 导出，arch:check 与本守卫共用同一判定。
 */

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const BUDGET_PATH = path.join(ROOT, 'architecture-budget.json');
const BASELINE_PATH = path.join(ROOT, 'architecture-budget.baseline.json');
const SCANNER_PATH = path.join(ROOT, 'scripts', 'check-architecture.mjs');

/** 扫描面下限：预算条目数只增不减，防止路径失效导致空跑通过。 */
const MIN_BUDGET_FILES = 33;
const MIN_BUDGET_MODULES = 10;
const MIN_REUSE_ENTRIES = 13;

type BudgetFileLimits = { maxLines?: number; maxFanIn?: number; maxFanOut?: number };

type Budget = {
  files: Record<string, BudgetFileLimits>;
  modules: Record<string, { maxFiles: number }>;
};

type Baseline = {
  version: number;
  complexity: {
    files: Record<string, { maxLines?: number; maxFanOut?: number }>;
    modules: Record<string, { maxFiles: number }>;
  };
  reuse: { files: Record<string, { maxFanIn: number; reason: string; date: string }> };
};

type RatchetModule = {
  loadBudget: (budgetPath?: string) => Budget;
  loadBaseline: (baselinePath?: string) => Baseline;
  evaluateRatchet: (budget: Budget, baseline: Baseline) => string[];
};

let ratchet: RatchetModule;

beforeAll(async () => {
  ratchet = await import(new URL('../../scripts/check-architecture.mjs', import.meta.url).href) as RatchetModule;
});

function createBudget(): Budget {
  return {
    files: {
      'src/features/alpha/store.ts': { maxLines: 300, maxFanIn: 4, maxFanOut: 6 },
      'src/shared/utils/cn.ts': { maxLines: 20, maxFanIn: 9 },
    },
    modules: { 'feature:alpha': { maxFiles: 5 } },
  };
}

function createBaseline(): Baseline {
  return {
    version: 1,
    complexity: {
      files: {
        'src/features/alpha/store.ts': { maxLines: 300, maxFanOut: 6 },
        'src/shared/utils/cn.ts': { maxLines: 20 },
      },
      modules: { 'feature:alpha': { maxFiles: 5 } },
    },
    reuse: {
      files: {
        'src/features/alpha/store.ts': { maxFanIn: 4, reason: '模块内复用', date: '2026-12-11' },
        'src/shared/utils/cn.ts': { maxFanIn: 9, reason: '共享件复用增长', date: '2026-12-11' },
      },
    },
  };
}

/** 合成用例取值器：noUncheckedIndexedAccess 下索引结果可能为 undefined，显式失败优于静默 no-op。 */
function fileLimits(budget: Budget, file: string): BudgetFileLimits {
  const entry = budget.files[file];
  if (!entry) throw new Error(`合成用例缺少预算文件条目: ${file}`);
  return entry;
}

function moduleLimits(budget: Budget, id: string): { maxFiles: number } {
  const entry = budget.modules[id];
  if (!entry) throw new Error(`合成用例缺少预算模块条目: ${id}`);
  return entry;
}

describe('棘轮锁判定（合成用例自检）', () => {
  it('预算与基线逐项相等时无违规', () => {
    expect(ratchet.evaluateRatchet(createBudget(), createBaseline())).toEqual([]);
  });

  it('放宽复杂度型指标（maxLines / maxFanOut / maxFiles）失败', () => {
    const budget = createBudget();
    fileLimits(budget, 'src/features/alpha/store.ts').maxLines = 301;
    fileLimits(budget, 'src/features/alpha/store.ts').maxFanOut = 7;
    moduleLimits(budget, 'feature:alpha').maxFiles = 6;

    const violations = ratchet.evaluateRatchet(budget, createBaseline());
    expect(violations).toContainEqual(expect.stringContaining('复杂度指标放宽未登记: src/features/alpha/store.ts maxLines'));
    expect(violations).toContainEqual(expect.stringContaining('复杂度指标放宽未登记: src/features/alpha/store.ts maxFanOut'));
    expect(violations).toContainEqual(expect.stringContaining('复杂度指标放宽未登记: feature:alpha maxFiles'));
  });

  it('收紧复杂度型指标但不同步基线同样失败（基线失效即红）', () => {
    const budget = createBudget();
    fileLimits(budget, 'src/features/alpha/store.ts').maxLines = 299;
    moduleLimits(budget, 'feature:alpha').maxFiles = 4;

    const violations = ratchet.evaluateRatchet(budget, createBaseline());
    expect(violations).toContainEqual(expect.stringContaining('复杂度基线未同步收紧: src/features/alpha/store.ts maxLines'));
    expect(violations).toContainEqual(expect.stringContaining('复杂度基线未同步收紧: feature:alpha maxFiles'));
  });

  it('复用型上调必须登记新值，未登记即失败', () => {
    const budget = createBudget();
    fileLimits(budget, 'src/shared/utils/cn.ts').maxFanIn = 10;

    const violations = ratchet.evaluateRatchet(budget, createBaseline());
    expect(violations).toContainEqual(expect.stringContaining('复用型上调未登记: src/shared/utils/cn.ts maxFanIn 9 -> 10'));
  });

  it('复用型登记已登记的新值时通过（值 + reason + date 齐全）', () => {
    const budget = createBudget();
    fileLimits(budget, 'src/shared/utils/cn.ts').maxFanIn = 10;
    const baseline = createBaseline();
    baseline.reuse.files['src/shared/utils/cn.ts'] = { maxFanIn: 10, reason: '新增共享件消费者', date: '2026-12-11' };

    expect(ratchet.evaluateRatchet(budget, baseline)).toEqual([]);
  });

  it('复用登记缺 reason 或 date 非法即失败', () => {
    const baseline = createBaseline();
    baseline.reuse.files['src/shared/utils/cn.ts'] = { maxFanIn: 9, reason: '  ', date: '2026/12/11' };

    const violations = ratchet.evaluateRatchet(createBudget(), baseline);
    expect(violations).toContainEqual(expect.stringContaining('复用登记缺少 reason: src/shared/utils/cn.ts maxFanIn'));
    expect(violations).toContainEqual(expect.stringContaining('复用登记 date 非法（须 YYYY-MM-DD）: src/shared/utils/cn.ts maxFanIn'));
  });

  it('预算有而基线无（新增热点未登记）失败', () => {
    const budget = createBudget();
    budget.files['src/features/beta/store.ts'] = { maxLines: 100, maxFanIn: 1, maxFanOut: 2 };
    const baseline = createBaseline();
    baseline.reuse.files['src/features/beta/store.ts'] = { maxFanIn: 1, reason: '占位', date: '2026-12-11' };

    const violations = ratchet.evaluateRatchet(budget, baseline);
    expect(violations).toContainEqual(expect.stringContaining('棘轮基线缺少复杂度条目: src/features/beta/store.ts maxLines'));
    expect(violations).toContainEqual(expect.stringContaining('棘轮基线缺少复杂度条目: src/features/beta/store.ts maxFanOut'));
  });

  it('基线有而预算无（条目失效）失败', () => {
    const budget = createBudget();
    delete budget.files['src/shared/utils/cn.ts'];
    const baseline = createBaseline();

    const violations = ratchet.evaluateRatchet(budget, baseline);
    expect(violations).toContainEqual(expect.stringContaining('棘轮基线条目已失效（预算中不存在该文件）: complexity src/shared/utils/cn.ts'));
    expect(violations).toContainEqual(expect.stringContaining('棘轮基线条目已失效（预算中不存在该文件）: reuse src/shared/utils/cn.ts'));
  });

  it('基线声明了预算未声明的指标即失败', () => {
    const budget = createBudget();
    delete fileLimits(budget, 'src/features/alpha/store.ts').maxFanOut;
    const baseline = createBaseline();

    const violations = ratchet.evaluateRatchet(budget, baseline);
    expect(violations).toContainEqual(expect.stringContaining('棘轮基线条目已失效（预算未声明 maxFanOut）: src/features/alpha/store.ts'));
  });

  it('模块条目缺项与失效均失败', () => {
    const budget = createBudget();
    budget.modules['feature:beta'] = { maxFiles: 3 };

    const violations = ratchet.evaluateRatchet(budget, createBaseline());
    expect(violations).toContainEqual(expect.stringContaining('棘轮基线缺少模块条目: feature:beta maxFiles'));
  });
});

describe('真实仓库棘轮证据', () => {
  it('扫描面自检：预算与基线条目数达到下限，且基线覆盖全部预算条目', () => {
    const budget = ratchet.loadBudget(BUDGET_PATH);
    const baseline = ratchet.loadBaseline(BASELINE_PATH);

    expect(Object.keys(budget.files).length).toBeGreaterThanOrEqual(MIN_BUDGET_FILES);
    expect(Object.keys(budget.modules).length).toBeGreaterThanOrEqual(MIN_BUDGET_MODULES);
    expect(Object.keys(baseline.complexity.files).length).toBe(Object.keys(budget.files).length);
    expect(Object.keys(baseline.complexity.modules).length).toBe(Object.keys(budget.modules).length);
    expect(Object.keys(baseline.reuse.files).length).toBeGreaterThanOrEqual(MIN_REUSE_ENTRIES);

    for (const [file, limits] of Object.entries(budget.files)) {
      if (limits.maxLines !== undefined) expect(baseline.complexity.files[file]?.maxLines).toBeDefined();
      if (limits.maxFanOut !== undefined) expect(baseline.complexity.files[file]?.maxFanOut).toBeDefined();
      if (limits.maxFanIn !== undefined) expect(baseline.reuse.files[file]?.maxFanIn).toBeDefined();
    }
  });

  it('真实仓库预算与基线逐项相等', () => {
    expect(ratchet.evaluateRatchet(ratchet.loadBudget(BUDGET_PATH), ratchet.loadBaseline(BASELINE_PATH))).toEqual([]);
  });

  it('arch:check 接线：扫描器读取基线文件并把棘轮违规并入 violations', () => {
    const scanner = readFileSync(SCANNER_PATH, 'utf8');
    expect(scanner).toContain("'architecture-budget.baseline.json'");
    expect(scanner).toContain('evaluateRatchet(budget, baseline)');

    execFileSync(process.execPath, ['scripts/check-architecture.mjs'], { cwd: ROOT, stdio: 'pipe' });
    const report = JSON.parse(readFileSync(path.join(ROOT, '.playwright', 'architecture', 'report.json'), 'utf8')) as {
      ratchet: { version: number; path: string };
      violations: string[];
    };
    expect(report.ratchet.path).toBe('architecture-budget.baseline.json');
    expect(report.violations).toEqual([]);
  }, 60_000);
});
