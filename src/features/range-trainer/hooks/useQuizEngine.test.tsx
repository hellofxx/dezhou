import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import { Position } from '@/shared/types/position';
import { DEFAULT_ELO } from '@/shared/types/elo';
import type { EloRating, PokerVariant } from '@/shared/types/elo';
import { useProgressStore } from '@/features/progress/store';
import { createReviewItem } from '@/shared/utils/spacedRepetition';
import { DEFAULT_EMOTION_STATE } from '@/features/progress/types';
import { useRangeTrainerStore, INITIAL_QUIZ_STATE } from '../store';
import type { QuizQuestion } from '../types';
import { useQuizEngine } from './useQuizEngine';

const question: QuizQuestion = {
  hand: 'AA',
  position: Position.BB,
  correctAction: 'call',
  context: 'BB call-vs-raise',
};

function variantElo(variant: PokerVariant): EloRating {
  return { ...DEFAULT_ELO, variant };
}

let sessionKey = 0;

function resetStores(): void {
  sessionKey += 1;
  useRangeTrainerStore.setState({
    gameVariant: 'standard',
    quizState: { ...INITIAL_QUIZ_STATE, actionType: 'call-vs-raise', status: 'running', questionStartTime: sessionKey },
  });
  useProgressStore.setState({
    activeVariant: 'standard',
    currentGameVariant: 'standard',
    reviewItems: [],
    emotion: { ...DEFAULT_EMOTION_STATE },
    eloByVariant: {
      standard: variantElo('standard'),
      'short-deck': variantElo('short-deck'),
      'heads-up': variantElo('heads-up'),
    },
  });
}

describe('useQuizEngine SRS 复合键', () => {
  beforeEach(resetStores);
  afterEach(() => {
    cleanup();
    resetStores();
  });

  it('同一位置和手牌跨动作类型不覆盖，metadata.params 同步动作', () => {
    const { result } = renderHook(() => useQuizEngine());
    act(() => result.current.recordAnswer(question, false, 1000));

    act(() => {
      useRangeTrainerStore.setState({
        quizState: { ...useRangeTrainerStore.getState().quizState, actionType: '3bet' },
      });
    });
    act(() => result.current.recordAnswer(
      { ...question, correctAction: 'raise', context: 'BB 3bet' },
      false,
      1000,
    ));

    const items = useProgressStore.getState().reviewItems;
    expect(items.map((item) => item.id)).toEqual([
      'range:standard:call-vs-raise:BB:AA',
      'range:standard:3bet:BB:AA',
    ]);
    expect(items[0]?.metadata?.params).toEqual({
      variant: 'standard',
      actionType: 'call-vs-raise',
      position: Position.BB,
      hand: 'AA',
    });
    expect(items[1]?.metadata?.params?.actionType).toBe('3bet');
  });

  it('同一位置和手牌跨变体不覆盖，metadata.params 同步变体', () => {
    const { result } = renderHook(() => useQuizEngine());
    act(() => result.current.recordAnswer(question, false, 1000));

    act(() => {
      useRangeTrainerStore.setState({ gameVariant: 'short-deck' });
    });
    act(() => result.current.recordAnswer(question, false, 1000));

    const items = useProgressStore.getState().reviewItems;
    expect(items.map((item) => item.id)).toEqual([
      'range:standard:call-vs-raise:BB:AA',
      'range:short-deck:call-vs-raise:BB:AA',
    ]);
    expect(items[1]?.metadata?.params?.variant).toBe('short-deck');
  });

  it('复合键完全相同时原地更新已有复习项', () => {
    const { result } = renderHook(() => useQuizEngine());
    act(() => result.current.recordAnswer(question, false, 1000));
    const afterFirst = useProgressStore.getState().reviewItems[0]!;
    act(() => {
      useRangeTrainerStore.setState((state) => ({
        quizState: { ...state.quizState, questionStartTime: state.quizState.questionStartTime + 1 },
      }));
    });
    act(() => result.current.recordAnswer(question, false, 1000));

    const items = useProgressStore.getState().reviewItems;
    expect(items).toHaveLength(1);
    expect(items[0]?.id).toBe(afterFirst.id);
    expect(items[0]?.repetitions).toBe(0);
    expect(items[0]?.easeFactor).toBeLessThan(afterFirst.easeFactor);
  });

  it.each([
    [699, 'beginner'],
    [700, 'intermediate'],
    [1199, 'intermediate'],
    [1200, 'advanced'],
  ] as const)('preflop ELO %i 映射 SRS difficulty 为 %s', (preflop, difficulty) => {
    useProgressStore.setState((state) => ({
      eloByVariant: {
        ...state.eloByVariant,
        standard: { ...state.eloByVariant.standard, preflop },
      },
    }));
    const { result } = renderHook(() => useQuizEngine());

    act(() => result.current.recordAnswer(question, false, 1000));

    expect(useProgressStore.getState().reviewItems[0]?.metadata?.difficulty).toBe(difficulty);
  });

  it('difficulty 取当前活动变体的 preflop ELO，不取标准变体', () => {
    useProgressStore.setState((state) => ({
      activeVariant: 'short-deck',
      eloByVariant: {
        ...state.eloByVariant,
        'short-deck': { ...state.eloByVariant['short-deck'], preflop: 1200 },
      },
    }));
    const { result } = renderHook(() => useQuizEngine());

    act(() => result.current.recordAnswer(question, false, 1000));

    expect(useProgressStore.getState().reviewItems[0]?.metadata?.difficulty).toBe('advanced');
  });

  it('legacy 复习项仍按原复合键更新错题，不补写或猜测 difficulty', () => {
    const legacy = createReviewItem(
      'range:standard:call-vs-raise:BB:AA',
      'legacy range item',
      'range',
      { front: 'rangeTrainer.srs.howToAct', back: 'call' },
    );
    useProgressStore.setState({ reviewItems: [legacy] });
    const { result } = renderHook(() => useQuizEngine());

    act(() => result.current.recordAnswer(question, false, 1000));

    const updated = useProgressStore.getState().reviewItems[0]!;
    expect(updated.id).toBe(legacy.id);
    expect(updated.repetitions).toBe(0);
    expect(updated.easeFactor).toBeLessThan(legacy.easeFactor);
    expect(updated.lastReviewedAt).toBeTypeOf('number');
    expect(updated.metadata).toEqual(legacy.metadata);
    expect(updated.metadata?.difficulty).toBeUndefined();
  });

  it('训练答对：不新建 SRS，也不推进已有复习项', () => {
    const { result } = renderHook(() => useQuizEngine());
    act(() => result.current.recordAnswer(question, true, 1000));
    expect(useProgressStore.getState().reviewItems).toEqual([]);

    const legacy = createReviewItem(
      'range:standard:call-vs-raise:BB:AA',
      'legacy range item',
      'range',
      { front: 'rangeTrainer.srs.howToAct', back: 'call' },
    );
    useProgressStore.setState({ reviewItems: [legacy] });
    act(() => {
      useRangeTrainerStore.setState((state) => ({
        quizState: { ...state.quizState, questionStartTime: state.quizState.questionStartTime + 1 },
      }));
    });
    act(() => result.current.recordAnswer(question, true, 1000));

    const items = useProgressStore.getState().reviewItems;
    expect(items).toHaveLength(1);
    expect(items[0]).toEqual(legacy);
  });
});
