import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import BasicsIntro from './BasicsIntro';
import { useAcademyStore } from '../store';
import { BASICS_STEPS } from '../data/basicsContent';
import { academyMapFrom, theoryMapFrom } from '@/shared/utils/courseBack';

/**
 * 基础入门契约：
 * - 步骤推进 / 回退写入 store（updateBasicsStep）
 * - 词汇表步骤可搜索（中英文）与按分类筛选，无结果显示空态
 * - 最后一步「完成入门」写 completeBasics 并展示完成遮罩，倒计时后跳转首课
 */

const FIRST_LESSON_PROBE = 'lesson-l1-basics-probe';

function LocationStateProbe() {
  const location = useLocation();
  return <output data-testid="basics-lesson-state">{JSON.stringify(location.state)}</output>;
}

function renderBasics(state?: unknown) {
  const entry = state === undefined ? '/academy/basics' : { pathname: '/academy/basics', state };
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/academy/basics" element={<BasicsIntro />} />
        <Route path="/lesson/l1-basics" element={<div>{FIRST_LESSON_PROBE}<LocationStateProbe /></div>} />
      </Routes>
    </MemoryRouter>,
  );
}

function stepDot(container: HTMLElement, title: string): HTMLButtonElement {
  const button = [...container.querySelectorAll('button')].find((b) =>
    b.textContent?.includes(title),
  );
  if (!button) throw new Error(`未找到步骤按钮：${title}`);
  return button as HTMLButtonElement;
}

afterEach(() => {
  cleanup();
  useAcademyStore.getState().resetProgress();
  vi.useRealTimers();
});

describe('BasicsIntro：步骤导航', () => {
  it('渲染首步与步骤计数，下一步/上一步同步 store', () => {
    const { container } = renderBasics();
    expect(screen.getByText('德州扑克基础入门')).toBeTruthy();
    expect(container.textContent).toContain(`Step 1 / ${BASICS_STEPS.length}`);
    // 步骤圆点与正文标题各渲染一次
    expect(screen.getAllByText(BASICS_STEPS[0]!.title).length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByText('下一步'));
    expect(container.textContent).toContain(`Step 2 / ${BASICS_STEPS.length}`);
    expect(useAcademyStore.getState().basicsProgress.currentStep).toBe(1);

    fireEvent.click(screen.getByText('上一步'));
    expect(container.textContent).toContain(`Step 1 / ${BASICS_STEPS.length}`);
    expect(useAcademyStore.getState().basicsProgress.currentStep).toBe(0);
    // 首步「上一步」禁用
    expect(screen.getByText('上一步').closest('button')?.disabled).toBe(true);
  });

  it('点击步骤圆点直达对应步骤', () => {
    const { container } = renderBasics();
    const target = BASICS_STEPS[3]!;
    fireEvent.click(stepDot(container, target.title));
    expect(container.textContent).toContain(`Step 4 / ${BASICS_STEPS.length}`);
    expect(useAcademyStore.getState().basicsProgress.currentStep).toBe(3);
  });

  it('步骤按钮始终有可访问名，当前步标记 aria-current="step"', () => {
    renderBasics();

    for (const step of BASICS_STEPS) {
      const button = screen.getByRole('button', { name: step.title });
      expect(button.getAttribute('aria-label')).toBe(step.title);
    }
    expect(screen.getByRole('button', { name: BASICS_STEPS[0]!.title }).getAttribute('aria-current')).toBe('step');
    for (const step of BASICS_STEPS.slice(1)) {
      expect(screen.getByRole('button', { name: step.title }).getAttribute('aria-current')).toBeNull();
    }

    fireEvent.click(screen.getByRole('button', { name: BASICS_STEPS[2]!.title }));
    expect(screen.getByRole('button', { name: BASICS_STEPS[2]!.title }).getAttribute('aria-current')).toBe('step');
    expect(screen.getByRole('button', { name: BASICS_STEPS[0]!.title }).getAttribute('aria-current')).toBeNull();
  });
});

