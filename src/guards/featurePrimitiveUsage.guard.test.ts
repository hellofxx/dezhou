/**
 * feature 层裸控件棘轮守卫（只降不升）。
 *
 * 依据：DESIGN.md §5.5 按钮（v1.1 全面修订）与根 AGENTS.md「shared 组件必须 dogfood」。
 * `sharedPrimitiveUsage.guard.test.ts` 只扫 `src/shared/components/**`，feature 层完全没有
 * 约束——课程区（strategy-academy 81 / theory-academy 30）与其他 feature 合计 221 处
 * `<button>/<input>/<textarea>/<select>` 直接写在组件里，绕过 ui/Button 等基础件，
 * 焦点环、变体与触摸目标各自漂移。
 *
 * 本守卫**只止血，不改存量**：冻结 2026-12-11 实测的逐文件计数，阻止新增。
 * 真正的替换工程（逐个改用 ui 基础件）单独规划，届时按修复进度同步下调本基线。
 * 2026-12-15 起扫描面扩展到 `src/layouts/**`（布局壳完成 ui/Button 迁移，裸控件清零）。
 *
 * 棘轮语义（对齐 fontSizeFloor / duplicateLiteralRatchet）：
 * - 任一文件实际计数 > baseline → 回潮，失败
 * - baseline 未登记的新文件出现裸控件 → 失败
 * - 实际计数 < baseline / 条目清零 / 文件消失 → 失败，须同步下调或删除条目（双向校验）
 *
 * 注意：与 sharedPrimitiveUsage 的 allowlist 语义不同——baseline 条目**不代表**这些
 * 控件合理，只代表「已存在、不许再增加」。
 */
import { describe, expect, it } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC_DIR = fileURLToPath(new URL('../', import.meta.url));
const FEATURES_DIR = path.join(SRC_DIR, 'features');
const LAYOUTS_DIR = path.join(SRC_DIR, 'layouts');

/** 逐文件裸控件出现次数基线（2026-12-11 实测 inventory；只降不升，低于实测须同步下调） */
const BASELINE: Readonly<Record<string, number>> = {};

const RAW_CONTROL = /<(button|input|textarea|select)\b/g;

/** 扫描面下限（路径失效 / 目录被清空时先失败，禁止空洞通过；实测 240） */
const MIN_SCANNED_FILES = 200;

function toPosix(filePath: string): string {
  return filePath.split(path.sep).join('/');
}

function walk(dirPath: string, collected: string[] = []): string[] {
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      walk(full, collected);
    } else if (/\.tsx$/.test(entry.name) && !/\.test\.tsx$/.test(entry.name)) {
      collected.push(full);
    }
  }
  return collected;
}

function repoRelative(filePath: string): string {
  return toPosix(path.relative(path.resolve(SRC_DIR, '..'), filePath));
}

describe('feature / layout 层裸控件棘轮（只降不升）', () => {
  const files = [...walk(FEATURES_DIR), ...walk(LAYOUTS_DIR)];
  const actual = new Map<string, number>();
  for (const full of files) {
    const content = fs.readFileSync(full, 'utf8');
    const count = (content.match(RAW_CONTROL) ?? []).length;
    if (count > 0) actual.set(repoRelative(full), count);
  }

  it('扫描面自检：覆盖全部 feature 组件源文件且裸控件已清零', () => {
    expect(files.length, 'feature 扫描面过小，疑似路径失效').toBeGreaterThanOrEqual(MIN_SCANNED_FILES);
    const names = files.map((full) => toPosix(full));
    expect(names.some((full) => full.endsWith('SectionNav.tsx'))).toBe(true);
    expect(names.some((full) => full.endsWith('TheoryChapterBody.tsx'))).toBe(true);
    expect(names.some((full) => full.endsWith('layouts/BlankLayout.tsx'))).toBe(true);
    expect(names.some((full) => full.endsWith('layouts/HeaderQuickActions.tsx'))).toBe(true);
    expect([...actual.keys()], 'feature/layout 层裸控件应全部改用 shared/ui 基础件').toEqual([]);
  });

  it('基线卫生：登记条目必须指向真实存在且仍有裸控件的文件', () => {
    const stale = Object.keys(BASELINE).filter((file) => !actual.has(file));
    expect(stale, '以下 baseline 条目已无裸控件或文件消失，须从 BASELINE 删除').toEqual([]);
  });

  it('不得新增：未登记的文件出现裸控件即失败', () => {
    const unregistered = [...actual.keys()].filter((file) => !(file in BASELINE));
    expect(
      unregistered,
      [
        '新文件不得手写 <button>/<input>/<textarea>/<select>，请改用 ui/Button、ui/Input、ui/Textarea、ui/Select。',
        ...unregistered,
      ].join('\n')
    ).toEqual([]);
  });

  it('不得回潮：任一文件实际计数超过 baseline 即失败', () => {
    const regressions = [...actual.entries()]
      .filter(([file, count]) => count > (BASELINE[file] ?? 0))
      .map(([file, count]) => `${file}：实际 ${count} > 基线 ${BASELINE[file] ?? 0}`);
    expect(regressions, '裸控件回潮，feature 层存量只允许减少').toEqual([]);
  });

  it('双向校验：实际计数低于 baseline 时须同步下调', () => {
    const lowered = [...actual.entries()]
      .filter(([file]) => file in BASELINE)
      .filter(([file, count]) => count < (BASELINE[file] ?? 0))
      .map(([file, count]) => `${file}：实际 ${count} < 基线 ${BASELINE[file] ?? 0}，须下调 BASELINE`);
    expect(lowered, '存量已减少，请同步下调 BASELINE 以免棘轮失效').toEqual([]);
  });
});
