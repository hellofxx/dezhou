import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import { usePotOddsStore } from '../store';
import { DEFAULT_ODDS_STATE } from '../constants';
import { QUIZ_QUESTIONS } from '../data/quizQuestions';
import {
  buildOddsFeedback,
  getEasyOddsQuestion,
  useOddsCalculation,
  useOddsLearningRecorder,
} from './useOddsCalculation';
import { useProgressStore } from '@/features/progress/store';
import { DEFAULT_EMOTION_STATE } from '@/features/progress/types';
import { DEFAULT_ELO } from '@/shared/types/elo';
import type { DecisionGrade } from '@/shared/types/decisionFeedback';

/**
 * pot-odds hooks 契约（L2 / jsdom）：
 * 计算口径（useOddsCalculation）与答题后统一学习同步（ELO math / SRS / Emotion）
 * 是模块的两个不可退让契约；这里断言 store 的可观察副作用，而不是 hook 内部实现。
 */
function resetOddsStore() {
  usePotOddsStore.setState({ oddsState: { ...DEFAULT_ODDS_STATE } });
}

function resetProgress(mathElo = DEFAULT_ELO.math) {
  useProgressStore.setState({
    activeVariant: 'standard',
    reviewItems: [],
    emotion: { ...DEFAULT_EMOTION_STATE },
    eloByVariant: {
      standard: { ...DEFAULT_ELO, math: mathElo, variant: 'standard' },
      'short-deck': { ...DEFAULT_ELO, variant: 'short-deck', gamesPlayed: 0, lastUpdated: 0 },
      'heads-up': { ...DEFAULT_ELO, variant: 'heads-up', gamesPlayed: 0, lastUpdated: 0 },
    },
  });
}

const standardElo = () => useProgressStore.getState().eloByVariant.standard;
let answerKeySequence = 0;
const nextAnswerKey = () => `odds-test-${++answerKeySequence}`;

afterEach(() => {
  cleanup();
  resetOddsStore();
  resetProgress();
});

describe('useOddsCalculation 计算口径', () => {
  beforeEach(resetOddsStore);

  it('默认参数（pot=100, bet=50, outs=9, flop）：所需胜率 25%、估算 36%、EV +22', () => {
    const { result } = renderHook(() => useOddsCalculation());
    expect(result.current.potOdds).toBeCloseTo(25, 6);
    expect(result.current.requiredEquity).toBeCloseTo(25, 6);
    expect(result.current.estimatedEquity).toBeCloseTo(36, 6);
    expect(result.current.isProfitable).toBe(true);
    expect(result.current.ev).toBeCloseTo(22, 6);
  });

  it('隐含赔率并入底池与 EV 赢额：所需胜率下降，EV 同步包含 gain', () => {
    act(() => usePotOddsStore.getState().setImpliedOddsGain(100));
    const { result } = renderHook(() => useOddsCalculation());
    expect(result.current.requiredEquity).toBeCloseTo((50 / 300) * 100, 6);
    expect(result.current.ev).toBeCloseTo(58, 6);
  });

  it('街道切到 turn：Rule of 2 使估算胜率减半，跟注转为亏损', () => {
    act(() => usePotOddsStore.getState().setStreet('turn'));
    const { result } = renderHook(() => useOddsCalculation());
    expect(result.current.estimatedEquity).toBeCloseTo(18, 6);
    expect(result.current.isProfitable).toBe(false);
    expect(result.current.ev).toBeCloseTo(-14, 6);
  });

  it('短牌变体使用 36 张牌组估算（9 outs flop ≈ 50.32%）', () => {
    act(() => usePotOddsStore.getState().setGameVariant('short-deck'));
    const { result } = renderHook(() => useOddsCalculation());
    expect(result.current.estimatedEquity).toBeCloseTo(50.3226, 4);
    expect(result.current.requiredEquity).toBeCloseTo(25, 6);
    expect(result.current.isProfitable).toBe(true);
  });

  it('随 store 参数变化实时重算', () => {
    const { result } = renderHook(() => useOddsCalculation());
    act(() => usePotOddsStore.getState().setOuts(4));
    expect(result.current.estimatedEquity).toBeCloseTo(16, 6);
    expect(result.current.isProfitable).toBe(false);

    act(() => usePotOddsStore.getState().setBetSize(25));
    expect(result.current.requiredEquity).toBeCloseTo((25 / 150) * 100, 6);
  });
});

