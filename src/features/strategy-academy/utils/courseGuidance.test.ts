import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ACADEMY_MASTERY_THRESHOLDS } from './academyMastery';
import type { HubStage } from './hubStages';
import { getAccessibleLessonIds } from '@/shared/utils/courseRelationAccess';
import { buildCourseGuidance, type BuildCourseGuidanceInput } from './courseGuidance';

const relations = vi.hoisted(() => ({
  getLessonRelations: vi.fn<typeof import('@/shared/utils/courseRelationGraph').getLessonRelations>(),
}));
vi.mock('@/shared/utils/courseRelationGraph', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/shared/utils/courseRelationGraph')>();
  return { ...actual, getLessonRelations: relations.getLessonRelations };
});

beforeEach(async () => {
  const actual = await vi.importActual<typeof import('@/shared/utils/courseRelationGraph')>('@/shared/utils/courseRelationGraph');
  relations.getLessonRelations.mockReset();
  relations.getLessonRelations.mockImplementation(actual.getLessonRelations);
});
afterEach(() => vi.restoreAllMocks());

function stage(overrides: Partial<HubStage> = {}): HubStage {
  return {
    id: 'journey-stage-1', index: 1, level: 1, titleKey: 'dashboard.path.stage1', subtitleKey: 'dashboard.path.stage1Sub',
    lessonIds: ['l1-basics'], theoryChapterIds: ['t1-combinatorics'], basicsChapterIds: [], supplementalChapterIds: [],
    doneLessons: 0, totalLessons: 1, doneChapters: 0, totalChapters: 1,
    unlocked: true, current: true, complete: false, exempt: false, lockedChapterIds: [], theoryKnown: true, theoryUnavailable: false,
    ...overrides,
  };
}
const BASE: BuildCourseGuidanceInput = {
  stages: [stage()], variant: 'standard', completedLessons: [], completedChapters: [], conceptScores: {},
  dueReviewCounts: { theory: 0, generic: 0 }, theoryReady: true, basicsCompleted: true,
  accessibleChapterIds: new Set(['t1-combinatorics', 't1-sixmax-table', 't3-position-value', 't2-pot-odds']),
};
const build = (patch: Partial<BuildCourseGuidanceInput> = {}) => buildCourseGuidance({ ...BASE, ...patch });

