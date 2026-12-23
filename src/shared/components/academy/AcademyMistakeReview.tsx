import { useId, useMemo } from 'react';
import { BookOpen } from 'lucide-react';
import type { AcademyQuizQuestion } from '@/shared/types/academy';
import { SectionLabel } from '@/shared/components/layout/SectionLabel';
import { cn } from '@/shared/utils/cn';
import { AcademyPeek } from './AcademyPeek';
import { AcademyQuizExplanation } from './AcademyQuizExplanation';

/** 错题复盘由两院包装层注入的全部已翻译文案（共享层不读 i18n）。 */
export interface AcademyMistakeReviewLabels {
  title: string;
  hint: string;
  countLabel: (count: number) => string;
  questionLabel: (position: number) => string;
  revealLabel: (position: number) => string;
  correctAnswerLabel: (answer: string) => string;
}

export interface AcademyMistakeReviewProps {
  /** 本次测验答错的稳定题 id（按作答顺序来自结果回执）。 */
  wrongQuestionIds: readonly string[];
  /** 本轮测验的完整题库（按 id 找回题面）。 */
  questions: readonly AcademyQuizQuestion[];
  /** 调用方用各自学院的 i18n 解析器还原本轮语言（题干 / 选项 / 解析）。 */
  resolveQuestion: (question: AcademyQuizQuestion) => AcademyQuizQuestion;
  labels: AcademyMistakeReviewLabels;
  className?: string;
}

/**
 * 本轮错题复盘（理论章末小测 / 策略课后测验共用）：先呈现题干供重新作答，
 * 再按需展开正确选项与解析。只读 props，不读 store、不写持久化；
 * 按本轮错题顺序去重并跳过未知 id，无有效错题时不渲染。
 */
export function AcademyMistakeReview({
  wrongQuestionIds,
  questions,
  resolveQuestion,
  labels,
  className,
}: AcademyMistakeReviewProps) {
  const headingId = useId();
  const mistakes = useMemo(() => {
    const byId = new Map(questions.map((question) => [question.id, question]));
    const seen = new Set<string>();
    const resolved: AcademyQuizQuestion[] = [];
    for (const id of wrongQuestionIds) {
      if (seen.has(id)) continue;
      const source = byId.get(id);
      if (!source) continue;
      seen.add(id);
      resolved.push(resolveQuestion(source));
    }
    return resolved;
  }, [questions, resolveQuestion, wrongQuestionIds]);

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
        count={labels.countLabel(mistakes.length)}
      >
        {labels.title}
      </SectionLabel>
      <p className="text-xs leading-relaxed text-[var(--ivory-muted)]">{labels.hint}</p>
      <ol className="space-y-3">
        {mistakes.map((question, index) => {
          const position = index + 1;
          return (
            <li
              key={question.id}
              className="rounded-lg border border-[var(--walnut-border)] bg-[var(--walnut)]/40 p-3"
            >
              <p className="text-sm font-medium leading-relaxed text-[var(--ivory)]">
                <span className="mr-2 text-xs font-semibold text-[var(--brass-text)]">
                  {labels.questionLabel(position)}
                </span>
                {question.question}
              </p>
              <div className="mt-2">
                <AcademyPeek label={labels.revealLabel(position)}>
                  <AcademyQuizExplanation tone="neutral">
                    <p className="font-semibold text-[var(--ivory)]">
                      {labels.correctAnswerLabel(question.options[question.correctIndex] ?? '')}
                    </p>
                    <p className="mt-2">{question.explanation}</p>
                  </AcademyQuizExplanation>
                </AcademyPeek>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
