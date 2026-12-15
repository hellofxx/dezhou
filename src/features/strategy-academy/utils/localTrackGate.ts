import { LOCAL_TRACK } from '../data/localTrack';
import {
  findLevelSummaryById,
  getCoreLevelLessons,
  getLevelSummariesByVariant,
  isCoreLessonSummary,
} from './academyMeta';

/**
 * 本土独立分支门禁（单源）：L1–L3 核心课全部完成；local-mental-tilt-recognition 常开；
 * 调试解锁放行。本土课不再继承 L7 的 L3+L5 门禁，也不计入 L7 核心完成度。
 */
export function isLocalLessonUnlocked(
  lessonId: string,
  completedLessons: readonly string[],
  debugUnlocked = false,
): boolean {
  if (lessonId === 'local-mental-tilt-recognition') return true;
  if (debugUnlocked) return true;
  const completed = new Set(completedLessons);
  return (LOCAL_TRACK.prerequisiteLevelIds ?? []).every((levelId) => {
    const entry = findLevelSummaryById(levelId);
    return !!entry && getCoreLevelLessons(entry).every((lesson) => completed.has(lesson.id));
  });
}

export interface LocalBranchSummary {
  lessonIds: readonly string[];
  done: number;
  total: number;
  unlocked: boolean;
  nextLessonId?: string;
}

export function buildLocalBranchSummary(input: {
  completedLessons: readonly string[];
  debugUnlocked?: boolean;
}): LocalBranchSummary {
  const { completedLessons, debugUnlocked = false } = input;
  const completed = new Set(completedLessons);
  const lessonIds = LOCAL_TRACK.lessonIds;
  const done = lessonIds.filter((id) => completed.has(id)).length;
  const unlocked = isLocalLessonUnlocked('local-limp-intro', completedLessons, debugUnlocked);
  const nextLessonId = lessonIds.find(
    (id) => !completed.has(id) && isLocalLessonUnlocked(id, completedLessons, debugUnlocked),
  );
  return { lessonIds, done, total: lessonIds.length, unlocked, nextLessonId };
}

/** 供守卫/测试：列出 manifest 中带 branch 标记的本土课时 id */
export function listLocalBranchLessonIds(variant: 'standard' | 'short-deck' | 'heads-up' = 'standard'): string[] {
  return getLevelSummariesByVariant(variant)
    .flatMap((entry) => entry.lessons)
    .filter((lesson) => !isCoreLessonSummary(lesson))
    .map((lesson) => lesson.id);
}
