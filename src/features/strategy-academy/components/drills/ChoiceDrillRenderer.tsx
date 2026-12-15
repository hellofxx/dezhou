// ChoiceDrillRenderer — 通用选择题 Drill 渲染器
// 用于 L2-L8 的 ChoiceDrill 类型课程，数据来自 lesson.drillData

import { useState, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/utils/cn';
import { orderDrillOptions } from '../../utils/quizShuffle';
import { resolveLessonTitle, resolveLessonSubtitle } from '../../utils/titleKeys';
import { resolveDrillQuestion } from '../../utils/contentKeys';
import { DrillResultView } from './DrillResultView';
import { DrillProgressHeader } from './DrillProgressHeader';
import { DrillFeedbackPanel } from './DrillFeedbackPanel';
import { useDrillFlow } from './useDrillFlow';
import type { DrillProps, DrillResult } from './types';
import type { Lesson } from '../../types';
import { Button } from '@/shared/components/ui/button';

interface ChoiceDrillRendererProps extends DrillProps {
  lesson: Lesson;
}

export default function ChoiceDrillRenderer({ onComplete, onExit, lesson }: ChoiceDrillRendererProps) {
  const { t } = useTranslation();
  // 答案位置偏差治理：渲染前先 t() 解析（key 缺失回退数据层中文），再重排选项
  // （数值升序 / id 稳定种子洗牌）——种子只依赖 id，zh/en 顺序一致，源数据不变
  const questions = useMemo(
    () => (lesson.drillData?.questions ?? []).map((q) => orderDrillOptions(resolveDrillQuestion(t, q))),
    [lesson, t],
  );
  const TOTAL = questions.length;

  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const { currentIndex, isAnswered, correctCount, finished, answer, next, elapsedMs } =
    useDrillFlow(TOTAL);

  const current = questions[currentIndex];

  const handleSelect = useCallback(
    (idx: number) => {
      if (isAnswered || !current) return;
      setSelectedIndex(idx);
      answer(Boolean(current.options[idx]?.isCorrect));
    },
    [isAnswered, current, answer],
  );

  const handleNext = useCallback(() => {
    if (!current) return;
    next();
    setSelectedIndex(null);
  }, [current, next]);

  const handleFinish = useCallback(() => {
    const result: DrillResult = {
      correct: correctCount,
      total: TOTAL,
      timeTaken: elapsedMs(),
    };
    onComplete(result);
  }, [correctCount, TOTAL, onComplete, elapsedMs]);

  if (TOTAL === 0) {
    return (
      <div className="text-center py-8 text-[var(--ivory-muted)]">
        {t('drills.common.noQuestions')}
      </div>
    );
  }

  // ===== 完成结果页 =====
  if (finished || !current) {
    const seconds = (elapsedMs() / 1000).toFixed(1);
    return (
      <DrillResultView
        correct={correctCount}
        total={TOTAL}
        timeText={`${seconds}s`}
        titleKey="drills.common.complete"
        accuracyLabelKey="academy.drill.accuracy"
        timeLabelKey="drills.common.timeLabel"
        correctLabelKey="academy.drill.correctCount"
        ctaLabelKey="drills.common.finishBtn"
        onFinish={handleFinish}
      />
    );
  }

  // ===== 答题页 =====
  return (
    <div className="space-y-5">
      {/* Header: 进度 + 退出 */}
      <DrillProgressHeader
        current={currentIndex + 1}
        total={TOTAL}
        onExit={onExit}
        progressText={`${currentIndex + 1} / ${TOTAL}`}
        runningAccuracy={{
          correct: correctCount,
          answered: currentIndex,
          textKey: 'academy.drill.liveAccuracy',
        }}
      />

      {/* Title */}
      <div className="text-center">
        <h2 className="font-display text-xl text-[var(--ivory)]">
          {resolveLessonTitle(t, lesson)}
        </h2>
        <p className="text-xs text-[var(--ivory-dim)] mt-1">
          {resolveLessonSubtitle(t, lesson)}
        </p>
      </div>

      {/* Scenario + Question */}
      <div className="rounded-lg border border-[var(--walnut-border)] bg-[var(--felt)] p-5">
        {/* Scenario tag */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-3">
          {current.scenario && (
            <span className="px-2 py-0.5 rounded-full bg-[var(--room-inset)] text-[11px] text-[var(--ivory-dim)]">
              {current.scenario}
            </span>
          )}
          {current.hand && (
            <span className="px-2 py-0.5 rounded-full bg-[var(--brass-bright)]/20 text-[11px] text-[var(--brass-bright)] font-mono font-bold">
              {current.hand}
            </span>
          )}
          {current.position && (
            <span className="px-2 py-0.5 rounded-full bg-[var(--info)]/20 text-[11px] text-[var(--info)] font-bold">
              {current.position}
            </span>
          )}
        </div>

        {/* Question text */}
        <p className="text-sm text-[var(--ivory)] text-center font-medium">
          {current.question}
        </p>

        {/* Difficulty indicator */}
        <div className="flex items-center justify-center gap-1 mt-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className={cn(
                'w-1.5 h-1.5 rounded-full',
                i < current.difficulty ? 'bg-[var(--warning)]' : 'bg-[var(--walnut-border)]',
              )}
            />
          ))}
        </div>
      </div>

      {/* Options */}
      <div className={cn(
        'grid gap-2.5',
        current.options.length === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2',
      )}>
        {current.options.map((opt, i) => {
          const isSelected = selectedIndex === i;
          const showCorrect = isAnswered && opt.isCorrect;
          const showWrong = isAnswered && isSelected && !opt.isCorrect;
          return (
            <Button variant="bare"
              key={i}
              onClick={() => handleSelect(i)}
              disabled={isAnswered}
              className={cn(
                'relative rounded-lg border px-4 py-3 text-sm font-bold transition-all text-left',
                'bg-[var(--walnut-raised)] border-[var(--walnut-border)] text-[var(--ivory)]',
                'hover:bg-[var(--walnut-raised)]/80',
                !isAnswered && 'hover:scale-[1.02]',
                showCorrect && 'ring-2 ring-[var(--success)] bg-[var(--success)]/15 border-[var(--success)]',
                showWrong && 'ring-2 ring-[var(--danger)] bg-[var(--danger)]/15 border-[var(--danger)] opacity-80',
                isAnswered && !showCorrect && !showWrong && 'opacity-40',
              )}
            >
              <span className="mr-2 text-xs opacity-50 font-mono">{String.fromCharCode(65 + i)}.</span>
              {opt.text}
            </Button>
          );
        })}
      </div>

      {/* Feedback */}
      {isAnswered && selectedIndex !== null ? (
        <DrillFeedbackPanel
          isCorrect={Boolean(current.options[selectedIndex]?.isCorrect)}
          correctLabel={t('academy.drill.correct')}
          wrongLabel={t('academy.drill.incorrect')}
          correctAnswerText={
            current.options.find((o) => o.isCorrect)
              ? t('drills.common.correctAnswerPrefix', {
                  answer: current.options.find((o) => o.isCorrect)!.text,
                })
              : undefined
          }
          explanation={current.explanation}
          nextLabel={currentIndex + 1 >= TOTAL ? t('academy.drill.viewScore') : t('drills.common.next')}
          onNext={handleNext}
        />
      ) : null}
    </div>
  );
}
