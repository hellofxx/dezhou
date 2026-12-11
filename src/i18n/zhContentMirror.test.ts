import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// i18n 测试文件 import 课程数据以派生 key↔原文映射（与 contentAlignment 同源，规则已登记为显式豁免）。
import { generateContentEntries } from '@/test-utils/contentKeyEntries';

/**
 * zh 内容镜像生成器（建议 1：内容与代码解耦）。
 *
 * 背景：课程内容以数据层中文为唯一事实源，zh locale 是它的逐字镜像。改一次正文要同步
 * 「数据 + zh JSON + en JSON」三处，其中 zh JSON 的值同步是纯机械劳动。本文件把 zh 镜像的
 * **值同步**变成一条命令：
 *   - `pnpm content:zh`（ZH_MIRROR_WRITE=1）：用数据原文覆盖 zh locale 中已落位的派生值；
 *   - 默认（check）：断言 zh locale 的派生值与数据完全一致，且生成器不会改动任何文件格式。
 *
 * 边界：只刷新**已落位**的派生值；新增条目（数据有而 zh 无）仍需一次性手工落位到对应文件，
 * 本文件会把它们列出来（contentAlignment 同样会红）。en 翻译不由本生成器产出。
 *
 * 渲染前提：数据派生 key 的 t() 调用全部带 defaultValue（src/guards/contentDefaultValue.guard.test.ts），
 * 因此 zh 镜像在运行时是冗余副本 —— 这也是后续可考虑让 zh 镜像退场的依据。
 */

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const ZH_DIR = path.join(ROOT, 'src', 'i18n', 'locales', 'zh');
const WRITE_MODE = process.env.ZH_MIRROR_WRITE === '1';

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

function walkJsonFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkJsonFiles(full, out);
    else if (entry.name.endsWith('.json')) out.push(full);
  }
  return out;
}

/** zh locale 文件的 key 命名空间前缀：academy-course/ → academy，theory-content/ → theory，其余取文件名。 */
function namespaceOf(relativePath: string): string {
  if (relativePath.startsWith('academy-course/')) return 'academy';
  if (relativePath.startsWith('theory-content/')) return 'theory';
  return path.basename(relativePath, '.json');
}

function collectLeafPaths(node: Json, segments: string[], out: string[][]): void {
  if (Array.isArray(node)) {
    node.forEach((child, index) => collectLeafPaths(child, [...segments, String(index)], out));
    return;
  }
  if (node && typeof node === 'object') {
    for (const [key, child] of Object.entries(node)) collectLeafPaths(child, [...segments, key], out);
    return;
  }
  out.push(segments);
}

function readLeaf(root: Json, segments: string[]): Json {
  let current: Json = root;
  for (const segment of segments) {
    const next = (current as Record<string, Json>)[segment];
    if (next === undefined) throw new Error(`zh locale 路径不存在: ${segments.join('.')}`);
    current = next;
  }
  return current;
}

function writeLeaf(root: Json, segments: string[], value: Json): void {
  const last = segments[segments.length - 1];
  if (last === undefined) return;
  let current: Json = root;
  for (let i = 0; i < segments.length - 1; i += 1) {
    const segment = segments[i];
    if (segment === undefined) return;
    const next = (current as Record<string, Json>)[segment];
    if (next === undefined) return;
    current = next;
  }
  (current as Record<string, Json>)[last] = value;
}

/** 按文件原有换行符序列化，避免写入时整文件重排（仓库 locale 为 CRLF）。 */
function serialize(parsed: Json, eol: string): string {
  return `${JSON.stringify(parsed, null, 2).replace(/\n/g, eol)}${eol}`;
}

describe('zh 内容镜像生成器', () => {
  it('派生值与数据一致；写入模式用数据原文覆盖已落位派生值', () => {
    const derived = generateContentEntries();
    const files = walkJsonFiles(ZH_DIR);
    const stale: string[] = [];
    const missing: string[] = [];
    const formatDrift: string[] = [];
    const placed = new Set<string>();
    let replaced = 0;
    let written = 0;

    for (const file of files) {
      const relative = path.relative(ZH_DIR, file).split(path.sep).join('/');
      const namespace = namespaceOf(relative);
      const original = readFileSync(file, 'utf8');
      const eol = original.includes('\r\n') ? '\r\n' : '\n';
      const parsed = JSON.parse(original) as Json;
      const leafPaths: string[][] = [];
      collectLeafPaths(parsed, [], leafPaths);

      let changed = false;
      let hasDerived = false;
      for (const segments of leafPaths) {
        const key = `${namespace}.${segments.join('.')}`;
        const expected = derived.get(key);
        if (expected === undefined) continue;
        hasDerived = true;
        placed.add(key);
        const actual = readLeaf(parsed, segments);
        if (actual === expected) continue;
        stale.push(`${relative} ${key}`);
        if (WRITE_MODE) {
          writeLeaf(parsed, segments, expected);
          changed = true;
          replaced += 1;
        }
      }

      if (WRITE_MODE && changed) {
        writeFileSync(file, serialize(parsed, eol), 'utf8');
        written += 1;
      } else if (hasDerived && original !== serialize(parsed, eol)) {
        // 只对生成器可能写入的文件（含派生 key）要求排版一致，避免无关文件被整体重排。
        formatDrift.push(relative);
      }
    }

    for (const key of derived.keys()) {
      if (!placed.has(key)) missing.push(key);
    }

    if (WRITE_MODE) {
      console.log(`[zh-mirror] 覆盖 ${replaced} 个派生值，写入 ${written} 个文件；未落位 ${missing.length} 条`);
      expect(true).toBe(true);
      return;
    }

    expect(stale, 'zh locale 派生值与数据不一致：运行 pnpm content:zh 同步').toEqual([]);
    expect(missing, '数据有内容但 zh locale 未落位：需把条目加入对应文件').toEqual([]);
    expect(
      formatDrift,
      '以下文件的 JSON 排版与 JSON.stringify(2) 不一致，生成器写入时会整体重排',
    ).toEqual([]);
  });
});
