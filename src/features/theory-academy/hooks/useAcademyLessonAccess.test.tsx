import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, renderHook } from '@testing-library/react';
import type {
  AcademyLearningStage,
  AcademyProgressSnapshot,
  CourseAccessBranch,
} from '@/shared/types/academyDataSource';
import { useAcademyLessonAccess } from './useAcademyLessonAccess';

/** 理论页可访问性 hook：真实 progress/debug 用可控快照替换，验证它只做投影且随快照更新。 */

const control = vi.hoisted(() => ({
  stages: [] as AcademyLearningStage[],
  branches: [] as CourseAccessBranch[],
  progress: { basicsCompleted: true, completedLessons: [] } as AcademyProgressSnapshot,
  debugUnlocked: false,
}));

vi.mock('@/features/progress', () => ({
  useAcademyLearningStages: () => ({ stages: control.stages, accessBranches: control.branches }),
  useAcademyProgressSnapshot: () => control.progress,
}));

vi.mock('@/shared/stores/debugMode', () => ({
  useDebugModeStore: (selector: (state: { unlockAll: boolean }) => boolean) =>
    selector({ unlockAll: control.debugUnlocked }),
}));

function stage(id: string, level: number, lessonIds: readonly string[]): AcademyLearningStage {
  return {
    id,
    level,
    title: id,
    description: '',
    icon: 'flag',
    unlockRequirement: '',
    prerequisiteStageIds: [],
    lessonIds,
    theoryChapterIds: [],
  };
}

const STAGES = [
  stage('l1', 1, ['l1-a']),
  stage('l2', 2, ['l2-a']),
  stage('l3', 3, ['l3-a']),
];

function accessibleIds(result: { current: ReturnType<typeof useAcademyLessonAccess> }): string[] {
  return [...(result.current.accessibleLessonIds ?? [])];
}

beforeEach(() => {
  control.stages = STAGES;
  control.branches = [];
  control.progress = { basicsCompleted: true, completedLessons: [], creditLevels: [] };
  control.debugUnlocked = false;
});

afterEach(() => {
  cleanup();
});

describe('useAcademyLessonAccess', () => {
  it('学习段快照为空时返回 unknown，不把未注册数据源误判为全锁定', () => {
    control.stages = [];
    const { result } = renderHook(() => useAcademyLessonAccess('standard'));
    expect(result.current.known).toBe(false);
    expect(result.current.accessibleLessonIds).toBeNull();
    expect(result.current.completedLessonIds.size).toBe(0);
  });

  it('只投影已解锁阶段的课，完成 L1 后才出现 L2 且 L1 仍可回看', () => {
    const { result, rerender } = renderHook(() => useAcademyLessonAccess('standard'));
    expect(result.current.known).toBe(true);
    expect(accessibleIds(result)).toEqual(['l1-a']);
    expect(result.current.accessibleLessonIds?.has('l2-a')).toBe(false);

    control.progress = { basicsCompleted: true, completedLessons: ['l1-a'], creditLevels: [] };
    rerender();
    expect(accessibleIds(result)).toEqual(['l1-a', 'l2-a']);
    expect(result.current.accessibleLessonIds?.has('l3-a')).toBe(false);
    expect([...result.current.completedLessonIds]).toEqual(['l1-a']);
  });

  it('基础入门未完成时为空集，debugUnlocked 时放行所有阶段', () => {
    control.progress = { basicsCompleted: false, completedLessons: [], creditLevels: [] };
    const { result, rerender } = renderHook(() => useAcademyLessonAccess('standard'));
    expect(result.current.known).toBe(true);
    expect(accessibleIds(result)).toEqual([]);

    control.debugUnlocked = true;
    rerender();
    expect(accessibleIds(result)).toEqual(['l1-a', 'l2-a', 'l3-a']);
  });

  it('透传免修等级，且不包含其他变体的课时 id', () => {
    control.stages = [
      stage('l1', 1, ['l1-a', 'l1sd-a', 'l1hu-a']),
      stage('l2', 2, ['l2-a']),
    ];
    control.progress = { basicsCompleted: false, completedLessons: [], creditLevels: ['l2'] };
    const { result } = renderHook(() => useAcademyLessonAccess('standard'));
    expect(accessibleIds(result)).toEqual(['l2-a']);
    expect(result.current.accessibleLessonIds?.has('l1sd-a')).toBe(false);
    expect(result.current.accessibleLessonIds?.has('l1hu-a')).toBe(false);
  });

  it('透传本土分支，常开课立即可进，先修完成后桥接目标进入理论关系卡', () => {
    control.branches = [{
      id: 'local',
      lessonIds: ['local-open', 'local-gated'],
      prerequisiteLessonIds: ['l1-a'],
      alwaysAccessibleLessonIds: ['local-open'],
    }];
    const { result, rerender } = renderHook(() => useAcademyLessonAccess('standard'));
    expect(result.current.accessibleLessonIds?.has('local-open')).toBe(true);
    expect(result.current.accessibleLessonIds?.has('local-gated')).toBe(false);

    control.progress = { basicsCompleted: true, completedLessons: ['l1-a'], creditLevels: [] };
    rerender();
    expect(result.current.accessibleLessonIds?.has('local-gated')).toBe(true);
  });
});
