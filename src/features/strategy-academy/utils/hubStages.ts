import type { AcademyLearningStage } from '@/shared/types/academyDataSource';
import type { TheoryChapterIndexEntry } from '@/shared/types/theoryDataSource';
import { groupLearningStages, journeyGroupIndex } from '@/shared/utils/academyJourneyGroups';
import { isCourseStageUnlockedByCompleted, isStageCredited } from '@/shared/utils/courseRelationAccess';

/** 四段固定文案（dashboard 属 core；顺序与 journeyGroupIndex 一致）。 */
const STAGE_META = [
  { titleKey: 'dashboard.path.stage1', subtitleKey: 'dashboard.path.stage1Sub' },
  { titleKey: 'dashboard.path.stage2', subtitleKey: 'dashboard.path.stage2Sub' },
  { titleKey: 'dashboard.path.stage3', subtitleKey: 'dashboard.path.stage3Sub' },
  { titleKey: 'dashboard.path.stage4', subtitleKey: 'dashboard.path.stage4Sub' },
] as const;

export const HUB_STAGE_COUNT = STAGE_META.length;

export interface HubStage {
  id: string;
  index: number;
  level: number;
  titleKey: string;
  subtitleKey: string;
  lessonIds: readonly string[];
  /** 非免修条目的课时有序并集（免修 Level 的课不作为推荐/弱项候选） */
  nonExemptLessonIds: readonly string[];
  theoryChapterIds: readonly string[];
  /** 未锚定的基础层章节：常驻展示，不进折叠的补充阅读 */
  basicsChapterIds: readonly string[];
  supplementalChapterIds: readonly string[];
  doneLessons: number;
  totalLessons: number;
  doneChapters: number;
  totalChapters: number;
  unlocked: boolean;
  current: boolean;
  complete: boolean;
  /** 整段条目均已定位免修（未实际完成，进度不计免修） */
  exempt: boolean;
  /** 段内首个可学（未免修条目）的未完成课时 */
  nextLessonId?: string;
  /** 泳道/补充章节中按理论门禁尚未解锁的章 id */
  lockedChapterIds: readonly string[];
  theoryKnown: boolean;
  theoryUnavailable: boolean;
}

function stageIndex(id: string, fallback: number): number {
  const parsed = Number.parseInt(id.replace('journey-stage-', ''), 10);
  return Number.isFinite(parsed) && parsed >= 1 ? Math.min(parsed, HUB_STAGE_COUNT) : fallback;
}

function theoryLevelIndex(levelId: string): number | null {
  const level = Number.parseInt(levelId.replace(/^t/, ''), 10);
  return Number.isFinite(level) ? journeyGroupIndex(level) : null;
}

function orderByCatalog(ids: readonly string[], catalogOrder: ReadonlyMap<string, number>): string[] {
  return ids
    .map((id, order) => ({ id, order, catalog: catalogOrder.get(id) }))
    .toSorted((left, right) => {
      const leftOrder = left.catalog ?? Number.POSITIVE_INFINITY;
      const rightOrder = right.catalog ?? Number.POSITIVE_INFINITY;
      return leftOrder !== rightOrder ? leftOrder - rightOrder : left.order - right.order;
    })
    .map((item) => item.id);
}

export interface BuildHubStagesInput {
  stages: readonly AcademyLearningStage[];
  completedLessons: readonly string[];
  completedChapters: readonly string[];
  catalog?: readonly TheoryChapterIndexEntry[];
  variant: 'standard' | 'short-deck' | 'heads-up';
  basicsCompleted: boolean;
  theoryKnown: boolean;
  /** 定位测评免修 Level（只放宽访问，不计完成态） */
  creditLevels?: readonly string[];
  /** 理论门禁可访问章集合；缺省视为全部可访问（仅无数据源方法时兜底） */
  accessibleChapterIds?: ReadonlySet<string>;
  /**
   * 优先展示锚点：仅当该段在 unlocked && !satisfied 候选集合内时作为 current；
   * 未命中时回退到默认首个候选段（不影响 nextLessonId 等其它口径）。
   */
  preferredStageId?: string;
}

