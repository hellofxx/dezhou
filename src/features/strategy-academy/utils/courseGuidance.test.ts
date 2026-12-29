import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { HubStage } from './hubStages';
import { getAccessibleLessonIds } from '@/shared/utils/courseRelationAccess';
import { resolveCourseNext } from '@/shared/utils/courseNext';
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
  const lessonIds = overrides.lessonIds ?? ['l1-basics'];
  return {
    id: 'journey-stage-1', index: 1, level: 1, titleKey: 'dashboard.path.stage1', subtitleKey: 'dashboard.path.stage1Sub',
    lessonIds, nonExemptLessonIds: lessonIds, theoryChapterIds: ['t1-combinatorics'], basicsChapterIds: [], supplementalChapterIds: [],
    doneLessons: 0, totalLessons: 1, doneChapters: 0, totalChapters: 1,
    unlocked: true, current: true, complete: false, exempt: false, lockedChapterIds: [], theoryKnown: true, theoryUnavailable: false,
    ...overrides,
  };
}
const BASE: BuildCourseGuidanceInput = {
  stages: [stage()], variant: 'standard', completedLessons: [], completedChapters: [],
  dueReviewCounts: { theory: 0, generic: 0 }, theoryReady: true, basicsCompleted: true,
  accessibleChapterIds: new Set(['t1-combinatorics', 't1-sixmax-table', 't3-position-value', 't2-pot-odds']),
};
const build = (patch: Partial<BuildCourseGuidanceInput> = {}) => buildCourseGuidance({ ...BASE, ...patch });

function primaryRead(lessonId: string, chapterId: string, type: 'prerequisite' | 'application') {
  return {
    status: 'ok' as const, variant: 'standard' as const,
    items: [{
      variant: 'standard' as const, chapterId, lessonId, type, tier: 'primary' as const,
      rationaleKey: `relation.rationale.${type}`, source: 'lesson-meta' as const, isPrimary: true, typeKey: `relation.types.${type}`,
    }],
  };
}

const DONE = { kind: 'done', id: 'hub-done', route: '/academy/tracks', reason: { kind: 'allDone' }, completionKind: 'none' } as const;

describe('buildCourseGuidance 基础 / 复习 / 阻塞', () => {
  it('薄适配器直接委托 resolveCourseNext', () => {
    const input = { ...BASE, dueReviewCounts: { theory: 2, generic: 1 } };
    expect(buildCourseGuidance(input)).toEqual(resolveCourseNext(input));
  });

  it('基础入门最先，即使阶段为空；优先于到期复习', () => {
    const g = build({ basicsCompleted: false, dueReviewCounts: { theory: 5, generic: 1 } });
    expect(g).toEqual({ kind: 'basics', id: 'hub-basics', route: '/academy/basics', reason: { kind: 'basics' }, completionKind: 'basics' });
    expect(g.stageIndex).toBeUndefined();
    expect(build({ basicsCompleted: false, stages: [] }).kind).toBe('basics');
  });

  it('阶段为空返回 blocked，不带 stageIndex', () => {
    expect(build({ stages: [] })).toEqual({ kind: 'blocked', id: 'hub-blocked', route: '/academy', reason: { kind: 'blocked' }, completionKind: 'none' });
  });

  it('到期复习合并为单卡：理论与通用同走 /?review=all，总在主线任务之前', () => {
    expect(build({ dueReviewCounts: { theory: 2, generic: 1 } })).toEqual({
      kind: 'review', id: 'hub-review-all', route: '/?review=all', reason: { kind: 'review', theoryCount: 2, genericCount: 1 }, completionKind: 'review',
    });
    expect(build({ dueReviewCounts: { theory: 0, generic: 3 } }).reason).toEqual({ kind: 'review', theoryCount: 0, genericCount: 3 });
  });

  it('复习数量只计有限正值；非有限、零或负数归零后回落主线', () => {
    expect(build({ dueReviewCounts: { theory: Number.NaN, generic: 2 } }).reason).toEqual({ kind: 'review', theoryCount: 0, genericCount: 2 });
    expect(build({ dueReviewCounts: { theory: Number.POSITIVE_INFINITY, generic: 2 } }).reason).toEqual({ kind: 'review', theoryCount: 0, genericCount: 2 });
    expect(build({ dueReviewCounts: { theory: 1, generic: Number.NaN } }).reason).toEqual({ kind: 'review', theoryCount: 1, genericCount: 0 });
    expect(build({ dueReviewCounts: { theory: -1, generic: Number.POSITIVE_INFINITY } }).kind).toBe('practice');
  });
});

const positionStage = (overrides: Partial<HubStage> = {}) => stage({
  lessonIds: ['l1-position'], theoryChapterIds: ['t3-position-value'], ...overrides,
});

