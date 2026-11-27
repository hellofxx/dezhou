import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ComponentProps } from 'react';
import { cleanup, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ModuleStatsPanel from './ModuleStatsPanel';
import type { ModuleStats } from '../../types';
import type { ModuleWeaknessSnapshot, TrainingModuleId } from '../../utils/moduleWeakness';

const MODULE_STATS: ModuleStats[] = [
  {
    module: 'range-trainer',
    sessions: 2,
    accuracy: 0.625,
    averageTime: 4200,
    lastPlayed: 1,
  },
];

const WEAKNESS: ModuleWeaknessSnapshot = {
  module: 'range-trainer',
  accuracy: 0.625,
  totalQuestions: 20,
  lastPlayedAt: 1,
  windowDays: 30,
};

function renderPanel(props: ComponentProps<typeof ModuleStatsPanel>) {
  return render(
    <MemoryRouter>
      <ModuleStatsPanel {...props} />
    </MemoryRouter>,
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('ModuleStatsPanel 模块统计与深链聚焦', () => {
  it('无 focus 且无模块统计时不渲染空壳', () => {
    const { container } = renderPanel({ moduleStats: [] });

    expect(container.firstChild).toBeNull();
  });

  it.each<[TrainingModuleId, string]>([
    ['range-trainer', '/drill/range'],
    ['pot-odds', '/drill/odds'],
    ['gto-simulator', '/gto-simulator'],
    ['puzzle-trainer', '/drill/puzzle'],
  ])('focus=%s 无足量数据时仍渲染聚焦空卡与补弱链接', (focusModule, href) => {
    const { container, getByRole, getByText } = renderPanel({
      moduleStats: [],
      focusModule,
      weakness: null,
    });
    const section = container.querySelector<HTMLElement>('#module-stats');
    const focusCard = container.querySelector<HTMLElement>(`#module-stats-${focusModule}`);

    expect(section?.tabIndex).toBe(-1);
    expect(focusCard?.tabIndex).toBe(-1);
    expect(focusCard?.hasAttribute('data-focused')).toBe(true);
    expect(getByRole('heading', { name: /今日优先补强$/, level: 2 })).toBeTruthy();
    expect(getByText('该模块近 30 天还没有足量记录')).toBeTruthy();
    expect(getByRole('link', { name: '去补弱项' }).getAttribute('href')).toBe(href);
  });

  it('匹配 focus 的弱项展示正确率与题量，模块卡标题使用 h3', () => {
    const { container, getByRole, getByText } = renderPanel({
      moduleStats: MODULE_STATS,
      focusModule: 'range-trainer',
      weakness: WEAKNESS,
    });

    expect(getByText('近 30 天正确率 62.5% · 共 20 题')).toBeTruthy();
    expect(getByRole('heading', { name: '手牌范围训练', level: 3 })).toBeTruthy();
    expect(container.querySelector('#module-stats-range-trainer h2')?.textContent).toBe('手牌范围训练 · 今日优先补强');
  });

  it('focus 与全局弱项不一致时展示空态，不误报该模块数据', () => {
    const { getByText, queryByText } = renderPanel({
      moduleStats: MODULE_STATS,
      focusModule: 'pot-odds',
      weakness: WEAKNESS,
    });

    expect(getByText('该模块近 30 天还没有足量记录')).toBeTruthy();
    expect(queryByText('近 30 天正确率 62.5% · 共 20 题')).toBeNull();
  });

  it('autoFocusModule=false 时不抢占当前焦点', () => {
    const previousFocus = document.createElement('button');
    document.body.appendChild(previousFocus);
    previousFocus.focus();

    try {
      renderPanel({
        moduleStats: [],
        focusModule: 'range-trainer',
        weakness: WEAKNESS,
        autoFocusModule: false,
      });

      expect(document.activeElement).toBe(previousFocus);
    } finally {
      previousFocus.remove();
    }
  });

  it('focus 挂载后聚焦卡片并调用可选的 scrollIntoView', () => {
    const scrollIntoView = vi.fn();
    const previous = HTMLElement.prototype.scrollIntoView;
    HTMLElement.prototype.scrollIntoView = scrollIntoView;

    try {
      const { container } = renderPanel({
        moduleStats: [],
        focusModule: 'range-trainer',
        weakness: WEAKNESS,
      });
      const focusCard = container.querySelector<HTMLElement>('#module-stats-range-trainer');

      expect(document.activeElement).toBe(focusCard);
      expect(scrollIntoView).toHaveBeenCalledTimes(1);
    } finally {
      HTMLElement.prototype.scrollIntoView = previous;
    }
  });
});
