import { useMemo } from 'react';
import type { TFunction } from 'i18next';
import type { AcademyLearningStage } from '@/shared/types/academyDataSource';
import type { TheoryLearningSnapshot } from '@/shared/types/theoryDataSource';
import type { PokerVariant } from '@/shared/types/elo';
import type { ReviewItem } from '@/shared/utils/spacedRepetition';
import { getTheoryDataSource } from '@/shared/stores/theoryDataSourceRegistry';
import { getTodayReviewItems } from '@/features/progress';
import { isTheoryReviewItem } from '@/shared/utils/academySrs';
import type { CourseAccessBranch } from '@/shared/types/academyDataSource';
import { getAccessibleLessonIds } from '@/shared/utils/courseRelationAccess';
import { resolveNextLessonId } from '@/shared/utils/courseNext';
import { journeyGroupIndex } from '@/shared/utils/academyJourneyGroups';
import { ACADEMY_MASTERY_THRESHOLDS, summarizeMastery } from '../utils/academyMastery';
import { pickWeakestByLatest } from '../utils/courseHubScores';
import { findLessonSummaryById } from '../utils/academyMeta';
import { buildHubStages, summarizeHubProgress } from '../utils/hubStages';
import { getLessonMeta } from '../data/lessonMeta';
import { buildConceptScores } from '../utils/hubConcepts';
import { buildCourseGuidance } from '../utils/courseGuidance';
import { buildLocalBranchSummary } from '../utils/localTrackGate';
import type { MasteryBlock } from '../components/hub/CourseMasteryDualCard';
import type { AcademyProgress, LessonAttemptRecord } from '../types';

export interface UseCourseHubModelInput {
  t: TFunction;
  stages: readonly AcademyLearningStage[];
  accessBranches?: readonly CourseAccessBranch[];
  completedLessons: readonly string[];
  basicsCompleted: boolean;
  creditLevels: readonly string[];
  activeVariant: PokerVariant;
  lessonAttempts: Record<string, LessonAttemptRecord>;
  academyProgress: AcademyProgress;
  reviewItems: ReviewItem[];
  theorySnapshot: TheoryLearningSnapshot | undefined;
  debugUnlocked: boolean;
}

