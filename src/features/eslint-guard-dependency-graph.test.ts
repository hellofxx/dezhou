import { describe, expect, it } from 'vitest';

/**
 * 实际依赖图 ⊆ 白名单守卫（T5-B2 step 2）。
 *
 * eslintCrossImports.test.ts 只校验白名单快照；本测试复用正式架构扫描器聚合
 * 全部生产 import / re-export / dynamic import，补齐 ESLint 静态规则覆盖不到的边。
 */

type CrossImportMap = Record<string, string[]>;
type ArchitectureReport = {
  counts: { productionFiles: number; crossFeatureEdges: number };
  crossFeatureEdges: Array<{ from: string; to: string }>;
};

async function loadAllowedCrossImports(): Promise<CrossImportMap> {
  const configUrl = new URL('../../eslint.config.js', import.meta.url).href;
  const mod = await import(configUrl) as { ALLOWED_CROSS_IMPORTS: CrossImportMap };
  return mod.ALLOWED_CROSS_IMPORTS;
}

async function scanActualEdges(): Promise<ArchitectureReport> {
  const scannerUrl = new URL('../../scripts/check-architecture.mjs', import.meta.url).href;
  const mod = await import(scannerUrl) as { collectArchitecture: () => ArchitectureReport };
  return mod.collectArchitecture();
}

describe('实际依赖图 ⊆ 白名单守卫', () => {
  it('所有 feature 模块的实际跨模块导入边必须在 ALLOWED_CROSS_IMPORTS 允许范围内', async () => {
    const allowed = await loadAllowedCrossImports();
    const actual = await scanActualEdges();
    expect(actual.counts.productionFiles).toBeGreaterThanOrEqual(750);
    expect(actual.counts.crossFeatureEdges).toBeGreaterThan(0);

    const failures: string[] = [];
    for (const edge of actual.crossFeatureEdges) {
      if (!allowed[edge.from]?.includes(edge.to)) {
        failures.push(`${edge.from} → ${edge.to} (expected in whitelist)`);
      }
    }

    expect(failures).toEqual([]);
  }, 60_000);
});
