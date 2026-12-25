import type { PokerVariant } from '@/shared/types/elo';
import { getLessonRelations, selectPrimaryAnchor } from '@/shared/utils/courseRelationGraph';
import { ACADEMY_MASTERY_THRESHOLDS } from './academyMastery';
import { selectNextConceptInStage, selectWeakConceptInStage } from './hubConcepts';
import type { HubStage } from './hubStages';

export type CourseGuidanceKind = 'basics' | 'review' | 'concept' | 'practice' | 'done' | 'blocked';
export type CourseGuidanceCompletionKind = 'basics' | 'review' | 'chapter' | 'lesson' | 'none';

export type CourseGuidanceReason =
  | { kind: 'basics' }
  | { kind: 'reviewTheory'; count?: number }
  | { kind: 'reviewGeneric'; count?: number }
  | { kind: 'weakConcept'; score?: number; threshold: number }
  | { kind: 'weakLesson'; score?: number; threshold: number }
  | { kind: 'nextLesson' }
  | { kind: 'nextConcept' }
  | { kind: 'preparePractice'; chapterId: string; lessonId: string }
  | { kind: 'allDone' }
  | { kind: 'blocked' };

export interface CourseGuidance {
  kind: CourseGuidanceKind;
  id: string;
  route: string;
  reason: CourseGuidanceReason;
  completionKind: CourseGuidanceCompletionKind;
  stageTitleKey?: string;
  chapterId?: string;
  targetId?: string;
  /** 所属主线阶段序号（1 起）；返回枢纽时用于 #hub-stage-N 锚点回位。仅 concept / practice 有值。 */
  stageIndex?: number;
}

export interface BuildCourseGuidanceInput {
  stages: readonly HubStage[];
  variant: PokerVariant;
  completedLessons: readonly string[];
  completedChapters: readonly string[];
  conceptScores: Readonly<Record<string, number | undefined>>;
  lessonScores?: Readonly<Record<string, number | undefined>>;
  dueReviewCounts: { theory: number; generic: number };
  theoryReady: boolean;
  basicsCompleted: boolean;
  /** 理论门禁可访问章集合：推荐只指向可进入章 */
  accessibleChapterIds: ReadonlySet<string>;
  /** 实战门禁可访问课时集合（含课时级先修）；未传时回退为已解锁阶段的全部课时 */
  accessibleLessonIds?: ReadonlySet<string>;
  /** 该课任一首次/重考成绩记录、历史最高分或完成记录都视为已有练习证据 */
  lessonAttempts?: Readonly<Record<string, unknown>>;
  quizScores?: Readonly<Record<string, number | undefined>>;
}

const isFiniteCount = (value: number): boolean => Number.isFinite(value);
const isWeakScore = (score: number | undefined, passing: number): score is number =>
  typeof score === 'number' && Number.isFinite(score) && score < passing;

function weakestLessonInStage(
  lessonIds: readonly string[],
  lessonScores: Readonly<Record<string, number | undefined>>,
  passing: number,
): { id: string; score: number } | undefined {
  let weakest: { id: string; score: number } | undefined;
  for (const id of lessonIds) {
    const score = lessonScores[id];
    if (!isWeakScore(score, passing)) continue;
    if (!weakest || score < weakest.score) weakest = { id, score };
  }
  return weakest;
}

function nextLessonTarget(
  current: HubStage,
  completedLessonSet: ReadonlySet<string>,
  accessibleLessonIds: ReadonlySet<string>,
): string | undefined {
  const candidates = (current.nonExemptLessonIds ?? current.lessonIds).filter(
    (id) => accessibleLessonIds.has(id) && !completedLessonSet.has(id),
  );
  if (current.nextLessonId && candidates.includes(current.nextLessonId)) return current.nextLessonId;
  return candidates[0];
}

/**
 * 课程枢纽唯一推荐入口，按固定优先级返回一个判别联合：
 * 基础入门 → 理论到期复习 → 通用到期复习 → 段内弱概念 → 段内低分实战 → 下一实战（必要时先读主章）→ 段内未读章 → 完成。
 * 纯函数，不读时钟 / 随机 / store；同一份输入得到相同的对象。
 */
