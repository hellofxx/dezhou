import { expect, test, type Page } from '@playwright/test';
import { guardBrowserErrors } from './fixtures/browserErrors';
import { APP_ROOT, skipOnboarding } from './fixtures/app';

test.use({ viewport: { width: 1440, height: 900 } });

/**
 * 当前文档已加载的 `/assets/*.js`（Resource Timing）。
 *
 * 用 Resource Timing 而非 `response` 事件：Service Worker 预缓存与 HTTP 缓存命中的 chunk
 * 不产生网络响应，只看响应会漏掉它们，结果随机器快慢与 SW 安装进度漂移。
 */
function loadedAssetUrls(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    performance
      .getEntriesByType('resource')
      .map((entry) => entry.name)
      .filter((name) => name.includes('/assets/') && name.endsWith('.js')),
  );
}

async function loadedPayloadSources(page: Page, urls: readonly string[]): Promise<string> {
  const sources = await Promise.all(
    [...new Set(urls)]
      .filter((url) => !url.includes('contentLoaders.generated') && !url.includes('/loaders-'))
      .map(async (url) => (await page.request.get(url)).text()),
  );
  return sources.join('\n');
}

/**
 * 课时正文与题库在页面挂载之后才延后加载（`networkidle` 之后仍会取 chunk），
 * 先等目标 Level 的 payload chunk 落位，再对整份已加载集合做正反断言。
 */
async function waitForLevelPayload(page: Page, marker: string): Promise<void> {
  await expect
    .poll(
      async () => {
        const urls = (await loadedAssetUrls(page)).filter((url) => /level\d/i.test(url));
        return (await loadedPayloadSources(page, urls)).includes(marker);
      },
      { timeout: 20_000 },
    )
    .toBe(true);
}

test('策略 L1 只加载当前 Level 正文与题库', async ({ page }) => {
  const guard = guardBrowserErrors(page);
  await skipOnboarding(page);

  await page.goto(`${APP_ROOT}academy/basics`);
  await expect(page).toHaveURL(/\/dezhou\/academy\/basics$/);
  await expect(page.getByRole('heading', { level: 2, name: '德州扑克基础入门' })).toBeVisible();
  await page.getByRole('button', { name: '核心术语词汇表', exact: true }).click();
  await page.getByRole('button', { name: '完成入门', exact: true }).click();
  await expect(page.getByText('基础入门完成！', { exact: true })).toBeVisible();

  await expect(page).toHaveURL(/\/dezhou\/lesson\/l1-basics$/);
  await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible();
  await waitForLevelPayload(page, 'STANDARD_LEVEL_1_LESSONS');

  const sources = await loadedPayloadSources(page, await loadedAssetUrls(page));
  expect(sources).toContain('STANDARD_LEVEL_1_LESSONS');
  expect(sources).toContain('LEVEL_1_QUIZ_BANK');
  expect(sources).not.toMatch(/STANDARD_LEVEL_(?!1_)\d+[AB]?_LESSONS/);
  expect(sources).not.toMatch(/LEVEL_(?!1_)\d+_QUIZ_BANK/);
  guard.assertClean();
});

test('理论 T1 只加载当前 Level 章节与题库', async ({ page }) => {
  const guard = guardBrowserErrors(page);
  await skipOnboarding(page);

  await page.goto(`${APP_ROOT}theory/chapter/t1-combinatorics`);
  await expect(page).toHaveURL(/\/dezhou\/theory\/chapter\/t1-combinatorics$/);
  await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible();
  await waitForLevelPayload(page, 'STANDARD_LEVEL_1_CHAPTERS');

  const sources = await loadedPayloadSources(page, await loadedAssetUrls(page));
  expect(sources).toContain('STANDARD_LEVEL_1_CHAPTERS');
  expect(sources).not.toContain('STANDARD_LEVEL_2_CHAPTERS');
  guard.assertClean();
});
