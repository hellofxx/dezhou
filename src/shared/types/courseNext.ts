import type { CourseAccessBranch } from '@/shared/types/academyDataSource';
import type { PokerVariant } from '@/shared/types/elo';
import type { CourseAccessStage } from '@/shared/types/courseRelationAccess';

/** 课程枢纽唯一“学习任务”判别联合（strategy 枢纽、每日计划与共享解析共用）。 */
export type CourseNextKind = 'basics' | 'review' | 'concept' | 'practice' | 'done' | 'blocked';

export type CourseNextCompletionKind = 'basics' | 'review' | 'chapter' | 'lesson' | 'none';

/** 推荐理由：只描述“为什么是这一步”，不再包含弱项分数阈值（弱项由到期复习与结果页补救承接）。 */
export type CourseNextReason =
  | { kind: 'basics' }
  | { kind: 'review'; theoryCount: number; genericCount: number }
  | { kind: 'preparePractice'; chapterId: string; lessonId: string }
  | { kind: 'nextLesson' }
  | { kind: 'nextConcept' }
  | { kind: 'allDone' }
  | { kind: 'blocked' };

export interface CourseNextAction {
  kind: CourseNextKind;
  id: string;
  route: string;
  reason: CourseNextReason;
  completionKind: CourseNextCompletionKind;
  stageTitleKey?: string;
  chapterId?: string;
  targetId?: string;
  /** 所属主线阶段序号（1 起）；返回枢纽时用于 #hub-stage-N 锚点回位。仅 concept / practice 有值。 */
  stageIndex?: number;
}

/** 枢纽阶段投影的最小输入（HubStage 结构兼容）；supplemental 章不进主线 CTA。 */
export interface CourseNextStage {
  id: string;
  index: number;
  level: number;
  titleKey: string;
  lessonIds: readonly string[];
  nonExemptLessonIds?: readonly string[];
  theoryChapterIds: readonly string[];
  supplementalChapterIds?: readonly string[];
  unlocked: boolean;
  current: boolean;
  exempt: boolean;
  nextLessonId?: string;
}

export interface ResolveCourseNextInput {
  stages: readonly CourseNextStage[];
  variant: PokerVariant;
  completedLessons: readonly string[];
  completedChapters: readonly string[];
  dueReviewCounts: { theory: number; generic: number };
  theoryReady: boolean;
  basicsCompleted: boolean;
  /** 理论门禁可访问章集合：推荐只指向可进入章 */
  accessibleChapterIds: ReadonlySet<string>;
  /** 实战门禁可访问课时集合（含课时级先修）；未传时回退为已解锁阶段的全部课时 */
  accessibleLessonIds?: ReadonlySet<string>;
  /** 该课任一首次/重考成绩记录都视为已有练习证据 */
  lessonAttempts?: Readonly<Record<string, unknown>>;
  /** 仅 `practice-<lessonId>` 键（课后练习小测）计入练习证据；普通 quizScores[id] 是首考分不算 */
  quizScores?: Readonly<Record<string, number | undefined>>;
  /** 该课已完成的单元数（数组按长度、数字按有限正值计）；null/空数组不算证据 */
  completedUnits?: Readonly<Record<string, number | readonly unknown[] | undefined>>;
}

export interface ResolveNextLessonInput {
  stages: readonly CourseAccessStage[];
  variant: PokerVariant;
  completedLessons: readonly string[];
  creditLevels?: readonly string[];
  basicsCompleted?: boolean;
  debugUnlocked?: boolean;
  branches?: readonly CourseAccessBranch[];
}
