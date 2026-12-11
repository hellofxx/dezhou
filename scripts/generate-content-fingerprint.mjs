#!/usr/bin/env node
// 内容翻译新鲜度台账（建议 5：en 侧陈旧检测）。
//
// 背景：课程内容以数据层中文为唯一事实源，zh locale 是它的逐字镜像（由
// src/i18n/contentAlignment.test.ts 强制），en 是翻译。contentAlignment 对 en 只校验
// 「非空 + 不含汉字」，因此改了中文正文而忘了改英文时，门禁全绿而界面显示过期英文。
//
// 本脚本为 academy-course / theory-content 两个内容命名空间按「文件|容器.条目」粒度
// 记录 zh / en 子树指纹：
//   - --check：台账必须与当前 zh/en 完全一致，且不允许「zh 变而 en 未变」的陈旧条目；
//   - 默认（写入）：若存在陈旧条目则拒绝写入，必须先更新 en；确需保留旧英文时用
//     --ack-stale 显式登记 ack（写入台账，diff 可见、可评审）。
//
// 指纹为 sha256 前 8 位；台账按 id 排序写出，内容确定、可复现。

import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(process.cwd());
const NAMESPACES = ['academy-course', 'theory-content'];
const LEDGER_RELATIVE = 'src/i18n/contentTranslationFingerprint.json';
const MISSING = 'MISSING';

function listJson(dir) {
  return readdirSync(dir).filter((name) => name.endsWith('.json')).toSorted();
}

function hashSubtree(value) {
  if (value === undefined) return MISSING;
  return createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 8);
}

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

/**
 * 采集当前指纹：key = `<namespace>/<file>|<container>.<entry>`。
 * 以 zh 为源枚举条目，同时把 en 独有条目也纳入（zh 记为 MISSING），顺带覆盖双语对称。
 */
export function collectFingerprints(root = ROOT) {
  const fingerprints = new Map();
  for (const namespace of NAMESPACES) {
    const zhDir = join(root, 'src/i18n/locales/zh', namespace);
    const enDir = join(root, 'src/i18n/locales/en', namespace);
    for (const file of listJson(zhDir)) {
      const zh = readJson(join(zhDir, file));
      const en = readJson(join(enDir, file));
      const containers = new Set([...Object.keys(zh), ...Object.keys(en)]);
      for (const container of [...containers].toSorted()) {
        const zhValue = zh[container];
        const enValue = en[container];
        if (!zhValue || typeof zhValue !== 'object') continue;
        const entries = new Set([
          ...Object.keys(zhValue),
          ...(enValue && typeof enValue === 'object' ? Object.keys(enValue) : []),
        ]);
        for (const entry of [...entries].toSorted()) {
          const id = `${namespace}/${file}|${container}.${entry}`;
          fingerprints.set(id, {
            zh: hashSubtree(zhValue[entry]),
            en: hashSubtree(enValue && typeof enValue === 'object' ? enValue[entry] : undefined),
          });
        }
      }
    }
  }
  return fingerprints;
}

/**
 * 比对当前指纹与台账。
 * - stale：zh 已变而 en 未变 —— 英文陈旧，必须先更新 en（或显式 ack）。
 * - unsynced：zh / en 有变更但台账未同步 —— 重新生成本台账即可。
 * - missing / extra：条目新增未登记 / 台账残留。
 */
export function evaluateDrift(current, ledgerEntries) {
  const missing = [];
  const extra = [];
  const stale = [];
  const unsynced = [];
  for (const [id, now] of current) {
    const before = ledgerEntries[id];
    if (!before) {
      missing.push(id);
      continue;
    }
    const zhChanged = before.zh !== now.zh;
    const enChanged = before.en !== now.en;
    if (!zhChanged && !enChanged) continue;
    if (zhChanged && !enChanged) stale.push(id);
    else unsynced.push(id);
  }
  for (const id of Object.keys(ledgerEntries)) {
    if (!current.has(id)) extra.push(id);
  }
  return { missing, extra, stale, unsynced };
}

export function loadLedger(path) {
  const ledger = JSON.parse(readFileSync(path, 'utf8'));
  if (ledger.version !== 1) throw new Error(`不支持的台账 version: ${ledger.version}`);
  if (!ledger.entries || typeof ledger.entries !== 'object') throw new Error('台账缺少 entries');
  return ledger;
}

function report(label, items) {
  if (items.length === 0) return;
  console.error(`[content-fingerprint] ${label}（${items.length} 项）:`);
  for (const item of items.slice(0, 20)) console.error(`  - ${item}`);
  if (items.length > 20) console.error(`  … 其余 ${items.length - 20} 项省略`);
}

function main() {
  const args = new Set(process.argv.slice(2));
  const ledgerPath = join(ROOT, LEDGER_RELATIVE);
  const current = collectFingerprints(ROOT);
  if (!existsSync(ledgerPath)) {
    if (args.has('--check')) {
      console.error(`[content-fingerprint] 台账不存在：${LEDGER_RELATIVE}，请先运行 node scripts/generate-content-fingerprint.mjs`);
      process.exitCode = 1;
      return;
    }
    console.log('[content-fingerprint] 台账不存在，按当前 locale 引导生成');
  }
  const ledger = existsSync(ledgerPath) ? loadLedger(ledgerPath) : { version: 1, entries: {} };
  const drift = evaluateDrift(current, ledger.entries);
  const dirty = drift.missing.length + drift.extra.length + drift.stale.length + drift.unsynced.length;

  if (args.has('--check')) {
    if (dirty === 0) {
      console.log(`[content-fingerprint] 通过：${current.size} 条内容指纹与台账一致`);
      return;
    }
    report('新增条目未登记', drift.missing);
    report('台账残留条目', drift.extra);
    report('英文陈旧（zh 已变而 en 未变）', drift.stale);
    report('台账未同步（zh / en 已变）', drift.unsynced);
    process.exitCode = 1;
    return;
  }

  if (drift.stale.length > 0 && !args.has('--ack-stale')) {
    report('英文陈旧，拒绝写入台账（请先更新 en；确需保留旧英文时加 --ack-stale）', drift.stale);
    process.exitCode = 1;
    return;
  }

  const entries = {};
  for (const id of [...current.keys()].toSorted()) {
    const now = current.get(id);
    const before = ledger.entries[id];
    const isStale = before && before.zh !== now.zh && before.en === now.en;
    entries[id] = isStale ? { ...now, ack: true } : { ...now };
  }
  const description = '内容翻译新鲜度台账：academy-course / theory-content 按「文件|容器.条目」记录 zh / en 子树指纹（sha256 前 8 位）。'
    + 'zh 变而 en 未变即陈旧，必须先更新 en 或用 --ack-stale 显式登记；台账与当前 locale 不一致即失败。';
  // 每条一行，便于 diff 审阅，同时把体积压到最小（2851 条约 150KB）。
  const entryLines = Object.entries(entries).map(([id, value]) => `    ${JSON.stringify(id)}: ${JSON.stringify(value)}`);
  const output = `{\n  "version": 1,\n  "description": ${JSON.stringify(description)},\n  "entries": {\n${entryLines.join(',\n')}\n  }\n}\n`;
  writeFileSync(ledgerPath, output, 'utf8');
  console.log(`[content-fingerprint] 已写入 ${LEDGER_RELATIVE}（${current.size} 条）`);
}

if (process.argv[1] && process.argv[1].endsWith('generate-content-fingerprint.mjs')) {
  main();
}
