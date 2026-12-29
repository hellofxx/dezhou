import { describe, expect, it } from 'vitest';
import type { AcademyLearningStage } from '@/shared/types/academyDataSource';
import type { TheoryChapterIndexEntry } from '@/shared/types/theoryDataSource';
import { buildHubStages, summarizeHubProgress } from './hubStages';

function stage(
  id: string,
  level: number,
  lessonIds: string[],
  theoryChapterIds: string[],
): AcademyLearningStage {
  return {
    id,
    level,
    title: id,
    description: '',
    icon: '',
    unlockRequirement: '',
    prerequisiteStageIds: [],
    lessonIds,
    theoryChapterIds,
  };
}

const STAGES = [
  stage('l1', 1, ['a'], ['t1-a']),
  stage('l2', 2, ['b'], ['t2-a']),
  stage('l4', 4, ['c'], ['t4-a']),
  stage('l5', 5, ['d'], ['t5-a']),
];

const CATALOG: TheoryChapterIndexEntry[] = [
  { chapterId: 't1-a', levelId: 't1', tier: 'basic' },
  { chapterId: 't1-extra', levelId: 't1', tier: 'basic' },
  { chapterId: 't2-a', levelId: 't2', tier: 'basic' },
  { chapterId: 't3-extra', levelId: 't3', tier: 'basic' },
  { chapterId: 't4-a', levelId: 't4', tier: 'intermediate' },
  { chapterId: 't4-extra', levelId: 't4', tier: 'intermediate' },
  { chapterId: 't5-a', levelId: 't5', tier: 'advanced' },
  { chapterId: 't5-extra', levelId: 't5', tier: 'advanced' },
];

