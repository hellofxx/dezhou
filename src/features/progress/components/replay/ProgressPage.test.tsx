import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import { render, cleanup, fireEvent, act } from '@testing-library/react';
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom';
import ProgressPage from './ProgressPage';
import { useProgressStore, DEFAULT_STREAK_STATE, DEFAULT_ONBOARDING } from '../../store';
import { DEFAULT_ELO } from '@/shared/types/elo';
import { DIFFICULTY_THRESHOLDS } from '../../constants';
import { DEFAULT_EMOTION_STATE } from '../../types';
import { toLocalDateKey } from '@/shared/utils/toLocalDateKey';
import type { TrainingRecord } from '../../types';

/**
 * ProgressPage 进度中心（jsdom）。
 *
 * 契约：
 * - 三分区 APG tablist（概览 / 回放 / 排行），aria-selected、roving tabindex 与 `?tab=` 同步；
 * - focus/fromMode 深链解析、返回训练场与补弱项路由；记录恢复期间只展示加载骨架；
 * - 概览：四项核心指标只由 ProgressHero 呈现，难度档位按 DIFFICULTY_THRESHOLDS 判定，
 *   模块统计入口导航到 /progress/range 与 /progress/gto；
 * - 回放：最近训练卡（时间范围筛选 + 区间汇总 + 空态）与手牌复盘链接；
 * - 排行：直接渲染本模块 Leaderboard。
 *
 * 懒加载区块（AccuracyChart / WeaknessAnalysis）在 jsdom 中先落 Suspense 骨架，
 * 本测试只断言同步可见的页面骨架与导航契约。
 */

const DAY = 24 * 60 * 60 * 1000;

function buildRecord(
  id: string,
  correct: number,
  total: number,
  createdAt = Date.now(),
  module: TrainingRecord['module'] = 'range-trainer',
  mode: TrainingRecord['mode'] = 'quiz',
): TrainingRecord {
  return {
    id,
    module,
    mode,
    createdAt,
    result: {
      sessionId: id,
      module,
      totalQuestions: total,
      correctAnswers: correct,
      accuracy: total > 0 ? correct / total : 0,
      averageTime: 4200,
      timestamp: createdAt,
      details: [],
    },
  };
}

function LocationProbe() {
  const location = useLocation();
  return <div data-probe>{`${location.pathname}${location.search}`}</div>;
}

function FocusNavigationProbe() {
  const navigate = useNavigate();
  return (
    <>
      <button type="button" onClick={() => navigate('/progress')}>清除 focus</button>
      <button type="button" onClick={() => navigate('/progress?focus=range-trainer')}>再次进入 focus</button>
    </>
  );
}

function seedStore(records: TrainingRecord[], currentStreak = 2) {
  useProgressStore.setState({
    records,
    recordsLoaded: true,
    streak: { ...DEFAULT_STREAK_STATE, currentStreak, longestStreak: currentStreak },
    emotion: { ...DEFAULT_EMOTION_STATE },
    onboarding: { ...DEFAULT_ONBOARDING },
    unlockedAchievements: [],
    achievementUnlockDates: {},
    lastDismissalDate: toLocalDateKey(Date.now()),
    eloByVariant: {
      standard: { ...DEFAULT_ELO, variant: 'standard' },
      'short-deck': { ...DEFAULT_ELO, variant: 'short-deck' },
      'heads-up': { ...DEFAULT_ELO, variant: 'heads-up' },
    },
    activeVariant: 'standard',
  });
}

function renderPage(entry = '/progress', withFocusNavigation = false) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <ProgressPage />
      <LocationProbe />
      {withFocusNavigation ? <FocusNavigationProbe /> : null}
    </MemoryRouter>,
  );
}

beforeEach(() => seedStore([]));

afterEach(async () => {
  await act(async () => {});
  cleanup();
  seedStore([]);
});

