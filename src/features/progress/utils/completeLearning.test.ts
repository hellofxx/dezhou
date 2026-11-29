import { describe, expect, it, vi } from 'vitest';
import { trainingEvents } from './completeLearning';
import type { TrainingRecord } from '../types';
import type { ReviewItem } from '@/shared/utils/spacedRepetition';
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

function makeStore() {
  return {
    recordTrainingDay: vi.fn(),
    addReviewItem: vi.fn(),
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

  it('课程完成可一次写入最终 SRS 项、记录与训练日', () => {
    const store = makeStore();
    const item = makeReviewItem();

    completeLearningTask({ action: 'course-first', record: buildRecord(), reviewItems: [item] }, store);

    expect(store.addReviewItem).toHaveBeenCalledWith(item);
    expect(store.recordTrainingDay).toHaveBeenCalledTimes(1);
  });

  it('复习完成不写训练记录/ELO/Emotion，但按 PRD 计入 Streak 并检查成就', () => {
    const store = makeStore();

    completeLearningTask({ action: 'review' }, store);

    expect(store.recordTrainingDay).toHaveBeenCalledTimes(1);
    expect(store.checkAchievements).toHaveBeenCalledTimes(1);
  });

  it('onboarding 微训练只记训练日，不伪造空记录', () => {
    const store = makeStore();

    completeLearningTask({ action: 'onboarding-drill' }, store);

    expect(store.recordTrainingDay).toHaveBeenCalledTimes(1);
    expect(store.checkAchievements).toHaveBeenCalledTimes(1);
  });
});
