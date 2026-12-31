import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, cleanup, fireEvent, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import JourneyHome from './JourneyHome';
import { useProgressStore, DEFAULT_STREAK_STATE, DEFAULT_ONBOARDING } from '../../store';
import { DEFAULT_ELO } from '@/shared/types/elo';
import { DEFAULT_EMOTION_STATE } from '../../types';
import type { TrainingRecord } from '../../types';
import { toLocalDateKey } from '@/shared/utils/toLocalDateKey';
import { getTodayString } from '@/shared/utils/spacedRepetition';
import type { ReviewItem } from '@/shared/utils/spacedRepetition';

/**
 * 学习路径首页（jsdom）。
 *
 * 契约：
 * - 新手收敛：totalSessions < 5 → 首访横幅 + 单一学习路径卡，不展示训练场网格；
 * - ≥ 5 → 六模块网格，不再展示学习路径卡；
 * - 今日习惯完成只认 lastQuickDrillDate 或当日 puzzle-trainer daily 记录；
 * - 速训 / 每日谜题两个 CTA 分别跳转 mixed 速训与每日谜题；
 * - 学习旅程图：阶段卡渲染完成度、锁定态与「下一步」链接（academy 数据源 mock）；
 * - eloRankUp 事件驱动段位庆祝弹窗。
 *
 * 学院数据源在测试环境未注册，故 mock progress 侧 hook（跨模块契约不变）。
 */

const { mockStages, mockCompleted, mockGate } = vi.hoisted(() => ({
  mockStages: [
    {
      id: 's1',
      level: 1,
      title: '起步阶段',
      description: '熟悉牌桌语言与基础规则',
      icon: 'A',
      unlockRequirement: '',
      prerequisiteStageIds: [] as string[],
      lessonIds: ['l1-a', 'l1-b'],
      theoryChapterIds: [] as string[],
    },
    {
      id: 's2',
      level: 2,
      title: '进阶阶段',
      description: '翻前决策与位置意识',
      icon: 'B',
      unlockRequirement: '',
      prerequisiteStageIds: ['s1'] as string[],
      lessonIds: ['l2-a'],
      theoryChapterIds: [] as string[],
    },
  ],
  mockCompleted: [] as string[],
  mockGate: { basicsCompleted: undefined as boolean | undefined },
}));

vi.mock('@/features/progress/hooks/useAcademyDataSource', () => ({
  useAcademyLearningStages: () => ({ stages: mockStages }),
  useAcademyProgressSnapshot: () => ({
    completedLessons: mockCompleted,
    basicsCompleted: mockGate.basicsCompleted,
  }),
}));

const FIVE_OLD_RECORDS = Array.from({ length: 5 }, (_, i) =>
  buildRecord(`old-${i}`, Date.now() - (i + 2) * 24 * 60 * 60 * 1000, 0.6),
);

function buildRecord(
  id: string,
  createdAt: number,
  accuracy: number,
  module: TrainingRecord['module'] = 'range-trainer',
  mode: TrainingRecord['mode'] = 'quiz',
): TrainingRecord {
  const total = 10;
  const correct = Math.round(accuracy * total);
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
      accuracy,
      averageTime: 4000,
      timestamp: createdAt,
      details: [],
    },
  };
}

function LocationProbe() {
  const location = useLocation();
  return <div data-probe>{`${location.pathname}${location.search}`}</div>;
}

function seedStore(records: TrainingRecord[], overrides: Record<string, unknown> = {}) {
  useProgressStore.setState({
    records,
    lastQuickDrillDate: null,
    streak: { ...DEFAULT_STREAK_STATE },
    emotion: { ...DEFAULT_EMOTION_STATE },
    onboarding: { ...DEFAULT_ONBOARDING },
    eloRankUp: null,
    dismissedRecommendations: [],
    reviewItems: [],
    lastDismissalDate: toLocalDateKey(Date.now()),
    activeVariant: 'standard',
    eloByVariant: {
      standard: { ...DEFAULT_ELO, variant: 'standard' },
      'short-deck': { ...DEFAULT_ELO, variant: 'short-deck' },
      'heads-up': { ...DEFAULT_ELO, variant: 'heads-up' },
    },
    ...overrides,
  });
}

type HomeEntry = string | { pathname: string; search?: string; state?: unknown };

function renderHome(initialEntries: HomeEntry[] = ['/']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <JourneyHome />
      <LocationProbe />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  mockCompleted.length = 0;
  mockGate.basicsCompleted = undefined;
  seedStore([]);
});

afterEach(() => {
  cleanup();
  mockGate.basicsCompleted = undefined;
  seedStore([]);
});

