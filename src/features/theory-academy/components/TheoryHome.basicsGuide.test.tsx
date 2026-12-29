/**
 * TheoryHome 先修引导卡冒烟（jsdom）。
 * 覆盖：先修卡按真实 basicsCompleted 显隐（未完成入门且无理论进度才出现）、推荐卡优先于可选的先修入口、
 * 先修入口弱化为文本链接且链向策略学院入门向导、en 下渲染英文而非中文/键面。
 * 未覆盖（无法在 jsdom 断言）：真实浏览器路由可达性、<768px 布局、卡片视觉质感。
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { MotionGlobalConfig } from 'framer-motion';
import i18n from '@/i18n/config';
import { preloadI18n } from '@/i18n/preload';
import { useTheoryStore } from '../store';
import { THEORY_LEVELS } from '../data/levels';
import TheoryHome from './TheoryHome';

MotionGlobalConfig.skipAnimations = true;

const snapshot = vi.hoisted(() => ({ basicsCompleted: false }));
vi.mock('@/features/progress', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/progress')>();
  return {
    ...actual,
    useAcademyProgressSnapshot: () => ({
      completedLessons: [],
      creditLevels: [],
      basicsCompleted: snapshot.basicsCompleted,
    }),
  };
});

const HAN = /[㐀-鿿]/;
const firstChapter = THEORY_LEVELS[0]!.chapters[0]!;

let container: HTMLDivElement;
let root: Root;
const originalProgress = useTheoryStore.getState().progress;

function seed(completedChapters: string[]) {
  useTheoryStore.setState({ progress: { ...originalProgress, completedChapters } });
}

async function mount() {
  await act(async () => {
    root.render(
      <MemoryRouter initialEntries={['/theory']}>
        <TheoryHome />
        <LocationProbe />
      </MemoryRouter>,
    );
  });
}

function LocationProbe() {
  const location = useLocation();
  return <output data-testid="theory-basics-location">{location.pathname}|{JSON.stringify(location.state)}</output>;
}

function basicsLink(): HTMLAnchorElement | null {
  return container.querySelector('a[href="/academy/basics"]');
}

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  snapshot.basicsCompleted = false;
  void i18n.changeLanguage('zh');
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  useTheoryStore.setState({ progress: originalProgress });
  void i18n.changeLanguage('zh');
});

describe('TheoryHome 先修引导卡', () => {
  it('基础入门未完成（basicsCompleted=false）且当前变体尚无已完成章节时出现，并链到策略学院入门向导', async () => {
    snapshot.basicsCompleted = false;
    seed([]);
    await mount();

    const link = basicsLink();
    expect(link, '先修卡应提供 /academy/basics 入口').not.toBeNull();
    expect(link!.textContent).toContain(i18n.t('theory.basicsGuide.cta'));
    const headings = Array.from(container.querySelectorAll('h2'));
    expect(headings.some((h) => (h.textContent ?? '').includes(i18n.t('theory.basicsGuide.title')))).toBe(true);
    expect(i18n.t('theory.basicsGuide.title')).not.toContain('先修');
    // 推荐章节是侧栏首要学习 CTA；基础入门只作为其后的可选支持入口
    const recommendation = container.querySelector(
      `section[aria-label="${i18n.t('theory.recommendation.title')}"]`,
    );
    expect(recommendation, '标准变体无进度时应展示推荐章节卡').not.toBeNull();
    expect(
      recommendation!.compareDocumentPosition(link!) & Node.DOCUMENT_POSITION_FOLLOWING,
      '推荐章节卡应排在先修入口之前',
    ).toBeTruthy();
    // 先修入口不再使用主 CTA 渐变卡与大箭头，仅保留低调文本链接
    expect(link!.className).not.toContain('bg-gradient-to-b');
    expect(link!.className).toContain('underline');
    expect(link!.querySelector('svg')).toBeNull();
    // 地图根返回与先修卡共存：顶部返回课程枢纽
    const hubBack = container.querySelector('a[href="/lesson"]');
    expect(hubBack, '地图根应提供返回课程枢纽入口').not.toBeNull();
    expect(hubBack!.textContent).toContain(i18n.t('nav.backToCourseHub'));
  });

  it('基础入门已完成（basicsCompleted=true）时即使理论无进度也不出现', async () => {
    snapshot.basicsCompleted = true;
    seed([]);
    await mount();

    expect(basicsLink()).toBeNull();
  });

  it('已有章节进度后不再打扰', async () => {
    seed([firstChapter.id]);
    await mount();

    expect(basicsLink()).toBeNull();
  });

  it('英文界面渲染英文文案，不回显中文原文或 key 字面量', async () => {
    await preloadI18n(['theory'], 'en');
    await i18n.changeLanguage('en');
    seed([]);
    await mount();

    const link = basicsLink();
    expect(link, 'en 下先修卡仍应出现').not.toBeNull();
    expect(link!.textContent).toContain('basics wizard');
    expect(i18n.t('theory.basicsGuide.title')).toMatch(/optional/i);
    expect(link!.textContent).not.toContain('theory.basicsGuide');
    expect(HAN.test(link!.textContent ?? '')).toBe(false);
  });
});

describe('TheoryHome 先修引导来源', () => {
  it('从先修引导进入基础入门时携带理论地图来源', async () => {
    seed([]);
    await mount();
    const link = basicsLink();
    expect(link).not.toBeNull();
    await act(async () => { link!.click(); });
    const probe = container.querySelector('[data-testid="theory-basics-location"]');
    expect(probe?.textContent).toContain('/academy/basics');
    expect(probe?.textContent).toContain('theory-map');
  });
});
