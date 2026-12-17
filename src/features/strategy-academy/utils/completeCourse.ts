/**
 * 课程/Drill 完成辅助函数
 *
 * 封装 handleDrillComplete / handleQuizComplete 的公共逻辑：
 * recordQuizScore → completeLesson → recordLessonAttempt
 * → completeLearning → 题级 SRS
 *
 * P0 学习闭环口径（TDD §5.8）：
 * - 每次作答（含重考）都写 attempts 与训练日（Streak 口径不变），并照常 emit 训练事件；
 * - 题级 SRS：本次答错的题逐条入队（`strategy:<questionId>`，回链所属课时）；
 * - 不再创建课时级复习项（满分 / Drill 均不例外）。
 */
import { useAcademyStore } from '../store';
import { progressCommands } from '@/features/progress/api';
import type { TrainingRecord } from '@/shared/types/training';
import type { ReviewItem } from '@/shared/utils/spacedRepetition';
import { buildStrategyQuestionReviewItems } from './strategySrs';
import type { Lesson } from '../types';
import type { DrillResult } from '../components/drills/types';

export interface CompleteCourseParams {
  /** 课程/Drill ID */
  lessonId: string;
  /** 0-100 分数 */
  score: number;
  /** 完成模式 */
  mode: 'drill' | 'quiz';
  /** 课程对象（可选；用于 quiz 题库过滤） */
  lesson?: Lesson;
  /** Drill 结果（仅 drill 模式需要） */
  drillResult?: DrillResult;
  /** 本次答错的题 id（quiz 模式；缺省视为未上报） */
  wrongQuestionIds?: string[];
  /** 本次实际答题量与答对数（缺省按分数与题量推算） */
  correctCount?: number;
  totalQuestions?: number;
}

/**
 * 完成课程/Drill 的统一处理函数（不负责 setPhase / setQuizScore 等 UI 状态，调用方自理）。
 */
export function completeCourse(params: CompleteCourseParams): void {
  const { lessonId, score, mode, lesson, drillResult, wrongQuestionIds } = params;
  const store = useAcademyStore.getState();

  const totalQuestions = params.totalQuestions ?? (mode === 'drill' ? drillResult?.total ?? 0 : lesson?.quiz.length ?? 0);
  const correctCount = params.correctCount
    ?? (mode === 'drill' ? drillResult?.correct ?? 0 : Math.round((score / 100) * totalQuestions));

  store.recordQuizScore(lessonId, score);
  store.completeLesson(lessonId);
  // 尝试记录：首次写 firstScore/firstCorrect/firstTotal（掌握度口径），每次更新 best/last
  const { isFirstAttempt } = store.recordLessonAttempt(lessonId, {
    score,
    correct: correctCount,
    total: totalQuestions,
  });

  const record: TrainingRecord = {
    id: `academy-${lessonId}-${Date.now()}`,
    module: 'strategy-academy',
    mode,
    result: {
      sessionId: `academy-${lessonId}`,
      module: 'strategy-academy',
      totalQuestions,
      correctAnswers: correctCount,
      accuracy: mode === 'drill' && drillResult
        ? drillResult.total > 0 ? drillResult.correct / drillResult.total : 0
        : totalQuestions > 0 ? correctCount / totalQuestions : score / 100,
      averageTime: mode === 'drill' && drillResult
        ? drillResult.timeTaken / Math.max(drillResult.total, 1)
        : 0,
      timestamp: Date.now(),
      details: [],
    },
    createdAt: Date.now(),
  };
  const reviewItems: ReviewItem[] = [];
  const wrongIds = wrongQuestionIds ?? [];

  // 题级 SRS：本次答错的每一道题一条复习项（id = strategy:<questionId>）
  if (lesson && wrongIds.length > 0) {
    reviewItems.push(...buildStrategyQuestionReviewItems(lesson.id, lesson.quiz, wrongIds));
  }

  progressCommands.completeLearning({
    action: isFirstAttempt ? 'course-first' : 'course-practice',
    record,
    reviewItems,
  });
}
