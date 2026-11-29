import type { ReviewItem } from '@/shared/utils/spacedRepetition';
import type { EloDimension } from '@/shared/types/elo';
import type { TrainingRecord } from '@/shared/types/training';
import type {
  LearningAnswerInput,
  LearningCompletionInput,
} from '../api.types';
import { isPersistableRecord } from '../recordPersistence';
import { LEARNING_ACTION_SEMANTICS } from './learningSemantics';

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

interface LearningAnswerStore {
  reviewItems: readonly ReviewItem[];
  updateElo(dimension: EloDimension, isCorrect: boolean, difficulty: number): void;
  recordAnswer(isCorrect: boolean): void;
  addReviewItem(item: ReviewItem): void;
  updateReviewItem(item: ReviewItem): void;
}

const processedAnswers = new Set<string>();
const answerOrder: string[] = [];
const MAX_PROCESSED_ANSWERS = 1000;

export function recordLearningAnswerTask(
  input: LearningAnswerInput,
  store: LearningAnswerStore,
): void {
  const key = `${input.action}:${input.answerKey}`;
  if (processedAnswers.has(key)) return;
  processedAnswers.add(key);
  answerOrder.push(key);
  if (answerOrder.length > MAX_PROCESSED_ANSWERS) {
    const expired = answerOrder.shift();
    if (expired) processedAnswers.delete(expired);
  }

  const policy = LEARNING_ACTION_SEMANTICS[input.action];
  if (policy.elo !== false && input.eloDimension) {
    store.updateElo(input.eloDimension, input.isCorrect, input.difficulty ?? 0);
  }
  if (policy.emotion !== false) {
    store.recordAnswer(input.isCorrect);
  }
  const reviewItem = input.reviewItem;
  if (policy.srs !== false && reviewItem) {
    const exists = store.reviewItems.some((item) => item.id === reviewItem.id);
    if (exists) store.updateReviewItem(reviewItem);
    else store.addReviewItem(reviewItem);
  }
}

interface LearningCompletionStore {
  recordTrainingDay(): void;
  addReviewItem(item: ReviewItem): void;
  checkAchievements(): void | Promise<void>;
}

export function completeLearningTask(
  input: LearningCompletionInput,
  store: LearningCompletionStore,
): void {
  const policy = LEARNING_ACTION_SEMANTICS[input.action];
  if (policy.record && (!input.record || !isPersistableRecord(input.record))) return;
  if (!policy.record && input.record) return;

  for (const item of input.reviewItems ?? []) {
    store.addReviewItem(item);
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
}
