import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CourseAccessBranch } from '@/shared/types/academyDataSource';
import type { CourseNextStage, ResolveCourseNextInput } from '@/shared/types/courseNext';
import { resolveCourseNext, resolveNextLessonId } from './courseNext';
import type { CourseAccessStage } from './courseRelationAccess';

const relations = vi.hoisted(() => ({
  getLessonRelations: vi.fn<typeof import('@/shared/utils/courseRelationGraph').getLessonRelations>(),
}));
vi.mock('./courseRelationGraph', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./courseRelationGraph')>();
  return { ...actual, getLessonRelations: relations.getLessonRelations };
});

beforeEach(() => {
  relations.getLessonRelations.mockReset();
  relations.getLessonRelations.mockReturnValue({ status: 'empty', variant: 'standard', items: [] });
});

type PrimaryType = 'prerequisite' | 'application';

function relationRead(lessonId: string, chapterId: string, type: PrimaryType = 'prerequisite', tier: 'primary' | 'supplementary' = 'primary') {
  return {
    status: 'ok' as const,
    variant: 'standard' as const,
    items: [{
      variant: 'standard' as const,
      chapterId,
      lessonId,
      type,
      tier,
      rationaleKey: 'relation.rationale.' + type,
      source: 'lesson-meta' as const,
      isPrimary: tier === 'primary',
      typeKey: 'relation.types.' + type,
    }],
  };
}

function stage(overrides: Partial<CourseNextStage> = {}): CourseNextStage {
  const lessonIds = overrides.lessonIds ?? ['l1-position'];
  return {
    id: 'l1', index: 1, level: 1, titleKey: 'dashboard.path.stage1', lessonIds,
    nonExemptLessonIds: lessonIds, theoryChapterIds: ['t1-combinatorics'], supplementalChapterIds: [],
    unlocked: true, current: true, exempt: false, ...overrides,
  };
}

const ACCESSIBLE_CHAPTERS = new Set(['t1-combinatorics', 't3-position-value']);
const BASE: ResolveCourseNextInput = {
  stages: [stage()], variant: 'standard', completedLessons: [], completedChapters: [],
  dueReviewCounts: { theory: 0, generic: 0 }, theoryReady: true, basicsCompleted: true,
  accessibleChapterIds: ACCESSIBLE_CHAPTERS,
};
const resolve = (patch: Partial<ResolveCourseNextInput> = {}) => resolveCourseNext({ ...BASE, ...patch });
const DONE = { kind: 'done', id: 'hub-done', route: '/academy/tracks', reason: { kind: 'allDone' }, completionKind: 'none' };
const POSITION_STAGE = stage({ lessonIds: ['l1-position'], nonExemptLessonIds: ['l1-position'], theoryChapterIds: ['t3-position-value'] });
const PRACTICE = {
  kind: 'practice', id: 'hub-practice-l1-position', route: '/lesson/l1-position', reason: { kind: 'nextLesson' },
  completionKind: 'lesson', stageTitleKey: 'dashboard.path.stage1', targetId: 'l1-position', stageIndex: 1,
};
const PREPARE = {
  kind: 'concept', id: 'hub-prepare-t3-position-value', route: '/theory/chapter/t3-position-value',
  reason: { kind: 'preparePractice', chapterId: 't3-position-value', lessonId: 'l1-position' },
  completionKind: 'chapter', stageTitleKey: 'dashboard.path.stage1', chapterId: 't3-position-value',
  targetId: 't3-position-value', stageIndex: 1,
};

