import { expect, test } from '@playwright/test';
import { guardBrowserErrors } from './fixtures/browserErrors';
import { openFromTopBar, skipOnboarding } from './fixtures/app';

/**
 * L4 设置页闭环：顶栏齿轮是设置唯一入口（桌面侧栏与移动底栏都不占位）。
 *
 * 覆盖结构性重构后的关键契约：
 * - 纸条内单栏折叠分区全部可达（无侧栏导航）
 * - 主题切换即时生效，且刷新后由 persist 恢复
 * - 折叠分区可展开真实内容
 * - 关闭纸条等价于离开设置，回到学习路径首页
 */
test('设置页：折叠分区、主题切换与刷新后保留', async ({ page }) => {
  const guard = guardBrowserErrors(page);

  await skipOnboarding(page);
  await openFromTopBar(page, '设置');
  await expect(page).toHaveURL(/\/dezhou\/settings$/);

  const dialog = page.getByRole('dialog', { name: '设置' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText('牌室设置 · ROOM SETUP')).toBeVisible();

  for (const section of ['外观', '教练风格', '训练偏好', '游戏变体', '数据管理', '开发者选项', '关于']) {
    await expect(dialog.getByRole('button', { name: new RegExp(`^${section}`) })).toBeVisible();
  }

  await dialog.getByRole('button', { name: '亮色', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  await page.reload();
  await expect(page.getByRole('dialog', { name: '设置' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  const reloadedDialog = page.getByRole('dialog', { name: '设置' });
  await reloadedDialog.getByRole('button', { name: /^数据管理/ }).click();
  await expect(reloadedDialog.getByRole('button', { name: '导出数据' })).toBeVisible();

  await reloadedDialog.getByRole('button', { name: '关闭' }).click();
  await expect(page).toHaveURL(/\/dezhou\/$/);

  guard.assertClean();
});