describe('buildCourseGuidance 先读建议与练习证据', () => {
  const stages = [positionStage()];
  const practice = { kind: 'practice', targetId: 'l1-position', reason: { kind: 'nextLesson' }, route: '/lesson/l1-position' };
  const prepare = {
    kind: 'concept', targetId: 't3-position-value', route: '/theory/chapter/t3-position-value',
    reason: { kind: 'preparePractice', chapterId: 't3-position-value', lessonId: 'l1-position' },
  };

  it('主锚点为 prerequisite 型且可读未完成时，为准备实战先读主章', () => {
    expect(build({ stages })).toEqual({
      kind: 'concept', id: 'hub-prepare-t3-position-value', route: '/theory/chapter/t3-position-value',
      reason: { kind: 'preparePractice', chapterId: 't3-position-value', lessonId: 'l1-position' },
      completionKind: 'chapter', stageTitleKey: 'dashboard.path.stage1', chapterId: 't3-position-value', targetId: 't3-position-value', stageIndex: 1,
    });
  });

  it('l1-basics 主锚点仅为 application：不先读组合计数，直接推荐规则与牌型实战', () => {
    expect(build()).toMatchObject({ kind: 'practice', targetId: 'l1-basics', reason: { kind: 'nextLesson' } });
    const read = relations.getLessonRelations('standard', 'l1-basics');
    expect(read.status).toBe('ok');
    if (read.status === 'ok') expect(read.items.find((item) => item.tier === 'primary')?.type).toBe('application');
  });

  it('章已完成、尝试记录、practice 小测分、已完成单元都算证据，直接实战', () => {
    const withEvidence: Partial<BuildCourseGuidanceInput>[] = [
      { completedChapters: ['t3-position-value'] },
      { lessonAttempts: { 'l1-position': { attempts: 1, firstScore: 20 } } },
      { quizScores: { 'practice-l1-position': 40 } },
      { completedUnits: { 'l1-position': 1 } },
      { completedUnits: { 'l1-position': ['u1', 'u2'] } },
    ];
    for (const input of withEvidence) expect(build({ stages, ...input })).toMatchObject(practice);
  });

  it('普通 quizScores、其他课尝试、空数组 / 0 / NaN 单元都不算练习证据', () => {
    const withoutEvidence: Partial<BuildCourseGuidanceInput>[] = [
      { quizScores: { 'l1-position': 40 } },
      { lessonAttempts: { 'other-lesson': { attempts: 1 } } },
      { completedUnits: { 'l1-position': [] } },
      { completedUnits: { 'l1-position': 0 } },
      { completedUnits: { 'l1-position': Number.NaN } },
      { completedUnits: { 'l1-position': undefined } },
    ];
    for (const input of withoutEvidence) expect(build({ stages, ...input })).toMatchObject(prepare);
  });

  it('theoryReady=false、主章不可访问、关系缺失或仅补充锚点时不猜锚点，直接实战', () => {
    expect(build({ stages, theoryReady: false })).toMatchObject(practice);
    expect(build({ stages, accessibleChapterIds: new Set<string>() })).toMatchObject(practice);
    for (const status of ['unavailable', 'empty', 'not-found'] as const) {
      relations.getLessonRelations.mockReturnValueOnce({ status, variant: 'standard', items: [] });
      expect(build({ stages })).toMatchObject(practice);
    }
    relations.getLessonRelations.mockReturnValueOnce({
      status: 'ok', variant: 'standard',
      items: [{
        variant: 'standard', chapterId: 't1-sixmax-table', lessonId: 'l1-position', type: 'application', tier: 'supplementary',
        rationaleKey: 'relation.rationale.application', source: 'lesson-meta', isPrimary: false, typeKey: 'relation.types.application',
      }],
    });
    expect(build({ stages })).toMatchObject(practice);
    relations.getLessonRelations.mockReturnValueOnce(primaryRead('l1-position', 't1-combinatorics', 'application'));
    expect(build({ stages })).toMatchObject(practice);
  });

  it('先读只影响推荐，不参与可访问课时判定', () => {
    const accessStages = [{ id: 's1', level: 1, lessonIds: ['l1-position'], theoryChapterIds: ['t3-position-value'] }];
    const progress = { basicsCompleted: true, completedLessons: [] as string[] };
    const before = [...getAccessibleLessonIds(accessStages, progress, 'standard')];
    expect(build({ stages }).reason.kind).toBe('preparePractice');
    expect([...getAccessibleLessonIds(accessStages, progress, 'standard')]).toEqual(before);
    expect(before).toContain('l1-position');
  });

  it('跨变体：short-deck 主章不属于 standard 时直接实战，不回退 standard 锚点', () => {
    const g = build({ variant: 'short-deck', stages: [stage({ lessonIds: ['l1sd-combinatorics'], theoryChapterIds: ['t1sd-combinatorics'] })] });
    expect(g).toMatchObject({ kind: 'practice', targetId: 'l1sd-combinatorics', reason: { kind: 'nextLesson' } });
  });

  it('nextLessonId 指向已完成的课时也不再返回该实战，回落到未读章', () => {
    const doneLesson = build({
      stages: [stage({ lessonIds: ['l1-position'], theoryChapterIds: ['t3-position-value'], nextLessonId: 'l1-position' })],
      completedLessons: ['l1-position'],
    });
    expect(doneLesson).toMatchObject({ kind: 'concept', id: 'hub-concept-next-t3-position-value', targetId: 't3-position-value', reason: { kind: 'nextConcept' } });
  });
});