/** 课程枢纽派生模型（枢纽只做投影：所有门禁/免修/可访问/掌握度派生集中在此）。 */
export function useCourseHubModel({
  t,
  stages,
  accessBranches,
  completedLessons,
  basicsCompleted,
  creditLevels,
  activeVariant,
  lessonAttempts,
  academyProgress,
  reviewItems,
  theorySnapshot,
  debugUnlocked,
}: UseCourseHubModelInput) {
  const theoryKnown = theorySnapshot !== undefined;
  const completedChapters = theorySnapshot?.completedChapters ?? [];
  const localBranch = useMemo(
    () => buildLocalBranchSummary({ completedLessons, debugUnlocked, variant: activeVariant }),
    [completedLessons, debugUnlocked, activeVariant],
  );
  const nextLessonId = useMemo(
    () =>
      resolveNextLessonId({
        stages,
        variant: activeVariant,
        completedLessons,
        creditLevels,
        basicsCompleted,
        debugUnlocked,
        branches: accessBranches,
      }),
    [stages, accessBranches, basicsCompleted, completedLessons, creditLevels, activeVariant, debugUnlocked],
  );
  const preferredStageId = useMemo(() => {
    const owner = stages.find((stage) => nextLessonId !== null && stage.lessonIds.includes(nextLessonId));
    return owner ? `journey-stage-${journeyGroupIndex(owner.level) + 1}` : undefined;
  }, [stages, nextLessonId]);
  const catalog = useMemo(
    () => getTheoryDataSource()?.getChapterCatalog?.(activeVariant) ?? [],
    [activeVariant, theorySnapshot],
  );
  const accessibleChapterIds = useMemo<ReadonlySet<string> | undefined>(() => {
    const source = getTheoryDataSource();
    if (typeof source?.isChapterAccessible !== 'function') return undefined;
    const accessible = new Set<string>();
    for (const entry of catalog) {
      if (source.isChapterAccessible(entry.chapterId)) accessible.add(entry.chapterId);
    }
    return accessible;
  }, [catalog, theorySnapshot]);
  const hubStages = useMemo(
    () =>
      buildHubStages({
        stages,
        completedLessons,
        completedChapters,
        catalog,
        variant: activeVariant,
        basicsCompleted,
        theoryKnown,
        creditLevels,
        accessibleChapterIds,
        preferredStageId,
      }),
    [
      stages,
      completedLessons,
      completedChapters,
      catalog,
      activeVariant,
      basicsCompleted,
      theoryKnown,
      creditLevels,
      accessibleChapterIds,
      preferredStageId,
    ],
  );
  const completedLessonSet = useMemo(() => new Set(completedLessons), [completedLessons]);
  const completedChapterSet = useMemo(() => new Set(completedChapters), [completedChapters]);
  const summary = useMemo(
    () => summarizeHubProgress(hubStages, completedChapterSet),
    [hubStages, completedChapterSet],
  );
  const currentStage = hubStages.find((stage) => stage.current) ?? undefined;
  const conceptScores = useMemo(
    () =>
      buildConceptScores(
        hubStages.flatMap((stage) => stage.theoryChapterIds),
        theorySnapshot,
      ),
    [hubStages, theorySnapshot],
  );
  const todayReviews = useMemo(() => getTodayReviewItems(reviewItems), [reviewItems]);
  const dueReviewCounts = useMemo(() => {
    const theory = todayReviews.filter(isTheoryReviewItem).length;
    return { theory, generic: todayReviews.length - theory };
  }, [todayReviews]);
  const accessibleForNext = useMemo<ReadonlySet<string>>(
    () => accessibleChapterIds ?? new Set(hubStages.flatMap((stage) => stage.theoryChapterIds)),
    [accessibleChapterIds, hubStages],
  );
  const accessibleLessonIds = useMemo(
    () =>
      getAccessibleLessonIds(
        stages,
        { basicsCompleted, completedLessons, creditLevels },
        activeVariant,
        { debugUnlocked, branches: accessBranches },
      ),
    [stages, accessBranches, basicsCompleted, completedLessons, creditLevels, activeVariant, debugUnlocked],
  );
  const strategyScores = useMemo(() => {
    const ids = [...new Set(hubStages.flatMap((stage) => stage.lessonIds))].filter(
      (id) => findLessonSummaryById(id)?.type !== 'drill',
    );
    const scores: Record<string, number | undefined> = {};
    for (const id of ids) {
      scores[id] = lessonAttempts[id]?.firstScore ?? academyProgress.quizScores[id];
    }
    return { ids, scores };
  }, [hubStages, lessonAttempts, academyProgress]);
  const guidance = useMemo(
    () =>
      buildCourseGuidance({
        stages: hubStages,
        variant: activeVariant,
        completedLessons,
        completedChapters,
        dueReviewCounts,
        theoryReady: theoryKnown,
        basicsCompleted,
        accessibleChapterIds: accessibleForNext,
        accessibleLessonIds,
        lessonAttempts,
        quizScores: academyProgress.quizScores,
        completedUnits: academyProgress.completedUnits,
      }),
    [
      hubStages,
      activeVariant,
      completedLessons,
      completedChapters,
      dueReviewCounts,
      theoryKnown,
      basicsCompleted,
      accessibleForNext,
      accessibleLessonIds,
      lessonAttempts,
      academyProgress,
    ],
  );
  const chapterLabels = useMemo(() => {
    const ids = new Set(
      hubStages.flatMap((stage) => [
        ...stage.theoryChapterIds,
        ...stage.basicsChapterIds,
        ...stage.supplementalChapterIds,
      ]),
    );
    return Object.fromEntries(
      [...ids].map((id) => [id, t(`theory.chapterTitle.${id}`, { defaultValue: id })]),
    );
  }, [hubStages, t]);
  const lessonLabels = useMemo(() => {
    const ids = new Set(hubStages.flatMap((stage) => stage.lessonIds));
    return Object.fromEntries(
      [...ids].map((id) => [
        id,
        t(`academy.lessonTitle.${id}`, { defaultValue: findLessonSummaryById(id)?.title ?? id }),
      ]),
    );
  }, [hubStages, t]);
  const drillLessonIds = useMemo(
    () =>
      new Set(
        hubStages
          .flatMap((stage) => stage.lessonIds)
          .filter((id) => findLessonSummaryById(id)?.type === 'drill'),
      ),
    [hubStages],
  );
  const strategyMastery = useMemo<MasteryBlock>(() => {
    const { ids, scores } = strategyScores;
    const summaryResult = summarizeMastery(ids.map((id) => ({ id })), scores);
    const weakestId = pickWeakestByLatest(
      ids,
      scores,
      (id) => lessonAttempts[id]?.lastScore,
      ACADEMY_MASTERY_THRESHOLDS.passing,
    );
    const weakestScores = weakestId
      ? {
          first: scores[weakestId],
          latest: lessonAttempts[weakestId]?.lastScore,
          best: academyProgress.quizScores[weakestId],
        }
      : undefined;
    return {
      summary: summaryResult,
      weakestId,
      weakestTitle: weakestId ? findLessonSummaryById(weakestId)?.title : undefined,
      weakestScores,
    };
  }, [strategyScores, lessonAttempts, academyProgress]);
  const theoryMastery = useMemo<MasteryBlock | undefined>(() => {
    if (!theoryKnown) return undefined;
    const ids = [...new Set(hubStages.flatMap((stage) => stage.theoryChapterIds))];
    if (ids.length === 0) return undefined;
    const summaryResult = summarizeMastery(ids.map((id) => ({ id })), conceptScores);
    const weakestId = pickWeakestByLatest(
      ids,
      conceptScores,
      (id) => theorySnapshot?.chapterAttempts[id]?.lastScore,
      ACADEMY_MASTERY_THRESHOLDS.passing,
    );
    const weakestScores = weakestId
      ? {
          first: conceptScores[weakestId],
          latest: theorySnapshot?.chapterAttempts[weakestId]?.lastScore,
          best: theorySnapshot?.quizScores[weakestId],
        }
      : undefined;
    return {
      summary: summaryResult,
      weakestId,
      weakestTitle: weakestId
        ? t(`theory.chapterTitle.${weakestId}`, { defaultValue: weakestId })
        : undefined,
      weakestScores,
    };
  }, [hubStages, conceptScores, theoryKnown, theorySnapshot, t]);
  const coverage = useMemo(() => {
    const mappedChapters = new Set(hubStages.flatMap((stage) => stage.theoryChapterIds)).size;
    const supplementalChapters = new Set(
      hubStages.flatMap((stage) => stage.supplementalChapterIds),
    ).size;
    const lessonIds = [...new Set(hubStages.flatMap((stage) => stage.lessonIds))];
    const anchoredLessons = lessonIds.filter(
      (id) => getLessonMeta(id).theoryAnchors.length > 0,
    ).length;
    const unavailable =
      activeVariant === 'short-deck' && hubStages.every((stage) => stage.theoryUnavailable);
    return {
      mappedChapters,
      supplementalChapters,
      anchoredLessons,
      totalLessons: lessonIds.length,
      unavailable,
    };
  }, [hubStages, activeVariant]);
  return {
    localBranch,
    nextLessonId,
    preferredStageId,
    summary,
    currentStage,
    hubStages,
    accessibleChapterIds,
    accessibleLessonIds,
    completedLessonSet,
    completedChapterSet,
    guidance,
    chapterLabels,
    lessonLabels,
    drillLessonIds,
    strategyMastery,
    theoryMastery,
    coverage,
  };
}
