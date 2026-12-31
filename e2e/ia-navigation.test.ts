import { expect, test } from '@playwright/test';
import { guardBrowserErrors } from './fixtures/browserErrors';
import {
  APP_ROOT,
  BACK_TO_COURSE_HUB,
  COURSE_GROUP,
  SIDEBAR_ITEMS,
  expectPageHeading,
  navigateFromSidebar,
  sidebarNav,
  skipOnboarding,
} from './fixtures/app';

/**
 * 冻结 IA 导航门禁（桌面 1440×900）。
 *
 * 覆盖三件事：
 * 1. 侧栏 6 项文案与落点、5 条主路由的 h1（`/lesson` 自动跳下一课）；
 * 2. 旧训练入口 `/range-trainer` `/pot-odds` `/puzzle` → 二级站 `/drill/range|odds|puzzle`；
 * 3. 训练场 → 手牌范围训练 → 浏览器返回键回到训练场（SPA 历史栈语义）。
 *
 * 全部走真实 UI：不做 localStorage / store 直写，等待一律交给 expect 自动重试。
 */
test.use({ viewport: { width: 1440, height: 900 } });

/** 旧训练入口 → 二级站首页 */
const LEGACY_REDIRECTS = [
  { legacy: 'range-trainer', path: /\/dezhou\/drill\/range$/, heading: '范围训练' },
  { legacy: 'pot-odds', path: /\/dezhou\/drill\/odds$/, heading: '赔率训练' },
  { legacy: 'puzzle', path: /\/dezhou\/drill\/puzzle$/, heading: '谜题训练' },
] as const;

/** 侧栏项 → 落点与 h1（「课程」走 `/lesson` 自动跳下一课，单独断言） */
const SIDEBAR_ROUTES = [
  { item: '学习首页', path: /\/dezhou\/$/, heading: '学习首页' },
  { item: '训练', path: /\/dezhou\/drill$/, heading: '训练场' },
  { item: '速训', path: /\/dezhou\/quick$/, heading: '速训' },
  { item: '进度中心', path: /\/dezhou\/progress$/, heading: '进度中心' },
  { item: '帮助中心', path: /\/dezhou\/help$/, heading: '帮助中心' },
] as const;

test('侧栏 6 项文案与落点正确，主路由 h1 正确（/lesson 进入课程枢纽）', async ({ page }) => {
  const guard = guardBrowserErrors(page);

  await skipOnboarding(page);

  // 侧栏 6 项（设置走顶栏齿轮，不占侧栏一项）
  await expect(sidebarNav(page)).toBeVisible();
  await expect(sidebarNav(page).getByRole('link')).toHaveCount(SIDEBAR_ITEMS.length);
  for (const item of SIDEBAR_ITEMS) {
    await expect(sidebarNav(page).getByRole('link', { name: item, exact: true })).toBeVisible();
  }

  // 学习首页（`/`）
  await expect(page).toHaveURL(/\/dezhou\/$/);
  await expectPageHeading(page, '学习首页');

  // 课程主线：进入课程枢纽；新用户看到基础入门 CTA，不自动跳走
  await navigateFromSidebar(page, '课程主线');
  await expect(page).toHaveURL(/\/dezhou\/lesson$/);
  await expectPageHeading(page, '课程主线');
  await expect(page.getByRole('main').getByRole('link', { name: '开始基础入门' })).toBeVisible();

  // 其余主路由：侧栏点击 → 落点 + h1
  for (const route of SIDEBAR_ROUTES) {
    await navigateFromSidebar(page, route.item);
    await expect(page).toHaveURL(route.path);
    await expectPageHeading(page, route.heading);
  }

  guard.assertClean();
});

test('旧训练入口 3 条重定向到二级站，落点 h1 正确', async ({ page }) => {
  const guard = guardBrowserErrors(page);

  await skipOnboarding(page);

  for (const { legacy, path, heading } of LEGACY_REDIRECTS) {
    await page.goto(`${APP_ROOT}${legacy}`);
    await expect(page).toHaveURL(path);
    await expectPageHeading(page, heading);
  }

  guard.assertClean();
});