describe('BasicsIntro：词汇表', () => {
  it('词汇表步骤展示搜索框、分类标签与默认分类术语', async () => {
    const { container } = renderBasics();
    fireEvent.click(stepDot(container, BASICS_STEPS.at(-1)!.title));

    // AnimatePresence mode="wait"：等待上一步退出动画完成
    const search = await screen.findByPlaceholderText('搜索术语（中英文）...');
    expect(search).toBeTruthy();
    expect(screen.getByRole('textbox', { name: '搜索术语' }).getAttribute('aria-label')).toBe('搜索术语');
    expect(search.getAttribute('placeholder')).toBe('搜索术语（中英文）...');
    expect(screen.getByText('基础')).toBeTruthy();
    expect(screen.getByText('手牌')).toBeTruthy();
    expect(screen.getByText('行动')).toBeTruthy();
    expect(screen.getByText('策略')).toBeTruthy();
    expect(screen.getByText('Pot')).toBeTruthy();
    expect(screen.getByText('底池')).toBeTruthy();
  });

  it('分类标签切换后展示对应类别术语', async () => {
    const { container } = renderBasics();
    fireEvent.click(stepDot(container, BASICS_STEPS.at(-1)!.title));
    await screen.findByPlaceholderText('搜索术语（中英文）...');

    fireEvent.click(screen.getByText('手牌'));
    expect(screen.getByText('Suited')).toBeTruthy();
    expect(screen.queryByText('Pot')).toBeNull();
  });

  it('搜索中英文术语并按关键词过滤', async () => {
    const { container } = renderBasics();
    fireEvent.click(stepDot(container, BASICS_STEPS.at(-1)!.title));

    const search = await screen.findByPlaceholderText('搜索术语（中英文）...');
    fireEvent.change(search, { target: { value: 'EV' } });
    expect(screen.getByText('EV (Expected Value)')).toBeTruthy();
    expect(screen.queryByText('Pot')).toBeNull();
  });

  it('无匹配结果时显示空态', async () => {
    const { container } = renderBasics();
    fireEvent.click(stepDot(container, BASICS_STEPS.at(-1)!.title));

    const search = await screen.findByPlaceholderText('搜索术语（中英文）...');
    fireEvent.change(search, {
      target: { value: 'zzzz-no-term' },
    });
    expect(screen.getByText('未找到匹配的术语')).toBeTruthy();
  });
});

describe('BasicsIntro：完成流程', () => {
  it('最后一步完成入门写入 store、展示遮罩并在倒计时后跳转首课', () => {
    vi.useFakeTimers();
    const { container } = renderBasics();
    fireEvent.click(stepDot(container, BASICS_STEPS.at(-1)!.title));

    fireEvent.click(screen.getByText('完成入门'));
    expect(useAcademyStore.getState().basicsProgress.completed).toBe(true);
    expect(screen.getByText('基础入门完成！')).toBeTruthy();
    expect(container.textContent).toContain('即将跳转到第一课... 3s');
    // 完成遮罩图标为 Lucide 勾选，不再使用 emoji
    expect(container.textContent).not.toContain(String.fromCodePoint(0x2705));

    // 每次 tick 后 React 才重新调度下一轮 setTimeout，需逐秒推进
    for (let i = 0; i < 4; i += 1) {
      act(() => {
        vi.advanceTimersByTime(1000);
      });
    }
    expect(screen.getByText(FIRST_LESSON_PROBE)).toBeTruthy();
  });
});

describe('BasicsIntro：阅读列宽与图标', () => {
  it('内容主容器收敛到阅读列宽（max-w-3xl mx-auto），正文与步骤图标不再使用 emoji', () => {
    const { container } = renderBasics();

    const column = container.querySelector('.max-w-3xl');
    expect(column).toBeTruthy();
    expect(column?.className).toContain('mx-auto');
    // 页头与正文同列收缩
    expect(column?.textContent).toContain('德州扑克基础入门');
    expect(column?.textContent).toContain('Step 1 / ' + BASICS_STEPS.length);

    // 数据层步骤图标为语义名，渲染层为 Lucide SVG
    expect(BASICS_STEPS.every((s) => !/\p{Extended_Pictographic}/u.test(s.icon))).toBe(true);
    const text = container.textContent ?? '';
    // 首步含要点（原 emoji 灯泡）与技巧（原 emoji 靶心）两类卡片
    expect(text).not.toContain(String.fromCodePoint(0x1f4a1));
    expect(text).not.toContain(String.fromCodePoint(0x1f3af));
    expect(text).not.toContain(String.fromCodePoint(0x2705));
    expect(container.querySelectorAll('svg').length).toBeGreaterThan(0);
  });
});

describe('BasicsIntro：来源感知返回', () => {
  it('实战地图来源时返回原地图，并在完成入门后把来源带到首课', () => {
    vi.useFakeTimers();
    const { container } = renderBasics(academyMapFrom());
    expect(screen.getByRole('link', { name: '返回实战地图' }).getAttribute('href')).toBe('/academy');
    fireEvent.click(stepDot(container, BASICS_STEPS.at(-1)!.title));
    fireEvent.click(screen.getByText('完成入门'));
    for (let i = 0; i < 4; i += 1) act(() => { vi.advanceTimersByTime(1000); });
    expect(screen.getByText(FIRST_LESSON_PROBE)).toBeTruthy();
    expect(screen.getByTestId('basics-lesson-state').textContent).toContain('academy-map');
  });

  it('理论地图来源时返回原理论地图', () => {
    renderBasics(theoryMapFrom());
    expect(screen.getByRole('link', { name: '返回理论地图' }).getAttribute('href')).toBe('/theory');
  });

  it('没有来源时沿用返回课程目录的兜底', () => {
    renderBasics();
    expect(screen.getByRole('link', { name: '返回课程目录' }).getAttribute('href')).toBe('/lesson');
  });
});
