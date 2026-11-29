import { describe, expect, it } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildGraph, isTestPath, normalizePath, stripComments } from '@/test-utils/admissionGraph';

const SRC_DIR = fileURLToPath(new URL('../', import.meta.url));
const ROOT = path.resolve(SRC_DIR, '..');
const DB_ADAPTER = 'src/shared/stores/handHistoryDatabase.ts';
const DB_CONSUMERS = [
  'src/features/hand-history/store.ts',
  'src/features/progress/utils/handHistoryBackup.ts',
];
const STRATEGY_COMPARE = 'src/features/gto-simulator/utils/strategyCompare.ts';

function walk(dir: string, collected: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, collected);
    else if (/\.tsx?$/.test(entry.name) && !entry.name.endsWith('.d.ts')) collected.push(full);
  }
  return collected;
}

const allFiles = walk(SRC_DIR).map((file) => normalizePath(path.relative(ROOT, file)));
const productionFiles = allFiles.filter((file) => !isTestPath(file));
const graph = buildGraph(allFiles, (file) => fs.readFileSync(path.join(ROOT, file), 'utf8'));
const sourceOf = (file: string) => stripComments(fs.readFileSync(path.join(ROOT, file), 'utf8'));

describe('平台依赖契约', () => {
  it('扫描面自检：覆盖 shared、策略比较与两个数据库消费者', () => {
    expect(productionFiles.length).toBeGreaterThan(300);
    expect(productionFiles).toContain(DB_ADAPTER);
    expect(productionFiles).toContain(STRATEGY_COMPARE);
    for (const file of DB_CONSUMERS) expect(productionFiles).toContain(file);
    expect(productionFiles.some((file) => file.startsWith('src/shared/'))).toBe(true);
  });

  it('shared 生产代码不经 import 图依赖 i18n 平台模块', () => {
    const violations = productionFiles
      .filter((file) => file.startsWith('src/shared/'))
      .flatMap((file) =>
        (graph.edges.get(file) ?? [])
          .filter((target) => target.startsWith('src/i18n/'))
          .map((target) => `${file} → ${target}`),
      );
    expect(violations).toEqual([]);
  });

  it('strategyCompare 不导入 i18n config，翻译函数由调用方注入', () => {
    expect(graph.edges.get(STRATEGY_COMPARE) ?? []).not.toContain('src/i18n/config.ts');
    expect(sourceOf(STRATEGY_COMPARE)).toMatch(/t:\s*TranslateFn\s*\n\s*\):\s*CompareResult/);
    expect(sourceOf(STRATEGY_COMPARE)).not.toMatch(/t:\s*TranslateFn\s*=/);
  });

  it('hand-history-db 字面量与 open 只出现在 shared adapter', () => {
    const literalFiles = productionFiles.filter((file) =>
      sourceOf(file).includes('hand-history-db'),
    );
    const openFiles = productionFiles.filter((file) => {
      const source = sourceOf(file);
      return /indexedDB\s*(?:\?\.open|\.open)\s*\(/.test(source)
        && /hand-history-db|HAND_HISTORY_DB/.test(source);
    });
    expect(literalFiles).toEqual([DB_ADAPTER]);
    expect(openFiles).toEqual([DB_ADAPTER]);
  });

  it('store 与备份只消费 adapter，不复制 open 或事务实现', () => {
    for (const file of DB_CONSUMERS) {
      expect(graph.edges.get(file), file).toContain(DB_ADAPTER);
      expect(sourceOf(file), file).not.toMatch(/indexedDB\s*(?:\?\.open|\.open)\s*\(|\.transaction\s*\(/);
    }
  });

  it('生产代码不存在 STORAGE_KEYS 兼容入口', () => {
    const violations = productionFiles.filter((file) =>
      /\bSTORAGE_KEYS\b/.test(sourceOf(file)),
    );
    expect(violations).toEqual([]);
  });
});