describe('ProgressPage 进度中心', () => {
  it('默认展示概览分区：副标语 + 三项分区 tab', () => {
    const { container, getByRole } = renderPage();
    const text = container.textContent ?? '';

    expect(text).toContain('追踪你的训练进度与成长');
    expect(getByRole('tab', { name: '概览' }).getAttribute('aria-selected')).toBe('true');
    expect(getByRole('tab', { name: '概览' }).tabIndex).toBe(0);
    expect(getByRole('tab', { name: '回放' }).tabIndex).toBe(-1);
    expect(getByRole('tab', { name: '排行' }).tabIndex).toBe(-1);
    // 空记录时不渲染模块统计面板，并用引导性空态替代 0 值指标
    expect(text).not.toContain('各模块统计');
    expect(text).toContain('从第一次有效训练开始');
    expect(text).toContain('待校准');
    expect(text).not.toContain('0.0%');
    expect(text).not.toContain('0.0s');
  });

  it('有记录时渲染汇总指标，难度档位按阈值判定', () => {
    seedStore([buildRecord('r1', 95, 100)], 3);

    const { container } = renderPage();
    const text = container.textContent ?? '';

    expect(text).toContain('总训练次数');
    expect(text).toContain('95.0%');
    expect(text).toContain('各模块统计');
    // 去重回归锁：四项指标卡只在 ProgressHero
    expect(container.querySelectorAll('.brass-rail')).toHaveLength(0);
    expect(container.querySelectorAll('.rank-plaque-hero')).toHaveLength(1);

    const active = container.querySelector('[aria-current="step"]');
    expect(active).toBeTruthy();
    expect(active?.textContent).toContain('高级');
    expect(DIFFICULTY_THRESHOLDS.advanced).toBeLessThan(0.95);
  });

  it('模块统计入口分别跳转 /progress/range 与 /progress/gto', () => {
    const { container, getByText } = renderPage();

    fireEvent.click(getByText('手牌范围训练详情'));
    expect(container.querySelector('[data-probe]')?.textContent).toBe('/progress/range');

    fireEvent.click(getByText('GTO 模拟器详情'));
    expect(container.querySelector('[data-probe]')?.textContent).toBe('/progress/gto');
  });

  it('切到回放分区：最近训练空态 + 手牌复盘链接，地址同步 ?tab=replay', () => {
    const { container, getByRole, getByText } = renderPage();

    fireEvent.click(getByRole('tab', { name: '回放' }));

    expect(container.querySelector('[data-probe]')?.textContent).toBe('/progress?tab=replay');
    expect(getByRole('tab', { name: '回放' }).getAttribute('aria-selected')).toBe('true');
    expect(getByRole('heading', { name: '最近训练', level: 2 })).toBeTruthy();
    expect(container.textContent ?? '').toContain('暂无训练记录');
    expect(container.textContent ?? '').not.toContain('0.0%');
    expect(getByRole('button', { name: '开始范围训练' })).toBeTruthy();
    // 时间范围筛选器是 toggle group，不伪装成不完整 tablist。
    expect(getByRole('group', { name: '时间范围' })).toBeTruthy();
    const rangeButton = getByRole('button', { name: '30 天' });
    expect(rangeButton.getAttribute('aria-pressed')).toBe('true');
    expect(rangeButton.classList.contains('min-h-11')).toBe(true);
    expect(rangeButton.classList.contains('min-w-11')).toBe(true);
    expect(rangeButton.classList.contains('md:min-h-0')).toBe(true);
    expect(getByText('7 天')).toBeTruthy();
    expect(getByText('全部')).toBeTruthy();
    // 手牌复盘只做链接（跨模块不嵌入）
    const handLinks = Array.from(container.querySelectorAll('a[href="/hand-history"]'));
    expect(handLinks.length).toBeGreaterThan(0);

    fireEvent.click(getByRole('button', { name: '开始范围训练' }));
    expect(container.querySelector('[data-probe]')?.textContent).toBe('/drill/range');
  });

  it('回放分区区分速训与课程练习标签', () => {
    const now = Date.now();
    seedStore([
      buildRecord('course', 8, 10, now - 1000, 'strategy-academy', 'practice'),
      buildRecord('quick', 9, 10, now, 'strategy-academy', 'quick-drill'),
    ]);

    const { getByText } = renderPage('/progress?tab=replay');

    expect(getByText('速训')).toBeTruthy();
    expect(getByText('实战地图')).toBeTruthy();
  });

  it('回放分区按时间范围筛选最近训练并给出区间汇总', () => {
    const now = Date.now();
    seedStore(
      [
        buildRecord('r1', 8, 10, now),
        buildRecord('r2', 5, 10, now - DAY, 'pot-odds'),
        buildRecord('r3', 1, 10, now - 60 * DAY, 'gto-simulator'),
      ],
      3,
    );

    const { container, getByRole, getByText } = renderPage('/progress?tab=replay');

    // 默认 30 天窗口：60 天前的 gto 记录被排除
    expect(container.textContent ?? '').toContain('赔率计算器');
    expect(container.textContent ?? '').not.toContain('GTO 模拟器');

    fireEvent.click(getByText('全部'));
    expect(container.textContent ?? '').toContain('GTO 模拟器');
    expect(getByRole('button', { name: '全部' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('有历史但当前时间范围无记录时引导扩大范围，不误报首次训练', () => {
    seedStore([buildRecord('old-gto', 5, 10, Date.now() - 60 * DAY, 'gto-simulator')]);

    const { container, getByRole, getByText } = renderPage('/progress?tab=replay');
    const recentTraining = getByRole('region', { name: '最近训练' });

    expect(recentTraining.textContent).toContain('当前时间范围暂无训练');
    expect(recentTraining.textContent).not.toContain('暂无训练记录');
    expect(getByRole('button', { name: '查看全部记录' })).toBeTruthy();

    fireEvent.click(getByRole('button', { name: '查看全部记录' }));

    expect(getByRole('button', { name: '全部' }).getAttribute('aria-pressed')).toBe('true');
    expect(getByText('GTO 模拟器')).toBeTruthy();
    expect(container.textContent).not.toContain('当前时间范围暂无训练');
  });

  it('切到排行分区：有训练记录后渲染演示榜单', () => {
    seedStore([buildRecord('ranked', 8, 10)]);
    const { container, getByRole } = renderPage();

    fireEvent.click(getByRole('tab', { name: '排行' }));

    expect(container.querySelector('[data-probe]')?.textContent).toBe('/progress?tab=leaderboard');
    expect(container.textContent ?? '').toContain('排行榜');
    expect(container.textContent ?? '').toContain('Vera Kaine');
    expect(getByRole('group', { name: '排行口径' })).toBeTruthy();
    expect(getByRole('button', { name: '总分' }).getAttribute('aria-pressed')).toBe('true');
    expect(getByRole('button', { name: '总分' }).classList.contains('min-h-11')).toBe(true);
  });

  it('新用户排行展示个人基准空态，不进入虚构排名', () => {
    const { container, getByRole, queryByText } = renderPage();

    fireEvent.click(getByRole('tab', { name: '排行' }));

    expect(container.textContent ?? '').toContain('完成训练后生成个人基准');
    expect(queryByText('Vera Kaine')).toBeNull();
    expect(getByRole('button', { name: '开始第一次训练' })).toBeTruthy();
  });

  it('主 tab 支持方向键循环、Home/End 切换并聚焦，且保留深链参数', () => {
    const { getByRole, container } = renderPage('/progress?focus=pot-odds&fromMode=odds');
    const overview = getByRole('tab', { name: '概览' });
    const replay = getByRole('tab', { name: '回放' });
    const leaderboard = getByRole('tab', { name: '排行' });
    const probe = container.querySelector('[data-probe]');

    overview.focus();
    fireEvent.keyDown(overview, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(replay);
    expect(replay.getAttribute('aria-selected')).toBe('true');
    expect(probe?.textContent).toBe('/progress?focus=pot-odds&fromMode=odds&tab=replay');

    fireEvent.keyDown(replay, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(overview);
    expect(overview.getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(overview, { key: 'End' });
    expect(document.activeElement).toBe(leaderboard);
    fireEvent.keyDown(leaderboard, { key: 'Home' });
    expect(document.activeElement).toBe(overview);

    fireEvent.keyDown(overview, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(leaderboard);
    fireEvent.keyDown(leaderboard, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(overview);
    expect(probe?.textContent).toBe('/progress?focus=pot-odds&fromMode=odds&tab=overview');
  });

  it('主 tab 的点击保持按钮激活行为并聚焦当前按钮', () => {
    const { getByRole, container } = renderPage();
    const overview = getByRole('tab', { name: '概览' });
    const replay = getByRole('tab', { name: '回放' });
    const probe = container.querySelector('[data-probe]');

    fireEvent.click(replay);
    expect(document.activeElement).toBe(replay);
    expect(probe?.textContent).toBe('/progress?tab=replay');
    expect(replay.getAttribute('aria-selected')).toBe('true');

    fireEvent.click(overview);
    expect(document.activeElement).toBe(overview);
    expect(probe?.textContent).toBe('/progress?tab=overview');
    expect(overview.getAttribute('aria-selected')).toBe('true');
    expect(replay.tabIndex).toBe(-1);
  });

  it('解析 focus/fromMode 并生成共享返回训练场链接', () => {
    const { getByRole } = renderPage('/progress?focus=gto-simulator&fromMode=puzzle');

    expect(getByRole('link', { name: '返回训练场' }).getAttribute('href')).toBe('/drill?mode=puzzle');
  });

  it('fromMode 缺失或未知时回退到 focus 对应模式，未知 focus 不渲染返回入口', () => {
    const { getByRole, unmount } = renderPage('/progress?focus=puzzle-trainer&fromMode=nope');
    expect(getByRole('link', { name: '返回训练场' }).getAttribute('href')).toBe('/drill?mode=puzzle');

    unmount();
    const unknown = renderPage('/progress?focus=unknown&fromMode=range');
    expect(unknown.queryByRole('link', { name: '返回训练场' })).toBeNull();
    expect(unknown.container.querySelector('[data-focused]')).toBeNull();
  });

  it.each([
    ['/progress?focus=range-trainer', '今日优先补强'],
    ['/progress?tab=replay', '暂无训练记录'],
    ['/progress?tab=leaderboard', '完成训练后生成个人基准'],
  ])('记录恢复期间 %s 只渲染加载骨架，不渲染空态', (entry, emptyContent) => {
    seedStore([]);
    useProgressStore.setState({ recordsLoaded: false });

    const { container, getByRole } = renderPage(entry);

    expect(getByRole('status').textContent).toContain('正在加载训练记录…');
    expect(container.querySelector('.animate-pulse')).not.toBeNull();
    expect(container.textContent).not.toContain(emptyContent);
    expect(container.querySelector('#module-stats')).toBeNull();
    expect(container.textContent).not.toContain('总训练次数');
    expect(container.textContent).not.toContain('0.0%');
  });

  it('深链聚焦弱项卡并给出对应补弱链接', () => {
    seedStore([buildRecord('range-weak', 5, 10)]);

    const { container, getByRole, getByText } = renderPage('/progress?focus=range-trainer');
    const focusCard = container.querySelector<HTMLElement>('#module-stats-range-trainer');

    expect(focusCard).not.toBeNull();
    expect(focusCard?.tabIndex).toBe(-1);
    expect(focusCard?.hasAttribute('data-focused')).toBe(true);
    expect(document.activeElement).toBe(focusCard);
    expect(getByRole('heading', { name: '手牌范围训练 · 今日优先补强', level: 2 })).toBeTruthy();
    expect(getByRole('link', { name: '返回训练场' }).getAttribute('href')).toBe('/drill?mode=range');
    expect(getByText('近 30 天正确率 50.0% · 共 10 题')).toBeTruthy();
    expect(getByRole('link', { name: '去补弱项' }).getAttribute('href')).toBe('/drill/range');
    expect(getByRole('heading', { name: '手牌范围训练', level: 3 })).toBeTruthy();
  });

  it('同一组件内清除 focus 后再次进入相同深链仍会聚焦弱项卡', () => {
    seedStore([buildRecord('range-weak', 5, 10)]);
    const { container, getByRole } = renderPage('/progress?focus=range-trainer', true);

    expect(document.activeElement).toBe(container.querySelector('#module-stats-range-trainer'));

    fireEvent.click(getByRole('button', { name: '清除 focus' }));
    expect(container.querySelector('[data-focused]')).toBeNull();

    fireEvent.click(getByRole('button', { name: '再次进入 focus' }));
    const focusedCard = container.querySelector('#module-stats-range-trainer');
    expect(focusedCard?.hasAttribute('data-focused')).toBe(true);
    expect(document.activeElement).toBe(focusedCard);
  });

  it('手写 focus + replay 深链不自动聚焦，切回概览后保持 Tab 焦点', () => {
    seedStore([buildRecord('range-weak', 5, 10)]);

    const { container, getByRole } = renderPage('/progress?focus=range-trainer&tab=replay');
    const replayTab = getByRole('tab', { name: '回放' });
    const overviewTab = getByRole('tab', { name: '概览' });

    expect(replayTab.getAttribute('aria-selected')).toBe('true');
    expect(container.querySelector('#module-stats-range-trainer')).toBeNull();

    fireEvent.keyDown(replayTab, { key: 'ArrowLeft' });
    expect(overviewTab.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(overviewTab);
    expect(container.querySelector('#module-stats-range-trainer')).not.toBeNull();
    expect(document.activeElement).not.toBe(container.querySelector('#module-stats-range-trainer'));
  });

  it('未知 ?tab= 回落到概览', () => {
    const { getByRole } = renderPage('/progress?tab=nope');

    expect(getByRole('tab', { name: '概览' }).getAttribute('aria-selected')).toBe('true');
  });
});
