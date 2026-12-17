import { useMemo, useCallback } from 'react';
import type { RangeAction } from '@/shared/types/poker';
import type { TrainingResult } from '@/shared/types/common';
import type { QuizQuestion } from '../types';
import { getEasyQuestion } from '../utils/questionGenerator';
import { buildQuizResultDetails } from '../utils/quizResultDetails';
import { useRangeTrainerStore } from '../store';
import { useProgressState, progressCommands } from '@/features/progress/api';
// P1-3.1: SRS 集成
import {
  answerQuality,
  upsertReviewItem,
  type ReviewItemMetadata,
} from '@/shared/utils/spacedRepetition';
// P2-2.3: 五级反馈
import type { DecisionFeedback } from '@/shared/types/decisionFeedback';
import { buildDecisionFeedback } from '@/shared/types/decisionFeedback';

/**
 * 根据 position + actionType 推导相关课程 ID（用于反馈闭环跳转）。
 *
 * 映射策略（与 strategy-academy 课程结构对齐）：
 *   - BB 防御类（bb + call-vs-raise / 3bet）→ l2-bb-defense
 *   - 3bet/4bet 类                          → l2-3bet-basics / l2-4bet-strategy
 *   - open 类（任意位置）                    → l1-hand-selection（手牌选择基础）
 *   - 无法映射                              → undefined（不显示跳转链接）
 */
function inferRelatedLessonId(position: string, actionType: string): string | undefined {
  const pos = position.toLowerCase();
  const act = actionType.toLowerCase();

  // BB 防御场景
  if (pos === 'bb') {
    if (act.includes('3bet')) return 'l2-bb-defense';
    if (act.includes('call')) return 'l2-bb-defense';
  }
  // 3bet / 4bet 场景
  if (act.includes('4bet')) return 'l2-4bet-strategy';
  if (act.includes('3bet')) return 'l2-3bet-basics';
  // 开池场景 → 回到手牌选择基础
  if (act.includes('open')) return 'l1-hand-selection';
  return undefined;
}

/**
 * P2-2.3: 根据答题对错与题目构造五级 DecisionFeedback。
 *
 * range-trainer 题目没有 evLoss 字段，使用以下默认映射：
 *  - 答对（选中最优动作）→ 'best'（evLoss=0）
 *  - 答错 → 'wrong'（默认 evLoss=3 BB，落在 wrong 2-5 区间）
 *
 * P4 修复：从 question.position + question.context（格式 `${pos} ${actionType}`）
 *         推导 relatedLessonId，贯通"训练→课程"反馈闭环。
 *
 * 调用方可在答题后调用本函数，将结果作为 QuizCard 的 decisionFeedback prop 传入。
 */
export function buildRangeFeedback(
  isCorrect: boolean,
  question: QuizQuestion,
): DecisionFeedback {
  const correctAction = question.correctAction;
  const explanation = isCorrect
    ? ''
    : 'rangeTrainer.feedback.optimalAction';

  // 从 context（格式 `${position} ${actionType}`）解析 actionType
  let actionType = '';
  if (question.context) {
    const parts = question.context.split(' ');
    actionType = parts.slice(1).join(' ');
  }
  const relatedLessonId = inferRelatedLessonId(question.position, actionType);

  return buildDecisionFeedback({
    isCorrect,
    correctAction,
    explanation,
    relatedLessonId,
  });
}