test('课程 01 组：主线 / 实战地图 / 理论地图页名正确，地图根返回课程主线', async ({ page }) => {
  const guard = guardBrowserErrors(page);

  await skipOnboarding(page);

  // 三条路径的壳层 h1 均为角色名：主线「课程主线」、/academy「实战地图」、/theory「理论地图」
  for (const entry of COURSE_GROUP) {
    await page.goto(`${APP_ROOT}${entry.path.replace(/^\//, '')}`);
    await expect(page).toHaveURL(new RegExp(`/dezhou${entry.path}$`));
    await expectPageHeading(page, entry.heading);
  }

  // 地图根只回主线：从枢纽目录进地图，再由「返回课程目录」回到 /lesson（不留在原地）
  await page.goto(`${APP_ROOT}lesson`);
  await expectPageHeading(page, '课程主线');

  for (const mapName of ['实战地图', '理论地图']) {
    await page.getByRole('main').getByRole('link', { name: mapName, exact: true }).click();
    await expectPageHeading(page, mapName);

    await page.getByRole('main').getByRole('link', { name: BACK_TO_COURSE_HUB }).click();
    await expect(page).toHaveURL(/\/dezhou\/lesson$/);
    await expectPageHeading(page, '课程主线');
  }

  guard.assertClean();
});

test('训练场 → 范围站 → 测验，浏览器返回键逐级回退', async ({ page }) => {
  const guard = guardBrowserErrors(page);

  await skipOnboarding(page);

  await page.goto(`${APP_ROOT}drill`);
  await expect(page).toHaveURL(/\/dezhou\/drill$/);
  await expectPageHeading(page, '训练场');

  // 卡片名以「范围训练」起头（副文案可选，不锁死完整名称）
  await page.getByRole('main').getByRole('link', { name: /^范围训练/ }).click();
  await expect(page).toHaveURL(/\/dezhou\/drill\/range$/);
  await expectPageHeading(page, '范围训练');

  await page.getByRole('button', { name: '测验模式' }).click();
  await expect(page).toHaveURL(/\/dezhou\/range-trainer\/quiz$/);
  await expectPageHeading(page, '训练');

  await page.goBack();
  await expect(page).toHaveURL(/\/dezhou\/drill\/range$/);
  await expectPageHeading(page, '范围训练');

  await page.goBack();
  await expect(page).toHaveURL(/\/dezhou\/drill$/);
  await expectPageHeading(page, '训练场');

  guard.assertClean();
});

test('路由过渡只挂载一次新页面（退场包裹层不得渲染新路由）', async ({ page }) => {
  const guard = guardBrowserErrors(page);

  await skipOnboarding(page);

  // 回归锁：退场中的旧包裹层若继续渲染新路由，新页面会先挂载一次、退场结束后再重挂，
  // 焦点与瞬时状态随之丢失。按「进度中心」Tab 节点的去重计数观察挂载次数。
  await page.evaluate(() => {
    const state = window as unknown as { __pageMounts: number };
    const seen = new WeakSet<Element>();
    state.__pageMounts = 0;
    new MutationObserver((records) => {
      for (const record of records) {
        for (const node of Array.from(record.addedNodes)) {
          if (node.nodeType !== 1) continue;
          const element = node as Element;
          const tab = element.id === 'progress-tab-overview'
            ? element
            : element.querySelector('#progress-tab-overview');
          if (tab && !seen.has(tab)) {
            seen.add(tab);
            state.__pageMounts += 1;
          }
        }
      }
    }).observe(document.body, { childList: true, subtree: true });
  });

  await navigateFromSidebar(page, '进度中心');
  await expectPageHeading(page, '进度中心');
  await expect(page.getByRole('tab', { name: '概览' })).toBeVisible();
  // 等退场动画（200ms）走完后再读数，避免把「退场期间重挂」漏掉
  await page.waitForTimeout(800);

  const mounts = await page.evaluate(() => (window as unknown as { __pageMounts: number }).__pageMounts);
  expect(mounts).toBe(1);

  guard.assertClean();
});
