import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { registerAcademyDataSource } from '@/shared/stores/academyDataSourceRegistry';
import { registerTheoryDataSource } from '@/shared/stores/theoryDataSourceRegistry';
import type { AcademyLearningStage } from '@/shared/types/academyDataSource';
import type { TheoryLearningSnapshot } from '@/shared/types/theoryDataSource';
import type { PokerVariant } from '@/shared/types/elo';
import { useAcademyStore } from '../store';
import CourseHub from './CourseHub';

const relationMock = vi.hoisted(() => ({
  getLessonRelations: vi.fn<typeof import('@/shared/utils/courseRelationGraph').getLessonRelations>(),
}));
vi.mock('@/shared/utils/courseRelationGraph', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/shared/utils/courseRelationGraph')>();
  return { ...actual, getLessonRelations: relationMock.getLessonRelations };
});

const STAGES: AcademyLearningStage[] = [
  { id: 'l1', level: 1, title: 'L1', description: '', icon: '', unlockRequirement: '', prerequisiteStageIds: [],
    lessonIds: ['l1-basics'], theoryChapterIds: ['t1-combinatorics'] },
  { id: 'l5', level: 5, title: 'L5', description: '', icon: '', unlockRequirement: '', prerequisiteStageIds: ['l1'],
    lessonIds: ['l5-bankroll'], theoryChapterIds: ['t1-variance'] },
];
const ACADEMY_PROGRESS = { completedLessons: [] as string[] };
const ACADEMY_ATTEMPTS = {};
const ACADEMY_STAGES = { stages: STAGES };
const EMPTY_SNAPSHOT: TheoryLearningSnapshot = { completedChapters: [], chapterAttempts: {}, quizScores: {} };
let theoryProgress: TheoryLearningSnapshot = { ...EMPTY_SNAPSHOT, completedChapters: [] };
const THEORY_CATALOG = [
  { chapterId: 't1-combinatorics', levelId: 't1', tier: 'basic' as const },
  { chapterId: 't1-variance', levelId: 't1', tier: 'basic' as const },
  { chapterId: 't3-extra', levelId: 't3', tier: 'basic' as const },
];

let theoryVariant: PokerVariant = 'standard';
const theorySwitchVariant = vi.fn((variant: PokerVariant) => { theoryVariant = variant; });

function registerSources(): void {
  registerAcademyDataSource({
    findNextLesson: () => null,
    getLessonMeta: (id) => ({ id, title: id, level: 1 }),
    getAcademyProgressSnapshot: () => ACADEMY_PROGRESS,
    getLessonAttemptsSnapshot: () => ACADEMY_ATTEMPTS,
    getLearningStagesSnapshot: () => ACADEMY_STAGES,
    subscribe: () => () => {},
  });
  registerTheoryDataSource({
    findNextChapter: () => null,
    getLearningSnapshot: () => theoryProgress,
    getChapterCatalog: () => THEORY_CATALOG,
    getActiveVariant: () => theoryVariant,
    switchVariant: theorySwitchVariant,
    subscribe: () => () => {},
  });
}

function setBasics(completed: boolean, variant: 'standard' | 'short-deck' = 'standard'): void {
  const state = useAcademyStore.getState();
  useAcademyStore.setState({ basicsProgress: { ...state.basicsProgress, completed }, activeVariant: variant });
}
function completePrimaryConcepts(): void {
  theoryProgress = { ...EMPTY_SNAPSHOT, completedChapters: ['t1-combinatorics', 't1-variance'] };
}
function renderHub(path = '/lesson') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <CourseHub />
    </MemoryRouter>,
  );
}
function LocationProbe() {
  const location = useLocation();
  return (
    <div data-testid="location">
      {JSON.stringify({ path: location.pathname, search: location.search, state: location.state })}
    </div>
  );
}
function renderHubWithProbe(path = '/lesson') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <CourseHub />
      <LocationProbe />
    </MemoryRouter>,
  );
}

type ScrollCall = { el: Element; options?: ScrollIntoViewOptions | boolean };
let scrollCalls: ScrollCall[];
let originalScrollIntoView: Element['scrollIntoView'] | undefined;

