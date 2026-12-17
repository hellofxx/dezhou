import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createLocalStorageStub } from '@/shared/utils/localStorageStub';

let storageStub: ReturnType<typeof createLocalStorageStub>;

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

describe('progress 答题持久化合并', () => {
  it('recordLearningAnswer 的 ELO + 情绪两次状态写入合并为一次 localStorage flush', async () => {
    const { progressCommands } = await import('./api');
    await Promise.resolve();
    const writeSpy = vi.spyOn(storageStub, 'setItem');
    writeSpy.mockClear();

    progressCommands.recordLearningAnswer({
      action: 'training',
      answerKey: 'batch-persist-answer-1',
      isCorrect: true,
      eloDimension: 'preflop',
      difficulty: 0.5,
    });

    expect(writeSpy).toHaveBeenCalledTimes(1);
    const written = JSON.parse(writeSpy.mock.calls[0]![1] as string) as {
      state: {
        eloByVariant: { standard: { gamesPlayed: number } };
        emotion: { dailyQuestionsAnswered: number };
      };
    };
    expect(written.state.eloByVariant.standard.gamesPlayed).toBe(1);
    expect(written.state.emotion.dailyQuestionsAnswered).toBe(1);
  });
});
