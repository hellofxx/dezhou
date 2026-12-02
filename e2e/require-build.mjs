import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * `pnpm test:e2e` 前置校验：E2E 跑的是最新生产构建产物，不是旧 dist，也不是 dev server。
 *
 * 1. dist/index.html 与 dist/404.html 必须存在且字节一致；
 * 2. 生成产物不得早于最新构建输入，避免新 shell 搭配旧 JS/CSS 通过；
 * 3. public 资产逐文件比对内容，兼容 Vite 复制时保留源时间戳的行为；
 * 4. 构建输入覆盖源码、构建脚本、依赖锁与 TypeScript/组件配置。
 *
 * 测试文件（*.test.ts(x)）与 src/test-utils 不参与运行时构建，不纳入新鲜度比较。
 */
const BUILD_INPUTS = [
  'src',
  'index.html',
  'vite.config.ts',
  'scripts',
  'package.json',
  'pnpm-lock.yaml',
  'tsconfig*.json',
  'components.json',
  '.nvmrc',
];
const IGNORED = [/\.test\.(ts|tsx)$/, /[\\/]test-utils([\\/]|$)/];
// 构建插件会向 public/sw.js 注入预缓存清单，dist 副本必然与源文件不同。
const GENERATED_PUBLIC_ASSETS = new Set(['sw.js']);

function toPosix(filePath) {
  return filePath.split(path.sep).join('/');
}

function isIgnored(filePath) {
  return IGNORED.some((pattern) => pattern.test(filePath));
}

function resolveBuildInputs(root) {
  const rootEntries = readdirSync(root, { withFileTypes: true });
  return BUILD_INPUTS.flatMap((input) => {
    if (input !== 'tsconfig*.json') return [path.join(root, input)];
    return rootEntries
      .filter((entry) => entry.isFile() && /^tsconfig.*\.json$/.test(entry.name))
      .map((entry) => path.join(root, entry.name));
  });
}

/** 返回目录 / 文件中最新的 mtime（跳过测试与测试工具）。 */
function newestInput(target) {
  if (!existsSync(target) || isIgnored(target)) return null;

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

function walkFiles(dirPath) {
  const files = [];
  for (const entry of readdirSync(dirPath, { withFileTypes: true })) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkFiles(fullPath).map((file) => `${entry.name}/${file}`));
    } else if (entry.isFile()) {
      files.push(toPosix(path.relative(dirPath, fullPath)));
    }
  }
  return files.toSorted();
}

function formatTime(mtimeMs) {
  return new Date(mtimeMs).toISOString();
}

/** 纯校验函数：失败时抛出可定位到具体输入 / dist 文件的错误。 */
export function validateBuild(rootDir) {
  const root = path.resolve(rootDir);
  const dist = path.join(root, 'dist');
  const indexPath = path.join(dist, 'index.html');
  const fallbackPath = path.join(dist, '404.html');

  if (!existsSync(indexPath) || !existsSync(fallbackPath)) {
    throw new Error(
      '未找到 dist/index.html 或 dist/404.html：E2E 门禁只跑完整生产构建。\n' +
        '  修复：pnpm build（或直接运行 pnpm verify:release）',
    );
  }
  if (!readFileSync(indexPath).equals(readFileSync(fallbackPath))) {
    throw new Error('dist/404.html 与 index.html 不一致：请重新运行 pnpm build。');
  }

  const publicDir = path.join(root, 'public');
  const publicFiles = new Set(existsSync(publicDir) ? walkFiles(publicDir) : []);
  for (const file of publicFiles) {
    if (GENERATED_PUBLIC_ASSETS.has(file)) continue;
    const source = path.join(publicDir, file);
    const copied = path.join(dist, file);
    if (!existsSync(copied)) {
      throw new Error(`public 资产未进入 dist：${file}。请重新运行 pnpm build。`);
    }
    if (!readFileSync(source).equals(readFileSync(copied))) {
      throw new Error(`dist 公共资产与 public 源不一致：dist/${file}。请重新运行 pnpm build。`);
    }
  }

  let oldestDist = null;
  for (const file of walkFiles(dist)) {
    if (publicFiles.has(file) && !GENERATED_PUBLIC_ASSETS.has(file)) continue;
    const fullPath = path.join(dist, file);
    const candidate = { mtimeMs: statSync(fullPath).mtimeMs, file: path.join('dist', file) };
    if (!oldestDist || candidate.mtimeMs < oldestDist.mtimeMs) oldestDist = candidate;
  }
  if (!oldestDist) throw new Error('dist 下未找到任何制品');

  let newest = null;
  for (const input of resolveBuildInputs(root)) {
    const candidate = newestInput(input);
    if (candidate && (!newest || candidate.mtimeMs > newest.mtimeMs)) newest = candidate;
  }
  if (!newest) throw new Error('未找到任何构建输入，无法校验 dist 新鲜度');

  if (oldestDist.mtimeMs < newest.mtimeMs) {
    throw new Error(
      'dist 制品早于构建输入，拒绝用旧构建验收：\n' +
        `  最早 dist 制品：${toPosix(oldestDist.file)} @ ${formatTime(oldestDist.mtimeMs)}\n` +
        `  最新输入：${toPosix(path.relative(root, newest.file))} @ ${formatTime(newest.mtimeMs)}\n` +
        '  修复：pnpm build 后重跑（或直接运行 pnpm verify:release）',
    );
  }

  return {
    oldestDist: toPosix(oldestDist.file),
    newestInput: toPosix(path.relative(root, newest.file)),
  };
}

function main() {
  try {
    const result = validateBuild(process.cwd());
    console.log(`[test:e2e] 构建新鲜度通过：最早 dist 制品为 ${result.oldestDist}`);
  } catch (error) {
    console.error(`[test:e2e] ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main();
}
