import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { AcademyMistakeReview } from '@/shared/components/academy';
import type { AcademyQuizQuestion } from '@/shared/types/academy';
import { resolveQuizQuestion } from '../utils/contentKeys';
import type { QuizQuestion } from '../types';

interface CourseMistakeReviewProps {
  /** 本次测验答错的稳定题 id（按作答顺序，来自 LessonQuizResult）。 */
  wrongQuestionIds: readonly string[];
  /** 本课题库：按 id 找回题面，经同一 i18n 解析器还原当前语言版本。 */
  questions: readonly QuizQuestion[];
  className?: string;
}

/** 策略课后测验的错题复盘薄包装：只注入策略学院文案与解析器，展示底座在 shared。 */
export default function CourseMistakeReview({
  wrongQuestionIds,
  questions,
  className,
}: CourseMistakeReviewProps) {
  const { t } = useTranslation();
  const resolveQuestion = useCallback(
    (question: AcademyQuizQuestion) => resolveQuizQuestion(t, question),
    [t],
  );
  return (
    <AcademyMistakeReview
      wrongQuestionIds={wrongQuestionIds}
      questions={questions}
      resolveQuestion={resolveQuestion}
      className={className}
      labels={{
        title: t('academy.courseView.mistakeReviewTitle', { defaultValue: '错题复盘' }),
        hint: t('academy.courseView.mistakeReviewHint', {
          defaultValue: '先独立重做，再展开核对正确选项与解析。',
        }),
        countLabel: (count) =>
          t('academy.courseView.mistakeReviewCount', {
            defaultValue: '共 {{count}} 道',
            count,
          }),
        questionLabel: (position) =>
          t('academy.courseView.mistakeReviewQuestion', {
            defaultValue: '第 {{index}} 题',
            index: position,
          }),
        revealLabel: (position) =>
          t('academy.courseView.mistakeReviewReveal', {
            defaultValue: '查看第 {{index}} 题解析',
            index: position,
          }),
        correctAnswerLabel: (answer) =>
          t('academy.courseView.mistakeReviewCorrectAnswer', {
            defaultValue: '正确答案：{{answer}}',
            answer,
          }),
      }}
    />
  );
}
