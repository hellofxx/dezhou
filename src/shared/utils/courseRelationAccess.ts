/** 课程阶段可访问性的共享纯函数：strategy store 与 theory 推荐/完成页共用同一公式。 */
import type { CourseAccessBranch } from '@/shared/types/academyDataSource';
import type { PokerVariant } from '@/shared/types/elo';

export interface CourseAccessStage {
  id: string;
  level: number;
  prerequisiteStageIds?: readonly string[];
  /** 课时级前置（lessonId → 需先完成的 lessonId 列表）；缺省视为无课时先修 */
  lessonPrerequisites?: Readonly<Record<string, readonly string[]>>;
  lessonIds: readonly string[];
}

export interface CourseAccessProgress {
  basicsCompleted: boolean;
  completedLessons: readonly string[];
  creditLevels?: readonly string[];
}

export interface CourseAccessOptions {
  debugUnlocked?: boolean;
  /** 当前变体快照携带的独立分支；由数据源投影，不在 shared 读取学院目录 */
  branches?: readonly CourseAccessBranch[];
}

/** 与既有 academyMeta.inferVariantFromLessonId 同口径（此处为 shared 底层实现）。 */
export function inferLessonVariantFromId(lessonId: string): PokerVariant {
  if (/^l\d+sd-/.test(lessonId)) return 'short-deck';
  if (/^l\d+hu-/.test(lessonId)) return 'heads-up';
  return 'standard';
}

export function isStageCredited(
  stage: CourseAccessStage,
  creditLevels: readonly string[],
): boolean {
  return stage.level <= 4 && creditLevels.includes(stage.id);
}

/**
 * 条目/阶段解锁判定（原 store 公式平移）：
 * L1–L4 定位免修可放宽；L1 需基础入门；声明前置则全部前置完成；
 * 否则依赖同序列前一个阶段完成。
 */
export function isCourseStageUnlockedByCompleted(
  stage: CourseAccessStage,
  stages: readonly CourseAccessStage[],
  progress: CourseAccessProgress,
  options: CourseAccessOptions = {},
): boolean {
  if (options.debugUnlocked) return true;
  const creditLevels = progress.creditLevels ?? [];
  const creditEligible = stage.level <= 4;
  if (creditEligible && isStageCredited(stage, creditLevels)) return true;
  if (stage.level <= 1) return progress.basicsCompleted;
  const completed = new Set(progress.completedLessons);
  const prerequisites = stage.prerequisiteStageIds ?? [];
  if (prerequisites.length > 0) {
    const byId = new Map(stages.map((item) => [item.id, item] as const));
    return prerequisites.every((prerequisiteId) => {
      const prerequisite = byId.get(prerequisiteId);
      if (creditEligible && prerequisite && isStageCredited(prerequisite, creditLevels)) {
        return true;
      }
      return prerequisite ? prerequisite.lessonIds.every((id) => completed.has(id)) : false;
    });
  }
  const index = stages.findIndex((item) => item.id === stage.id);
  if (index <= 0) return progress.basicsCompleted;
  const previous = stages[index - 1];
  if (!previous) return false;
  return (
    (creditEligible && isStageCredited(previous, creditLevels)) ||
    previous.lessonIds.every((id) => completed.has(id))
  );
}

/** 独立分支的可访问课程：先修全部完成或常开/调试放行，不借用核心 Level 的定位免修。 */
export function getAccessibleBranchLessonIds(
  branches: readonly CourseAccessBranch[],
  progress: CourseAccessProgress,
  options: CourseAccessOptions = {},
): ReadonlySet<string> {
  const completed = new Set(progress.completedLessons);
  const accessible = new Set<string>();
  for (const branch of branches) {
    const prerequisitesReady = (branch.prerequisiteLessonIds ?? []).every((id) => completed.has(id));
    const always = new Set(branch.alwaysAccessibleLessonIds ?? []);
    for (const lessonId of branch.lessonIds) {
      if (options.debugUnlocked || always.has(lessonId) || prerequisitesReady) {
        accessible.add(lessonId);
      }
    }
  }
  return accessible;
}

/** 当前变体快照下的可访问实战课：已解锁阶段内、课时级先修已满足（或已 debug 解锁）的课程；已完成仍可回看。 */
export function getAccessibleLessonIds(
  stages: readonly CourseAccessStage[],
  progress: CourseAccessProgress,
  variant: PokerVariant,
  options: CourseAccessOptions = {},
): ReadonlySet<string> {
  const accessible = new Set<string>();
  const completed = new Set(progress.completedLessons);
  for (const stage of stages) {
    if (!isCourseStageUnlockedByCompleted(stage, stages, progress, options)) continue;
    for (const lessonId of stage.lessonIds) {
      if (inferLessonVariantFromId(lessonId) !== variant) continue;
      const lessonPrerequisites = stage.lessonPrerequisites?.[lessonId] ?? [];
      if (!options.debugUnlocked && !lessonPrerequisites.every((id) => completed.has(id))) {
        continue;
      }
      accessible.add(lessonId);
    }
  }
  for (const lessonId of getAccessibleBranchLessonIds(options.branches ?? [], progress, options)) {
    accessible.add(lessonId);
  }
  return accessible;
}

export function isLessonAccessibleInStageSnapshot(
  stages: readonly CourseAccessStage[],
  progress: CourseAccessProgress,
  variant: PokerVariant,
  lessonId: string,
  options: CourseAccessOptions = {},
): boolean {
  return getAccessibleLessonIds(stages, progress, variant, options).has(lessonId);
}
