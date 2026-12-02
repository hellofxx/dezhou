import { describe, expect, it, vi } from 'vitest';
import { trainingEvents } from './completeLearning';
import type { TrainingRecord } from '../types';
import type { ReviewItem } from '@/shared/utils/spacedRepetition';
import type { LearningCompletionInput } from '../api.types';
import { completeLearningTask } from './completeLearning';

function buildRecord(totalQuestions = 10): TrainingRecord {
  return {
    id: 'session-1',
    module: 'range-trainer',
    mode: 'quiz',
    createdAt: 1,
    result: {
      sessionId: 'session-1',
      module: 'range-trainer',
      totalQuestions,
      correctAnswers: 7,
      accuracy: totalQuestions > 0 ? 7 / totalQuestions : 0,
      averageTime: 1,
      timestamp: 1,
      details: [],
    },
  };
}

function makeReviewItem(): ReviewItem {
  return {
    id: 'strategy:q1',
    label: 'academy.lessonQuiz.q1.question',
    category: 'strategy',
    interval: 0,
    easeFactor: 2.5,
    repetitions: 0,
    nextReviewDate: '2026-11-29',
  };
}

function makeStore(reviewItems: ReviewItem[] = []) {
  return {
    reviewItems,
    recordTrainingDay: vi.fn(),
    addReviewItem: vi.fn(),
    updateReviewItem: vi.fn(),
    checkAchievements: vi.fn(),
  };
}

describe('completeLearningTask', () => {
  it('有效训练记录发布事件、写入 learningAction 并计入训练日', () => {
    const received: TrainingRecord[] = [];
    const unsubscribe = trainingEvents.subscribe((record) => received.push(record));
    const store = makeStore();

    completeLearningTask({ action: 'training', record: buildRecord() }, store);

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({ id: 'session-1', learningAction: 'training' });
    expect(store.recordTrainingDay).toHaveBeenCalledTimes(1);
    unsubscribe();
  });

  it('空会话不发布事件也不计训练日', () => {
    const received: TrainingRecord[] = [];
    const unsubscribe = trainingEvents.subscribe((record) => received.push(record));
    const store = makeStore();

    completeLearningTask({ action: 'training', record: buildRecord(0) }, store);

    expect(received).toEqual([]);
    expect(store.recordTrainingDay).not.toHaveBeenCalled();
    unsubscribe();
  });

  it('错误完成输入不发布记录、不写 SRS、不计训练日或成就', () => {
    const received: TrainingRecord[] = [];
    const unsubscribe = trainingEvents.subscribe((record) => received.push(record));
    const store = makeStore();
    const item = makeReviewItem();
    const invalidInputs = [
      { action: 'training', reviewItems: [item] },
      { action: 'training', record: buildRecord(0), reviewItems: [item] },
      { action: 'unknown', record: buildRecord(), reviewItems: [item] },
    ] as unknown as LearningCompletionInput[];

    for (const input of invalidInputs) completeLearningTask(input, store);
    unsubscribe();

    expect(received).toEqual([]);
    expect(store.addReviewItem).not.toHaveBeenCalled();
    expect(store.updateReviewItem).not.toHaveBeenCalled();
    expect(store.recordTrainingDay).not.toHaveBeenCalled();
    expect(store.checkAchievements).not.toHaveBeenCalled();
  });

  it.each(['review', 'onboarding-drill', 'checkpoint-first'] as const)(
    '%s 禁止携带训练记录，错误输入无副作用',
    (action) => {
      const store = makeStore();
      const input = {
        action,
        record: buildRecord(),
        reviewItems: [makeReviewItem()],
      } as unknown as LearningCompletionInput;

      completeLearningTask(input, store);

      expect(store.addReviewItem).not.toHaveBeenCalled();
      expect(store.updateReviewItem).not.toHaveBeenCalled();
      expect(store.recordTrainingDay).not.toHaveBeenCalled();
      expect(store.checkAchievements).not.toHaveBeenCalled();
    },
  );

  it('课程完成可一次写入最终 SRS 项、记录与训练日', () => {
    const store = makeStore();
    const item = makeReviewItem();

    completeLearningTask({ action: 'course-first', record: buildRecord(), reviewItems: [item] }, store);

    expect(store.addReviewItem).toHaveBeenCalledWith(item);
    expect(store.recordTrainingDay).toHaveBeenCalledTimes(1);
  });

  it('复习完成不写训练记录/ELO/Emotion，按 PRD 计入 Streak、upsert SRS 并检查成就', () => {
    const store = makeStore();
    const item = makeReviewItem();

    completeLearningTask({ action: 'review', reviewItems: [item] }, store);

    expect(store.addReviewItem).toHaveBeenCalledWith(item);
    expect(store.updateReviewItem).not.toHaveBeenCalled();
    expect(store.recordTrainingDay).toHaveBeenCalledTimes(1);
    expect(store.checkAchievements).toHaveBeenCalledTimes(1);
  });

  it('review-only 完成只更新已有 SRS 项，不新增缺失项', () => {
    const existing = makeReviewItem();
    const updated = { ...existing, interval: 2 };
    const missing = { ...makeReviewItem(), id: 'strategy:missing' };
    const store = makeStore([existing]);

    completeLearningTask({
      action: 'quick-drill',
      record: buildRecord(),
      reviewItems: [updated, missing],
    }, store);

    expect(store.updateReviewItem).toHaveBeenCalledTimes(1);
    expect(store.updateReviewItem).toHaveBeenCalledWith(updated);
    expect(store.addReviewItem).not.toHaveBeenCalled();
  });

  it('srs=false 完成忽略 reviewItems', () => {
    const store = makeStore();

    completeLearningTask({
      action: 'puzzle',
      record: buildRecord(),
      reviewItems: [makeReviewItem()],
    }, store);

    expect(store.addReviewItem).not.toHaveBeenCalled();
    expect(store.updateReviewItem).not.toHaveBeenCalled();
  });

  it('onboarding 微训练只记训练日，不伪造空记录', () => {
    const store = makeStore();

    completeLearningTask({ action: 'onboarding-drill' }, store);

    expect(store.recordTrainingDay).toHaveBeenCalledTimes(1);
    expect(store.checkAchievements).toHaveBeenCalledTimes(1);
  });
});