export function buildCourseGuidance({
  stages,
  variant,
  completedLessons,
  completedChapters,
  conceptScores,
  lessonScores = {},
  dueReviewCounts,
  theoryReady,
  basicsCompleted,
  accessibleChapterIds,
  accessibleLessonIds,
  lessonAttempts = {},
  quizScores = {},
}: BuildCourseGuidanceInput): CourseGuidance {
  if (!basicsCompleted) {
    return {
      kind: 'basics',
      id: 'hub-basics',
      route: '/academy/basics',
      reason: { kind: 'basics' },
      completionKind: 'basics',
    };
  }
  if (stages.length === 0) {
    return {
      kind: 'blocked',
      id: 'hub-blocked',
      route: '/academy',
      reason: { kind: 'blocked' },
      completionKind: 'none',
    };
  }
  if (isFiniteCount(dueReviewCounts.theory) && dueReviewCounts.theory > 0) {
    return {
      kind: 'review',
      id: 'hub-review-theory',
      route: '/theory/review',
      reason: { kind: 'reviewTheory', count: dueReviewCounts.theory },
      completionKind: 'review',
    };
  }
  if (isFiniteCount(dueReviewCounts.generic) && dueReviewCounts.generic > 0) {
    return {
      kind: 'review',
      id: 'hub-review-generic',
      route: '/',
      reason: { kind: 'reviewGeneric', count: dueReviewCounts.generic },
      completionKind: 'review',
    };
  }

  const passing = ACADEMY_MASTERY_THRESHOLDS.passing;
  const accessibleChapters = (ids: readonly string[]) => ids.filter((id) => accessibleChapterIds.has(id));
  const accessibleLessons: ReadonlySet<string> =
    accessibleLessonIds ??
    new Set(stages.filter((stage) => stage.unlocked).flatMap((stage) => stage.lessonIds));
  const completedChapterSet = new Set(completedChapters);
  const completedLessonSet = new Set(completedLessons);
  const nextConceptGuidance = (chapterId: string, stage: HubStage, reason: CourseGuidanceReason, idPrefix: string): CourseGuidance => ({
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

  const hasAccessibleNextLesson = (stage: HubStage) =>
    stage.unlocked &&
    !stage.exempt &&
    (stage.nonExemptLessonIds ?? stage.lessonIds).some(
      (id) => accessibleLessons.has(id) && !completedLessonSet.has(id),
    );
  const current =
    stages.find((stage) => stage.current) ??
    stages.find((stage) => hasAccessibleNextLesson(stage));
  if (!current) {
    // 实战全部完成但仍有概念未读：继续收尾概念，再进入完成态。
    if (theoryReady) {
      for (const stage of stages) {
        if (!stage.unlocked) continue;
        const nextConcept = selectNextConceptInStage(
          accessibleChapters(stage.theoryChapterIds),
          completedChapters,
        );
        if (nextConcept) {
          return nextConceptGuidance(nextConcept, stage, { kind: 'nextConcept' }, 'hub-concept-next-');
        }
      }
    }
    return {
      kind: 'done',
      id: 'hub-done',
      route: '/academy/tracks',
      reason: { kind: 'allDone' },
      completionKind: 'none',
    };
  }

  if (theoryReady) {
    const weakConcept = selectWeakConceptInStage(
      accessibleChapters(current.theoryChapterIds).filter((id) => !completedChapterSet.has(id)),
      conceptScores,
      ACADEMY_MASTERY_THRESHOLDS,
    );
    if (weakConcept) {
      const score = conceptScores[weakConcept];
      return nextConceptGuidance(
        weakConcept,
        current,
        { kind: 'weakConcept', score: isFiniteCount(score ?? Number.NaN) ? score : undefined, threshold: passing },
        'hub-concept-weak-',
      );
    }
  }

  const weakestLesson = weakestLessonInStage(
    (current.nonExemptLessonIds ?? current.lessonIds).filter(
      (id) => accessibleLessons.has(id) && !completedLessonSet.has(id),
    ),
    lessonScores,
    passing,
  );
  if (weakestLesson) {
    return {
      kind: 'practice',
      id: `hub-weak-lesson-${weakestLesson.id}`,
      route: `/lesson/${weakestLesson.id}`,
      reason: { kind: 'weakLesson', score: weakestLesson.score, threshold: passing },
      completionKind: 'lesson',
      stageTitleKey: current.titleKey,
      targetId: weakestLesson.id,
      stageIndex: current.index,
    };
  }

  const nextLesson = nextLessonTarget(current, completedLessonSet, accessibleLessons);
  if (nextLesson) {
    const hasPracticeEvidence =
      lessonAttempts[nextLesson] !== undefined ||
      quizScores[nextLesson] !== undefined ||
      completedLessonSet.has(nextLesson);
    if (theoryReady && !hasPracticeEvidence) {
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
    const nextConcept = selectNextConceptInStage(
      accessibleChapters(current.theoryChapterIds),
      completedChapters,
    );
    if (nextConcept) {
      return nextConceptGuidance(nextConcept, current, { kind: 'nextConcept' }, 'hub-concept-next-');
    }
  }

  return {
    kind: 'done',
    id: 'hub-done',
    route: '/academy/tracks',
    reason: { kind: 'allDone' },
    completionKind: 'none',
  };
}
