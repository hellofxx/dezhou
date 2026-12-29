/** 课程“下一步”唯一解析（纯函数，不读 store / 时钟 / 随机，不修改输入）：
 * - resolveCourseNext：枢纽任务卡判别联合（basics → review → 先读/练习 → 概念 → done/blocked）；
 * - resolveNextLessonId：底层课时步进，供 strategy nextStep 与 progress 每日计划共用。
 */
import type {
  CourseNextAction,
  CourseNextReason,
  CourseNextStage,
  ResolveCourseNextInput,
  ResolveNextLessonInput,
} from '@/shared/types/courseNext';
import { getLessonRelations, selectPrimaryAnchor } from './courseRelationGraph';
import {
  getAccessibleLessonIds,
  isCourseStageUnlockedByCompleted,
  isStageCredited,
} from './courseRelationAccess';

const normalizeCount = (value: number): number =>
  Number.isFinite(value) && value > 0 ? value : 0;

const unitCount = (value: number | readonly unknown[] | undefined): number => {
  if (Array.isArray(value)) return value.length;
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) return value;
  return 0;
};

const doneAction = (): CourseNextAction => ({
  kind: 'done',
  id: 'hub-done',
  route: '/academy/tracks',
  reason: { kind: 'allDone' },
  completionKind: 'none',
});

const blockedAction = (): CourseNextAction => ({
  kind: 'blocked',
  id: 'hub-blocked',
  route: '/academy',
  reason: { kind: 'blocked' },
  completionKind: 'none',
});

/** 下一实战的练习证据：课后尝试记录 / 练习小测分 / 已完成 / 已完成单元数。 */
function hasPracticeEvidence(
  lessonId: string,
  completedLessonSet: ReadonlySet<string>,
  input: Pick<ResolveCourseNextInput, 'lessonAttempts' | 'quizScores' | 'completedUnits'>,
): boolean {
  if (input.lessonAttempts?.[lessonId] !== undefined) return true;
  if (input.quizScores?.[`practice-${lessonId}`] !== undefined) return true;
  if (completedLessonSet.has(lessonId)) return true;
  return unitCount(input.completedUnits?.[lessonId]) > 0;
}

