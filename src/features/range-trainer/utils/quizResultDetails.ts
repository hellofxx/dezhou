import type { QuestionResult } from '@/shared/types/common';

/** 范围测验的题目字段只取发布明细所需的稳定内容。 */
export interface QuizResultDetailQuestion {
  hand: string;
  correctAction: string;
}

export interface QuizResultDetailInput {
  actionType: string;
  questions: readonly QuizResultDetailQuestion[];
  answers: readonly (string | null)[];
  isCorrect: readonly boolean[];
  timePerQuestion: readonly number[];
  /** 每题由既有反馈映射推导的课程 id；无映射不伪造。 */
  relatedLessonIds?: readonly (string | undefined)[];
}

/**
 * 只发布已作答的明细：与 totalQuestions 的已答口径一致。
 * topic 用稳定的动作类型 ID；errorKind 只记录可观察事实（超时 / 普通错题）。
 */
export function buildQuizResultDetails(input: QuizResultDetailInput): QuestionResult[] {
  const { actionType, questions, answers, isCorrect, timePerQuestion, relatedLessonIds } = input;
  return questions.flatMap((question, index) => {
    const answer = answers[index] ?? null;
    if (answer === null) return [];
    const correct = isCorrect[index] ?? false;
    const relatedLessonId = relatedLessonIds?.[index];
    return [{
      question: question.hand,
      isCorrect: correct,
      timeTaken: timePerQuestion[index] ?? 0,
      userAnswer: answer,
      correctAnswer: question.correctAction,
      topic: actionType,
      ...(relatedLessonId ? { relatedLessonId } : {}),
      ...(correct ? {} : { errorKind: answer === 'timeout' ? 'timeout' as const : 'wrong' as const }),
    }];
  });
}
