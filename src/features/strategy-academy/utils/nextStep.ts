import type { PokerVariant } from '@/shared/types/elo';
import { resolveNextLessonId } from '@/shared/utils/courseNext';
import type { LevelSummary } from '../types';
import {
  getLevelSummariesByVariant,
  isLevelEntryCredited,
  isLevelEntryUnlockedByCompleted,
} from './academyMeta';
import { buildLearningStages } from './learningStages';

export interface NextAccessibleLessonInput {
  variant: PokerVariant;
  completedLessons: readonly string[];
  creditLevels?: readonly string[];
  basicsCompleted?: boolean;
  debugUnlocked?: boolean;
}

export interface NextAccessibleLesson {
  id: string;
  title: string;
  level: number;
  /** 所属 Level 条目 id（如 'l4b'） */
  levelEntryId: string;
}

/**
 * 课程“下一步”薄适配器：步进委托 shared resolveNextLessonId（门禁 + 免修感知的唯一实现）；
 * 本函数只负责把目录层 Level 摘要投影为学习段并回填课时元信息。
 */
export function findNextAccessibleLesson({
  variant,
  completedLessons,
  creditLevels = [],
  basicsCompleted = false,
  debugUnlocked = false,
}: NextAccessibleLessonInput): NextAccessibleLesson | null {
  const levels = getLevelSummariesByVariant(variant);
  const { stages } = buildLearningStages(levels);
  const nextId = resolveNextLessonId({
    stages,
    variant,
    completedLessons,
    creditLevels,
    basicsCompleted,
    debugUnlocked,
  });
  if (!nextId) return null;
  for (const entry of levels) {
    const lesson = entry.lessons.find((item) => item.id === nextId);
    if (lesson) {
      return {
        id: lesson.id,
        title: lesson.title,
        level: lesson.level,
        levelEntryId: entry.id ?? String(entry.level),
      };
    }
  }
  return null;
}

/** 所有可进入且未免修的 Level 条目 id（供下一步/轨道等复用） */
export function listAccessibleUncreditedLevels(
  input: Omit<NextAccessibleLessonInput, 'completedLessons'> & { completedLessons: readonly string[] },
): LevelSummary[] {
  const {
    variant,
    completedLessons,
    creditLevels = [],
    basicsCompleted = false,
    debugUnlocked = false,
  } = input;
  if (!basicsCompleted && !debugUnlocked) return [];
  const levels = getLevelSummariesByVariant(variant);
  return levels.filter(
    (entry) =>
      !isLevelEntryCredited(entry, creditLevels) &&
      (debugUnlocked ||
        isLevelEntryUnlockedByCompleted(
          entry,
          basicsCompleted,
          completedLessons,
          creditLevels,
          levels,
        )),
  );
}
