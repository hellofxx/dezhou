import { beforeAll, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * 内容翻译新鲜度守卫（建议 5：en 侧陈旧检测）。
 *
 * 背景：课程内容以数据层中文为唯一事实源，zh locale 是逐字镜像（contentAlignment 强制），
 * en 是翻译。contentAlignment 对 en 只校验「非空 + 不含汉字」，因此改了中文正文而忘了改
 * 英文时门禁全绿、界面显示过期英文。
 *
 * 本守卫消费 scripts/generate-content-fingerprint.mjs 的纯函数：
 * - 台账 src/i18n/contentTranslationFingerprint.json 必须与当前 zh / en 完全一致；
 * - 「zh 变而 en 未变」判定为陈旧（stale），生成脚本会拒绝写入台账，必须先更新 en；
 * - 合成用例自检判定逻辑，真实仓库断言无漂移并校验扫描面下限。
 */

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const LEDGER_PATH = path.join(ROOT, 'src', 'i18n', 'contentTranslationFingerprint.json');

/** 扫描面下限：内容命名空间条目数，防止路径失效导致空跑通过。 */
const MIN_ENTRIES = 2500;

type Fingerprint = { zh: string; en: string };
type Drift = { missing: string[]; extra: string[]; stale: string[]; unsynced: string[] };

type FingerprintModule = {
  collectFingerprints: (root?: string) => Map<string, Fingerprint>;
  evaluateDrift: (current: Map<string, Fingerprint>, ledgerEntries: Record<string, Fingerprint>) => Drift;
};

let fingerprint: FingerprintModule;

beforeAll(async () => {
  fingerprint = await import(
    new URL('../../scripts/generate-content-fingerprint.mjs', import.meta.url).href
  ) as FingerprintModule;
});

function createCurrent(): Map<string, Fingerprint> {
  return new Map<string, Fingerprint>([
    ['academy-course/level3.json|lessonContent.l3-cbet', { zh: 'aaaa1111', en: 'bbbb2222' }],
    ['theory-content/t5.json|chapterContent.t5-gto-concept', { zh: 'cccc3333', en: 'dddd4444' }],
  ]);
}

function createLedger(): Record<string, Fingerprint> {
  return {
    'academy-course/level3.json|lessonContent.l3-cbet': { zh: 'aaaa1111', en: 'bbbb2222' },
    'theory-content/t5.json|chapterContent.t5-gto-concept': { zh: 'cccc3333', en: 'dddd4444' },
  };
}

describe('翻译新鲜度判定（合成用例自检）', () => {
  it('台账与当前一致时无漂移', () => {
    expect(fingerprint.evaluateDrift(createCurrent(), createLedger())).toEqual({
      missing: [], extra: [], stale: [], unsynced: [],
    });
  });

  it('zh 已变而 en 未变判定为陈旧', () => {
    const current = createCurrent();
    current.set('academy-course/level3.json|lessonContent.l3-cbet', { zh: 'eeee5555', en: 'bbbb2222' });

    const drift = fingerprint.evaluateDrift(current, createLedger());
    expect(drift.stale).toEqual(['academy-course/level3.json|lessonContent.l3-cbet']);
    expect(drift.unsynced).toEqual([]);
  });

  it('zh 与 en 同时变更只判为台账未同步，不判陈旧', () => {
    const current = createCurrent();
    current.set('theory-content/t5.json|chapterContent.t5-gto-concept', { zh: 'ffff6666', en: '7777aaaa' });

    const drift = fingerprint.evaluateDrift(current, createLedger());
    expect(drift.stale).toEqual([]);
    expect(drift.unsynced).toEqual(['theory-content/t5.json|chapterContent.t5-gto-concept']);
  });

  it('新增条目未登记与台账残留分别报告', () => {
    const current = createCurrent();
    current.set('academy-course/level4.json|lessonContent.l4-3bet', { zh: '1111bbbb', en: '2222cccc' });
    const ledger = createLedger();
    ledger['academy-course/level9.json|lessonContent.l9-legacy'] = { zh: '9999eeee', en: '9999ffff' };

    const drift = fingerprint.evaluateDrift(current, ledger);
    expect(drift.missing).toEqual(['academy-course/level4.json|lessonContent.l4-3bet']);
    expect(drift.extra).toEqual(['academy-course/level9.json|lessonContent.l9-legacy']);
  });
});

describe('真实仓库翻译新鲜度', () => {
  it('扫描面自检：条目数达到下限，且覆盖 academy-course 与 theory-content', () => {
    const current = fingerprint.collectFingerprints(ROOT);
    expect(current.size).toBeGreaterThanOrEqual(MIN_ENTRIES);
    expect([...current.keys()].some((id) => id.startsWith('academy-course/'))).toBe(true);
    expect([...current.keys()].some((id) => id.startsWith('theory-content/'))).toBe(true);
  });

  it('台账与当前 zh / en 完全一致，无陈旧条目', () => {
    const ledger = JSON.parse(readFileSync(LEDGER_PATH, 'utf8')) as {
      version: number;
      entries: Record<string, Fingerprint>;
    };
    expect(ledger.version).toBe(1);

    const drift = fingerprint.evaluateDrift(fingerprint.collectFingerprints(ROOT), ledger.entries);
    expect(drift, '台账与当前 locale 不一致：运行 node scripts/generate-content-fingerprint.mjs 同步').toEqual({
      missing: [], extra: [], stale: [], unsynced: [],
    });
  });
});
