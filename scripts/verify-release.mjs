import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

/**
 * 本地 / CI / 部署唯一发布门禁入口。
 *
 * 顺序不可并行：build 必须先于制品校验与体积检查，test:e2e 只验收本次 dist。
 * Windows 通过 cmd 执行 pnpm.cmd；POSIX 直接执行 pnpm，避免依赖 shell 特有的 && 语法。
 */
export const RELEASE_STEPS = [
  'verify',
  'typecheck:e2e',
  'lint:e2e',
  'build',
  'release:check',
  'size:check',
  'test:e2e',
];

function main() {
  const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm';

  for (const step of RELEASE_STEPS) {
    console.log(`[verify:release] ${step}`);
    const result = spawnSync(pnpm, [step], {
      cwd: process.cwd(),
      env: process.env,
      stdio: 'inherit',
      shell: process.platform === 'win32',
    });

    if (result.error) {
      console.error(`[verify:release] 无法执行 ${step}: ${result.error.message}`);
      process.exit(1);
    }
    if (result.status !== 0) {
      process.exit(result.status ?? 1);
    }
  }

  console.log('[verify:release] 发布门禁通过');
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main();
}
