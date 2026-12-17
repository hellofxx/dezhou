/**
 * PuzzleResult → TrainingRecord 转换（completeLearning 发布用）。
 *
 * P1-D 修复批从 PuzzleRush / DailyPuzzle / ThemeDrill 三处相同实现去重下沉：
 * emit 的 totalQuestions 口径与 buildPuzzleResult（P1D-05：rush 取已答数）
 * 单源同步，三模式不再各自维护拷贝。
 */
import type { TrainingResult } from '@/shared/types/common';
import type { PuzzleResult } from '../types';

/** 将 PuzzleResult 转换为 TrainingRecord 用于 completeLearning */
export function puzzleResultToTrainingRecord(result: PuzzleResult) {
  const trainingResult: TrainingResult = {
    sessionId: result.sessionId,
    module: 'puzzle-trainer',
    totalQuestions: result.totalQuestions,
    correctAnswers: result.correctCount,
    accuracy: result.accuracy,
    averageTime: result.averageTime, // 单位：毫秒（与 range-trainer / pot-odds 等模块一致）
    timestamp: result.timestamp,
    details: result.answers.map((a) => {
      // BUG-PZL-002：correctAnswer 此前恒为空串（占位未实现），
      // 从 result.questions 推导正确选项 id，与其他模块 emit 口径对齐
      const question = result.questions.find((q) => q.id === a.questionId);
      const correctOption = question?.options.find((o) => o.isCorrect);
      return {
        question: a.questionId,
        isCorrect: a.isCorrect,
        timeTaken: a.timeTaken,
        userAnswer: a.selectedOptionId,
        correctAnswer: correctOption?.id ?? '',
        topic: question?.theme,
        ...(a.relatedLessonId ? { relatedLessonId: a.relatedLessonId } : {}),
        ...(a.isCorrect ? {} : { errorKind: 'wrong' as const }),
      };
    }),
  };
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    module: 'puzzle-trainer' as const,
    mode: result.mode,
    result: trainingResult,
    createdAt: Date.now(),
  };
}