describe('resolveCourseNext 主线顺序：基础 → 阻塞 → 合并复习 → 主线', () => {
  it('基础入门优先于空阶段、到期复习与理论未就绪', () => {
    expect(resolve({ basicsCompleted: false })).toEqual({
      kind: 'basics', id: 'hub-basics', route: '/academy/basics', reason: { kind: 'basics' }, completionKind: 'basics',
    });
    expect(resolve({ basicsCompleted: false, stages: [], dueReviewCounts: { theory: 3, generic: 2 } }).kind).toBe('basics');
    expect(resolve({ basicsCompleted: false, theoryReady: false }).kind).toBe('basics');
  });

  it('阶段为空返回 blocked，且先于到期复习判定', () => {
    expect(resolve({ stages: [] })).toEqual({
      kind: 'blocked', id: 'hub-blocked', route: '/academy', reason: { kind: 'blocked' }, completionKind: 'none',
    });
    expect(resolve({ stages: [], dueReviewCounts: { theory: 4, generic: 4 } }).kind).toBe('blocked');
  });

  it('理论 / 通用到期题合并为一张 /?review=all，数量非有限或非正归零', () => {
    expect(resolve({ dueReviewCounts: { theory: 2, generic: 1 } })).toEqual({
      kind: 'review', id: 'hub-review-all', route: '/?review=all',
      reason: { kind: 'review', theoryCount: 2, genericCount: 1 }, completionKind: 'review',
    });
    expect(resolve({ dueReviewCounts: { theory: Number.NaN, generic: Number.POSITIVE_INFINITY } }).kind).toBe('practice');
    expect(resolve({ dueReviewCounts: { theory: -2, generic: 0 } }).kind).toBe('practice');
    expect(resolve({ dueReviewCounts: { theory: Number.NaN, generic: 3 } }).reason).toEqual({ kind: 'review', theoryCount: 0, genericCount: 3 });
    expect(resolve({ dueReviewCounts: { theory: 1, generic: -1 } }).reason).toEqual({ kind: 'review', theoryCount: 1, genericCount: 0 });
  });
});

describe('resolveCourseNext 先读建议与练习证据', () => {
  it('无证据且主锚点为可访问未完成 prerequisite 时先读主章', () => {
    relations.getLessonRelations.mockReturnValue(relationRead('l1-position', 't3-position-value'));
    expect(resolve({ stages: [POSITION_STAGE] })).toEqual(PREPARE);
    expect(relations.getLessonRelations).toHaveBeenCalledWith('standard', 'l1-position');
  });

  it('证据矩阵：已有练习 / 完成证据时直接进入下一课，即使主锚点未读', () => {
    const stages = [POSITION_STAGE];
    const evidence: Partial<ResolveCourseNextInput>[] = [
      { lessonAttempts: { 'l1-position': { firstScore: 40 } } },
      { quizScores: { 'practice-l1-position': 0 } },
      { completedUnits: { 'l1-position': 1 } },
      { completedUnits: { 'l1-position': ['u1', 'u2'] } },
    ];
    for (const patch of evidence) {
      relations.getLessonRelations.mockReturnValue(relationRead('l1-position', 't3-position-value'));
      expect(resolve({ stages, ...patch })).toEqual(PRACTICE);
    }
  });

  it('普通首考分、其他课尝试、零 / 空 / 非有限单元数都不算练习证据，先读仍然出现', () => {
    const stages = [POSITION_STAGE];
    const noEvidence: Partial<ResolveCourseNextInput>[] = [
      { quizScores: { 'l1-position': 99 } },
      { lessonAttempts: { 'l1-basics': { firstScore: 20 } } },
      { completedUnits: { 'l1-position': 0 } },
      { completedUnits: { 'l1-position': -3 } },
      { completedUnits: { 'l1-position': Number.NaN } },
      { completedUnits: { 'l1-position': [] } },
      { completedUnits: { 'l1-position': undefined } },
      { quizScores: { 'practice-other': 50 } },
    ];
    for (const patch of noEvidence) {
      relations.getLessonRelations.mockReturnValue(relationRead('l1-position', 't3-position-value'));
      expect(resolve({ stages, ...patch })).toEqual(PREPARE);
    }
  });

  it('主锚点不是 prerequisite、仅有 supplemental、章不可访问或已完成、关系缺失时回落 nextLesson', () => {
    const stages = [POSITION_STAGE];
    relations.getLessonRelations.mockReturnValue(relationRead('l1-position', 't3-position-value', 'application'));
    expect(resolve({ stages })).toEqual(PRACTICE);
    relations.getLessonRelations.mockReturnValue(relationRead('l1-position', 't3-position-value', 'prerequisite', 'supplementary'));
    expect(resolve({ stages })).toEqual(PRACTICE);
    relations.getLessonRelations.mockReturnValue(relationRead('l1-position', 't3-position-value'));
    expect(resolve({ stages, accessibleChapterIds: new Set(['t1-combinatorics']) })).toEqual(PRACTICE);
    expect(resolve({ stages, completedChapters: ['t3-position-value'] })).toEqual(PRACTICE);
    for (const status of ['unavailable', 'empty', 'not-found'] as const) {
      relations.getLessonRelations.mockReturnValue({ status, variant: 'standard', items: [] });
      expect(resolve({ stages })).toEqual(PRACTICE);
    }
  });

  it('theoryReady=false 时跳过先读建议与纯理论下一章，直接练习或完成', () => {
    relations.getLessonRelations.mockReturnValue(relationRead('l1-position', 't3-position-value'));
    expect(resolve({ stages: [POSITION_STAGE], theoryReady: false })).toEqual(PRACTICE);
    expect(relations.getLessonRelations).not.toHaveBeenCalled();
    expect(resolve({ stages: [stage()], completedLessons: ['l1-position'], theoryReady: false })).toEqual(DONE);
  });
});