export function useQuizEngine() {
  const quizState = useRangeTrainerStore((s) => s.quizState);
  const gameVariant = useRangeTrainerStore((s) => s.gameVariant);
  const answerQuestion = useRangeTrainerStore((s) => s.answerQuestion);
  const nextQuestion = useRangeTrainerStore((s) => s.nextQuestion);
  const pauseQuiz = useRangeTrainerStore((s) => s.pauseQuiz);
  const resumeQuiz = useRangeTrainerStore((s) => s.resumeQuiz);
  const endQuiz = useRangeTrainerStore((s) => s.endQuiz);
  const resetQuiz = useRangeTrainerStore((s) => s.resetQuiz);

  const preflopElo = useProgressState((s) => s.eloByVariant[s.activeVariant].preflop);
  const recordLearningAnswer = progressCommands.recordLearningAnswer;
  // P4 修复（4.5-P0）：自适应难度降级判断
  const shouldDownshiftDifficulty = progressCommands.shouldDownshiftDifficulty;
  const consecutiveWrongCount = useProgressState((s) => s.emotion.consecutiveWrongCount);

  const getCurrentQuestion = useCallback((): QuizQuestion | null => {
    if (quizState.currentIndex >= quizState.questions.length) return null;
    return quizState.questions[quizState.currentIndex] ?? null;
  }, [quizState.currentIndex, quizState.questions]);

  const getScore = useMemo(() => {
    const answered = quizState.answers.filter((a) => a !== null).length;
    const correct = quizState.isCorrect.filter(Boolean).length;
    const wrong = answered - correct;
    return { correct, wrong, total: answered };
  }, [quizState.answers, quizState.isCorrect]);

  const getProgress = useMemo(() => {
    if (quizState.questions.length === 0) return 0;
    return (quizState.currentIndex / quizState.questions.length) * 100;
  }, [quizState.currentIndex, quizState.questions.length]);

  const checkAnswer = useCallback(
    (action: RangeAction): boolean => {
      const question = getCurrentQuestion();
      if (!question) return false;
      return action === question.correctAction;
    },
    [getCurrentQuestion],
  );

  const getElapsedTime = useMemo(() => {
    return quizState.timePerQuestion.reduce((a, b) => a + b, 0);
  }, [quizState.timePerQuestion]);

  const getAverageTime = useMemo(() => {
    const answered = quizState.timePerQuestion.filter((t) => t > 0);
    if (answered.length === 0) return 0;
    return answered.reduce((a, b) => a + b, 0) / answered.length;
  }, [quizState.timePerQuestion]);

  const isCurrentAnswered = quizState.answers[quizState.currentIndex] !== null;

  const currentAnswer = quizState.answers[quizState.currentIndex] ?? null;

  const buildResult = useCallback((): TrainingResult => {
    // 只发布已作答的明细：与 totalQuestions 的已答口径一致，避免未答题被算成错题弱项。
    const details = buildQuizResultDetails({
      actionType: quizState.actionType,
      questions: quizState.questions,
      answers: quizState.answers,
      isCorrect: quizState.isCorrect,
      timePerQuestion: quizState.timePerQuestion,
      relatedLessonIds: quizState.questions.map((q) =>
        inferRelatedLessonId(q.position, quizState.actionType),
      ),
    });

    const answeredCount = details.length;
    const correctCount = quizState.isCorrect.filter(Boolean).length;

    // 最后一题是否答对：取已答的最后一题（rescue 题或原最后一题）
    // quiz 完成时至少答完 1 题；若 rescueUsed，最后一题就是 questions 末尾
    const lastAnsweredIndex = (() => {
      for (let i = quizState.answers.length - 1; i >= 0; i--) {
        if (quizState.answers[i] !== null) return i;
      }
      return -1;
    })();
    const lastQuestionCorrect =
      lastAnsweredIndex >= 0
        ? (quizState.isCorrect[lastAnsweredIndex] ?? false)
        : false;

    return {
      sessionId: `quiz-${Date.now()}`,
      module: 'range-trainer',
      totalQuestions: answeredCount,
      correctAnswers: correctCount,
      accuracy: answeredCount > 0 ? correctCount / answeredCount : 0,
      averageTime: getAverageTime,
      timestamp: Date.now(),
      details,
      lastQuestionCorrect,
    };
  }, [quizState, getAverageTime]);

  const reviewItems = useProgressState((s) => s.reviewItems);
  const recordAnswer = useCallback(
    (question: QuizQuestion, isCorrect: boolean, timeTakenMs: number) => {
      const actionType = quizState.actionType;
      const id = `range:${gameVariant}:${actionType}:${question.position}:${question.hand}`;
      const label = `${question.hand} @ ${question.position}${question.context ? ` (${question.context})` : ''}`;
      const difficulty: ReviewItemMetadata['difficulty'] = preflopElo < 700
        ? 'beginner'
        : preflopElo < 1200
          ? 'intermediate'
          : 'advanced';
      const metadata = {
        front: 'rangeTrainer.srs.howToAct',
        back: question.correctAction,
        difficulty,
        options: [
          { text: 'rangeTrainer.srs.optionFold', isCorrect: question.correctAction === 'fold' },
          { text: 'rangeTrainer.srs.optionCall', isCorrect: question.correctAction === 'call' },
          { text: 'rangeTrainer.srs.optionRaise', isCorrect: question.correctAction === 'raise' },
        ],
        params: {
          variant: gameVariant,
          actionType,
          hand: question.hand,
          position: question.position,
        },
        source: 'range' as const,
      };
      const { item } = upsertReviewItem(
        reviewItems,
        id,
        label,
        'range',
        metadata,
        answerQuality(isCorrect, timeTakenMs),
      );
      recordLearningAnswer({
        action: 'training',
        answerKey: `${quizState.questionStartTime}:${quizState.currentIndex}:${id}`,
        isCorrect,
        timeTakenMs,
        eloDimension: 'preflop',
        difficulty: Math.min(1, Math.max(0, preflopElo / 3000)),
        reviewItem: item,
      });
    },
    [reviewItems, recordLearningAnswer, gameVariant, quizState.actionType, quizState.questionStartTime, quizState.currentIndex, preflopElo]
  );

  return {
    // State
    quizState,
    getCurrentQuestion,
    getScore,
    getProgress,
    checkAnswer,
    getElapsedTime,
    getAverageTime,
    isCurrentAnswered,
    currentAnswer,
    buildResult,
    // Easy-question 辅助（供调用方使用）
    getEasyQuestion,

    // P2-2.3: 五级反馈构造（调用方在 handleAnswer 中答题后调用）
    buildRangeFeedback,

    // Actions
    answerQuestion,
    nextQuestion,
    pauseQuiz,
    resumeQuiz,
    endQuiz,
    resetQuiz,

    // 逐题 ELO / SRS / Emotion 统一入口
    recordAnswer,

    // P4 修复（4.5-P0）：自适应难度降级信号
    // 当 consecutiveWrongCount >= 3 时为 true，调用方应降低难度（如切到更前位置/更简单 actionType）
    shouldDownshiftDifficulty,
    consecutiveWrongCount,
  };
}