describe('buildCourseGuidance 优先级与回退', () => {
  it('基础入门最先，即使阶段为空；优先于到期复习', () => {
    const g = build({ basicsCompleted: false, dueReviewCounts: { theory: 5, generic: 1 } });
    expect(g).toMatchObject({ kind: 'basics', route: '/academy/basics', completionKind: 'basics', reason: { kind: 'basics' } });
    expect(g.stageIndex).toBeUndefined();
    expect(build({ basicsCompleted: false, stages: [] }).kind).toBe('basics');
  });

  it('理论复习 → 通用复习 → 弱概念 → 弱实战 → 下一课 → 未读章 → 完成', () => {
    const stages = [stage({ lessonIds: ['l1-basics', 'l1-position'], theoryChapterIds: ['t1-combinatorics', 't3-position-value'] })];
    expect(build({ stages, dueReviewCounts: { theory: 2, generic: 1 } })).toMatchObject({ kind: 'review', route: '/theory/review', reason: { kind: 'reviewTheory', count: 2 } });
    expect(build({ stages, dueReviewCounts: { theory: 0, generic: 1 } })).toMatchObject({ kind: 'review', route: '/', reason: { kind: 'reviewGeneric', count: 1 } });
    expect(build({ stages, conceptScores: { 't3-position-value': 41 } })).toMatchObject({ kind: 'concept', targetId: 't3-position-value', stageIndex: 1, reason: { kind: 'weakConcept' } });
    expect(build({ stages, lessonScores: { 'l1-basics': 30, 'l1-position': 40 } })).toMatchObject({ kind: 'practice', targetId: 'l1-basics', reason: { kind: 'weakLesson' } });
    expect(build({ stages, completedChapters: ['t1-combinatorics'] })).toMatchObject({ kind: 'practice', targetId: 'l1-basics', reason: { kind: 'nextLesson' } });
    expect(build({ stages, completedLessons: ['l1-basics', 'l1-position'], completedChapters: ['t1-combinatorics'] })).toMatchObject({ kind: 'concept', targetId: 't3-position-value', reason: { kind: 'nextConcept' } });
    expect(build({ stages, completedLessons: ['l1-basics', 'l1-position'], completedChapters: ['t3-position-value', 't1-combinatorics'] })).toMatchObject({ kind: 'done', route: '/academy/tracks', reason: { kind: 'allDone' } });
  });

  it('弱概念优先于弱实战；同分按输入顺序保留首个', () => {
    const stages = [stage({ lessonIds: ['l1-basics', 'l1-position'], theoryChapterIds: ['t1-combinatorics', 't3-position-value'] })];
    const g = build({ stages, lessonScores: { 'l1-basics': 30 }, conceptScores: { 't3-position-value': 40 } });
    expect(g.kind).toBe('concept');
    expect(build({ stages, lessonScores: { 'l1-basics': 30, 'l1-position': 30 } }).targetId).toBe('l1-basics');
    expect(build({ stages, conceptScores: { 't1-combinatorics': 20, 't3-position-value': 20 } }).targetId).toBe('t1-combinatorics');
  });

  it('弱分阈值直接引用 ACADEMY_MASTERY_THRESHOLDS.passing，等于阈值不算弱项', () => {
    const stages = [stage()];
    const passing = ACADEMY_MASTERY_THRESHOLDS.passing;
    const weak = build({ stages, conceptScores: { 't1-combinatorics': passing - 0.001 } });
    expect(weak.reason).toEqual({ kind: 'weakConcept', score: passing - 0.001, threshold: passing });
    expect(build({ stages, conceptScores: { 't1-combinatorics': passing } }).reason.kind).not.toBe('weakConcept');
    expect(build({ stages, lessonScores: { 'l1-basics': passing } }).reason.kind).not.toBe('weakLesson');
    expect(build({ stages, lessonScores: { 'l1-basics': passing - 1 } }).reason).toEqual({ kind: 'weakLesson', score: passing - 1, threshold: passing });
  });

  it('阶段为空返回 blocked；完成后保持 done，不循环推荐', () => {
    expect(build({ stages: [] })).toMatchObject({ kind: 'blocked', route: '/academy', completionKind: 'none' });
    const finished = build({ stages: [stage({ complete: true, current: false, doneLessons: 1, doneChapters: 1 })], completedLessons: ['l1-basics'], completedChapters: ['t1-combinatorics'] });
    expect(finished.kind).toBe('done');
    expect(build({ ...{ stages: [stage({ complete: true, current: false })], completedLessons: ['l1-basics'], completedChapters: ['t1-combinatorics'] } })).toEqual(finished);
  });

  it('没有 current 阶段时仍可在已解锁阶段收尾未读概念，锁定阶段不读', () => {
    const locked = stage({ id: 'journey-stage-3', index: 3, unlocked: false, current: false, complete: true, theoryChapterIds: ['t9-locked'], lessonIds: ['l9-a'] });
    const s1 = stage({ complete: true, current: false, theoryChapterIds: ['t1-combinatorics'], lessonIds: ['l1-basics'] });
    const g = build({ stages: [s1, locked], completedLessons: ['l1-basics'] });
    expect(g).toMatchObject({ kind: 'concept', targetId: 't1-combinatorics', stageIndex: 1 });
    expect(build({ stages: [s1, locked], completedLessons: ['l1-basics'], completedChapters: ['t1-combinatorics'] }).kind).toBe('done');
  });

  it('锁定章不进入弱概念或下一章候选；可访问章为空时 done', () => {
    const stages = [stage({ theoryChapterIds: ['t9-locked', 't1-combinatorics'] })];
    expect(build({ stages, conceptScores: { 't9-locked': 5, 't1-combinatorics': 40 }, accessibleChapterIds: new Set(['t1-combinatorics']) }).targetId).toBe('t1-combinatorics');
    const none = build({ stages, accessibleChapterIds: new Set<string>(), lessonScores: {}, completedLessons: ['l1-basics'] });
    expect(none.kind).toBe('done');
  });

  it('同一输入返回相等而独立的对象；没有状态变异', () => {
    const conceptScores = { 't1-combinatorics': 30 };
    const s = stage({});
    const a = build({ stages: [s], conceptScores });
    const b = build({ stages: [s], conceptScores });
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    expect(conceptScores).toEqual({ 't1-combinatorics': 30 });
    expect(s).toEqual(stage());
  });

  it('theoryReady=false 跳过概念弱项和未读章，仍可推荐实战', () => {
    const g = build({ theoryReady: false, conceptScores: { 't1-combinatorics': 1 } });
    expect(g).toMatchObject({ kind: 'practice', targetId: 'l1-basics', reason: { kind: 'nextLesson' } });
    const noCurrentChapters = build({ theoryReady: false, stages: [stage({ complete: true, current: false })], completedLessons: ['l1-basics'] });
    expect(noCurrentChapters.kind).toBe('done');
  });

  it('复习数量非有限值视为缺失，落到下一个可用候选', () => {
    const g = build({ dueReviewCounts: { theory: Number.NaN, generic: 2 } });
    expect(g.reason).toEqual({ kind: 'reviewGeneric', count: 2 });
    expect(build({ dueReviewCounts: { theory: 0, generic: Number.POSITIVE_INFINITY } }).kind).not.toBe('review');
    expect(build({ dueReviewCounts: { theory: 1, generic: Number.NaN } }).reason).toEqual({ kind: 'reviewTheory', count: 1 });
  });

  it('迁移回归：只有主线动作带阶段 index，复习与收尾不带；弱课理由带真实分数与阈值', () => {
    const stages = [stage({ lessonIds: ['l1-basics', 'l1-position'] })];
    expect(build({ stages, dueReviewCounts: { theory: 2, generic: 0 } }).stageIndex).toBeUndefined();
    expect(build({ stages, dueReviewCounts: { theory: 0, generic: 1 } }).stageIndex).toBeUndefined();
    const weakLesson = build({ stages, lessonScores: { 'l1-position': 50 } });
    expect(weakLesson).toMatchObject({ kind: 'practice', route: '/lesson/l1-position', stageIndex: 1, reason: { kind: 'weakLesson', score: 50, threshold: 60 } });
    const weakConcept = build({ stages, conceptScores: { 't1-combinatorics': 45 } });
    expect(weakConcept).toMatchObject({ kind: 'concept', stageIndex: 1, reason: { kind: 'weakConcept', score: 45, threshold: 60 } });
    const secondStage = stage({ id: 'journey-stage-2', index: 2, lessonIds: ['l2-a'], theoryChapterIds: ['t2-a'] });
    expect(build({ stages: [secondStage] }).stageIndex).toBe(2);
  });

  it('迁移回归：基础未完成不污染阶段 index；完成 / blocked 也不带', () => {
    expect(build({ basicsCompleted: false, stages: [stage()] }).stageIndex).toBeUndefined();
    const done = build({ stages: [stage({ complete: true, current: false })], completedLessons: ['l1-basics'], completedChapters: ['t1-combinatorics'] });
    expect(done.stageIndex).toBeUndefined();
    expect(build({ stages: [] }).stageIndex).toBeUndefined();
  });

  it('迁移回归：弱概念优先于段内弱实战，且弱项都只来自当前阶段的输入', () => {
    const stages = [stage({ lessonIds: ['l1-basics', 'l1-position'], theoryChapterIds: ['t1-combinatorics', 't3-position-value'] })];
    const g = build({ stages, lessonScores: { 'l1-basics': 30 }, conceptScores: { 't3-position-value': 40 } });
    expect(g).toMatchObject({ kind: 'concept', targetId: 't3-position-value' });
    const otherStageWeak = build({
      stages,
      completedLessons: ['l1-basics', 'l1-position'],
      completedChapters: ['t1-combinatorics'],
      conceptScores: { 't9-other-stage': 1 },
    });
    expect(otherStageWeak.reason.kind).toBe('nextConcept');
    expect(otherStageWeak.targetId).toBe('t3-position-value');
  });
});

