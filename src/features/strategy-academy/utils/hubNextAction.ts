import type { HubStage } from './hubStages';
import { selectNextConceptInStage, selectWeakConceptInStage } from './hubConcepts';

export type HubNextActionKind = 'review' | 'concept' | 'practice' | 'basics' | 'done' | 'blocked';

export interface HubNextAction {
  kind: HubNextActionKind;
  id: string;
  route: string;
  reasonKey: string;
  dueCount?: number;
  stageTitleKey?: string;
  chapterId?: string;
  targetId?: string;
  /** 所属主线阶段序号（1 起）；执行页返回枢纽时用于 #hub-stage-N 锚点回位。仅 concept / practice 有值。 */
  stageIndex?: number;
}

export interface BuildHubNextActionInput {
  stages: readonly HubStage[];
  completedLessons: readonly string[];
  completedChapters: readonly string[];
  conceptScores: Readonly<Record<string, number | undefined>>;
  dueReviewCounts: { theory: number; generic: number };
  theoryReady: boolean;
  basicsCompleted: boolean;
  /** 理论门禁可访问章集合：下一步只指向可进入章 */
  accessibleChapterIds: ReadonlySet<string>;
  /** 策略课时首次成绩（掌握度口径）：用于弱课时下一步 */
  lessonScores?: Readonly<Record<string, number | undefined>>;
}

const WEAK_SCORE_PASSING = 60;

/**
 * 课程枢纽唯一“下一步”：
 * 基础入门 > 理论 SRS > 通用 SRS > 段内弱概念 > 段内下一实战 > 段内未读概念 > 全部完成。
 * 概念候选一律先按理论门禁可访问集合过滤（锁定章不会成为下一步）。
 */
export function buildHubNextAction({
  stages,
  completedLessons,
  completedChapters,
  conceptScores,
  dueReviewCounts,
  theoryReady,
  basicsCompleted,
  accessibleChapterIds,
  lessonScores = {},
}: BuildHubNextActionInput): HubNextAction {
  const accessibleChapters = (ids: readonly string[]): string[] =>
    ids.filter((id) => accessibleChapterIds.has(id));
  if (!basicsCompleted) {
    return {
      kind: 'basics',
      id: 'hub-basics',
      route: '/academy/basics',
      reasonKey: 'academy.courseHub.reason.basics',
    };
  }

  if (stages.length === 0) {
    return {
      kind: 'blocked',
      id: 'hub-blocked',
      route: '/academy',
      reasonKey: 'academy.courseHub.reason.blocked',
    };
  }

  if (dueReviewCounts.theory > 0) {
    return {
      kind: 'review',
      id: 'hub-review-theory',
      route: '/theory/review',
      reasonKey: 'academy.courseHub.reason.reviewTheory',
      dueCount: dueReviewCounts.theory,
    };
  }

  if (dueReviewCounts.generic > 0) {
    return {
      kind: 'review',
      id: 'hub-review-generic',
      route: '/',
      reasonKey: 'academy.courseHub.reason.reviewGeneric',
      dueCount: dueReviewCounts.generic,
    };
  }

  const current = stages.find((stage) => stage.current) ?? stages.find((stage) => stage.unlocked && !stage.complete);
  if (!current) {
    // 实战全完成但仍有概念未读：继续收尾概念，再进入 done。
    if (theoryReady) {
      for (const stage of stages) {
        if (!stage.unlocked) continue;
        const nextConcept = selectNextConceptInStage(
          accessibleChapters(stage.theoryChapterIds),
          completedChapters,
        );
        if (nextConcept) {
          return {
            kind: 'concept',
            id: `hub-concept-next-${nextConcept}`,
            route: `/theory/chapter/${nextConcept}`,
            reasonKey: 'academy.courseHub.reason.nextConcept',
            stageTitleKey: stage.titleKey,
            chapterId: nextConcept,
            targetId: nextConcept,
            stageIndex: stage.index,
          };
        }
      }
    }
    return {
      kind: 'done',
      id: 'hub-done',
      route: '/academy/tracks',
      reasonKey: 'academy.courseHub.reason.allDone',
    };
  }

  if (theoryReady) {
    const weakConcept = selectWeakConceptInStage(
      accessibleChapters(current.theoryChapterIds),
      conceptScores,
    );
    if (weakConcept) {
      return {
        kind: 'concept',
        id: `hub-concept-weak-${weakConcept}`,
        route: `/theory/chapter/${weakConcept}`,
        reasonKey: 'academy.courseHub.reason.weakConcept',
        stageTitleKey: current.titleKey,
        chapterId: weakConcept,
        targetId: weakConcept,
        stageIndex: current.index,
      };
    }
  }

  const completedLessonSet = new Set(completedLessons);
  // 段内弱课时（首次成绩 < 60 的最低分）：在弱概念之后、下一实战之前
  let weakLessonId: string | undefined;
  let weakLessonScore = Number.POSITIVE_INFINITY;
  for (const lessonId of current.lessonIds) {
    const score = lessonScores[lessonId];
    if (typeof score !== 'number' || score >= WEAK_SCORE_PASSING) continue;
    if (score < weakLessonScore) {
      weakLessonId = lessonId;
      weakLessonScore = score;
    }
  }
  if (weakLessonId) {
    return {
      kind: 'practice',
      id: `hub-weak-lesson-${weakLessonId}`,
      route: `/lesson/${weakLessonId}`,
      reasonKey: 'academy.courseHub.reason.weakLesson',
      stageTitleKey: current.titleKey,
      targetId: weakLessonId,
      stageIndex: current.index,
    };
  }
  const nextLesson =
    current.nextLessonId ?? current.lessonIds.find((id) => !completedLessonSet.has(id));
  if (nextLesson) {
    return {
      kind: 'practice',
      id: `hub-practice-${nextLesson}`,
      route: `/lesson/${nextLesson}`,
      reasonKey: 'academy.courseHub.reason.nextPractice',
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
      return {
        kind: 'concept',
        id: `hub-concept-next-${nextConcept}`,
        route: `/theory/chapter/${nextConcept}`,
        reasonKey: 'academy.courseHub.reason.nextConcept',
        stageTitleKey: current.titleKey,
        chapterId: nextConcept,
        targetId: nextConcept,
        stageIndex: current.index,
      };
    }
  }

  return {
    kind: 'done',
    id: 'hub-done',
    route: '/academy/tracks',
    reasonKey: 'academy.courseHub.reason.allDone',
  };
}