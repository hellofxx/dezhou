import { useId, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { BookOpen } from 'lucide-react';
import { AcademyPeek, AcademyQuizExplanation } from '@/shared/components/academy';
import { SectionLabel } from '@/shared/components/layout/SectionLabel';
import { cn } from '@/shared/utils/cn';
import { resolveQuizQuestion } from '../utils/contentKeys';
import type { QuizQuestion } from '../types';

interface CourseMistakeReviewProps {
  /** 本次测验答错的稳定题 id（按作答顺序，来自 LessonQuizResult）。 */
  wrongQuestionIds: readonly string[];
  /** 本课题库：按 id 找回题面，经同一 i18n 解析器还原当前语言版本。 */
  questions: readonly QuizQuestion[];
  className?: string;
}

/**
 * 本轮错题复盘：先呈现题干供重新作答，再按需展开正确选项与解析。
 * 仅消费本次作答结果，不读 store、不写持久化；无有效错题时不渲染。
 */
export default function CourseMistakeReview({
  wrongQuestionIds,
  questions,
  className,
}: CourseMistakeReviewProps) {
  const { t } = useTranslation();
  const headingId = useId();
  const mistakes = useMemo(() => {
    const byId = new Map(questions.map((question) => [question.id, question]));
    const seen = new Set<string>();
    const resolved: QuizQuestion[] = [];
    for (const id of wrongQuestionIds) {
      if (seen.has(id)) continue;
      const source = byId.get(id);
      if (!source) continue;
      seen.add(id);
      resolved.push(resolveQuizQuestion(t, source));
    }
    return resolved;
  }, [questions, wrongQuestionIds, t]);

  if (mistakes.length === 0) return null;

  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        'space-y-3 rounded-lg border border-[var(--walnut-border)] bg-[var(--felt)]/30 p-4 text-left',
        className,
      )}
      data-mistake-review
    >
      <SectionLabel
        as="h3"
        id={headingId}
        icon={<BookOpen className="h-3.5 w-3.5" aria-hidden="true" />}
        count={t('academy.courseView.mistakeReviewCount', {
          defaultValue: '共 {{count}} 道',
          count: mistakes.length,
        })}
      >
        {t('academy.courseView.mistakeReviewTitle', { defaultValue: '错题复盘' })}
      </SectionLabel>
      <p className="text-xs leading-relaxed text-[var(--ivory-muted)]">
        {t('academy.courseView.mistakeReviewHint', {
          defaultValue: '先独立重做，再展开核对正确选项与解析。',
        })}
      </p>
      <ol className="space-y-3">
        {mistakes.map((question, index) => (
          <li
            key={question.id}
            className="rounded-lg border border-[var(--walnut-border)] bg-[var(--walnut)]/40 p-3"
          >
            <p className="text-sm font-medium leading-relaxed text-[var(--ivory)]">
              <span className="mr-2 text-xs font-semibold text-[var(--brass-text)]">
                {t('academy.courseView.mistakeReviewQuestion', {
                  defaultValue: '第 {{index}} 题',
                  index: index + 1,
                })}
              </span>
              {question.question}
            </p>
            <div className="mt-2">
              <AcademyPeek
                label={t('academy.courseView.mistakeReviewReveal', {
                  defaultValue: '查看第 {{index}} 题解析',
                  index: index + 1,
                })}
              >
                <AcademyQuizExplanation tone="neutral">
                  <p className="font-semibold text-[var(--ivory)]">
                    {t('academy.courseView.mistakeReviewCorrectAnswer', {
                      defaultValue: '正确答案：{{answer}}',
                      answer: question.options[question.correctIndex] ?? '',
                    })}
                  </p>
                  <p className="mt-2">{question.explanation}</p>
                </AcademyQuizExplanation>
              </AcademyPeek>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