describe('getEasyOddsQuestion（末题简单 + 补救固定题）', () => {
  it('返回占位 id=0 的免费看牌题：2 个选项、恰 1 个正确、全部为 i18n key', () => {
    const question = getEasyOddsQuestion();
    expect(question.id).toBe(0);
    expect(question.category).toBe('odds-judgment');
    expect(question.options).toHaveLength(2);
    expect(question.options.filter((o) => o.isCorrect)).toHaveLength(1);

    const keys = [
      question.scenario,
      question.question,
      ...question.options.flatMap((o) => [o.text, o.explanation]),
    ];
    for (const key of keys) {
      expect(key.startsWith('potOdds.quizBank.easy.'), `非 easy 题 key：${key}`).toBe(true);
    }
  });

  it('选项顺序确定性：多次调用结果一致（补救题每次重渲染不换序）', () => {
    expect(getEasyOddsQuestion()).toEqual(getEasyOddsQuestion());
  });
});

describe('buildOddsFeedback（五级反馈映射）', () => {
  const cases: [boolean, number | undefined, DecisionGrade, number][] = [
    [true, undefined, 'best', 0],
    [false, undefined, 'wrong', 3],
    [true, 0.3, 'correct', 0.3],
    [false, 1, 'inaccuracy', 1],
    [false, 6, 'blunder', 6],
  ];

  it.each(cases)(
    'isCorrect=%s evLossOverride=%s → grade=%s / evLoss=%s',
    (isCorrect, override, grade, evLoss) => {
      const feedback = buildOddsFeedback(isCorrect, '跟注', override, '解析', 'l1-basics');
      expect(feedback.grade).toBe(grade);
      expect(feedback.evLoss).toBe(evLoss);
      expect(feedback.correctAction).toBe('跟注');
      expect(feedback.explanation).toBe('解析');
      expect(feedback.relatedLessonId).toBe('l1-basics');
    },
  );

  it('未提供 explanation 时回落为空串（不产生 undefined 文案）', () => {
    expect(buildOddsFeedback(true, '跟注').explanation).toBe('');
  });
});

