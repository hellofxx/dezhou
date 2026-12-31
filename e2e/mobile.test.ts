import { expect, test } from '@playwright/test';
import { guardBrowserErrors } from './fixtures/browserErrors';
import {
  MOBILE_NAV_ITEMS,
  expectPageHeading,
  mobileNav,
  navigateFromMobileNav,
  openFromTopBar,
  sidebarNav,
  skipOnboarding,
} from './fixtures/app';

/**
 * L4 移动视口（mobile-chromium）：底部导航是移动端唯一主导航（<768px 隐藏侧边栏）。
 *
 * 冻结 IA：
 * - 底栏 5 项 = 学习首页 / 课程主线 / 训练 / 速训 / 进度中心（设置与帮助不占底栏）
 * - 「训练」直接进 `/drill`（不再弹训练入口 Sheet），h1 = 训练场
 * - 「速训」进 `/quick`，h1 = 速训；「进度中心」进 `/progress`，h1 = 进度中心
 * - 帮助中心只经顶栏按钮（移动端可见、桌面端隐藏）
 *
 * 桌面用例不受影响：chromium project 通过 testIgnore 排除本文件。
 */
test('移动端 GTO 会话可开始、关闭反馈后仍可继续', async ({ page }) => {
  const guard = guardBrowserErrors(page);

  await skipOnboarding(page);
  await page.goto('/dezhou/gto-simulator');
  await page.getByRole('button', { name: '开始 GTO 训练' }).click();
  await expect(page).toHaveURL(/\/dezhou\/gto-simulator\/session\/active$/);

  await page.getByRole('button', { name: 'Fold' }).click();
  await expect(page.getByRole('dialog', { name: '答题反馈' })).toBeVisible();
  await page.getByRole('button', { name: '关闭' }).click();

  await expect(page.getByRole('button', { name: '查看反馈' })).toBeVisible();
  await page.getByRole('button', { name: '查看反馈' }).click();
  await expect(page.getByRole('dialog', { name: '答题反馈' })).toBeVisible();

  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/dezhou/gto-simulator');
  await page.getByRole('button', { name: 'Spot 练习' }).click();
  const matrixScroller = page.locator('.overflow-x-auto').first();
  await expect(matrixScroller).toBeVisible();
  const matrixSize = await matrixScroller.evaluate((el) => ({
    clientWidth: el.clientWidth,
    scrollWidth: el.scrollWidth,
  }));
  expect(matrixSize.scrollWidth).toBeGreaterThan(matrixSize.clientWidth);

  guard.assertClean();
});

test('移动端底栏五入口直达对应页面，帮助经顶栏按钮', async ({ page }) => {
  const guard = guardBrowserErrors(page);

  await skipOnboarding(page);

  // 移动端主导航可见，桌面侧栏不可见
  await expect(mobileNav(page)).toBeVisible();
  await expect(sidebarNav(page)).toBeHidden();

  // 底栏恰好 5 项，且文案与冻结 IA 一致
  await expect(mobileNav(page).getByRole('link')).toHaveCount(MOBILE_NAV_ITEMS.length);
  for (const item of MOBILE_NAV_ITEMS) {
    await expect(mobileNav(page).getByRole('link', { name: item, exact: true })).toBeVisible();
  }

  // 训练：直达 /drill（不再弹 Sheet，点击后 URL 立刻变化）
  await navigateFromMobileNav(page, '训练');
  await expect(page).toHaveURL(/\/dezhou\/drill$/);
  await expectPageHeading(page, '训练场');

  // 速训：/quick
  await navigateFromMobileNav(page, '速训');
  await expect(page).toHaveURL(/\/dezhou\/quick$/);
  await expectPageHeading(page, '速训');

  // 进度中心：/progress
  await navigateFromMobileNav(page, '进度中心');
  await expect(page).toHaveURL(/\/dezhou\/progress$/);
  await expectPageHeading(page, '进度中心');

  // 帮助：顶栏按钮（底栏不再有入口）
  await openFromTopBar(page, '帮助中心');
  await expect(page).toHaveURL(/\/dezhou\/help$/);
  await expectPageHeading(page, '帮助中心');
  await expect(page.getByRole('heading', { level: 2, name: '快速上手' })).toBeVisible();

  guard.assertClean();
});

test('移动端进度页无横向溢出，主 Tab 可键盘切换且触控高度足 44px', async ({ page }) => {
  const guard = guardBrowserErrors(page);

  await skipOnboarding(page);
  await navigateFromMobileNav(page, '训练');
  await expect(page.getByRole('heading', { name: '今日优先补强' })).toBeVisible();
  await expect(page.getByRole('link', { name: '查看弱项分析' })).toHaveCount(0);

  await navigateFromMobileNav(page, '进度中心');
  await expect(mobileNav(page)).toBeVisible();
  await expect(page.getByRole('tab', { name: '概览' })).toBeVisible();
  await expect(page.locator('.rank-plaque-hero')).toBeVisible();

  const layout = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
    tabHeights: [...document.querySelectorAll<HTMLElement>('#progress-tab-overview, #progress-tab-replay, #progress-tab-leaderboard')]
      .map((tab) => Math.round(tab.getBoundingClientRect().height)),
  }));
  expect(layout.content).toBeLessThanOrEqual(layout.viewport);
  expect(layout.tabHeights).toEqual([44, 44, 44]);

  const overviewTab = page.getByRole('tab', { name: '概览' });
  const replayTab = page.getByRole('tab', { name: '回放' });
  await overviewTab.press('ArrowRight');
  await expect(replayTab).toBeFocused();
  await expect(replayTab).toHaveAttribute('aria-selected', 'true');

  guard.assertClean();
});
