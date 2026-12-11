import { useTranslation } from 'react-i18next';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/shared/utils/cn';
import { Button } from '@/shared/components/ui/button';
import { AcademyQuizExplanation, AcademyQuizOption } from '@/shared/components/academy';
import type { CheckpointQuestion } from '../utils/checkpoint';
import { checkpointText } from '../utils/checkpointCopy';

interface CheckpointQuizViewProps {
  level: number;
  question: CheckpointQuestion;
  currentIndex: number;
  total: number;
  selectedIndex: number | null;
  answered: boolean;
  onSelect: (index: number) => void;
  onNext: () => void;
}

/**
 * 检查点作答卡（12 题混合测评的单题视图）。
 * 与课后测验/认证同一条渲染管线：抽题 → t() 解析 → 选项重排后的题对象直接渲染。
 */
export function CheckpointQuizView({
  level,
  question,
  currentIndex,
  total,
  selectedIndex,
  answered,
  onSelect,
  onNext,
}: CheckpointQuizViewProps) {
  const { t } = useTranslation();
  const item = question.question;
  const isCorrect = selectedIndex === item.correctIndex;
  const isLast = currentIndex >= total - 1;

  return (
    <div className="py-6">
      <div className="walnut-panel rounded-lg border border-[var(--walnut-border)] p-6">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 className="font-display text-base text-[var(--ivory)]">
            {checkpointText(t, 'title', 'Level {{level}} 检查点', { level })}
          </h2>
          <p className="text-xs font-numeric text-[var(--ivory-muted)]">
            {checkpointText(t, 'questionOf', '第 {{current}} / {{total}} 题', {
              current: currentIndex + 1,
              total,
            })}
          </p>
        </div>

        <div className="flex items-center gap-1.5 mb-5" aria-hidden="true">
          {Array.from({ length: total }, (_unused, index) => (
            <div
              key={index}
              className={cn(
                'h-1.5 flex-1 rounded-full transition-colors',
                index < currentIndex
                  ? 'bg-[var(--brass-bright)]'
                  : index === currentIndex
                    ? 'bg-[var(--brass)]'
                    : 'bg-[var(--walnut-raised)]',
              )}
            />
          ))}
        </div>

        <h3 className="font-display text-[17px] text-[var(--ivory)] mb-5 leading-snug">
          {item.question}
        </h3>

        <div className="space-y-2.5">
          {item.options.map((option, index) => {
            const letter = String.fromCharCode(65 + index);
            const state = !answered
              ? 'idle'
              : index === item.correctIndex
                ? 'correct'
                : selectedIndex === index
                  ? 'wrong'
                  : 'dim';
            return (
              <AcademyQuizOption
                key={option}
                label={option}
                letter={letter}
                state={state}
                disabled={answered}
                onSelect={() => onSelect(index)}
                ariaLabel={t('academy.quiz.optionAria', { letter, option })}
              />
            );
          })}
        </div>

        {answered ? (
          <AcademyQuizExplanation tone={isCorrect ? 'correct' : 'wrong'} className="mt-4">
            <p className="font-semibold mb-1">
              {isCorrect
                ? t('academy.quiz.correctMark')
                : t('academy.quiz.wrongMark')}
            </p>
            <p>{item.explanation}</p>
            <p className="mt-2 text-[11px] text-[var(--ivory-muted)]">
              {checkpointText(t, 'sourceLesson', '来源课时：{{lessonId}}', {
                lessonId: question.lessonId,
              })}
            </p>
          </AcademyQuizExplanation>
        ) : null}

        {answered && (
          <div className="mt-5 flex justify-end">
            <Button variant="default" onClick={onNext} className="min-h-11">
              {isLast
                ? checkpointText(t, 'finish', '查看结果')
                : t('academy.quiz.next')}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