describe('resolveCourseNext 主线选择、下一章与完成态', () => {
  it('若无 current 标记，取首个有可访问未完成未免修课时的阶段；候选排除免修 / 已完成 / 不可访问', () => {
    const stages = [
      stage({ id: 'l1', index: 1, current: false, lessonIds: ['l1-basics'], nonExemptLessonIds: ['l1-basics'] }),
      stage({ id: 'l2', index: 2, current: false, lessonIds: ['l2-raise'], nonExemptLessonIds: ['l2-raise'] }),
    ];
    expect(resolve({ stages, completedLessons: ['l1-basics'], accessibleLessonIds: new Set(['l1-basics', 'l2-raise']) }).targetId).toBe('l2-raise');
    expect(resolve({ stages, accessibleLessonIds: new Set(['l2-raise']) }).targetId).toBe('l2-raise');
    expect(resolve({ stages, accessibleLessonIds: new Set<string>() })).toEqual({
      kind: 'concept', id: 'hub-concept-next-t1-combinatorics', route: '/theory/chapter/t1-combinatorics',
      reason: { kind: 'nextConcept' }, completionKind: 'chapter', stageTitleKey: 'dashboard.path.stage1',
      chapterId: 't1-combinatorics', targetId: 't1-combinatorics', stageIndex: 1,
    });
    const exemptStage = stage({ current: true, exempt: true, nonExemptLessonIds: [] });
    expect(resolve({ stages: [exemptStage] })).toMatchObject({ kind: 'concept', chapterId: 't1-combinatorics', reason: { kind: 'nextConcept' } });
    expect(resolve({ stages: [exemptStage], completedChapters: ['t1-combinatorics'] })).toEqual(DONE);
    const exemptLesson = stage({ lessonIds: ['l1-exempt', 'l1-keep'], nonExemptLessonIds: ['l1-keep'], nextLessonId: 'l1-exempt' });
    expect(resolve({ stages: [exemptLesson] }).targetId).toBe('l1-keep');
  });

  it('current.nextLessonId 在候选内时优先，否则回落首个候选', () => {
    const s = stage({ lessonIds: ['l1-a', 'l1-b'], nonExemptLessonIds: ['l1-a', 'l1-b'], nextLessonId: 'l1-b' });
    expect(resolve({ stages: [s] }).targetId).toBe('l1-b');
    const stale = stage({ lessonIds: ['l1-a', 'l1-b'], nonExemptLessonIds: ['l1-a', 'l1-b'], nextLessonId: 'l1-c' });
    expect(resolve({ stages: [stale] }).targetId).toBe('l1-a');
    const completedNext = stage({ lessonIds: ['l1-a', 'l1-b'], nonExemptLessonIds: ['l1-a', 'l1-b'], nextLessonId: 'l1-a' });
    expect(resolve({ stages: [completedNext], completedLessons: ['l1-a'] }).targetId).toBe('l1-b');
  });

  it('当前阶段课已读完时推荐可访问未读理论章，跳过已完成 / 不可访问 / 仅补充章', () => {
    const s = stage({
      lessonIds: ['l1-position'], nonExemptLessonIds: ['l1-position'],
      theoryChapterIds: ['t-done', 't-locked', 't-next', 't-later'], supplementalChapterIds: ['t-supplemental'],
    });
    const result = resolve({
      stages: [s], completedLessons: ['l1-position'], completedChapters: ['t-done'],
      accessibleChapterIds: new Set(['t-done', 't-next', 't-later', 't-supplemental']),
    });
    expect(result).toEqual({
      kind: 'concept', id: 'hub-concept-next-t-next', route: '/theory/chapter/t-next',
      reason: { kind: 'nextConcept' }, completionKind: 'chapter', stageTitleKey: 'dashboard.path.stage1',
      chapterId: 't-next', targetId: 't-next', stageIndex: 1,
    });
    const onlySupplemental = stage({
      lessonIds: ['l1-position'], nonExemptLessonIds: ['l1-position'],
      theoryChapterIds: [], supplementalChapterIds: ['t-supplemental'],
    });
    expect(resolve({
      stages: [onlySupplemental], completedLessons: ['l1-position'],
      accessibleChapterIds: new Set(['t-supplemental']),
    })).toEqual(DONE);
  });

  it('无 current 时按阶段顺序找首个解锁阶段的可访问未读章；锁定阶段不参与', () => {
    const stages = [
      stage({ id: 'l0', index: 1, current: false, unlocked: false, lessonIds: ['l1-zero'], nonExemptLessonIds: ['l1-zero'], theoryChapterIds: ['t-locked'] }),
      stage({ id: 'l1', index: 2, current: false, unlocked: true, lessonIds: ['l1-position'], nonExemptLessonIds: ['l1-position'], theoryChapterIds: ['t-done', 't-first'], titleKey: 'dashboard.path.stage2' }),
      stage({ id: 'l2', index: 3, current: false, unlocked: true, lessonIds: ['l2-x'], nonExemptLessonIds: ['l2-x'], theoryChapterIds: ['t-second'], titleKey: 'dashboard.path.stage3' }),
    ];
    const result = resolve({
      stages, completedLessons: ['l1-position'], completedChapters: ['t-done'],
      accessibleChapterIds: new Set(['t-locked', 't-first', 't-second']),
      accessibleLessonIds: new Set(['l1-position']),
    });
    expect(result.kind).toBe('concept');
    expect(result.chapterId).toBe('t-first');
    expect(result.targetId).toBe('t-first');
    expect(result.id).toBe('hub-concept-next-t-first');
    expect(result.stageIndex).toBe(2);
    expect(result.stageTitleKey).toBe('dashboard.path.stage2');
  });

  it('当前阶段已无可访问未读课与章时返回 done；纯概念收尾不依赖 complete 标记', () => {
    const s = stage({ lessonIds: ['l1-position'], nonExemptLessonIds: ['l1-position'], theoryChapterIds: ['t-done'] });
    expect(resolve({ stages: [s], completedLessons: ['l1-position'], completedChapters: ['t-done'] })).toEqual(DONE);
    expect(resolve({ stages: [POSITION_STAGE], completedLessons: ['l1-position'], completedChapters: ['t3-position-value'], theoryReady: false })).toEqual(DONE);
  });

  it('结果确定、为新对象且不修改任何输入', () => {
    relations.getLessonRelations.mockReturnValue(relationRead('l1-position', 't3-position-value'));
    const stages = [POSITION_STAGE];
    const accessibleChapterIds = new Set(['t3-position-value']);
    const completedLessons = ['l0-x'];
    const completedChapters = ['t0-x'];
    const lessonAttempts = {};
    const quizScores = {};
    const completedUnits = { 'l2-x': ['u1'] };
    const input: ResolveCourseNextInput = {
      stages, variant: 'standard', completedLessons, completedChapters,
      dueReviewCounts: { theory: 0, generic: 0 }, theoryReady: true, basicsCompleted: true,
      accessibleChapterIds, lessonAttempts, quizScores, completedUnits,
    };
    const first = resolveCourseNext(input);
    const second = resolveCourseNext(input);
    expect(first).toEqual(second);
    expect(first).not.toBe(second);
    expect(first).toEqual(PREPARE);
    expect(stages).toHaveLength(1);
    expect(stages[0]!.lessonIds).toEqual(['l1-position']);
    expect(completedLessons).toEqual(['l0-x']);
    expect(completedChapters).toEqual(['t0-x']);
    expect(Array.from(accessibleChapterIds)).toEqual(['t3-position-value']);
    expect(completedUnits).toEqual({ 'l2-x': ['u1'] });
    expect(lessonAttempts).toEqual({});
    expect(quizScores).toEqual({});
  });
});

