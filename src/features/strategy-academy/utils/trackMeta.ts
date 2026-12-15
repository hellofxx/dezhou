import type { LearningTrack } from '../types';
import {
  findLessonSummaryById,
  findLevelSummaryById,
  findLevelSummaryByLessonId,
  getLevelSummariesByVariant,
  isLevelEntryUnlockedByCompleted,
} from './academyMeta';

/**
 * 检查用户是否已完成指定 Track 的前置 Level。
 * 口径：按 Level 条目的全部课程是否都在 completedLessons 中判定（不依赖认证）。
 */
export function isTrackPrerequisiteMet(
  track: LearningTrack,
  completedLessons: readonly string[],
): boolean {
  if (!track.prerequisiteLevelIds?.length) return true;
  const completed = new Set(completedLessons);
  return track.prerequisiteLevelIds.every((id) => {
    const entry = findLevelSummaryById(id);
    if (!entry || entry.lessons.length === 0) return false;
    return entry.lessons.every((lesson) => completed.has(lesson.id));
  });
}

/** 生成前置条件未满足时的提示文字 */
export function getPrerequisiteHint(prerequisiteLevelIds: string[]): string {
  const labels = prerequisiteLevelIds.map((id) => id.replace(/^l/i, 'Level '));
  return `建议先完成 ${labels.join('、')} 的课程`;
}

export interface TrackGateState {
  completedLessons: readonly string[];
  creditLevels?: readonly string[];
  basicsCompleted?: boolean;
  debugUnlocked?: boolean;
}

export type TrackNextResolution =
  | { status: 'playable'; lessonId: string }
  | { status: 'blocked'; levelId: string; missingLessonIds: readonly string[] }
  | { status: 'completed' };

/**
 * 轨道“继续学习”解析（门禁感知）：只返回当前可进入的课时；
 * 剩余未完成课时全部被锁时返回缺失前置 Level 与核心课清单，不让 CTA 跳进锁定页。
 */
export function resolveTrackNextLesson(
  track: LearningTrack,
  state: TrackGateState,
): TrackNextResolution {
  const {
    completedLessons,
    creditLevels = [],
    basicsCompleted = true,
    debugUnlocked = false,
  } = state;
  const completed = new Set(completedLessons);
  const unfinished = track.lessonIds.filter((id) => !completed.has(id));
  if (unfinished.length === 0) return { status: 'completed' };
  // 声明了轨道级 prerequisiteLevelIds 的轨道（本土轨）由调用方整体判定前置
  if (track.prerequisiteLevelIds?.length) {
    return { status: 'playable', lessonId: unfinished[0]! };
  }

  for (const lessonId of unfinished) {
    const lesson = findLessonSummaryById(lessonId);
    if (!lesson) continue;
    const entry = findLevelSummaryByLessonId(lessonId);
    if (!entry) continue;
    const variant = lesson.variant ?? 'standard';
    const levels = getLevelSummariesByVariant(variant);
    const unlocked =
      debugUnlocked ||
      isLevelEntryUnlockedByCompleted(
        entry,
        basicsCompleted,
        completedLessons,
        creditLevels,
        levels,
      );
    if (unlocked) return { status: 'playable', lessonId };
  }

  if (!basicsCompleted && !debugUnlocked) {
    return { status: 'blocked', levelId: 'basics', missingLessonIds: [] };
  }
  const firstBlockedId = unfinished[0]!;
  const blockedEntry = findLevelSummaryByLessonId(firstBlockedId);
  if (!blockedEntry) return { status: 'completed' };
  // 缺失前置 = 解锁该条目所需的上一级 / 显式 prerequisiteLevelIds（而非条目自身课程）
  const variant = findLessonSummaryById(firstBlockedId)?.variant ?? 'standard';
  const levels = getLevelSummariesByVariant(variant);
  const index = levels.findIndex((entry) => (entry.id ?? String(entry.level)) === (blockedEntry.id ?? String(blockedEntry.level)));
  const prerequisiteEntries = blockedEntry.prerequisiteLevelIds?.length
    ? blockedEntry.prerequisiteLevelIds
        .map((id) => levels.find((entry) => (entry.id ?? String(entry.level)) === id))
        .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry))
    : index > 0
      ? [levels[index - 1]!]
      : [];
  for (const prerequisite of prerequisiteEntries) {
    const missingLessonIds = prerequisite.lessons
      .filter((lesson) => !completed.has(lesson.id))
      .map((lesson) => lesson.id);
    if (missingLessonIds.length > 0) {
      return {
        status: 'blocked',
        levelId: prerequisite.id ?? String(prerequisite.level),
        missingLessonIds,
      };
    }
  }
  return {
    status: 'blocked',
    levelId: blockedEntry.id ?? String(blockedEntry.level),
    missingLessonIds: blockedEntry.lessons
      .filter((lesson) => !completed.has(lesson.id))
      .map((lesson) => lesson.id),
  };
}
