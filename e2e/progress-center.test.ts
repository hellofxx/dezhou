import { expect, test } from '@playwright/test';
import { guardBrowserErrors } from './fixtures/browserErrors';
import { navigateFromSidebar, skipOnboarding } from './fixtures/app';
import {
  goToProgressPage,
  progressSessionCount,
  runRangeQuizSession,
} from './fixtures/rangeTraining';

test('弱项无数据时不展示分析 CTA', async ({ page }) => {
  const guard = guardBrowserErrors(page);

  await skipOnboarding(page);
  await navigateFromSidebar(page, '训练');

  await expect(page.getByRole('heading', { name: '今日优先补强' })).toBeVisible();
  await expect(page.getByText('近 30 天完成至少 10 题后，这里会给出优先补强建议')).toBeVisible();
  await expect(page.getByRole('link', { name: '查看弱项分析' })).toHaveCount(0);

  guard.assertClean();
});

test('完成训练后弱项深链聚焦模块卡，并可补弱或返回训练场', async ({ page }) => {
  test.setTimeout(180_000);
  const guard = guardBrowserErrors(page);

  await skipOnboarding(page);
  await runRangeQuizSession(page, 10);
  await goToProgressPage(page);
  await expect(progressSessionCount(page)).toHaveText('1', { timeout: 20_000 });

  await navigateFromSidebar(page, '训练');
  await expect(page).toHaveURL(/\/dezhou\/drill$/);
  const analysisLink = page.getByRole('link', { name: '查看弱项分析' });
  await expect(analysisLink).toBeVisible();
  await analysisLink.click();

  await expect(page).toHaveURL(/\/dezhou\/progress\?tab=overview&focus=range-trainer#module-stats$/);
  const focusedCard = page.locator('#module-stats-range-trainer');
  await expect(focusedCard).toBeVisible();
  await expect(focusedCard).toBeFocused();
  await expect(focusedCard.getByRole('link', { name: '去补弱项' })).toBeVisible();

  await page.reload();
  await expect(focusedCard).toBeVisible();
  await expect(focusedCard).toBeFocused();

  await page.getByRole('link', { name: '返回训练场' }).click();
  await expect(page).toHaveURL(/\/dezhou\/drill\?mode=range$/);

  guard.assertClean();
});

test('进度主 Tab 支持方向键并保留弱项上下文', async ({ page }) => {
  test.setTimeout(180_000);
  const guard = guardBrowserErrors(page);

  await skipOnboarding(page);
  await page.goto('/dezhou/progress?tab=overview&focus=range-trainer&fromMode=range#module-stats');
  await expect(page.locator('#module-stats-range-trainer')).toBeFocused();

  const overviewTab = page.getByRole('tab', { name: '概览' });
  const replayTab = page.getByRole('tab', { name: '回放' });
  await overviewTab.press('ArrowRight');

  await expect(replayTab).toBeFocused();
  await expect(replayTab).toHaveAttribute('aria-selected', 'true');
  await expect(page).toHaveURL(/\/dezhou\/progress\?tab=replay&focus=range-trainer&fromMode=range$/);

  await replayTab.press('ArrowLeft');
  await expect(overviewTab).toBeFocused();
  await expect(overviewTab).toHaveAttribute('aria-selected', 'true');
  await expect(page).toHaveURL(/\/dezhou\/progress\?tab=overview&focus=range-trainer&fromMode=range$/);

  guard.assertClean();
});

test('成就弹窗关闭后焦点返回入口', async ({ page }) => {
  const guard = guardBrowserErrors(page);

  await skipOnboarding(page);
  await page.goto('/dezhou/progress');
  const trigger = page.getByRole('button', { name: /成就/ });
  await trigger.focus();
  await trigger.click();

  await expect(page.getByRole('dialog', { name: '成就墙' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(trigger).toBeFocused();

  guard.assertClean();
});