describe('buildCourseGuidance 候选范围与收尾', () => {
  it('锁定 / 不可访问章不进入下一章候选；可访问章为空时 done', () => {
    const stages = [stage({ theoryChapterIds: ['t9-locked', 't1-combinatorics'] })];
    expect(build({ stages, completedLessons: ['l1-basics'], accessibleChapterIds: new Set(['t1-combinatorics']) }))
      .toMatchObject({ kind: 'concept', targetId: 't1-combinatorics', reason: { kind: 'nextConcept' } });
    expect(build({ stages, completedLessons: ['l1-basics'], accessibleChapterIds: new Set<string>() })).toEqual(DONE);
  });

  it('supplemental 章不进主线 CTA；没有 current 阶段时可在已解锁阶段收尾未读概念', () => {
    const supplemental = build({
      stages: [stage({ theoryChapterIds: [], supplementalChapterIds: ['t1-combinatorics'] })],
      completedLessons: ['l1-basics'],
    });
    expect(supplemental).toEqual(DONE);
    const s1 = stage({ complete: true, current: false });
    const locked = stage({ id: 'journey-stage-3', index: 3, unlocked: false, current: false, complete: true, theoryChapterIds: ['t9-locked'], lessonIds: ['l9-a'] });
    expect(build({ stages: [s1, locked], completedLessons: ['l1-basics'] }))
      .toMatchObject({ kind: 'concept', targetId: 't1-combinatorics', stageIndex: 1, reason: { kind: 'nextConcept' } });
    expect(build({ stages: [s1, locked], completedLessons: ['l1-basics'], completedChapters: ['t1-combinatorics'] })).toEqual(DONE);
  });

  it('完成态由进度决定，不依赖 complete 标记；theoryReady=false 时跳过未读章', () => {
    const finished = build({
      stages: [stage({ complete: true, current: false, doneLessons: 1, doneChapters: 1 })],
      completedLessons: ['l1-basics'], completedChapters: ['t1-combinatorics'],
    });
    expect(finished).toEqual(DONE);
    expect(build({ stages: [stage({ complete: true, current: false })], completedLessons: ['l1-basics'], completedChapters: ['t1-combinatorics'] })).toEqual(finished);
    const stages = [stage({ current: false })];
    expect(build({ stages, completedLessons: ['l1-basics'], theoryReady: false })).toEqual(DONE);
    expect(build({ stages, completedLessons: ['l1-basics'], theoryReady: true })).toMatchObject({ kind: 'concept', targetId: 't1-combinatorics', reason: { kind: 'nextConcept' } });
  });

  it('current 落在全免修阶段而无可学任务时，顺延到后续可访问实战阶段', () => {
    const stages = [
      stage({ current: false, exempt: true, lessonIds: ['l1-basics'], nonExemptLessonIds: [], theoryChapterIds: [] }),
      stage({ id: 'journey-stage-2', index: 2, current: false, lessonIds: ['l2-feature'], nonExemptLessonIds: ['l2-feature'], theoryChapterIds: [] }),
    ];
    expect(build({ stages, accessibleLessonIds: new Set(['l2-feature']) }))
      .toMatchObject({ kind: 'practice', targetId: 'l2-feature', reason: { kind: 'nextLesson' }, stageIndex: 2 });
  });

  it('下一实战只在非免修、可访问且未完成的课时中选取', () => {
    const stages = [stage({ lessonIds: ['l1-basics', 'l1-position'], theoryChapterIds: ['t3-position-value'], nextLessonId: 'l1-basics' })];
    expect(build({ stages, completedLessons: ['l1-basics'], completedChapters: ['t3-position-value'] }))
      .toMatchObject({ kind: 'practice', targetId: 'l1-position', reason: { kind: 'nextLesson' } });
    expect(build({ stages, accessibleLessonIds: new Set(['l1-position']), completedChapters: ['t3-position-value'] }))
      .toMatchObject({ kind: 'practice', targetId: 'l1-position', reason: { kind: 'nextLesson' } });
    expect(build({
      stages: [stage({ lessonIds: ['l1-basics', 'l1-position'], theoryChapterIds: ['t3-position-value'], nonExemptLessonIds: ['l1-position'], nextLessonId: 'l1-basics' })],
      completedChapters: ['t3-position-value'],
    })).toMatchObject({ kind: 'practice', targetId: 'l1-position', reason: { kind: 'nextLesson' } });
    expect(build({ stages, accessibleLessonIds: new Set<string>(), completedChapters: ['t3-position-value'] })).toEqual(DONE);
  });

  it('同一输入返回相等而独立的对象；没有状态变异', () => {
    const completedUnits = { 'l1-position': ['u1'] };
    const s = positionStage();
    const input: BuildCourseGuidanceInput = { ...BASE, stages: [s], completedUnits, quizScores: { 'practice-l1-position': 80 } };
    const a = buildCourseGuidance(input);
    const b = buildCourseGuidance(input);
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    expect(completedUnits).toEqual({ 'l1-position': ['u1'] });
    expect(s).toEqual(positionStage());
  });
});
