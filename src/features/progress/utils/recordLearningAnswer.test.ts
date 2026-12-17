import { describe, expect, it, vi } from 'vitest';
import type { ReviewItem } from '@/shared/utils/spacedRepetition';
import type { LearningAnswerInput } from '../api.types';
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
  it('普通训练答对：更新 ELO/Emotion，不新建也不推进 SRS', () => {
    const existing = makeReviewItem();
    const store = makeStore([existing]);

    recordLearningAnswerTask({
      action: 'training',
      answerKey: 'session-1:correct',
      isCorrect: true,
      timeTakenMs: 1000,
      eloDimension: 'preflop',
      difficulty: 0.4,
      reviewItem: existing,
    }, store);

    expect(store.updateElo).toHaveBeenCalledWith('preflop', true, 0.4);
    expect(store.recordAnswer).toHaveBeenCalledWith(true);
    expect(store.addReviewItem).not.toHaveBeenCalled();
    expect(store.updateReviewItem).not.toHaveBeenCalled();
  });

  it('普通训练错题：更新 ELO/Emotion 并新建 SRS 项', () => {
    const store = makeStore();
    const item = makeReviewItem();

    recordLearningAnswerTask({
      action: 'training',
      answerKey: 'session-1:wrong',
      isCorrect: false,
      timeTakenMs: 1000,
      eloDimension: 'preflop',
      difficulty: 0.4,
      reviewItem: item,
    }, store);

    expect(store.updateElo).toHaveBeenCalledWith('preflop', false, 0.4);
    expect(store.recordAnswer).toHaveBeenCalledWith(false);
    expect(store.addReviewItem).toHaveBeenCalledWith(item);
  });

  it('首考动作更新 ELO/情绪，正确题不写 SRS', () => {
    const store = makeStore();
    const item = makeReviewItem('strategy:first-correct');

    recordLearningAnswerTask({
      action: 'course-first',
      answerKey: 'course-first:correct',
      isCorrect: true,
      eloDimension: 'postflop',
      difficulty: 0.5,
      reviewItem: item,
    }, store);

    expect(store.updateElo).toHaveBeenCalledWith('postflop', true, 0.5);
    expect(store.recordAnswer).toHaveBeenCalledWith(true);
    expect(store.addReviewItem).not.toHaveBeenCalled();
    expect(store.updateReviewItem).not.toHaveBeenCalled();
  });

  it('首次检查点更新 ELO，仅错题写 SRS 且不记录情绪', () => {
    const store = makeStore();
    const correctItem = makeReviewItem('theory:checkpoint-correct');
    const wrongItem = makeReviewItem('theory:checkpoint-wrong');

    recordLearningAnswerTask({
      action: 'checkpoint-first',
      answerKey: 'checkpoint:correct',
      isCorrect: true,
      eloDimension: 'preflop',
      difficulty: 0.2,
      reviewItem: correctItem,
    }, store);
    recordLearningAnswerTask({
      action: 'checkpoint-first',
      answerKey: 'checkpoint:wrong',
      isCorrect: false,
      eloDimension: 'preflop',
      difficulty: 0.2,
      reviewItem: wrongItem,
    }, store);

    expect(store.updateElo).toHaveBeenCalledTimes(2);
    expect(store.recordAnswer).not.toHaveBeenCalled();
    expect(store.addReviewItem).toHaveBeenCalledTimes(1);
    expect(store.addReviewItem).toHaveBeenCalledWith(wrongItem);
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

  it('复习答对只更新已有 SRS 项，不新建', () => {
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
    expect(store.addReviewItem).not.toHaveBeenCalled();
  });

  it('review-only 只更新已有 SRS 项，不新增', () => {
    const existing = makeReviewItem('odds:quick-existing');
    const updated = { ...existing, interval: 2 };
    const missing = makeReviewItem('odds:quick-missing');
    const store = makeStore([existing]);

    recordLearningAnswerTask({
      action: 'quick-drill',
      answerKey: 'quick-drill:existing',
      isCorrect: false,
      reviewItem: updated,
    }, store);
    recordLearningAnswerTask({
      action: 'quick-drill',
      answerKey: 'quick-drill:missing',
      isCorrect: false,
      reviewItem: missing,
    }, store);

    expect(store.updateReviewItem).toHaveBeenCalledTimes(1);
    expect(store.updateReviewItem).toHaveBeenCalledWith(updated);
    expect(store.addReviewItem).not.toHaveBeenCalled();
  });

  it('ELO 维度与难度缺失或非法时不产生副作用', () => {
    const store = makeStore();
    const invalidInputs = [
      { action: 'training', answerKey: 'invalid:no-difficulty', isCorrect: false, eloDimension: 'preflop' },
      { action: 'training', answerKey: 'invalid:no-dimension', isCorrect: false, difficulty: 0.4 },
      { action: 'training', answerKey: 'invalid:non-finite', isCorrect: false, eloDimension: 'preflop', difficulty: Number.NaN },
    ] as unknown as LearningAnswerInput[];

    for (const input of invalidInputs) recordLearningAnswerTask(input, store);

    expect(store.updateElo).not.toHaveBeenCalled();
    expect(store.recordAnswer).not.toHaveBeenCalled();
    expect(store.addReviewItem).not.toHaveBeenCalled();
    expect(store.updateReviewItem).not.toHaveBeenCalled();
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