/** 把策略 Level 快照 + 理论目录投影成四段双泳道数据。 */
export function buildHubStages({
  stages,
  completedLessons,
  completedChapters,
  catalog = [],
  variant,
  basicsCompleted,
  theoryKnown,
  creditLevels = [],
  accessibleChapterIds,
  preferredStageId,
}: BuildHubStagesInput): HubStage[] {
  const grouped = groupLearningStages(stages);
  const completedLessonSet = new Set(completedLessons);
  const completedChapterSet = new Set(completedChapters);
  const memberByGroup = new Map<number, AcademyLearningStage[]>();
  for (const entry of stages) {
    const group = journeyGroupIndex(entry.level);
    const members = memberByGroup.get(group) ?? [];
    members.push(entry);
    memberByGroup.set(group, members);
  }
  const isCredited = (entry: AcademyLearningStage): boolean =>
    isStageCredited(entry, creditLevels);
  const catalogOrder = new Map(catalog.map((entry, order) => [entry.chapterId, order]));
  const anchoredChapterIds = new Set(grouped.flatMap((stage) => stage.theoryChapterIds));
  const theoryUnavailable = variant === 'short-deck' && anchoredChapterIds.size === 0;
  const stagesWithEligibility = grouped.map((stage, order) => {
    const index = stageIndex(stage.id, order + 1);
    const stageIdx = index - 1;
    const members = memberByGroup.get(journeyGroupIndex(stage.level)) ?? [];
    const nonExemptLessonIds = members
      .filter((entry) => !isCredited(entry))
      .flatMap((entry) => entry.lessonIds);
    const theoryChapterIds = orderByCatalog(stage.theoryChapterIds, catalogOrder);
    // 变体课程从 L3 起时四段中没有第 1 段：首个学习段承接更早理论段的基础章，避免 T1 基础章丢失。
    const extras = theoryUnavailable
      ? []
      : catalog.filter((entry) => {
          if (anchoredChapterIds.has(entry.chapterId)) return false;
          const chapterStage = theoryLevelIndex(entry.levelId);
          if (chapterStage === stageIdx) return true;
          return order === 0 && entry.tier === 'basic' && chapterStage !== null && chapterStage < stageIdx;
        });
    const basicsChapterIds = extras
      .filter((entry) => entry.tier === 'basic')
      .map((entry) => entry.chapterId);
    const supplementalChapterIds = extras
      .filter((entry) => entry.tier !== 'basic')
      .map((entry) => entry.chapterId);

    // 课时进度分子/分母对称排除免修课：免修只放宽访问，不计完成也不抬高分母。
    const doneLessons = nonExemptLessonIds.filter((id) => completedLessonSet.has(id)).length;
    const totalLessons = nonExemptLessonIds.length;
    const doneChapters = theoryChapterIds.filter((id) => completedChapterSet.has(id)).length;
    const totalChapters = theoryChapterIds.length;
    const satisfied =
      members.length > 0 &&
      members.every(
        (entry) =>
          isCredited(entry) || entry.lessonIds.every((id) => completedLessonSet.has(id)),
      );
    const exempt = members.length > 0 && members.every(isCredited);
    let nextLessonId: string | undefined;
    for (const entry of members) {
      if (isCredited(entry)) continue;
      const incomplete = entry.lessonIds.find((id) => !completedLessonSet.has(id));
      if (incomplete) {
        nextLessonId = incomplete;
        break;
      }
    }
    const complete = totalLessons > 0 && doneLessons === totalLessons;
    const unlocked = members.some(
      (entry) =>
        isCourseStageUnlockedByCompleted(entry, stages, {
          basicsCompleted,
          completedLessons,
          creditLevels,
        }) &&
        (basicsCompleted ||
          isCourseStageUnlockedByCompleted(entry, stages, {
            basicsCompleted: false,
            completedLessons: [],
            creditLevels,
          })),
    );
    const eligible = unlocked && !satisfied;
    const allChapterIds = [...theoryChapterIds, ...basicsChapterIds, ...supplementalChapterIds];
    const lockedChapterIds = accessibleChapterIds
      ? allChapterIds.filter((id) => !accessibleChapterIds.has(id))
      : [];

    return {
      id: stage.id,
      index,
      level: stage.level,
      titleKey: STAGE_META[index - 1]?.titleKey ?? STAGE_META[0].titleKey,
      subtitleKey: STAGE_META[index - 1]?.subtitleKey ?? STAGE_META[0].subtitleKey,
      lessonIds: stage.lessonIds,
      nonExemptLessonIds,
      theoryChapterIds,
      basicsChapterIds,
      supplementalChapterIds,
      doneLessons,
      totalLessons,
      doneChapters,
      totalChapters,
      unlocked,
      complete,
      exempt,
      nextLessonId,
      lockedChapterIds,
      theoryKnown,
      theoryUnavailable,
      eligible,
    };
  });
  const currentStageId =
    preferredStageId && stagesWithEligibility.some((stage) => stage.eligible && stage.id === preferredStageId)
      ? preferredStageId
      : stagesWithEligibility.find((stage) => stage.eligible)?.id;
  return stagesWithEligibility.map(({ eligible, ...stage }) => ({
    ...stage,
    current: eligible && stage.id === currentStageId,
  }));
}

export interface HubProgressSummary {
  doneLessons: number;
  totalLessons: number;
  doneChapters: number;
  totalChapters: number;
  /** 分母中被排除的免修课时数（与 doneLessons/totalLessons 对称口径配套） */
  exemptCount: number;
}

/** 阶段汇总：课时按段求和；概念取各段去重并集（同一章跨段锚定不重复计数）。 */
export function summarizeHubProgress(
  stages: readonly HubStage[],
  completedChapterIds: ReadonlySet<string>,
): HubProgressSummary {
  let doneLessons = 0;
  let totalLessons = 0;
  let exemptCount = 0;
  const chapterIds = new Set<string>();
  for (const stage of stages) {
    doneLessons += stage.doneLessons;
    totalLessons += stage.totalLessons;
    exemptCount += stage.lessonIds.length - stage.nonExemptLessonIds.length;
    for (const id of stage.theoryChapterIds) chapterIds.add(id);
  }
  let doneChapters = 0;
  for (const id of chapterIds) {
    if (completedChapterIds.has(id)) doneChapters += 1;
  }
  return {
    doneLessons,
    totalLessons,
    doneChapters,
    totalChapters: chapterIds.size,
    exemptCount,
  };
}
