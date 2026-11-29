import { describe, expect, it, vi } from 'vitest';
import type { ReviewItem } from '@/shared/utils/spacedRepetition';
import { recordLearningAnswerTask } from './completeLearning';

function makeReviewItem(id = 'range:standard:open:BTN:AA'): ReviewItem {
  return {
    id,
    label: 'range.srs.label',
    category: 'range',
    easeFactor: 2.5,
    interval: 0,
    repetitions: 0,
    nextReviewDate: '2026-11-29',
  };
}

function makeStore(reviewItems: ReviewItem[] = []) {
  return {
    reviewItems,
    updateElo: vi.fn(),
    recordAnswer: vi.fn(),
    addReviewItem: vi.fn(),
    updateReviewItem: vi.fn(),
  };
}

describe('recordLearningAnswerTask', () => {
  it('普通训练逐题更新 ELO/Emotion/SRS', () => {
    const store = makeStore();
    const item = makeReviewItem();

    recordLearningAnswerTask({
      action: 'training',
      answerKey: 'session-1:0',
      isCorrect: true,
      timeTakenMs: 1000,
      eloDimension: 'preflop',
      difficulty: 0.4,
      reviewItem: item,
    }, store);

    expect(store.updateElo).toHaveBeenCalledWith('preflop', true, 0.4);
    expect(store.recordAnswer).toHaveBeenCalledWith(true);
    expect(store.addReviewItem).toHaveBeenCalledWith(item);
  });

  it('同一 answerKey 只处理一次', () => {
    const store = makeStore();

    const input = {
      action: 'training' as const,
      answerKey: 'session-2:0',
      isCorrect: false,
      eloDimension: 'math' as const,
      difficulty: 0.2,
    };
    recordLearningAnswerTask(input, store);
    recordLearningAnswerTask(input, store);

    expect(store.updateElo).toHaveBeenCalledTimes(1);
    expect(store.recordAnswer).toHaveBeenCalledTimes(1);
  });

  it('重考练习不更新 ELO/Emotion，只写 SRS', () => {
    const store = makeStore();
    const item = makeReviewItem('strategy:q1');

    recordLearningAnswerTask({
      action: 'course-practice',
      answerKey: 'course:l1:2:q1',
      isCorrect: false,
      eloDimension: 'postflop',
      difficulty: 0.5,
      reviewItem: item,
    }, store);

    expect(store.updateElo).not.toHaveBeenCalled();
    expect(store.recordAnswer).not.toHaveBeenCalled();
    expect(store.addReviewItem).toHaveBeenCalledWith(item);
  });

  it('复习只更新已有 SRS 项', () => {
    const item = makeReviewItem('theory:q1');
    const store = makeStore([item]);

    recordLearningAnswerTask({
      action: 'review',
      answerKey: 'review:theory:q1:2026-11-29',
      isCorrect: true,
      reviewItem: item,
    }, store);

    expect(store.updateElo).not.toHaveBeenCalled();
    expect(store.recordAnswer).not.toHaveBeenCalled();
    expect(store.updateReviewItem).toHaveBeenCalledWith(item);
  });

  it('谜题只记录情绪，不写 ELO/SRS', () => {
    const store = makeStore();

    recordLearningAnswerTask({
      action: 'puzzle',
      answerKey: 'puzzle:session:0',
      isCorrect: false,
      reviewItem: makeReviewItem('puzzle:q1'),
    }, store);

    expect(store.updateElo).not.toHaveBeenCalled();
    expect(store.recordAnswer).toHaveBeenCalledWith(false);
    expect(store.addReviewItem).not.toHaveBeenCalled();
    expect(store.updateReviewItem).not.toHaveBeenCalled();
  });
});