describe('JourneyHome 新手收敛与训练场', () => {
  it('零记录时仍展示六模块训练场，不再插入首访横幅或单一学习路径卡', () => {
    const { container } = renderHome();
    const text = container.textContent ?? '';

    expect(container.querySelectorAll('.module-card')).toHaveLength(6);
    expect(text).toContain('六大核心模块');
    expect(text).not.toContain('欢迎来到德州扑克训练平台');
    expect(text).not.toContain('你的学习路径');
  });

  it('已完成 ≥5 次训练时展示六模块训练场网格，不再展示学习路径卡', () => {
    seedStore(FIVE_OLD_RECORDS);

    const { container } = renderHome();
    const text = container.textContent ?? '';

    expect(container.querySelectorAll('.module-card')).toHaveLength(6);
    expect(text).toContain('训练场');
    expect(text).toContain('六大核心模块');
    expect(text).not.toContain('你的学习路径');
    expect(text).not.toContain('欢迎来到德州扑克训练平台');
  });

  it('全站今日已训但未完成习惯任务时不显示习惯完成', () => {
    seedStore(FIVE_OLD_RECORDS, {
      streak: { ...DEFAULT_STREAK_STATE, lastTrainingDate: getTodayString() },
      lastQuickDrillDate: null,
    });

    const { container } = renderHome();
    const bannerText = container.querySelector('.quick-drill-card')?.textContent ?? '';

    expect(bannerText).toContain('今日习惯训练 · 二选一');
    expect(bannerText).not.toContain('今日习惯已完成');
    expect(screen.getByRole('button', { name: '开始速训' })).not.toBeNull();
    expect(screen.getByRole('button', { name: '开始每日谜题' })).not.toBeNull();
  });

  it('lastQuickDrillDate 为今天时显示习惯完成和速训重做入口', () => {
    seedStore([], { lastQuickDrillDate: getTodayString() });

    const { container } = renderHome();
    const bannerText = container.querySelector('.quick-drill-card')?.textContent ?? '';

    expect(bannerText).toContain('今日习惯已完成');
    expect(screen.getByRole('button', { name: '再做速训' })).not.toBeNull();
    expect(screen.getByRole('button', { name: '开始每日谜题' })).not.toBeNull();
  });

  it('当日 puzzle-trainer daily 记录也算习惯完成', () => {
    seedStore([buildRecord('daily-today', Date.now(), 0.8, 'puzzle-trainer', 'daily')]);

    const { container } = renderHome();
    const bannerText = container.querySelector('.quick-drill-card')?.textContent ?? '';

    expect(bannerText).toContain('今日习惯已完成');
    expect(screen.getByRole('button', { name: '开始速训' })).not.toBeNull();
    expect(screen.getByRole('button', { name: '查看今日谜题' })).not.toBeNull();
  });

  it('昨日 daily、今日 Rush 或其他模块 daily 记录不算习惯完成', () => {
    seedStore([
      buildRecord(
        'daily-yesterday',
        Date.now() - 24 * 60 * 60 * 1000,
        0.8,
        'puzzle-trainer',
        'daily',
      ),
      buildRecord('rush-today', Date.now(), 0.8, 'puzzle-trainer', 'rush'),
      buildRecord('range-daily-today', Date.now(), 0.8, 'range-trainer', 'daily'),
    ]);

    const { container } = renderHome();
    const bannerText = container.querySelector('.quick-drill-card')?.textContent ?? '';

    expect(bannerText).toContain('今日习惯训练 · 二选一');
    expect(bannerText).not.toContain('今日习惯已完成');
    expect(screen.getByRole('button', { name: '开始速训' })).not.toBeNull();
    expect(screen.getByRole('button', { name: '开始每日谜题' })).not.toBeNull();
  });

  it('两个按钮分别跳转到 mixed 速训与每日谜题', () => {
    const { container } = renderHome();

    fireEvent.click(screen.getByRole('button', { name: '开始速训' }));
    expect(container.querySelector('[data-probe]')?.textContent).toBe(
      '/quick?mode=mixed&quick=true',
    );

    fireEvent.click(screen.getByRole('button', { name: '开始每日谜题' }));
    expect(container.querySelector('[data-probe]')?.textContent).toBe('/puzzle/daily');
  });

  it('首屏顺序：Hero → 连续天数 → 今日习惯 → 学习旅程 → 训练场', () => {
    const { container } = renderHome();
    const html = container.innerHTML;
    const hero = html.indexOf('felt-arena');
    const streak = html.indexOf('streak-rail');
    const habit = html.indexOf('quick-drill-card');
    const journey = html.indexOf('journey-track');
    const training = html.indexOf('module-card');

    expect(hero).toBeGreaterThan(-1);
    expect(streak).toBeGreaterThan(hero);
    expect(habit).toBeGreaterThan(streak);
    expect(journey).toBeGreaterThan(habit);
    expect(training).toBeGreaterThan(journey);

    // 内容区欢迎语保留 h2；页面组件不渲染 h1（全站唯一 h1 归壳层）
    expect(container.querySelector('.felt-arena h2')).not.toBeNull();
    expect(container.querySelector('h1')).toBeNull();
  });
});

