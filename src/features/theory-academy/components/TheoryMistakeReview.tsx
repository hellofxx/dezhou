import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { AcademyMistakeReview } from '@/shared/components/academy';
import type { AcademyQuizQuestion } from '@/shared/types/academy';
import { resolveTheoryQuizQuestion } from '../utils/contentKeys';
import type { TheoryQuizQuestion } from '../types';

interface TheoryMistakeReviewProps {
  /** 本次章末小测答错的稳定题 id（按作答顺序，来自 TheoryQuiz onComplete）。 */
  wrongQuestionIds: readonly string[];
  /** 本章完整题库：按 id 找回题面，经理论 i18n 解析器还原当前语言版本。 */
  questions: readonly TheoryQuizQuestion[];
  className?: string;
}

/** 理论章末小测的错题复盘薄包装：注入理论学院文案与解析器，展示底座在 shared。 */
export function TheoryMistakeReview({
  wrongQuestionIds,
  questions,
  className,
}: TheoryMistakeReviewProps) {
  const { t } = useTranslation();
  const resolveQuestion = useCallback(
    (question: AcademyQuizQuestion) => resolveTheoryQuizQuestion(t, question),
    [t],
  );
  return (
    <AcademyMistakeReview
      wrongQuestionIds={wrongQuestionIds}
      questions={questions}
      resolveQuestion={resolveQuestion}
      className={className}
      labels={{
        title: t('theory.chapterView.mistakeReviewTitle', { defaultValue: '错题复盘' }),
        hint: t('theory.chapterView.mistakeReviewHint', {
          defaultValue: '先独立重做，再展开核对正确选项与解析。',
        }),
        countLabel: (count) =>
          t('theory.chapterView.mistakeReviewCount', {
            defaultValue: '共 {{count}} 道',
            count,
          }),
        questionLabel: (position) =>
          t('theory.chapterView.mistakeReviewQuestion', {
            defaultValue: '第 {{index}} 题',
            index: position,
          }),
        revealLabel: (position) =>
          t('theory.chapterView.mistakeReviewReveal', {
            defaultValue: '查看第 {{index}} 题解析',
            index: position,
          }),
        correctAnswerLabel: (answer) =>
          t('theory.chapterView.mistakeReviewCorrectAnswer', {
            defaultValue: '正确答案：{{answer}}',
            answer,
          }),
      }}
    />
  );
}
