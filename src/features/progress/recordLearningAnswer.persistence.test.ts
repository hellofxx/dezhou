import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createLocalStorageStub } from '@/shared/utils/localStorageStub';
import type { ReviewItem } from '@/shared/utils/spacedRepetition';

const STORAGE_KEY = 'poker-training-progress';
let storageStub: ReturnType<typeof createLocalStorageStub>;

function makeReviewItem(id = 'theory:persisted-q1', extra: Partial<ReviewItem> = {}): ReviewItem {
  return {
    id,
    label: 'theory.quiz.persisted-q1.question',
    category: 'theory',
    easeFactor: 2.5,
    interval: 0,
    repetitions: 0,
    nextReviewDate: '2026-12-20',
    ...extra,
  };
}

function readPersisted(stub: ReturnType<typeof createLocalStorageStub>) {
  return JSON.parse(stub.getItem(STORAGE_KEY) ?? '{}') as {
    version: number;
    state: { processedFirstAttemptKeys: string[] };
  };
}

beforeEach(() => {
  vi.resetModules();
  storageStub = createLocalStorageStub();
  vi.stubGlobal('localStorage', storageStub);
  vi.stubGlobal('window', { localStorage: storageStub });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('progress 首考账本持久化（v19）', () => {
  it('首考 claim 写入 processedFirstAttemptKeys，同会话重复键不再增 ELO / 情绪 / SRS', async () => {
    const { progressCommands } = await import('./api');
    await Promise.resolve();
    const item = makeReviewItem();
    const input = {
      action: 'theory-first' as const,
      answerKey: 'persist-t1:1:q1',
      isCorrect: false,
      eloDimension: 'preflop' as const,
      difficulty: 0.4,
      reviewItem: item,
    };
    const eloBefore = progressCommands.getStandardEloRating().gamesPlayed;
    const answeredBefore = progressCommands.getEmotionSnapshot().dailyQuestionsAnswered;

    progressCommands.recordLearningAnswer(input);

    const once = {
      elo: progressCommands.getStandardEloRating().gamesPlayed,
      answered: progressCommands.getEmotionSnapshot().dailyQuestionsAnswered,
      reviews: progressCommands.getReviewItemsSnapshot(),
    };
    expect(once.elo).toBe(eloBefore + 1);
    expect(once.answered).toBe(answeredBefore + 1);
    expect(once.reviews.some((entry) => entry.id === item.id)).toBe(true);
    const persisted = readPersisted(storageStub);
    expect(persisted.version).toBe(19);
    expect(persisted.state.processedFirstAttemptKeys).toEqual(['theory-first:persist-t1:1:q1']);

    progressCommands.recordLearningAnswer(input);

    expect(progressCommands.getStandardEloRating().gamesPlayed).toBe(once.elo);
    expect(progressCommands.getEmotionSnapshot().dailyQuestionsAnswered).toBe(once.answered);
    expect(progressCommands.getReviewItemsSnapshot()).toEqual(once.reviews);
    expect(readPersisted(storageStub).state.processedFirstAttemptKeys).toEqual([
      'theory-first:persist-t1:1:q1',
    ]);

    progressCommands.recordLearningAnswer({
      action: 'theory-first',
      answerKey: 'persist-t1:1:q2',
      isCorrect: true,
      eloDimension: 'preflop',
      difficulty: 0.4,
    });
    expect(progressCommands.getStandardEloRating().gamesPlayed).toBe(once.elo + 1);
    expect(readPersisted(storageStub).state.processedFirstAttemptKeys).toHaveLength(2);
  });

  it('清空运行态并重新水合后仍拦住同键；新题照常，练习仍可写 SRS', async () => {
    const first = await import('./api');
    await Promise.resolve();
    const item = makeReviewItem();
    first.progressCommands.recordLearningAnswer({
      action: 'theory-first',
      answerKey: 'persist-t1:1:q1',
      isCorrect: false,
      eloDimension: 'preflop',
      difficulty: 0.4,
      reviewItem: item,
    });
    const raw = storageStub.getItem(STORAGE_KEY)!;
    const eloAfterFirst = first.progressCommands.getStandardEloRating().gamesPlayed;
    const answeredAfterFirst = first.progressCommands.getEmotionSnapshot().dailyQuestionsAnswered;
    const reviewsAfterFirst = first.progressCommands.getReviewItemsSnapshot();

    vi.resetModules();
    storageStub = createLocalStorageStub({ [STORAGE_KEY]: raw });
    vi.stubGlobal('localStorage', storageStub);
    vi.stubGlobal('window', { localStorage: storageStub });
    const reloaded = await import('./api');
    await Promise.resolve();

    reloaded.progressCommands.recordLearningAnswer({
      action: 'theory-first',
      answerKey: 'persist-t1:1:q1',
      isCorrect: false,
      eloDimension: 'preflop',
      difficulty: 0.4,
      reviewItem: item,
    });
    expect(reloaded.progressCommands.getStandardEloRating().gamesPlayed).toBe(eloAfterFirst);
    expect(reloaded.progressCommands.getEmotionSnapshot().dailyQuestionsAnswered).toBe(
      answeredAfterFirst,
    );
    expect(reloaded.progressCommands.getReviewItemsSnapshot()).toEqual(reviewsAfterFirst);

    reloaded.progressCommands.recordLearningAnswer({
      action: 'theory-first',
      answerKey: 'persist-t1:1:q2',
      isCorrect: true,
      eloDimension: 'preflop',
      difficulty: 0.4,
    });
    expect(reloaded.progressCommands.getStandardEloRating().gamesPlayed).toBe(eloAfterFirst + 1);

    const practiced = makeReviewItem(item.id, {
      easeFactor: 2.6,
      interval: 1,
      repetitions: 1,
      nextReviewDate: '2026-12-21',
    });
    reloaded.progressCommands.recordLearningAnswer({
      action: 'course-practice',
      answerKey: 'persist-t1:1:q1',
      isCorrect: false,
      eloDimension: 'preflop',
      difficulty: 0.4,
      reviewItem: practiced,
    });
    expect(reloaded.progressCommands.getReviewItemsSnapshot().find((entry) => entry.id === item.id)).toEqual(
      practiced,
    );
    expect(reloaded.progressCommands.getStandardEloRating().gamesPlayed).toBe(eloAfterFirst + 1);
    expect(readPersisted(storageStub).state.processedFirstAttemptKeys).toEqual([
      'theory-first:persist-t1:1:q1',
      'theory-first:persist-t1:1:q2',
    ]);
  });
});
