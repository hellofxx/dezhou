import type { ReviewItem } from '@/shared/utils/spacedRepetition';
import type { EloDimension } from '@/shared/types/elo';
import type { TrainingRecord } from '@/shared/types/training';
import type {
  LearningAnswerInput,
  LearningCompletionInput,
} from '../api.types';
import { isPersistableRecord } from '../recordPersistence';
import { LEARNING_ACTION_SEMANTICS } from './learningSemantics';
import { runInProgressPersistBatch } from './persistStorage';

type TrainingEventCallback = (record: TrainingRecord) => void;
let callbacks: TrainingEventCallback[] = [];

export const trainingEvents = {
  subscribe(callback: TrainingEventCallback): () => void {
    callbacks.push(callback);
    return () => {
      callbacks = callbacks.filter((entry) => entry !== callback);
    };
  },
  emit(record: TrainingRecord): void {
    for (const callback of callbacks) {
      try {
        callback(record);
      } catch (error) {
        console.error('[trainingEvents] subscriber failed', error);
      }
    }
  },
};

interface LearningReviewStore {
  reviewItems: readonly ReviewItem[];
  addReviewItem(item: ReviewItem): void;
  updateReviewItem(item: ReviewItem): void;
}

interface LearningAnswerStore extends LearningReviewStore {
  updateElo(dimension: EloDimension, isCorrect: boolean, difficulty: number): void;
  recordAnswer(isCorrect: boolean): void;
  /** 持久化首考已结算键：跨重挂载 / 刷新 / 重新水合仍能拦截同一题重复计分。 */
  claimFirstAttemptAnswer?: (key: string) => boolean;
}

const processedAnswers = new Set<string>();
const answerOrder: string[] = [];
const MAX_PROCESSED_ANSWERS = 1000;

function upsertReviewItem(
  store: LearningReviewStore,
  item: ReviewItem,
  allowInsert: boolean,
): void {
  const exists = store.reviewItems.some((entry) => entry.id === item.id);
  if (exists) store.updateReviewItem(item);
  else if (allowInsert) store.addReviewItem(item);
}

export function recordLearningAnswerTask(
  input: LearningAnswerInput,
  store: LearningAnswerStore,
): void {
  const policy = LEARNING_ACTION_SEMANTICS[input.action];
  if (!policy) return;
  const hasDimension = input.eloDimension !== undefined;
  const hasDifficulty = input.difficulty !== undefined;
  if (hasDimension !== hasDifficulty) return;
  if (input.difficulty !== undefined && !Number.isFinite(input.difficulty)) return;

  const key = `${input.action}:${input.answerKey}`;
  const isFirstAttempt = policy.elo === 'first-attempt' || policy.emotion === 'first-attempt';
  if (isFirstAttempt && typeof store.claimFirstAttemptAnswer === 'function') {
    if (!store.claimFirstAttemptAnswer(key)) return;
  } else {
    if (processedAnswers.has(key)) return;
    processedAnswers.add(key);
    answerOrder.push(key);
    if (answerOrder.length > MAX_PROCESSED_ANSWERS) {
      const expired = answerOrder.shift();
      if (expired) processedAnswers.delete(expired);
    }
  }

  // 一次作答可能触发 ELO + 情绪 + SRS 三次 set；在同一个同步批次里只 flush 最后一版。
  runInProgressPersistBatch(() => {
    const updatesElo = policy.elo === 'per-answer' || policy.elo === 'first-attempt';
    if (updatesElo && input.eloDimension !== undefined) {
      store.updateElo(input.eloDimension, input.isCorrect, input.difficulty);
    }
    const recordsEmotion = policy.emotion === 'per-answer' || policy.emotion === 'first-attempt';
    if (recordsEmotion) store.recordAnswer(input.isCorrect);

    const reviewItem = input.reviewItem;
    if (!reviewItem || policy.srs === false) return;
    if (policy.srs === 'wrong-answers' && input.isCorrect) return;
    upsertReviewItem(store, reviewItem, policy.srs !== 'review-only');
  });
}

interface LearningCompletionStore extends LearningReviewStore {
  recordTrainingDay(): void;
  checkAchievements(): void | Promise<void>;
}

export function completeLearningTask(
  input: LearningCompletionInput,
  store: LearningCompletionStore,
): void {
  const policy = LEARNING_ACTION_SEMANTICS[input.action];
  if (!policy) return;
  if (policy.record) {
    if (!input.record || !isPersistableRecord(input.record)) return;
  } else if (input.record) {
    return;
  }

  // 完成路径也会连续写 reviewItems / 训练日 / 成就；同一同步批次只落最后版。
  runInProgressPersistBatch(() => {
    if (policy.srs !== false) {
      for (const item of input.reviewItems ?? []) {
        // wrong-answers 的完成载荷由调用方仅传入本次错题；review-only 不补新项。
        upsertReviewItem(store, item, policy.srs !== 'review-only');
      }
    }

    if (policy.record && input.record) {
      trainingEvents.emit({ ...input.record, learningAction: input.action });
    }
    if (policy.trainingDay) {
      store.recordTrainingDay();
    }
    if (!policy.record) {
      void store.checkAchievements();
    }
  });
}
