import { useCallback, useMemo } from 'react';
import type { PokerVariant } from '@/shared/types/elo';
import {
  getAccessibleBranchLessonIds,
  getAccessibleLessonIds,
  isCourseStageUnlockedByCompleted,
} from '@/shared/utils/courseRelationAccess';
import { useDebugModeStore } from '@/shared/stores/debugMode';
import { useAcademyStore } from './useAcademy';
import { getLevelSummariesByVariant } from '../utils/academyMeta';
import { buildLearningStages } from '../utils/learningStages';

const EMPTY_CREDIT_LEVELS: readonly string[] = [];

/**
 * 实战课可访问性查询（单源 shared/utils/courseRelationAccess）：
 * 按当前课所属变体构建学习段，连同免修 creditLevels / 基础完成态 / 调试解锁
 * 一起计算可访问课时集合；同时给锁定页提供「Level 本身是否已解锁」判定。
 */
export function useLessonAccess(variant: PokerVariant): {
  accessibleLessonIds: ReadonlySet<string>;
  isLevelUnlocked: (lessonId: string) => boolean;
} {
  const snapshot = useMemo(
    () => buildLearningStages(getLevelSummariesByVariant(variant)),
    [variant],
  );
  const completedLessons = useAcademyStore((s) => s.progress.completedLessons);
  const creditLevels = useAcademyStore((s) => s.placement?.creditLevels);
  const basicsCompleted = useAcademyStore((s) => s.basicsProgress.completed);
  const debugUnlocked = useDebugModeStore((s) => s.unlockAll);

  const progress = useMemo(
    () => ({
      basicsCompleted,
      completedLessons,
      creditLevels: creditLevels ?? EMPTY_CREDIT_LEVELS,
    }),
    [basicsCompleted, completedLessons, creditLevels],
  );

  const accessibleLessonIds = useMemo(
    () => getAccessibleLessonIds(snapshot.stages, progress, variant, {
      debugUnlocked,
      branches: snapshot.accessBranches,
    }),
    [snapshot, progress, variant, debugUnlocked],
  );

  const isLevelUnlocked = useCallback(
    (lessonId: string) => {
      if (debugUnlocked) return true;
      const branches = snapshot.accessBranches ?? [];
      if (branches.some((branch) => branch.lessonIds.includes(lessonId))) {
        return getAccessibleBranchLessonIds(branches, progress, { debugUnlocked }).has(lessonId);
      }
      const stage = snapshot.stages.find((item) => item.lessonIds.includes(lessonId));
      if (!stage) return false;
      return isCourseStageUnlockedByCompleted(stage, snapshot.stages, progress, { debugUnlocked });
    },
    [snapshot, progress, debugUnlocked],
  );

  return { accessibleLessonIds, isLevelUnlocked };
}
