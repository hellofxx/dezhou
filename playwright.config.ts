import { defineConfig, devices } from '@playwright/test';

/**
 * E2E 门禁配置（生产构建 + Chromium / Firefox / WebKit）。
 *
 * 事实源边界：
 * - 用例规范 / 分层 / CI 位置见 `docs/TDD.md` §18（L4 分层与执行矩阵）
 * - 用例文件放在仓库根 e2e 目录，后缀 `.test.ts`（Vitest 双项目只收集 src，两者不交叉）
 * - 服务命令以本文件 `webServer.command` 为准，必须指向 `vite preview`（真实 dist 产物）
 *
 * 失败即证据：`retries: 0` + `forbidOnly: true`，`trace` / `screenshot` 只在失败时保留，
 * 禁止用重试把偶发失败刷成绿色。
 */
const HOST = '127.0.0.1';
const PORT = 4173;
const BASE_URL = `http://${HOST}:${PORT}`;

/**
 * 本地兜底通道（CI 不设置）：网络无法下载 Playwright 自带 Chromium 时，
 * 可用 PLAYWRIGHT_LOCAL_CHANNEL=chrome 借用系统已安装的 Chrome 做一次本地验证。
 * 门禁事实源仍是默认的 bundled Chromium —— CI 永远走默认分支。
 */
const localChannel = process.env.PLAYWRIGHT_LOCAL_CHANNEL;

export default defineConfig({
  testDir: './e2e',
  // 只收集 e2e 目录下的 Playwright 用例；夹具（fixtures/）不参与收集
  testMatch: '**/*.test.ts',
  timeout: 90_000,
  expect: { timeout: 10_000 },
  // 本地允许聚焦调试用例会静默缩小门禁覆盖面，因此永远禁止；同时一律不重试
  forbidOnly: true,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
    // 应用默认语言为 zh（i18n config lng: 'zh'），断言依赖真实中文文案
    locale: 'zh-CN',
  },
  projects: selectProjects(localChannel),
  webServer: {
    // base 为 '/dezhou/'（vite.config.ts），测试路径一律带 /dezhou/ 前缀
    command: `pnpm exec vite preview --host ${HOST} --port ${PORT} --strictPort`,
    url: `${BASE_URL}/dezhou/`,
    // 禁止复用已有预览服务：进程可能仍在内存中服务旧构建，导致验收对象与 dist 不一致
    reuseExistingServer: false,
    timeout: 120_000,
  },
});

/** 本地系统 Chrome 兜底不要求额外安装 Firefox / WebKit；CI 未设置通道时保留完整矩阵。 */
export function selectProjects(channel: string | undefined) {
  const chromiumProjects = [
    {
      name: 'chromium',
      // 移动视口与跨浏览器闭环各自独占文件；离线 / 升级仍只跑 Chromium。
      testIgnore: ['**/mobile.test.ts', '**/cross-browser.test.ts'],
      use: {
        ...devices['Desktop Chrome'],
        ...(channel ? { channel } : {}),
      },
    },
    {
      // 移动视口门禁：仅收集 mobile.test.ts（Pixel 7 等价视口 + 触摸）
      name: 'mobile-chromium',
      testMatch: '**/mobile.test.ts',
      use: {
        ...devices['Pixel 7'],
        ...(channel ? { channel } : {}),
      },
    },
  ];
  const crossBrowserProjects = [
    {
      // 关键学习闭环跨 Gecko 内核；不扩散到离线 / 升级等 Chromium-only 用例。
      name: 'firefox',
      testMatch: '**/cross-browser.test.ts',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      // 关键学习闭环跨 WebKit 内核；Pages 404 深链同样使用真实静态制品。
      name: 'webkit',
      testMatch: '**/cross-browser.test.ts',
      use: { ...devices['Desktop Safari'] },
    },
  ];
  return [...chromiumProjects, ...(channel ? [] : crossBrowserProjects)];
}
