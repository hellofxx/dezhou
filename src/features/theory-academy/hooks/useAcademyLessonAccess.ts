/**
 * 理论页的实战可访问性投影：复用 progress 公开快照与共享纯函数，
 * 与课程枢纽 / 策略学院使用同一解锁口径。数据源尚未注册时返回 unknown（保留旧链接语义），
 * 避免首屏数据源晚于渲染的瞬间把所有推荐误判为锁定。
 */
import { useMemo } from 'react';
import { useAcademyLearningStages, useAcademyProgressSnapshot } from '@/features/progress';
import { useDebugModeStore } from '@/shared/stores/debugMode';
import { getAccessibleLessonIds } from '@/shared/utils/courseRelationAccess';
import type { PokerVariant } from '@/shared/types/elo';

export interface AcademyLessonAccess {
  known: boolean;
  accessibleLessonIds: ReadonlySet<string> | null;
  /** 当前进度快照中已完成的实战课（即使可回看也不作为新任务重复推荐）。 */
  completedLessonIds: ReadonlySet<string>;
}

export function useAcademyLessonAccess(variant: PokerVariant): AcademyLessonAccess {
  const { stages, accessBranches } = useAcademyLearningStages();
  const progress = useAcademyProgressSnapshot();
  const debugUnlocked = useDebugModeStore((state) => state.unlockAll);

  return useMemo<AcademyLessonAccess>(() => {
    if (stages.length === 0) {
      return { known: false, accessibleLessonIds: null, completedLessonIds: new Set<string>() };
    }
    const accessibleLessonIds = getAccessibleLessonIds(
      stages,
      {
        basicsCompleted: progress.basicsCompleted ?? true,
        completedLessons: progress.completedLessons,
        creditLevels: progress.creditLevels ?? [],
      },
      variant,
      { debugUnlocked, branches: accessBranches },
    );
    return {
      known: true,
      accessibleLessonIds,
      completedLessonIds: new Set(progress.completedLessons),
    };
  }, [stages, accessBranches, progress, debugUnlocked, variant]);
}
