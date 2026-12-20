import type {
  EmotionState,
  OnboardingState,
  QuickDrillBestRecord,
  StatsSummary,
  StreakState,
  TrainingRecord,
  UserSettings,
} from './types';
import type { ReviewItem } from '@/shared/utils/spacedRepetition';
import type { MentorStyle } from '@/shared/types/mentor';
import type { EloDimension, EloRating, PokerVariant, RankUpEvent } from '@/shared/types/elo';
import type { LearningWeaknessSnapshot } from './utils/learningWeakness';
import type { LearningActionKind } from '@/shared/types/training';

export type { LearningActionKind } from '@/shared/types/training';

/**
 * progress 对外只读模型。
 *
 * 只声明其他模块真实消费的字段；不使用 Omit<ProgressStore, ...> 或整 store 透传，
 * 避免内部新增字段默认成为跨模块契约。需要新字段时在此显式登记。
 */
export interface ProgressReadModel {
  readonly settings: UserSettings;
  readonly onboarding: OnboardingState;
  readonly streak: StreakState;
  readonly emotion: EmotionState;
  readonly reviewItems: ReviewItem[];
  readonly mentorStyle: MentorStyle;
  readonly activeVariant: PokerVariant;
  readonly eloByVariant: Record<PokerVariant, EloRating>;
  readonly eloRankUp: RankUpEvent | null;
  readonly quickDrillStreak: number;
  readonly lastQuickDrillDate: string | null;
  readonly quickDrillBest: QuickDrillBestRecord | null;
  readonly records: TrainingRecord[];
  readonly recordsLoaded: boolean;
  getStatsSummary(): StatsSummary;
  getLearningWeakness(): LearningWeaknessSnapshot;
}

/** onboarding 四维定位能力（ELO 播种输入） */
export type OnboardingAbility = OnboardingState['initialAbility'];

interface LearningAnswerInputBase {
  action: LearningActionKind;
  /** 首考语义（first-attempt）的 answerKey 必须稳定：跨挂载、刷新、重新水合保持一致才会被持久账本拦住。 */
  answerKey: string;
  isCorrect: boolean;
  timeTakenMs?: number;
  reviewItem?: ReviewItem;
}

export type LearningAnswerInput = LearningAnswerInputBase & (
  | { eloDimension: EloDimension; difficulty: number }
  | { eloDimension?: never; difficulty?: never }
);

type RecordBearingLearningAction = Exclude<
  LearningActionKind,
  'checkpoint-first' | 'review' | 'onboarding-drill'
>;

interface LearningCompletionInputBase {
  reviewItems?: ReviewItem[];
}

export type LearningCompletionInput = LearningCompletionInputBase & (
  | { action: RecordBearingLearningAction; record: TrainingRecord }
  | {
      action: 'checkpoint-first' | 'review' | 'onboarding-drill';
      record?: never;
    }
);

/** progress 对外业务命令：仅委托既有 action，不复制业务规则。 */
export interface ProgressCommands {
  updateSettings(partial: Partial<UserSettings>): void;
  updateElo(dimension: EloDimension, isCorrect: boolean, difficulty: number): void;
  seedEloFromOnboardingAbility(ability: OnboardingAbility): void;
  /** 统一逐题学习副作用；首考动作按持久化账本去重（answerKey 必须稳定），其余动作在当前运行时内去重。 */
  recordLearningAnswer(input: LearningAnswerInput): void;
  addReviewItem(item: ReviewItem): void;
  updateReviewItem(item: ReviewItem): void;
  /** 统一学习完成编排：由 action 推导 record、SRS、训练日与成就副作用。 */
  completeLearning(input: LearningCompletionInput): void;
  /** 仅供 progress 内部或显式补记场景；外部完成路径必须使用 completeLearning。 */
  recordTrainingDay(): void;
  shouldDownshiftDifficulty(): boolean;
  completeOnboardingStep(step: number, data?: Partial<OnboardingState>): void;
  skipOnboarding(): void;
  submitQuickDrillResult(input: {
    score: number;
    accuracy: number;
    timeTaken: number;
  }): { isNewRecord: boolean; previousBest: QuickDrillBestRecord | null };
  recordQuickDrillCompletion(): { newBadge: boolean; quickDrillStreak: number };
  setMentorStyle(style: MentorStyle): void;
  useStreakFreeze(): boolean;
  setDailyQuestionLimit(limit: number): void;
  setTodayMood(mood: 'good' | 'neutral' | 'bad'): void;
  clearEloRankUp(): void;
  switchActiveVariant(variant: PokerVariant): void;
  checkDownswing(): boolean;
  /** 当前活动变体的 ELO 评分（只读快照） */
  getActiveEloRating(): EloRating;
  /** standard 变体 ELO 评分（策略学院每日计划输入） */
  getStandardEloRating(): EloRating;
  getOnboardingInitialAbility(): OnboardingAbility;
  getReviewItemsSnapshot(): ReviewItem[];
  getEmotionSnapshot(): EmotionState;
  getSettingsSnapshot(): UserSettings;
}