describe('resolveNextLessonId 步进：门禁 / 免修 / L5+ 硬完成 / 分支隔离', () => {
  const L1: CourseAccessStage = { id: 'l1', level: 1, lessonIds: ['l1-basics', 'l1-position'] };
  const L2: CourseAccessStage = { id: 'l2', level: 2, prerequisiteStageIds: ['l1'], lessonIds: ['l2-raise'] };
  const L3: CourseAccessStage = { id: 'l3', level: 3, prerequisiteStageIds: ['l2'], lessonIds: ['l3-cbet'] };
  const L4: CourseAccessStage = { id: 'l4', level: 4, prerequisiteStageIds: ['l3'], lessonIds: ['l4-thin'] };
  const L5: CourseAccessStage = { id: 'l5', level: 5, prerequisiteStageIds: ['l4'], lessonIds: ['l5-gto'] };
  const L6: CourseAccessStage = { id: 'l6', level: 6, prerequisiteStageIds: ['l5'], lessonIds: ['l6-mtt'] };
  const STAGES = [L1, L2, L3, L4, L5, L6];
  const step = (patch: Partial<Parameters<typeof resolveNextLessonId>[0]> = {}) =>
    resolveNextLessonId({ stages: STAGES, variant: 'standard', completedLessons: [], basicsCompleted: true, ...patch });

  it('基础入门未完成返回 null；debug 旁路跳入门禁返回首课', () => {
    expect(step({ basicsCompleted: false })).toBeNull();
    expect(step({ basicsCompleted: false, debugUnlocked: true })).toBe('l1-basics');
  });

  it('按阶段顺序推进并跳过已完成课，前序阶段未完成时不返回后续阶段', () => {
    expect(step()).toBe('l1-basics');
    expect(step({ completedLessons: ['l1-basics'] })).toBe('l1-position');
    expect(step({ completedLessons: ['l1-basics', 'l1-position'] })).toBe('l2-raise');
  });

  it('L1–L4 免修跳过自身并向前放宽解锁路径；L5+ 不靠免修放行', () => {
    expect(step({ creditLevels: ['l1'] })).toBe('l2-raise');
    expect(step({ creditLevels: ['l1', 'l2', 'l3'] })).toBe('l4-thin');
    expect(step({ creditLevels: ['l1', 'l2', 'l3', 'l4'] })).toBeNull();
  });

  it('L5+ 不参与免修：即使 creditLevels 含 l5/l6，仍要求前序实际完成并按完成推进', () => {
    const completedThroughL4 = ['l1-basics', 'l1-position', 'l2-raise', 'l3-cbet', 'l4-thin'];
    expect(step({ completedLessons: completedThroughL4, creditLevels: ['l5', 'l6'] })).toBe('l5-gto');
    expect(step({ completedLessons: [...completedThroughL4, 'l5-gto'], creditLevels: ['l5', 'l6'] })).toBe('l6-mtt');
    expect(step({ completedLessons: [...completedThroughL4, 'l5-gto', 'l6-mtt'], creditLevels: ['l5', 'l6'] })).toBeNull();
  });

  it('课时级先修由 getAccessibleLessonIds 过滤：先修未完成时不返回该课', () => {
    const stages: CourseAccessStage[] = [
      { id: 'l1', level: 1, lessonIds: ['l1-basics'] },
      {
        id: 'l2', level: 2, prerequisiteStageIds: ['l1'], lessonIds: ['l2-prep', 'l2-raise'],
        lessonPrerequisites: { 'l2-raise': ['l2-prep'] },
      },
    ];
    expect(resolveNextLessonId({ stages, variant: 'standard', completedLessons: ['l1-basics'], basicsCompleted: true })).toBe('l2-prep');
    expect(resolveNextLessonId({ stages, variant: 'standard', completedLessons: ['l1-basics', 'l2-prep'], basicsCompleted: true })).toBe('l2-raise');
    expect(resolveNextLessonId({ stages, variant: 'standard', completedLessons: ['l1-basics', 'l2-raise'], basicsCompleted: true })).toBe('l2-prep');
  });

  it('独立分支课程不纳入主线步进；核心全部完成也不回退到分支', () => {
    const branches: CourseAccessBranch[] = [{ id: 'local', lessonIds: ['local-a', 'local-b'], alwaysAccessibleLessonIds: ['local-a'] }];
    const stages: CourseAccessStage[] = [{ id: 'l1', level: 1, lessonIds: ['l1-basics'] }];
    expect(resolveNextLessonId({ stages, variant: 'standard', completedLessons: [], basicsCompleted: true, branches })).toBe('l1-basics');
    expect(resolveNextLessonId({ stages, variant: 'standard', completedLessons: ['l1-basics'], basicsCompleted: true, branches })).toBeNull();
  });

  it('只返回当前变体可访问的主线课；debug 可放行全部', () => {
    const stages: CourseAccessStage[] = [{ id: 'l1', level: 1, lessonIds: ['l1sd-intro', 'l1-basics'] }];
    expect(resolveNextLessonId({ stages, variant: 'short-deck', completedLessons: [], basicsCompleted: true })).toBe('l1sd-intro');
    expect(resolveNextLessonId({ stages, variant: 'standard', completedLessons: [], basicsCompleted: true })).toBe('l1-basics');
  });

  it('不修改输入且重复调用结果一致', () => {
    const stages = [L1, L2, L5];
    const completedLessons = ['l1-basics'];
    const creditLevels = ['l3'];
    const first = resolveNextLessonId({ stages, variant: 'standard', completedLessons, creditLevels, basicsCompleted: true });
    const second = resolveNextLessonId({ stages, variant: 'standard', completedLessons, creditLevels, basicsCompleted: true });
    expect(first).toBe('l1-position');
    expect(second).toBe(first);
    expect(completedLessons).toEqual(['l1-basics']);
    expect(creditLevels).toEqual(['l3']);
    expect(stages).toHaveLength(3);
    expect(stages[0]!.lessonIds).toEqual(['l1-basics', 'l1-position']);
  });
});


