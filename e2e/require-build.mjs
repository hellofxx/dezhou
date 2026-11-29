import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

/**
 * `pnpm test:e2e` 前置校验：E2E 跑的是最新生产构建产物，不是旧 dist，也不是 dev server。
 *
 * 1. dist/index.html 与 dist/404.html 必须存在且字节一致；
 * 2. dist 不得早于任何构建输入（src / public / index.html / vite.config.ts / scripts / package.json）。
 *    旧 dist 会让浏览器验收与本地修复错位，把「没重建」误诊成「应用坏了」。
 *
 * 测试文件（*.test.ts(x)）与 src/test-utils 不参与运行时构建，不纳入新鲜度比较。
 */
const ROOT = process.cwd();
const DIST_INDEX = path.join(ROOT, 'dist', 'index.html');
const DIST_FALLBACK = path.join(ROOT, 'dist', '404.html');
const BUILD_INPUTS = ['src', 'public', 'index.html', 'vite.config.ts', 'scripts', 'package.json'];
const IGNORED = [/\.test\.(ts|tsx)$/, /[\\/]test-utils([\\/]|$)/];

function isIgnored(filePath) {
  return IGNORED.some((pattern) => pattern.test(filePath));
}

/** 返回目录 / 文件中最新的 mtime（跳过测试与测试工具） */
function newestInput(target) {
  if (!existsSync(target)) return null;

  const stats = statSync(target);
  if (!stats.isDirectory()) {
    return { mtimeMs: stats.mtimeMs, file: target };
  }

  let newest = null;
  for (const entry of readdirSync(target, { withFileTypes: true })) {
    const child = path.join(target, entry.name);
    if (isIgnored(child)) continue;

    const candidate = entry.isDirectory() ? newestInput(child) : { mtimeMs: statSync(child).mtimeMs, file: child };
    if (candidate && (!newest || candidate.mtimeMs > newest.mtimeMs)) {
      newest = candidate;
    }
  }
  return newest;
}

function formatTime(mtimeMs) {
  return new Date(mtimeMs).toISOString();
}

if (!existsSync(DIST_INDEX) || !existsSync(DIST_FALLBACK)) {
  console.error(
    '[test:e2e] 未找到 dist/index.html 或 dist/404.html：E2E 门禁只跑完整生产构建。\n' +
      '  修复：pnpm build（或直接运行 pnpm verify:release）',
  );
  process.exit(1);
}

const distMtime = Math.min(statSync(DIST_INDEX).mtimeMs, statSync(DIST_FALLBACK).mtimeMs);
if (!readFileSync(DIST_INDEX).equals(readFileSync(DIST_FALLBACK))) {
  console.error('[test:e2e] dist/404.html 与 index.html 不一致：请重新运行 pnpm build。');
  process.exit(1);
}

let newest = null;
for (const input of BUILD_INPUTS) {
  const candidate = newestInput(path.join(ROOT, input));
  if (candidate && (!newest || candidate.mtimeMs > newest.mtimeMs)) {
    newest = candidate;
  }
}

if (newest && newest.mtimeMs > distMtime) {
  console.error(
    '[test:e2e] dist 早于构建输入，拒绝用旧构建验收：\n' +
      `  最新输入：${path.relative(ROOT, newest.file)} @ ${formatTime(newest.mtimeMs)}\n` +
      `  dist shell @ ${formatTime(distMtime)}\n` +
      '  修复：pnpm build 后重跑（或直接运行 pnpm verify:release）',
  );
  process.exit(1);
}