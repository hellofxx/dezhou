import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { validateBuildFingerprint } from '../scripts/build-fingerprint.mjs';

/**
 * `pnpm test:e2e` 前置校验：index/404 一致，且构建输入与全部 dist 制品的内容指纹
 * 均与本次 Vite 构建写入的 `.build-fingerprint` 一致。public 文件保留旧 mtime 不再误报。
 */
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

  return validateBuildFingerprint(root, dist);
}

function main() {
  try {
    const result = validateBuild(process.cwd());
    console.log(`[test:e2e] 构建指纹通过：inputs=${result.inputs.slice(0, 8)} outputs=${result.outputs.slice(0, 8)}`);
  } catch (error) {
    console.error(`[test:e2e] ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main();
}