describe('buildCourseGuidance 先读建议与证据', () => {
  it('下一实战无证据且主锚点可读未完成时为准备实战先读主章', () => {
    const g = build();
    expect(g).toMatchObject({ kind: 'concept', route: '/theory/chapter/t1-combinatorics', targetId: 't1-combinatorics', stageIndex: 1, completionKind: 'chapter' });
    expect(g.reason).toEqual({ kind: 'preparePractice', chapterId: 't1-combinatorics', lessonId: 'l1-basics' });
  });

  it('章已完成、或该课有首次/重考试图、最高分或完成证据时直接实战', () => {
    expect(build({ completedChapters: ['t1-combinatorics'] })).toMatchObject({ kind: 'practice', targetId: 'l1-basics', reason: { kind: 'nextLesson' } });
    expect(build({ lessonAttempts: { 'l1-basics': { attempts: 1, firstScore: 20 } } })).toMatchObject({ kind: 'practice', targetId: 'l1-basics' });
    expect(build({ quizScores: { 'l1-basics': 40 } })).toMatchObject({ kind: 'practice', targetId: 'l1-basics' });
    expect(build({ completedLessons: ['l1-basics'], stages: [stage({ nextLessonId: 'l1-basics' })] })).toMatchObject({ kind: 'practice', targetId: 'l1-basics' });
  });

  it('theoryReady=false、主章不可访问、关系缺失时不猜锚点，直接推荐可访问实战', () => {
    expect(build({ theoryReady: false }).kind).toBe('practice');
    expect(build({ accessibleChapterIds: new Set<string>() }).kind).toBe('practice');
    for (const status of ['unavailable', 'empty', 'not-found'] as const) {
      relations.getLessonRelations.mockReturnValueOnce({ status, variant: 'standard', items: [] });
      expect(build()).toMatchObject({ kind: 'practice', targetId: 'l1-basics' });
    }
    // 关系 ok 但只有补充锚点（无 primary）也不猜
    relations.getLessonRelations.mockReturnValueOnce({
      status: 'ok', variant: 'standard', items: [{ variant: 'standard', chapterId: 't1-sixmax-table', lessonId: 'l1-basics', type: 'application', tier: 'supplementary', rationaleKey: 'relation.rationale.application', source: 'lesson-meta', isPrimary: false, typeKey: 'relation.types.application' }],
    });
    expect(build().kind).toBe('practice');
  });

  it('先读只影响推荐，不参与可访问课时的判定', () => {
    const stages = [{ id: 's1', level: 1, lessonIds: ['l1-basics'], theoryChapterIds: ['t1-combinatorics'] }];
    const progress = { basicsCompleted: true, completedLessons: [] as string[] };
    const before = [...getAccessibleLessonIds(stages, progress, 'standard')];
    const g = build();
    expect(g.kind).toBe('concept');
    expect([...getAccessibleLessonIds(stages, progress, 'standard')]).toEqual(before);
    expect(before).toContain('l1-basics');
  });

  it('跨变体：short-deck 主章不属于 standard 时直接实战，不回退 standard 锚点', () => {
    const g = build({ variant: 'short-deck', stages: [stage({ lessonIds: ['l1sd-combinatorics'], theoryChapterIds: ['t1sd-combinatorics'] })] });
    expect(g).toMatchObject({ kind: 'practice', targetId: 'l1sd-combinatorics' });
    expect(g.reason).toEqual({ kind: 'nextLesson' });
  });
});
