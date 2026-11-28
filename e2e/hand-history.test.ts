import { expect, test } from '@playwright/test';
import { guardBrowserErrors } from './fixtures/browserErrors';
import { skipOnboarding } from './fixtures/app';

/**
 * L4 牌局导入闭环：列表空态 → 真实导入页 → 粘贴 PokerStars 文本 → 解析成功 → 列表出现该牌局。
 *
 * 样本与 `src/features/hand-history/parsers/pokerstars.test.ts` 的 6-max 标准牌局同源，
 * 保证浏览器验收断言的是真实解析契约，而不是“页面存在即通过”。
 */
const POKERSTARS_SAMPLE = `
PokerStars Hand #123456789: Hold'em No Limit ($1/$2 USD) - 2024/01/15 20:30:00 ET
Table 'Aurora' 6-max Seat #3 is the button
Seat 1: Alice ($200 in chips)
Seat 2: Bob ($200 in chips)
Seat 3: Carol ($200 in chips)
Seat 4: Dave ($200 in chips)
Seat 5: Eve ($200 in chips)
Seat 6: Frank ($200 in chips)
*** HOLE CARDS ***
Dealt to Alice [Ah Kd]
Frank: folds
Alice: raises $4 to $6
Bob: folds
Carol: folds
Dave: folds
Eve: folds
*** SUMMARY ***
Total pot $9
Alice collected $9 from pot
`;

test('牌局导入：PokerStars 文本解析成功并出现在复盘列表', async ({ page }) => {
  const guard = guardBrowserErrors(page);

  await skipOnboarding(page);
  await page.goto('/dezhou/hand-history');
  await expect(page.getByRole('heading', { level: 2, name: '牌局复盘' })).toBeVisible();
  await expect(page.getByText('还没有导入任何牌局')).toBeVisible();

  await page.getByRole('button', { name: '导入', exact: true }).click();
  await expect(page).toHaveURL(/\/dezhou\/hand-history\/import$/);
  await expect(page.getByRole('heading', { level: 2, name: '导入牌局历史' })).toBeVisible();

  const textarea = page.getByPlaceholder('或在此粘贴牌局历史文本...');
  await textarea.click();
  await textarea.pressSequentially(POKERSTARS_SAMPLE);
  await expect(textarea).toHaveValue(POKERSTARS_SAMPLE);

  await page.getByRole('button', { name: '导入', exact: true }).click();
  await expect(page.getByText(/成功导入 1 手牌局/)).toBeVisible();

  await page.goto('/dezhou/hand-history');
  await expect(page.getByText('已导入 1 手牌局')).toBeVisible();
  await expect(page.getByText('牌局 #123456789')).toBeVisible();

  guard.assertClean();
});