beforeEach(async () => {
  const actual = await vi.importActual<typeof import('@/shared/utils/courseRelationGraph')>('@/shared/utils/courseRelationGraph');
  relationMock.getLessonRelations.mockReset();
  relationMock.getLessonRelations.mockImplementation(actual.getLessonRelations);
  scrollCalls = [];
  originalScrollIntoView = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = function (this: Element, options?: boolean | ScrollIntoViewOptions) {
    scrollCalls.push({ el: this, options });
  };
  theoryVariant = 'standard';
  theorySwitchVariant.mockClear();
  theoryProgress = { ...EMPTY_SNAPSHOT, completedChapters: [] };
  registerSources();
  setBasics(true);
});

afterEach(() => {
  cleanup();
  if (originalScrollIntoView) Element.prototype.scrollIntoView = originalScrollIntoView;
  else Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
  vi.useRealTimers();
});

describe('CourseHub 默认任务视图', () => {
  it('默认只渲染一张任务卡与一个主 CTA，另有地图入口但不铺开阶段地图', () => {
    const { container } = renderHub();
    expect(container.querySelector('[data-hub-view="task"]')).toBeTruthy();
    expect(container.querySelectorAll('[data-hub-guidance]')).toHaveLength(1);
    expect(container.querySelector('[data-hub-guidance="practice"]')).toBeTruthy();
    expect(container.querySelectorAll('[data-hub-action="next"]')).toHaveLength(1);
    expect(container.querySelector('[data-hub-action="secondary"]')).toBeNull();
    expect(container.querySelector('#hub-stage-1')).toBeNull();
    expect(screen.queryByText('阶段路径')).toBeNull();
    expect(screen.queryByText('理论 · 实战覆盖')).toBeNull();
    expect(container.querySelector('a[href="/academy"]')).toBeTruthy();
    expect(container.querySelector('a[href="/theory"]')).toBeTruthy();
    expect(container.querySelectorAll('.btn-brass')).toHaveLength(1);
    expect(container.querySelector('a[href="/academy/basics"]')).toBeNull();
    expect(container.querySelector('main, [data-hub-action="open-map"]')).toBeTruthy();
    expect(container.querySelector('[data-hub-action="open-map"]')!.textContent).toContain('查看完整课程地图');
    const taskView = container.querySelector('[data-hub-view="task"]')!;
    // 任务卡占满整行：不再与 300px 自由浏览面板并列
    expect(taskView.className).not.toContain('2xl:grid-cols');
    const explore = taskView.querySelector('nav[data-hub-explore]')!;
    expect(explore.className).not.toContain('panel');
    expect(explore.className).toContain('flex');
    expect(explore.textContent).toContain('自由浏览');
    expect(explore.querySelector('a[href="/academy"]')!.textContent).toContain('实战地图');
    expect(explore.querySelector('a[href="/theory"]')!.textContent).toContain('理论地图');
    for (const href of ['/academy', '/theory']) {
      const link = explore.querySelector(`a[href="${href}"]`)!;
      expect(link.className).toContain('btn-quiet');
      expect(link.className).toContain('min-h-11');
    }
    expect(explore.querySelector('.btn-brass')).toBeNull();
    expect(explore.querySelector('.btn-metal')).toBeNull();
  });

  it('新学员首个任务直接指向 l1-basics 实战（application 主锚点不作先读任务）', () => {
    const first = renderHub();
    expect(first.container.querySelector('[data-hub-guidance="practice"]')).toBeTruthy();
    expect(first.container.querySelector('[data-hub-guidance]')!.getAttribute('data-hub-target')).toBe('l1-basics');
    expect(first.container.querySelector('[data-hub-action="next"]')!.getAttribute('href')).toBe('/lesson/l1-basics');
    first.unmount();
    completePrimaryConcepts();
    ACADEMY_PROGRESS.completedLessons = ['l1-basics'];
    try {
      const second = renderHub();
      expect(second.container.querySelector('[data-hub-guidance="practice"]')).toBeTruthy();
      expect(second.container.querySelector('[data-hub-action="next"]')!.getAttribute('href')).toBe('/lesson/l5-bankroll');
      expect(second.container.querySelectorAll('[data-hub-action="next"]')).toHaveLength(1);
    } finally {
      ACADEMY_PROGRESS.completedLessons.length = 0;
    }
  });

  it('下一步 CTA 只携带 hub 任务卡来源（不带阶段序号），返回仍落回默认任务视图', () => {
    completePrimaryConcepts();
    const { container } = renderHubWithProbe();
    fireEvent.click(container.querySelector('[data-hub-action="next"]')!);
    expect(JSON.parse(screen.getByTestId('location').textContent ?? '{}')).toMatchObject({
      path: '/lesson/l1-basics', state: { courseFrom: { source: 'hub' } },
    });
  });

  it('基础未完成时只推荐基础入门，不铺开锁定阶段，仍可看地图', () => {
    setBasics(false);
    const { container } = renderHub();
    expect(screen.getByText('先完成基础入门')).toBeTruthy();
    expect(container.querySelector('[data-hub-guidance="basics"]')).toBeTruthy();
    expect(container.querySelector('a[href="/academy/basics"]')).toBeTruthy();
    expect(screen.queryByText('锁定')).toBeNull();
    expect(container.querySelectorAll('[data-hub-action="next"]')).toHaveLength(1);
  });

  it('枢纽变体切换一次同时驱动策略与理论', () => {
    renderHub();
    fireEvent.click(screen.getByRole('button', { name: /单挑/ }));
    expect(useAcademyStore.getState().activeVariant).toBe('heads-up');
    expect(theorySwitchVariant).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: /短牌德州/ }));
    expect(useAcademyStore.getState().activeVariant).toBe('short-deck');
    expect(theorySwitchVariant).toHaveBeenCalledTimes(2);
  });

  it('冷启动时理论变体落后于策略，挂载后对齐一次', () => {
    theoryVariant = 'short-deck';
    renderHub();
    expect(useAcademyStore.getState().activeVariant).toBe('standard');
    expect(theorySwitchVariant).toHaveBeenCalledTimes(1);
    expect(theorySwitchVariant).toHaveBeenCalledWith('standard');
    expect(theoryVariant).toBe('standard');
  });

  it('理论快照未就绪时不推荐未读章，可推下一实战并提示关系资料暂不可用', () => {
    registerTheoryDataSource({
      findNextChapter: () => null,
      subscribe: () => () => {},
    });
    const { container } = renderHub();
    expect(container.querySelector('[data-hub-guidance="practice"]')).toBeTruthy();
    expect(container.querySelector('[data-hub-action="next"]')!.getAttribute('href')).toBe('/lesson/l1-basics');
    expect(container.textContent).toContain('学习关联资料暂不可用');
  });

  it('关系资料不可用时仍推荐可访问实战并如实说明', () => {
    relationMock.getLessonRelations.mockReturnValue({ status: 'unavailable', variant: 'standard', items: [] });
    const { container } = renderHub();
    expect(container.querySelector('[data-hub-guidance="practice"]')).toBeTruthy();
    expect(container.querySelector('[data-hub-action="next"]')!.getAttribute('href')).toBe('/lesson/l1-basics');
    expect(container.querySelector('[data-hub-relation-notice]')!.textContent).toContain('学习关联资料暂不可用');
  });

  it('关系存在但只有补充关系时仍推下一实战，不误报未关联', () => {
    relationMock.getLessonRelations.mockReturnValue({
      status: 'ok',
      variant: 'standard',
      items: [{
        variant: 'standard', chapterId: 't1-combinatorics', lessonId: 'l1-basics',
        type: 'extension', tier: 'supplementary', rationaleKey: 'relation.rationale.extension',
        source: 'both', isPrimary: false, typeKey: 'relation.types.extension',
      }],
    });
    const { container } = renderHub();
    expect(container.querySelector('[data-hub-guidance="practice"]')).toBeTruthy();
    expect(container.querySelector('[data-hub-action="next"]')!.getAttribute('href')).toBe('/lesson/l1-basics');
    expect(container.querySelector('[data-hub-relation-notice]')).toBeNull();
  });

  it('当前路线全部完成时如实说明，不给假 CTA，仍可打开完整地图', () => {
    theoryProgress = { ...EMPTY_SNAPSHOT, completedChapters: ['t1-combinatorics', 't1-variance'] };
    ACADEMY_PROGRESS.completedLessons = ['l1-basics', 'l5-bankroll'];
    try {
      const { container } = renderHub();
      expect(container.querySelector('[data-hub-guidance="done"]')).toBeTruthy();
      expect(container.querySelector('[data-hub-action="next"]')).toBeNull();
      expect(container.querySelector('[data-hub-action="all-courses"]')!.getAttribute('href')).toBe('/academy/tracks');
      expect(screen.getByText(/当前路线的学习任务已经完成/)).toBeTruthy();
      expect(container.querySelector('[data-hub-action="open-map"]')).toBeTruthy();
    } finally {
      ACADEMY_PROGRESS.completedLessons.length = 0;
    }
  });
});

