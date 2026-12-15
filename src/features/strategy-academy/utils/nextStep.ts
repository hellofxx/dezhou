import type { PokerVariant } from '@/shared/types/elo';
import type { LevelSummary } from '../types';
import {
  getLevelSummariesByVariant,
  isLevelEntryCredited,
  isLevelEntryUnlockedByCompleted,
} from './academyMeta';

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
 * 课程“下一步”唯一解析（门禁感知 + 免修感知）：
 * - 基础入门未完成时不返回课时（由入口引导到 /academy/basics，debug 旁路除外）；
 * - 跳过已免修条目与未解锁条目（用 isLevelEntryUnlockedByCompleted 单源判定）；
 * - 返回首个可进入条目中首个未完成课时（含 Drill，口径同级别完成判定）。
 */
export function findNextAccessibleLesson({
  variant,
  completedLessons,
  creditLevels = [],
  basicsCompleted = false,
  debugUnlocked = false,
}: NextAccessibleLessonInput): NextAccessibleLesson | null {
  if (!basicsCompleted && !debugUnlocked) return null;
  const completed = new Set(completedLessons);
  const levels = getLevelSummariesByVariant(variant);
  for (const entry of levels) {
    if (isLevelEntryCredited(entry, creditLevels)) continue;
    if (
      !debugUnlocked &&
      !isLevelEntryUnlockedByCompleted(entry, basicsCompleted, completedLessons, creditLevels, levels)
    ) {
      continue;
    }
    const next = entry.lessons.find((lesson) => !completed.has(lesson.id));
    if (next) {
      return {
        id: next.id,
        title: next.title,
        level: next.level,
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
