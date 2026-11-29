import { expect, test, type Page } from '@playwright/test';
import { guardBrowserErrors } from './fixtures/browserErrors';
import { APP_ROOT, skipOnboarding } from './fixtures/app';

test.use({ viewport: { width: 1440, height: 900 } });

function collectAssetResponses(page: Page): string[] {
  const urls: string[] = [];
  page.on('response', (response) => {
    const url = response.url();
    if (response.request().resourceType() === 'script' && url.includes('/assets/')) {
      urls.push(url);
    }
  });
  return urls;
}

async function loadedPayloadSources(page: Page, urls: readonly string[]): Promise<string> {
  const sources = await Promise.all(
    [...new Set(urls)]
      .filter((url) => !url.includes('contentLoaders.generated') && !url.includes('/loaders-'))
      .map(async (url) => (await page.request.get(url)).text()),
  );
  return sources.join('\n');
}

test('策略 L1 只加载当前 Level 正文与题库', async ({ page }) => {
  const guard = guardBrowserErrors(page);
  await skipOnboarding(page);
  const urls = collectAssetResponses(page);

  await page.goto(`${APP_ROOT}lesson/l1-basics`);
  await expect(page).toHaveURL(/\/dezhou\/lesson\/l1-basics$/);
  await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible();
  await page.waitForLoadState('networkidle');

  expect(urls.some((url) => /\/basics-[^/]+\.js$/.test(url))).toBe(true);
  expect(urls.some((url) => url.includes('standardLevel2'))).toBe(false);
  guard.assertClean();
});

test('理论 T1 只加载当前 Level 章节与题库', async ({ page }) => {
  const guard = guardBrowserErrors(page);
  await skipOnboarding(page);
  const urls = collectAssetResponses(page);

  await page.goto(`${APP_ROOT}theory/chapter/t1-combinatorics`);
  await expect(page).toHaveURL(/\/dezhou\/theory\/chapter\/t1-combinatorics$/);
  await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible();
  await page.waitForLoadState('networkidle');

  const sources = await loadedPayloadSources(page, urls);
  expect(sources).toContain('STANDARD_LEVEL_1_CHAPTERS');
  expect(sources).not.toContain('STANDARD_LEVEL_2_CHAPTERS');
  guard.assertClean();
});