describe('CourseHub 按需完整地图', () => {
  it('?view=map 渲染完整地图：阶段、双泳道、掌握度、覆盖率、目录，不重复任务卡', () => {
    const { container } = renderHub('/lesson?view=map');
    expect(container.querySelector('[data-hub-view="task"]')).toBeNull();
    expect(container.querySelector('[data-hub-guidance]')).toBeNull();
    expect(screen.getByText('阶段路径')).toBeTruthy();
    expect(container.querySelector('#hub-stage-1')).toBeTruthy();
    expect(container.querySelector('#hub-stage-4')).toBeTruthy();
    expect(container.querySelector('a[href="/theory/chapter/t1-combinatorics"]')).toBeTruthy();
    expect(container.querySelector('a[href="/lesson/l1-basics"]')).toBeTruthy();
    expect(container.querySelector('[data-hub-lane="practice"] a[aria-current="step"]')?.getAttribute('href')).toBe('/lesson/l1-basics');
    expect(container.querySelector('a[href="/academy"]')).toBeTruthy();
    expect(container.querySelector('a[href="/theory"]')).toBeTruthy();
    expect(screen.getByRole('heading', { name: '理论 · 实战覆盖' })).toBeTruthy();
    expect(screen.getByText('章已关联实战')).toBeTruthy();
    expect(screen.getByRole('heading', { name: '概念掌握' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: '课程目录' })).toBeTruthy();
    expect(container.querySelector('[data-hub-action="next"]')).toBeNull();
    expect(container.querySelector('[data-hub-action="back-to-task"]')).toBeTruthy();
  });

  it('地图阶段卡保持闭环步骤 01 概念 / 02 实战 / 03 自查与双环播报', () => {
    const { container } = renderHub('/lesson?view=map');
    const stage1 = container.querySelector('#hub-stage-1');
    expect(stage1!.textContent).toContain('01');
    expect(stage1!.textContent).toContain('02');
    expect(stage1!.textContent).toContain('03');
    expect(stage1!.textContent).toContain('自查与认证');
    expect(stage1!.querySelector('a[href="/academy#assessment"]')).toBeTruthy();
    expect(screen.getAllByRole('img', { name: '概念 0/1' }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('img', { name: '实战 0/1' }).length).toBeGreaterThan(0);
  });

  it('地图用建议性措辞显示规范关系，不出现内部标签', () => {
    const { container } = renderHub('/lesson?view=map');
    const stage1 = container.querySelector('#hub-stage-1')!;
    expect(stage1.textContent).toContain('主要对应');
    expect(stage1.textContent).toContain('建议先读');
    expect(stage1.textContent).not.toContain('主关联');
    expect(stage1.textContent).not.toContain('先修概念');
  });

  it('阶段泳道链接携带 hub 来源与阶段序号', () => {
    const { container } = renderHubWithProbe('/lesson?view=map');
    fireEvent.click(container.querySelector('#hub-stage-1 a[href="/theory/chapter/t1-combinatorics"]')!);
    expect(JSON.parse(screen.getByTestId('location').textContent ?? '{}')).toMatchObject({
      path: '/theory/chapter/t1-combinatorics', state: { courseFrom: { source: 'hub', stageIndex: 1 } },
    });
  });

  it('从任务卡进入地图再回到当前任务，查询参数清空且目标仍一致', () => {
    const view = renderHubWithProbe();
    const target = view.container.querySelector('[data-hub-guidance]')!.getAttribute('data-hub-target');
    fireEvent.click(view.container.querySelector('[data-hub-action="open-map"]')!);
    expect(JSON.parse(screen.getByTestId('location').textContent ?? '{}')).toMatchObject({ path: '/lesson', search: '?view=map' });
    expect(document.querySelector('#hub-stage-1')).toBeTruthy();
    fireEvent.click(document.querySelector('[data-hub-action="back-to-task"]')!);
    expect(JSON.parse(screen.getByTestId('location').textContent ?? '{}')).toMatchObject({ path: '/lesson', search: '' });
    expect(document.querySelector('[data-hub-guidance]')!.getAttribute('data-hub-target')).toBe(target);
  });

  it('带 #hub-stage-N 进入时首帧即地图并滚动到对应阶段卡', async () => {
    const { container } = renderHub('/lesson#hub-stage-4');
    expect(container.querySelector('[data-hub-guidance]')).toBeNull();
    const target = container.querySelector('#hub-stage-4');
    expect(target).toBeTruthy();
    await waitFor(() => expect(scrollCalls.length).toBeGreaterThan(0));
    expect(scrollCalls[0]!.el).toBe(target);
    expect(scrollCalls[0]!.options).toMatchObject({ behavior: 'smooth', block: 'start' });
  });

  it('阶段数据晚于挂载到达时仍会滚动到锚点（回归：冷启动深链）', async () => {
    let stages: { stages: AcademyLearningStage[] } = { stages: [] };
    registerAcademyDataSource({
      findNextLesson: () => null,
      getLessonMeta: (id) => ({ id, title: id, level: 1 }),
      getAcademyProgressSnapshot: () => ACADEMY_PROGRESS,
      getLessonAttemptsSnapshot: () => ACADEMY_ATTEMPTS,
      getLearningStagesSnapshot: () => stages,
      subscribe: () => () => {},
    });
    const view = renderHub('/lesson#hub-stage-4');
    expect(view.container.querySelector('#hub-stage-4')).toBeNull();
    expect(scrollCalls).toHaveLength(0);
    stages = ACADEMY_STAGES;
    view.rerender(<MemoryRouter initialEntries={['/lesson#hub-stage-4']}><CourseHub /></MemoryRouter>);
    await waitFor(() => expect(view.container.querySelector('#hub-stage-4')).toBeTruthy());
    await waitFor(() => expect(scrollCalls.length).toBeGreaterThan(0));
    expect(scrollCalls[0]!.el).toBe(view.container.querySelector('#hub-stage-4'));
  });

  it('短牌没有理论锚点时地图显示概念待补充，实战仍在且不呈自查步骤', () => {
    const original = STAGES.map((item) => item.theoryChapterIds);
    const originalLessons = STAGES.map((item) => item.lessonIds);
    STAGES.forEach((item) => { item.theoryChapterIds = []; });
    STAGES[0]!.lessonIds = ['l1sd-basics'];
    STAGES[1]!.lessonIds = ['l5sd-bankroll'];
    setBasics(true, 'short-deck');
    try {
      const { container } = renderHub('/lesson?view=map');
      expect(screen.getAllByText(/概念关联待补充/).length).toBeGreaterThan(0);
      expect(container.querySelector('#hub-stage-1 a[href="/lesson/l1sd-basics"]')).toBeTruthy();
      expect(container.querySelector('a[href="/academy#assessment"]')).toBeNull();
    } finally {
      STAGES.forEach((item, index) => {
        item.theoryChapterIds = original[index] ?? [];
        item.lessonIds = originalLessons[index] ?? [];
      });
    }
  });
});

describe('CourseHub 空阶段与超时出口', () => {
  it('阶段为空先显示骨架，10 秒后说明并提供重试与两院地图链接', () => {
    vi.useFakeTimers();
    const emptyStages = { stages: [] as AcademyLearningStage[] };
    registerAcademyDataSource({
      findNextLesson: () => null,
      getLessonMeta: (id) => ({ id, title: id, level: 1 }),
      getAcademyProgressSnapshot: () => ACADEMY_PROGRESS,
      getLessonAttemptsSnapshot: () => ACADEMY_ATTEMPTS,
      getLearningStagesSnapshot: () => emptyStages,
      subscribe: () => () => {},
    });
    const { container } = renderHub();
    expect(container.querySelector('[data-hub-state="unavailable"]')).toBeNull();
    expect(container.querySelector('[data-hub-guidance]')).toBeNull();
    act(() => { vi.advanceTimersByTime(10_000); });
    expect(container.querySelector('[data-hub-state="unavailable"]')).toBeTruthy();
    expect(container.textContent).toContain('课程阶段暂不可用');
    expect([...container.querySelectorAll('button')].some((b) => b.textContent?.includes('重试'))).toBe(true);
    expect(container.querySelector('a[href="/academy"]')).toBeTruthy();
    expect(container.querySelector('a[href="/theory"]')).toBeTruthy();
    expect(container.querySelector('[data-hub-action="next"]')).toBeNull();
  });
});
