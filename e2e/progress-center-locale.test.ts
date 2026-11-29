import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { guardBrowserErrors } from './fixtures/browserErrors';
import { skipOnboarding } from './fixtures/app';

async function useEnglishLightTheme(page: Page): Promise<void> {
  await page.getByRole('button', { name: '设置', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: '设置' });
  await expect(dialog).toBeVisible();

  const appearance = dialog.getByRole('combobox');
  await appearance.nth(0).click();
  await page.getByRole('option', { name: '亮色', exact: true }).click();
  await appearance.nth(1).click();
  await page.getByRole('option', { name: 'English', exact: true }).click();

  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
}

async function expectNoAxeViolations(page: Page): Promise<void> {
  // Framer Motion 的延迟入场不在 Web Animations API 中，等待其最长延迟结束后再扫描。
  await page.waitForTimeout(700);
  await page.waitForFunction(() => [...document.querySelectorAll('main *')].every((element) => {
    const style = getComputedStyle(element);
    if (style.display === 'none' || style.visibility === 'hidden') return true;
    const opacity = Number.parseFloat(style.opacity);
    const intentionalOpacity = element.getAttribute('class')?.includes('opacity-');
    return intentionalOpacity || opacity === 0 || opacity >= 0.99;
  }));
  await page.addScriptTag({ path: path.resolve(process.cwd(), 'node_modules/axe-core/axe.min.js') });
  const violations = await page.evaluate(async () => {
    const axe = (window as unknown as {
      axe: {
        run: (document: Document) => Promise<{
          violations: Array<{ id: string; nodes: Array<{ target: string[]; failureSummary: string; html: string }> }>;
        }>;
      };
    }).axe;
    const results = await axe.run(document);
    return results.violations.map((violation) => ({
      id: violation.id,
      nodes: violation.nodes.slice(0, 8).map((node) => ({
        target: node.target,
        summary: node.failureSummary,
        html: node.html.slice(0, 240),
      })),
    }));
  });
  expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);
}

async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const layout = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  expect(layout.content).toBeLessThanOrEqual(layout.viewport);
}

async function expectNoMetricLabelOverflow(page: Page): Promise<void> {
  const labels = await page.locator('.rp-metric-label').evaluateAll((elements) => elements
    .filter((element) => {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
    })
    .map((element) => ({
      text: element.textContent?.trim() ?? '',
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
    })));

  expect(labels.length).toBeGreaterThan(0);
  for (const label of labels) {
    expect(label.scrollWidth, `${label.text}: ${label.scrollWidth} > ${label.clientWidth}`)
      .toBeLessThanOrEqual(label.clientWidth);
  }
}

test('英文亮色主题与 200% 缩放等效窄视口保持可读、可操作且无 axe 违规', async ({ page }) => {
  const guard = guardBrowserErrors(page);

  await skipOnboarding(page);
  await useEnglishLightTheme(page);
  await page.goto('/dezhou/progress');
  await expect(page.getByRole('heading', { name: 'Progress Center', level: 1 })).toBeVisible();
  await expect(page.locator('.rank-plaque-hero')).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await expectNoAxeViolations(page);

  await page.getByRole('tab', { name: 'Replay', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Recent Training', level: 2 })).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await expectNoAxeViolations(page);

  await page.setViewportSize({ width: 390, height: 900 });
  await page.getByRole('tab', { name: 'Overview', exact: true }).click();
  await expect(page.locator('.rank-plaque-hero')).toBeVisible();
  await expectNoMetricLabelOverflow(page);
  await expectNoHorizontalOverflow(page);

  await page.setViewportSize({ width: 640, height: 900 });
  await page.getByRole('tab', { name: 'Overview', exact: true }).click();
  await expect(page.locator('.rank-plaque-hero')).toBeVisible();
  await expectNoHorizontalOverflow(page);

  await page.getByRole('tab', { name: 'Replay', exact: true }).click();
  const filterSizes = await page.getByRole('group', { name: 'Time range' }).getByRole('button').evaluateAll(
    (buttons) => buttons.map((button) => {
      const rect = button.getBoundingClientRect();
      return { width: Math.round(rect.width), height: Math.round(rect.height) };
    }),
  );
  expect(filterSizes).toHaveLength(4);
  for (const size of filterSizes) {
    expect(size.width).toBeGreaterThanOrEqual(44);
    expect(size.height).toBeGreaterThanOrEqual(44);
  }

  await page.getByRole('tab', { name: 'Overview', exact: true }).click();
  const achievementTrigger = page.getByRole('button', { name: /Achievements/ });
  await achievementTrigger.click();
  const achievementDialog = page.getByRole('dialog', { name: 'Achievement Wall' });
  await expect(achievementDialog).toBeVisible();
  await expect(achievementDialog.getByRole('button', { name: /Learning/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(achievementDialog.getByText(/Locked\./).first()).toBeAttached();
  await expectNoHorizontalOverflow(page);
  await expectNoAxeViolations(page);

  await page.keyboard.press('Escape');
  await expect(achievementDialog).toBeHidden();
  await expect(achievementTrigger).toBeFocused();

  await page.goto('/dezhou/drill');
  await expect(page.getByRole('heading', { name: 'Training Ground', level: 1 })).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await expectNoAxeViolations(page);

  guard.assertClean();
});