describe('useOddsLearningRecorder（统一逐题学习入口）', () => {
  const question = QUIZ_QUESTIONS[0]!;

  beforeEach(() => resetProgress());

  it('答对：写 math ELO 与情绪计数，不创建 SRS 项', () => {
    const { result } = renderHook(() => useOddsLearningRecorder());
    const before = standardElo();

    act(() => result.current(question, true, 1000, nextAnswerKey()));

    const after = standardElo();
    expect(after.math).toBeGreaterThan(before.math);
    expect(after.preflop).toBe(DEFAULT_ELO.preflop);
    expect(after.gamesPlayed).toBe(before.gamesPlayed + 1);
    expect(useProgressStore.getState().emotion.dailyQuestionsAnswered).toBe(1);
    expect(useProgressStore.getState().emotion.dailyCorrect).toBe(1);
    expect(useProgressStore.getState().reviewItems).toEqual([]);
  });

  it('答错：一次调用同时写 math ELO、SRS 与情绪计数', () => {
    const { result } = renderHook(() => useOddsLearningRecorder());
    const before = standardElo();

    act(() => result.current(question, false, 1000, nextAnswerKey()));

    const after = standardElo();
    expect(after.math).toBeLessThan(before.math);
    expect(after.preflop).toBe(DEFAULT_ELO.preflop);
    expect(after.gamesPlayed).toBe(before.gamesPlayed + 1);
    expect(useProgressStore.getState().emotion.dailyQuestionsAnswered).toBe(1);
    expect(useProgressStore.getState().emotion.dailyCorrect).toBe(0);

    const items = useProgressStore.getState().reviewItems;
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      id: `odds:${question.id}`,
      category: 'odds',
      label: question.scenario,
      repetitions: 0,
      interval: 1,
      metadata: {
        front: question.question,
        source: 'odds',
        scenario: question.scenario,
        difficulty: 'beginner',
      },
    });
    expect(items[0]!.metadata?.options).toHaveLength(question.options.length);
  });

  it('未显式传难度时按 math ELO 推断（1500 → 0.5）', () => {
    resetProgress(1500);
    const { result } = renderHook(() => useOddsLearningRecorder());

    act(() => result.current(question, true, 1000, nextAnswerKey()));
    const inferred = standardElo().math;

    act(() => resetProgress(1500));
    act(() => result.current(question, true, 1000, nextAnswerKey(), 0.5));
    expect(standardElo().math).toBe(inferred);
  });

  it('难度入参 clamp 到 [0, 1]：5 等价于 1，-1 等价于 0', () => {
    const { result } = renderHook(() => useOddsLearningRecorder());

    act(() => resetProgress());
    act(() => result.current(question, true, 1000, nextAnswerKey(), 5));
    const clampedHigh = standardElo().math;

    act(() => resetProgress());
    act(() => result.current(question, true, 1000, nextAnswerKey(), 1));
    expect(standardElo().math).toBe(clampedHigh);

    act(() => resetProgress());
    act(() => result.current(question, true, 1000, nextAnswerKey(), -1));
    const clampedLow = standardElo().math;

    act(() => resetProgress());
    act(() => result.current(question, true, 1000, nextAnswerKey(), 0));
    expect(standardElo().math).toBe(clampedLow);
  });

  it('同一题在新 answerKey 下原地更新 SRS，不产生重复复习项', () => {
    const { result } = renderHook(() => useOddsLearningRecorder());
    act(() => result.current(question, false, 1000, nextAnswerKey()));
    const afterFirst = useProgressStore.getState().reviewItems[0]!;

    act(() => result.current(question, false, 1000, nextAnswerKey()));
    const items = useProgressStore.getState().reviewItems;
    expect(items).toHaveLength(1);
    expect(items[0]!.id).toBe(afterFirst.id);
    expect(items[0]!.repetitions).toBe(0);
    expect(items[0]!.easeFactor).toBeLessThan(afterFirst.easeFactor);
  });

  it('同一 answerKey 重复调用只记一次，避免同 tick 双击重复写三大系统', () => {
    const { result } = renderHook(() => useOddsLearningRecorder());
    const key = nextAnswerKey();

    act(() => {
      result.current(question, false, 1000, key);
      result.current(question, false, 1000, key);
    });

    expect(standardElo().gamesPlayed).toBe(1);
    expect(useProgressStore.getState().emotion.dailyQuestionsAnswered).toBe(1);
    expect(useProgressStore.getState().reviewItems).toHaveLength(1);
    expect(useProgressStore.getState().reviewItems[0]!.repetitions).toBe(0);
  });

  it('训练错题统一 quality 1：快答与慢答的 SRS 调度结果一致', () => {
    const { result } = renderHook(() => useOddsLearningRecorder());
    act(() => result.current(question, false, 1000, nextAnswerKey()));
    const fastEase = useProgressStore.getState().reviewItems[0]!.easeFactor;

    act(() => resetProgress());
    act(() => result.current(question, false, 6000, nextAnswerKey()));
    const slowEase = useProgressStore.getState().reviewItems[0]!.easeFactor;

    expect(fastEase).toBe(slowEase);
  });

  it('连续答错累计情绪计数并触发降级，答对后清零', () => {
    const { result } = renderHook(() => useOddsLearningRecorder());
    act(() => result.current(question, false, 1000, nextAnswerKey()));
    act(() => result.current(question, false, 1000, nextAnswerKey()));
    expect(useProgressStore.getState().shouldDownshiftDifficulty()).toBe(false);

    act(() => result.current(question, false, 1000, nextAnswerKey()));
    expect(useProgressStore.getState().emotion.consecutiveWrongCount).toBe(3);
    expect(useProgressStore.getState().shouldDownshiftDifficulty()).toBe(true);

    act(() => result.current(question, true, 1000, nextAnswerKey()));
    const emotion = useProgressStore.getState().emotion;
    expect(emotion.consecutiveWrongCount).toBe(0);
    expect(emotion.dailyQuestionsAnswered).toBe(4);
    expect(emotion.dailyCorrect).toBe(1);
  });
});