describe('buildHubStages', () => {
  it('归并四段、合并理论锚点并计算双泳道计数', () => {
    const stages = buildHubStages({
      stages: STAGES,
      completedLessons: ['a'],
      completedChapters: ['t1-a'],
      catalog: CATALOG,
      variant: 'standard',
      basicsCompleted: true,
      theoryKnown: true,
    });

    expect(stages).toHaveLength(4);
    expect(stages.map((item) => item.index)).toEqual([1, 2, 3, 4]);
    expect(stages[0]).toMatchObject({ doneLessons: 1, totalLessons: 1, doneChapters: 1, totalChapters: 1 });
    expect(stages[0]?.complete).toBe(true);
    expect(stages[1]?.basicsChapterIds).toContain('t3-extra');
    expect(stages[0]?.basicsChapterIds).toContain('t1-extra');
    expect(stages[2]?.supplementalChapterIds).toContain('t4-extra');
    expect(stages[3]?.supplementalChapterIds).toContain('t5-extra');
  });

  it('基础入门未完成时全段锁定，但仍保留数据', () => {
    const stages = buildHubStages({
      stages: STAGES,
      completedLessons: ['a'],
      completedChapters: ['t1-a'],
      catalog: CATALOG,
      variant: 'standard',
      basicsCompleted: false,
      theoryKnown: true,
    });

    expect(stages.every((item) => !item.unlocked && !item.current)).toBe(true);
    expect(stages[0]?.totalLessons).toBe(1);
  });

  it('短牌无理论锚点时不伪造补充阅读，标记为待补充', () => {
    const stages = buildHubStages({
      stages: [stage('l3', 3, ['l3sd-intro'], [])],
      completedLessons: [],
      completedChapters: [],
      catalog: [{ chapterId: 't1sd-combinatorics', levelId: 't1' }],
      variant: 'short-deck',
      basicsCompleted: true,
      theoryKnown: true,
    });

    expect(stages[0]?.theoryUnavailable).toBe(true);
    expect(stages[0]?.basicsChapterIds).toEqual([]);
    expect(stages[0]?.supplementalChapterIds).toEqual([]);
    expect(stages[0]?.lessonIds).toEqual(['l3sd-intro']);
  });

  it('首个学习段承接更早理论段的基础章（变体从 L3 起时不丢 T1 基础）', () => {
    const stages = buildHubStages({
      stages: [stage('l3', 3, ['l3sd-intro'], ['t3sd-rankings'])],
      completedLessons: [],
      completedChapters: [],
      catalog: [
        { chapterId: 't1sd-outs', levelId: 't1', tier: 'basic' },
        { chapterId: 't1sd-extra', levelId: 't1', tier: 'intermediate' },
      ],
      variant: 'short-deck',
      basicsCompleted: true,
      theoryKnown: true,
    });

    expect(stages[0]?.basicsChapterIds).toContain('t1sd-outs');
    expect(stages[0]?.supplementalChapterIds).not.toContain('t1sd-extra');
  });

  it('汇总总进度（概念按去重并集计数）', () => {
    const stages = buildHubStages({
      stages: STAGES,
      completedLessons: ['a', 'b'],
      completedChapters: ['t1-a'],
      catalog: CATALOG,
      variant: 'standard',
      basicsCompleted: true,
      theoryKnown: true,
    });

    expect(summarizeHubProgress(stages, new Set(['t1-a']))).toEqual({
      doneLessons: 2,
      totalLessons: 4,
      doneChapters: 1,
      totalChapters: 4,
      exemptCount: 0,
    });
  });

  it('免修课的进度分子分母对称排除：分段与汇总都不抬高分母，并计 exemptCount', () => {
    const stages = buildHubStages({
      stages: STAGES,
      completedLessons: ['a', 'c'],
      completedChapters: [],
      catalog: CATALOG,
      variant: 'standard',
      basicsCompleted: true,
      theoryKnown: true,
      creditLevels: ['l1', 'l2'],
    });
    expect(stages[0]).toMatchObject({
      exempt: true,
      doneLessons: 0,
      totalLessons: 0,
      complete: false,
      nonExemptLessonIds: [],
    });
    expect(stages[1]).toMatchObject({ exempt: true, doneLessons: 0, totalLessons: 0 });
    expect(stages[2]).toMatchObject({ doneLessons: 1, totalLessons: 1, complete: true });
    expect(summarizeHubProgress(stages, new Set())).toEqual({
      doneLessons: 1,
      totalLessons: 2,
      doneChapters: 0,
      totalChapters: 4,
      exemptCount: 2,
    });
  });

  it('preferredStageId 仅在可进入未满足段内优先作 current，未命中回退默认首段', () => {
    const stagesInput = [
      stage('l1', 1, ['a'], ['t1-a']),
      stage('l2', 2, ['b'], ['t2-a']),
      stage('l3', 3, ['x'], []),
      { ...stage('l4', 4, ['c'], ['t4-a']), prerequisiteStageIds: ['l2'] },
    ];
    const build = (preferredStageId?: string) =>
      buildHubStages({
        stages: stagesInput,
        completedLessons: ['a', 'b'],
        completedChapters: [],
        catalog: CATALOG,
        variant: 'standard',
        basicsCompleted: true,
        theoryKnown: true,
        preferredStageId,
      });

    expect(build().filter((item) => item.current).map((item) => item.id)).toEqual(['journey-stage-2']);
    expect(build('journey-stage-3').filter((item) => item.current).map((item) => item.id)).toEqual([
      'journey-stage-3',
    ]);
    // 已满足段 journey-stage-1 与未知 id 都不是合法锚点，回退默认首候选段。
    expect(build('journey-stage-1').filter((item) => item.current).map((item) => item.id)).toEqual([
      'journey-stage-2',
    ]);
    expect(build('journey-stage-99').filter((item) => item.current).map((item) => item.id)).toEqual([
      'journey-stage-2',
    ]);
  });

  it('跨段重复锚点章在汇总中只计一次', () => {
    const stages = buildHubStages({
      stages: [
        stage('l1', 1, ['a'], ['t1-a', 't2-ev']),
        stage('l2', 2, ['b'], ['t2-ev', 't3-pos']),
      ],
      completedLessons: [],
      completedChapters: ['t2-ev'],
      catalog: [],
      variant: 'standard',
      basicsCompleted: true,
      theoryKnown: true,
    });
    expect(summarizeHubProgress(stages, new Set(['t2-ev']))).toMatchObject({
      doneChapters: 1,
      totalChapters: 3,
    });
  });

  it('免修段视为已满足：current 跳到后续段，nextLessonId 跳过免修条目', () => {
    const stages = buildHubStages({
      stages: STAGES,
      completedLessons: [],
      completedChapters: [],
      catalog: CATALOG,
      variant: 'standard',
      basicsCompleted: true,
      theoryKnown: true,
      creditLevels: ['l1', 'l2'],
    });
    expect(stages[0]?.exempt).toBe(true);
    expect(stages[0]?.current).toBe(false);
    expect(stages[1]?.exempt).toBe(true);
    expect(stages[1]?.current).toBe(false);
    expect(stages[2]?.unlocked).toBe(true);
    expect(stages[2]?.current).toBe(true);
    expect(stages[2]?.nextLessonId).toBe('c');
  });

  it('免修按原始 Level 判定，越过基础门禁且高阶段不接受上游免修', () => {
    const stages = buildHubStages({
      stages: STAGES,
      completedLessons: [],
      completedChapters: [],
      catalog: CATALOG,
      variant: 'standard',
      basicsCompleted: false,
      theoryKnown: true,
      creditLevels: ['l1', 'l4'],
    });
    expect(stages[0]).toMatchObject({ exempt: true, unlocked: true, current: false });
    expect(stages[2]).toMatchObject({ exempt: true, unlocked: true, current: false });
    expect(stages[3]?.unlocked).toBe(false);
  });

  it('阶段解锁使用原始课时先修，不把聚合阶段 id 当作免修凭证', () => {
    const stages = buildHubStages({
      stages: [
        { ...stage('l3', 3, ['a'], ['t1-a']), prerequisiteStageIds: ['l1'] },
      ],
      completedLessons: [],
      completedChapters: [],
      catalog: CATALOG,
      variant: 'standard',
      basicsCompleted: true,
      theoryKnown: true,
      creditLevels: ['journey-stage-3'],
    });
    expect(stages[0]?.exempt).toBe(false);
    expect(stages[0]?.unlocked).toBe(false);
  });

  it('概念泳道按理论目录顺序排序并标记不可访问章', () => {
    const stages = buildHubStages({
      stages: [stage('l1', 1, ['a'], ['t2-b', 't1-a'])],
      completedLessons: [],
      completedChapters: [],
      catalog: [
        { chapterId: 't1-a', levelId: 't1', tier: 'basic' },
        { chapterId: 't2-b', levelId: 't2', tier: 'basic' },
      ],
      variant: 'standard',
      basicsCompleted: true,
      theoryKnown: true,
      accessibleChapterIds: new Set(['t1-a']),
    });
    expect(stages[0]?.theoryChapterIds).toEqual(['t1-a', 't2-b']);
    expect(stages[0]?.lockedChapterIds).toEqual(['t2-b']);
  });
});
