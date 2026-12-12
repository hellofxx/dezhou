import { expect, test, type Page, type APIRequestContext } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { guardBrowserErrors } from './fixtures/browserErrors';
import {
  APP_ROOT,
  BACK_TO_COURSE_HUB,
  HOME_URL,
  ONBOARDING_URL,
  expectPageHeading,
} from './fixtures/app';
import {
  goToProgressPage,
  progressSessionCount,
  runRangeQuizSession,
} from './fixtures/rangeTraining';
import { startStaticSite, type StaticSite } from './fixtures/staticSite';

/**
 * Firefox / WebKit 的关键学习闭环。
 *
 * 三条用例均走真实 UI，不直写 localStorage / IndexedDB；Pages 用例由静态服务器
 * 对缺失导航路径返回真实 HTTP 404 + 404.html，而不是用 vite preview 的 200 回退代替。
 * offline / upgrade 仍由 Chromium project 独占。
 */
test.use({ viewport: { width: 1440, height: 900 } });

const DIST_DIR = path.join(process.cwd(), 'dist');
let site: StaticSite;

test.beforeAll(async () => {
  site = await startStaticSite(DIST_DIR, { pagesFallback: true });
});

test.afterAll(async () => {
  await site?.close();
});

async function skipOnboardingAt(page: Page): Promise<void> {
  await page.goto(`${site.origin}${APP_ROOT}`);
  await expect(page).toHaveURL(ONBOARDING_URL);
  await page.getByRole('button', { name: '跳过引导' }).click();
  await expect(page).toHaveURL(HOME_URL);
}

async function switchToEnglish(page: Page): Promise<void> {
  await page.getByRole('button', { name: '设置', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: '设置' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('group', { name: '语言' }).getByRole('button', { name: 'English' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
}

test('范围训练完成后进度中心刷新仍保留真实训练记录', async ({ page }) => {
  test.setTimeout(240_000);
  const guard = guardBrowserErrors(page);
  // 站点按 Pages 语义服务：深链文档请求（测验入口 / 刷新进度页）返回 404 + 应用壳属预期
  guard.allowDocumentResponse(404);
  await skipOnboardingAt(page);

  await runRangeQuizSession(page, 10);
  await goToProgressPage(page);
  await expect(progressSessionCount(page)).toHaveText('1', { timeout: 20_000 });

  await page.reload();
  await expect(page).toHaveURL(/\/dezhou\/progress$/);
  await expect(progressSessionCount(page)).toHaveText('1', { timeout: 20_000 });
  guard.assertClean();
});

test('课程枢纽进入理论章节后按来源返回课程主线并回位阶段', async ({ page }) => {
  const guard = guardBrowserErrors(page);
  // 直达 /lesson 的文档请求按 Pages 语义返回 404 + 应用壳，属预期
  guard.allowDocumentResponse(404);
  await skipOnboardingAt(page);

  await page.goto(`${site.origin}${APP_ROOT}lesson`);
  await expectPageHeading(page, '课程');
  const firstStage = page.locator('[data-hub-stage]').first();
  const stageIndex = await firstStage.getAttribute('data-hub-stage');
  expect(stageIndex).toBeTruthy();

  await firstStage.locator('a[href*="/theory/chapter/"]').first().click();
  await expect(page).toHaveURL(/\/dezhou\/theory\/chapter\/[^?#]+$/);
  await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: BACK_TO_COURSE_HUB }).first()).toBeVisible();

  await page.getByRole('button', { name: BACK_TO_COURSE_HUB }).first().click();
  await expect(page).toHaveURL(new RegExp(`/dezhou/lesson#hub-stage-${stageIndex}$`));
  await expectPageHeading(page, '课程');
  guard.assertClean();
});

test('Pages 404 深链返回应用壳，英文进度中心在刷新后保持语言与回放 Tab', async ({
  page,
  request,
}: {
  page: Page;
  request: APIRequestContext;
}) => {
  const guard = guardBrowserErrors(page);
  await skipOnboardingAt(page);
  await switchToEnglish(page);

  const deepLink = `${site.origin}${APP_ROOT}progress?tab=replay`;
  const documentResponse = await request.get(deepLink);
  expect(documentResponse.status()).toBe(404);
  expect(await documentResponse.text()).toBe(readFileSync(path.join(DIST_DIR, 'index.html'), 'utf8'));

  // 仅放行这一条 Pages 深链的预期 404；其它资源错误仍会使用例失败。
  guard.allowResponse(404, deepLink);
  const navigationResponse = await page.goto(deepLink);
  expect(navigationResponse?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Progress Center', level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Recent Training', level: 2 })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Progress Center', level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Recent Training', level: 2 })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  guard.assertClean();
});
