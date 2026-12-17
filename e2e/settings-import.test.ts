import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { guardBrowserErrors } from './fixtures/browserErrors';
import { openFromTopBar, skipOnboarding } from './fixtures/app';

/**
 * L4 数据管理：v4 学习档案导出 → 修改 → 确认摘要 → 完整恢复 → 刷新确认。
 * 走真实 UI / 文件输入，不直接写 localStorage 或 IndexedDB。
 */

interface ArchiveStore {
  schemaVersion: number;
  state: Record<string, unknown> & { settings?: Record<string, unknown> };
}

interface BackupShape {
  dataVersion: number;
  partial?: boolean;
  records?: unknown[];
  hands?: unknown[];
  stores: Record<string, ArchiveStore>;
}

const record = {
  id: 'e2e-import-record-1',
  module: 'range-trainer',
  mode: 'quiz',
  createdAt: 1_700_000_000_000,
  result: {
    sessionId: 'e2e-import-record-1',
    module: 'range-trainer',
    totalQuestions: 10,
    correctAnswers: 7,
    accuracy: 0.7,
    averageTime: 4000,
    timestamp: 1_700_000_000_000,
    details: [],
  },
};

test('v4 学习档案：摘要确认后完整恢复并刷新保留', async ({ page }) => {
  const guard = guardBrowserErrors(page);
  await skipOnboarding(page);
  await openFromTopBar(page, '设置');
  const dialog = page.getByRole('dialog', { name: '设置' });
  await expect(dialog).toBeVisible();

  await dialog.getByRole('button', { name: /^数据管理/ }).click();
  await expect(dialog.getByRole('button', { name: '导出数据' })).toBeVisible();

  // 导出当前完整档案，作为本次真实导入的源文件。
  const downloadPromise = page.waitForEvent('download');
  await dialog.getByRole('button', { name: '导出数据' }).click();
  const download = await downloadPromise;
  const downloadPath = await download.path();
  if (!downloadPath) throw new Error('download path unavailable');
  const payload = JSON.parse(readFileSync(downloadPath, 'utf8')) as BackupShape;
  expect(payload.dataVersion).toBe(4);
  expect(payload.partial).toBe(false);
  expect(Object.keys(payload.stores).toSorted()).toEqual([
    'progress',
    'puzzle-trainer',
    'strategy-academy',
    'theory-academy',
  ]);

  // 在备份文件里注入一条记录 / 一条牌局和一个不同的主题；文件仍走真实 UI 导入。
  payload.records = [record];
  payload.hands = [{ id: 'e2e-import-hand-1', site: 'manual' }];
  payload.stores.progress!.state.settings = {
    ...payload.stores.progress!.state.settings,
    theme: 'light',
  };
  await page.locator('input[type="file"]').setInputFiles({
    name: 'v4-backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(payload)),
  });

  const preview = page.getByRole('dialog', { name: '确认学习档案导入' });
  await expect(preview).toBeVisible();
  await expect(preview).toContainText('学习档案 4/4 类');
  await expect(preview).toContainText('训练记录 1 条');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await preview.getByRole('button', { name: '完整恢复' }).click();

  await expect(dialog.getByText('已完整恢复 4 类学习档案、1 条训练记录与 1 个牌局')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(dialog.getByText('当前共 1 条训练记录').first()).toBeVisible();

  await page.reload();
  await expect(page.getByRole('dialog', { name: '设置' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.getByRole('dialog', { name: '设置' }).getByText('当前共 1 条训练记录').first()).toBeVisible();
  guard.assertClean();
});