describe('JourneyHome 学习旅程图', () => {
  it('按阶段渲染完成度、锁定态与课时 chip', () => {
    mockCompleted.push('l1-a');
    seedStore(FIVE_OLD_RECORDS);

    const { container } = renderHome();
    const text = container.textContent ?? '';

    expect(text).toContain('学习旅程');
    expect(screen.getByRole('link', { name: '全部课程' }).getAttribute('href')).toBe('/lesson');
    expect(text).toContain('入门 · 识局');
    expect(text).toContain('基础 · 算赔');
    // 第一段 1/2 课已完成；第二段前置未完成 → 锁定
    expect(text).toContain('1/2 课');
    expect(text).toContain('未解锁');
    expect(container.querySelectorAll('.stage-node')).toHaveLength(2);
    expect(container.querySelector('.stage-node.current .stage-name')?.textContent).toBe('入门 · 识局');
    expect(container.querySelector('.stage-node.locked .stage-name')?.textContent).toBe('基础 · 算赔');
  });

  it('课程主线入口固定指向 /lesson，锁定时段内课程不可点', () => {
    mockCompleted.push('l1-a');
    seedStore(FIVE_OLD_RECORDS);

    const { container } = renderHome();
    const nextLink = screen.getByRole('link', { name: '去课程主线' });
    expect(nextLink.getAttribute('href')).toBe('/lesson');
    expect(screen.getByRole('heading', { name: '现在学什么？' })).not.toBeNull();
    expect(container.textContent).toContain('到期复习、先读章节和下一课');
    // 入口在阶段网格之前：先告诉用户下一步去哪里，再看地图。
    const next = container.querySelector('.next-lesson');
    const track = container.querySelector('.journey-track');
    expect(next).not.toBeNull();
    expect(track).not.toBeNull();
    expect(
      next!.compareDocumentPosition(track!) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    // 已解锁阶段的 chip 是链接（未完成课时优先），锁定阶段的 chip 不是
    const unlockedChips = container.querySelectorAll('a.lesson-chip');
    expect(Array.from(unlockedChips).map((el) => el.getAttribute('href'))).toEqual([
      '/lesson/l1-b',
      '/lesson/l1-a',
    ]);
    expect(container.querySelectorAll('.lesson-chip.locked')).toHaveLength(1);
  });

  it('全部阶段完成时仍保留课程主线入口', () => {
    mockCompleted.push('l1-a', 'l1-b', 'l2-a');
    seedStore(FIVE_OLD_RECORDS);

    const { container } = renderHome();

    expect(container.textContent).not.toContain('下一步');
    expect(screen.queryByRole('link', { name: '继续学习' })).toBeNull();
    expect(container.querySelector('[data-home-entry]')).not.toBeNull();
    expect(screen.getByRole('link', { name: '去课程主线' }).getAttribute('href')).toBe('/lesson');
  });

  it('基础入门未完成时，首页仍只给课程主线入口并显示锁定的阶段网格', () => {
    mockGate.basicsCompleted = false;
    seedStore(FIVE_OLD_RECORDS);

    const { container } = renderHome();

    const nextLink = screen.getByRole('link', { name: '去课程主线' });
    expect(nextLink.getAttribute('href')).toBe('/lesson');
    expect(screen.getByRole('heading', { name: '现在学什么？' })).not.toBeNull();
    expect(screen.queryByRole('link', { name: '继续学习' })).toBeNull();
    const next = container.querySelector('.next-lesson');
    const track = container.querySelector('.journey-track');
    expect(next).not.toBeNull();
    expect(track).not.toBeNull();
    expect(
      next!.compareDocumentPosition(track!) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(container.querySelectorAll('.stage-node.locked')).toHaveLength(2);
  });
});

describe('JourneyHome 段位庆祝', () => {
  it('eloRankUp 非空时弹段位庆祝，点击继续训练清除事件', () => {
    seedStore(FIVE_OLD_RECORDS, {
      eloRankUp: {
        from: { name: 'rookie', minScore: 0, maxScore: 500, color: '#000', description: 'rookie', icon: '🌱' },
        to: { name: 'entry', minScore: 500, maxScore: 800, color: '#000', description: 'entry', icon: '🎯' },
      },
    });

    const { baseElement, getByText } = renderHome();
    expect(baseElement.textContent).toContain('段位升级！');

    fireEvent.click(getByText('继续训练'));
    expect(useProgressStore.getState().eloRankUp).toBeNull();
  });
});

const THEORY_DUE: ReviewItem = {
  id: 't1',
  label: '理论题',
  category: 'theory',
  easeFactor: 2.5,
  interval: 1,
  repetitions: 0,
  nextReviewDate: '2020-01-01',
  metadata: { front: '理论题面', back: '理论答案' },
};

const GENERIC_DUE: ReviewItem = {
  id: 'g1',
  label: '通用题',
  category: 'range',
  easeFactor: 2.5,
  interval: 1,
  repetitions: 0,
  nextReviewDate: '2020-01-01',
  metadata: { front: '通用题面', back: '通用答案' },
};

const RESUME_DUE: ReviewItem = {
  id: 'resume-1',
  label: '回源题',
  category: 'range',
  easeFactor: 2.5,
  interval: 1,
  repetitions: 0,
  nextReviewDate: '2020-01-01',
  metadata: { front: '回源题面', back: '回源答案' },
};

const RESUME_STATE = {
  reviewResume: {
    items: [RESUME_DUE],
    answers: [],
    currentIndex: 0,
    selectedOption: null,
    showAnswer: false,
    elapsedMs: 1200,
  },
};

describe('JourneyHome 直达复习令牌', () => {
  it('/?review=theory 自动打开复习且只出理论到期题，URL 清掉 query', () => {
    seedStore([], { reviewItems: [THEORY_DUE, GENERIC_DUE] });

    const { container } = renderHome(['/?review=theory']);
    const dialog = screen.getByRole('dialog');

    expect(dialog.textContent).toContain('理论题面');
    expect(dialog.textContent).toContain('1 / 1');
    expect(dialog.textContent).not.toContain('通用题面');
    expect(container.querySelector('[data-probe]')?.textContent).toBe('/');
  });

  it('/?review=generic 只出通用到期题', () => {
    seedStore([], { reviewItems: [THEORY_DUE, GENERIC_DUE] });

    renderHome(['/?review=generic']);
    const dialog = screen.getByRole('dialog');

    expect(dialog.textContent).toContain('通用题面');
    expect(dialog.textContent).toContain('1 / 1');
    expect(dialog.textContent).not.toContain('理论题面');
  });

  it('/?review=all 不过滤，两类到期题都进入会话', () => {
    seedStore([], { reviewItems: [THEORY_DUE, GENERIC_DUE] });

    renderHome(['/?review=all']);
    const dialog = screen.getByRole('dialog');

    expect(dialog.textContent).toContain('1 / 2');
    expect(dialog.textContent).toContain('通用题面');
  });

  it('scope 有值但到期题为空时不弹空复习窗，改为显示可关闭提示', () => {
    seedStore([], { reviewItems: [GENERIC_DUE] });

    const { container } = renderHome(['/?review=theory']);

    expect(container.querySelector('[data-probe]')?.textContent).toBe('/');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByText('今日复习已完成 ✓')).toBeNull();
    expect(screen.getByText('今日暂无可复习的题目')).not.toBeNull();
    expect(screen.getByText('今天没有到期的理论复习题，本次不会打开空复习。')).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '关闭' }));
    expect(screen.queryByText('今日暂无可复习的题目')).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('理论 scope 空提示不污染普通开始复习：仍可打开通用到期题会话', () => {
    seedStore([], { reviewItems: [GENERIC_DUE] });

    renderHome(['/?review=theory']);
    expect(screen.getByText('今日暂无可复习的题目')).not.toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /开始复习/ }));
    const dialog = screen.getByRole('dialog');
    expect(dialog.textContent).toContain('通用题面');
    expect(dialog.textContent).toContain('1 / 1');
    expect(dialog.textContent).not.toContain('理论题面');
    expect(screen.queryByText('今日暂无可复习的题目')).toBeNull();
  });

  it('关闭直达复习会话后不再重开，也不残留空到期提示', () => {
    seedStore([], { reviewItems: [THEORY_DUE] });

    renderHome(['/?review=theory']);
    expect(screen.getByRole('dialog').textContent).toContain('理论题面');

    fireEvent.click(screen.getByRole('button', { name: '关闭' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByText('今日暂无可复习的题目')).toBeNull();
  });

  it('携带有效 reviewResume 回源时续航优先，直达令牌不抢弹 scope 会话', () => {
    seedStore([], { reviewItems: [THEORY_DUE, GENERIC_DUE] });

    const { container } = renderHome([
      { pathname: '/', search: '?review=theory', state: RESUME_STATE },
    ]);
    const dialog = screen.getByRole('dialog');

    expect(dialog.textContent).toContain('回源题面');
    expect(dialog.textContent).toContain('1 / 1');
    expect(dialog.textContent).not.toContain('理论题面');
    expect(container.querySelector('[data-probe]')?.textContent).toBe('/');
  });
});
