#!/usr/bin/env node
// zh 内容镜像写入入口（建议 1）。
//
// 跨平台设置 ZH_MIRROR_WRITE=1 并跑 src/i18n/zhContentMirror.test.ts 的写入模式：
// 用数据层中文原文覆盖 zh locale 中已落位的派生值。直接写 `ZH_MIRROR_WRITE=1 vitest ...`
// 只在 POSIX shell 可用，仓库约定 Windows + PowerShell，故用本包装脚本统一入口。
//
// 用法：pnpm content:zh

import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const VITEST_ENTRY = path.join(ROOT, 'node_modules', 'vitest', 'vitest.mjs');

const child = spawn(
  process.execPath,
  [VITEST_ENTRY, 'run', 'src/i18n/zhContentMirror.test.ts'],
  {
    cwd: ROOT,
    stdio: 'inherit',
    env: { ...process.env, ZH_MIRROR_WRITE: '1' },
  },
);

child.on('exit', (code) => {
  process.exitCode = code ?? 1;
});
