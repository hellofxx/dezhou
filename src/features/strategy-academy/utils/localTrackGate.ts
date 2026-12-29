import type { CourseAccessBranch } from '@/shared/types/academyDataSource';
import type { PokerVariant } from '@/shared/types/elo';
import { getAccessibleBranchLessonIds } from '@/shared/utils/courseRelationAccess';
import { LOCAL_TRACK } from '../data/localTrack';
import {
  getCoreLevelLessons,
  getLevelSummariesByVariant,
  isCoreLessonSummary,
} from './academyMeta';

/** 从学院目录投影本土分支访问条件，门禁与跨模块可访问性快照共用这一构造。 */
export function buildLocalAccessBranch(
  levels: readonly ReturnType<typeof getLevelSummariesByVariant>[number][],
): CourseAccessBranch | undefined {
  const lessonIds = levels
    .flatMap((entry) => entry.lessons)
    .filter((lesson) => !isCoreLessonSummary(lesson))
    .map((lesson) => lesson.id);
  if (lessonIds.length === 0) return undefined;
  const prerequisiteLessonIds = (LOCAL_TRACK.prerequisiteLevelIds ?? []).flatMap((levelId) => {
    const entry = levels.find((item) => (item.id ?? `l${item.level}`) === levelId);
    if (!entry) return [`__missing-local-prerequisite__:${levelId}`];
    return getCoreLevelLessons(entry).map((lesson) => lesson.id);
  });
  return {
    id: LOCAL_TRACK.id,
    lessonIds,
    prerequisiteLessonIds,
    alwaysAccessibleLessonIds: ['local-mental-tilt-recognition'],
  };
}

function accessibleLocalLessonIds(
  branch: CourseAccessBranch,
  completedLessons: readonly string[],
  debugUnlocked: boolean,
): ReadonlySet<string> {
  return getAccessibleBranchLessonIds(
    [branch],
    { basicsCompleted: true, completedLessons },
    { debugUnlocked },
  );
}

/**
 * 本土独立分支门禁（单源）：L1–L3 核心课全部完成；local-mental-tilt-recognition 常开；
 * 调试解锁放行。本土课不再继承 L7 的 L3+L5 门禁，也不计入 L7 核心完成度。
 */
export function isLocalLessonUnlocked(
  lessonId: string,
  completedLessons: readonly string[],
  debugUnlocked = false,
  variant: PokerVariant = 'standard',
): boolean {
  const branch = buildLocalAccessBranch(getLevelSummariesByVariant(variant));
  if (!branch) return false;
  return accessibleLocalLessonIds(branch, completedLessons, debugUnlocked).has(lessonId);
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
  variant?: PokerVariant;
}): LocalBranchSummary {
  const { completedLessons, debugUnlocked = false, variant = 'standard' } = input;
  const completed = new Set(completedLessons);
  const lessonIds = LOCAL_TRACK.lessonIds;
  const done = lessonIds.filter((id) => completed.has(id)).length;
  // 门禁与常开课走同一可访问集合；非标准变体没有本土分支，不硬编码放行。
  const branch = buildLocalAccessBranch(getLevelSummariesByVariant(variant));
  const accessible = branch
    ? accessibleLocalLessonIds(branch, completedLessons, debugUnlocked)
    : new Set<string>();
  const unlocked = accessible.size > 0;
  const nextLessonId = lessonIds.find((id) => !completed.has(id) && accessible.has(id));
  return { lessonIds, done, total: lessonIds.length, unlocked, nextLessonId };
}

/** 供守卫/测试：列出 manifest 中带 branch 标记的本土课时 id */
export function listLocalBranchLessonIds(variant: 'standard' | 'short-deck' | 'heads-up' = 'standard'): string[] {
  return getLevelSummariesByVariant(variant)
    .flatMap((entry) => entry.lessons)
    .filter((lesson) => !isCoreLessonSummary(lesson))
    .map((lesson) => lesson.id);
}