export function resolveCourseNext({
  stages,
  variant,
  completedLessons,
  completedChapters,
  dueReviewCounts,
  theoryReady,
  basicsCompleted,
  accessibleChapterIds,
  accessibleLessonIds,
  lessonAttempts = {},
  quizScores = {},
  completedUnits = {},
}: ResolveCourseNextInput): CourseNextAction {
  if (!basicsCompleted) {
    return {
      kind: 'basics',
      id: 'hub-basics',
      route: '/academy/basics',
      reason: { kind: 'basics' },
      completionKind: 'basics',
    };
  }
  if (stages.length === 0) return blockedAction();
  const theoryCount = normalizeCount(dueReviewCounts.theory);
  const genericCount = normalizeCount(dueReviewCounts.generic);
  if (theoryCount > 0 || genericCount > 0) {
    return {
      kind: 'review',
      id: 'hub-review-all',
      route: '/?review=all',
      reason: { kind: 'review', theoryCount, genericCount },
      completionKind: 'review',
    };
  }

  const evidence = { lessonAttempts, quizScores, completedUnits };
  const accessibleLessons: ReadonlySet<string> =
    accessibleLessonIds ??
    new Set(stages.filter((stage) => stage.unlocked).flatMap((stage) => stage.lessonIds));
  const completedChapterSet = new Set(completedChapters);
  const completedLessonSet = new Set(completedLessons);
  const accessibleUnreadChapters = (stage: CourseNextStage): string | undefined =>
    stage.theoryChapterIds.find(
      (id) => accessibleChapterIds.has(id) && !completedChapterSet.has(id),
    );
  const nextConceptGuidance = (
    chapterId: string,
    stage: CourseNextStage,
    reason: CourseNextReason,
    idPrefix: string,
  ): CourseNextAction => ({
    kind: 'concept',
    id: `${idPrefix}${chapterId}`,
    route: `/theory/chapter/${chapterId}`,
    reason,
    completionKind: 'chapter',
    stageTitleKey: stage.titleKey,
    chapterId,
    targetId: chapterId,
    stageIndex: stage.index,
  });
  const hasAccessibleNextLesson = (stage: CourseNextStage): boolean =>
    stage.unlocked &&
    !stage.exempt &&
    (stage.nonExemptLessonIds ?? stage.lessonIds).some(
      (id) => accessibleLessons.has(id) && !completedLessonSet.has(id),
    );
  const current =
    stages.find((stage) => stage.current) ?? stages.find((stage) => hasAccessibleNextLesson(stage));
  if (!current) {
    // 实战全部完成但仍有概念未读：继续收尾概念，再进入完成态。
    if (theoryReady) {
      for (const stage of stages) {
        if (!stage.unlocked) continue;
        const chapterId = accessibleUnreadChapters(stage);
        if (chapterId) {
          return nextConceptGuidance(chapterId, stage, { kind: 'nextConcept' }, 'hub-concept-next-');
        }
      }
    }
    return doneAction();
  }

  const candidates = (current.nonExemptLessonIds ?? current.lessonIds).filter(
    (id) => accessibleLessons.has(id) && !completedLessonSet.has(id),
  );
  const nextLesson =
    current.nextLessonId && candidates.includes(current.nextLessonId)
      ? current.nextLessonId
      : candidates[0];
  if (nextLesson) {
    if (theoryReady && !hasPracticeEvidence(nextLesson, completedLessonSet, evidence)) {
      const read = getLessonRelations(variant, nextLesson);
      const primary = read.status === 'ok' ? selectPrimaryAnchor(read.items) : undefined;
      if (
        primary &&
        primary.type === 'prerequisite' &&
        accessibleChapterIds.has(primary.chapterId) &&
        !completedChapterSet.has(primary.chapterId)
      ) {
        return nextConceptGuidance(
          primary.chapterId,
          current,
          { kind: 'preparePractice', chapterId: primary.chapterId, lessonId: nextLesson },
          'hub-prepare-',
        );
      }
    }
    return {
      kind: 'practice',
      id: `hub-practice-${nextLesson}`,
      route: `/lesson/${nextLesson}`,
      reason: { kind: 'nextLesson' },
      completionKind: 'lesson',
      stageTitleKey: current.titleKey,
      targetId: nextLesson,
      stageIndex: current.index,
    };
  }

  if (theoryReady) {
    const chapterId = accessibleUnreadChapters(current);
    if (chapterId) {
      return nextConceptGuidance(chapterId, current, { kind: 'nextConcept' }, 'hub-concept-next-');
    }
  }

  return doneAction();
}

/**
 * 底层课时步进（免修 / 解锁 / 预算口径单一实现）：
 * - 基础入门未完成时不返回课时（debug 旁路除外）；
 * - L1–L4 免修跳过自身；L5+ 不参与免修（硬完成）；
 * - 只返回当前变体可进入且未完成的首个主线课时；独立分支课不纳入主线步进。
 */
export function resolveNextLessonId({
  stages,
  variant,
  completedLessons,
  creditLevels = [],
  basicsCompleted = false,
  debugUnlocked = false,
  branches = [],
}: ResolveNextLessonInput): string | null {
  if (!basicsCompleted && !debugUnlocked) return null;
  const progress = { basicsCompleted: !!basicsCompleted, completedLessons, creditLevels };
  const options = { debugUnlocked: !!debugUnlocked, branches };
  const accessible = getAccessibleLessonIds(stages, progress, variant, options);
  const completed = new Set(completedLessons);
  for (const stage of stages) {
    if (isStageCredited(stage, creditLevels)) continue;
    if (!debugUnlocked && !isCourseStageUnlockedByCompleted(stage, stages, progress, options)) {
      continue;
    }
    const next = stage.lessonIds.find((id) => accessible.has(id) && !completed.has(id));
    if (next) return next;
  }
  return null;
}

