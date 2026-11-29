/**
 * 每日谜题：基于日期种子，当天题目固定。
 *
 * - 完成后显示详细解析（已在 PuzzleCard 内实现）
 * - 完成状态持久化（在 store 中记录 dailyCompleted: { [dateKey]: true }）
 * - 当日重复做不改变完成状态（已完成时显示"今日已完成 ✓"但仍可查看题目）
 * - 显示"今日已有 XXX 人完成"（基于 dateSeed 生成 100-999 之间）
 *
 * P2026-08 视觉重设：
 * - 容器宽度 max-w-3xl → max-w-5xl 并加 padding，避免左右空隙
 * - 顶部栏重构为一行 chip 风格（退出 / 题号 / 完成状态 / 同伴数）
 * - 进度条 + 实时分数合并为 footer strip（紧凑 + 不干扰答题区）
 */
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BackLink } from '@/shared/components/layout/BackLink';
import { motion } from 'framer-motion';
import { CheckCircle2, Hash, Users } from 'lucide-react';
import { Progress } from '@/shared/components/ui/progress';
import { PuzzleCard } from './PuzzleCard';
import { PuzzleResult } from './PuzzleResult';
import { usePuzzleEngine } from '../hooks/usePuzzleEngine';
// 会话接线（选中项 / recordLearningAnswer / 完成提交）下沉至 usePuzzleSession
import { usePuzzleSession } from '../hooks/usePuzzleSession';
import { getDailyCompletionCount } from '../utils/dateSeed';
import { usePuzzleStore } from '../store';
import { progressCommands } from '@/features/progress/api';
// P2-5.4: Session 止损守卫（谜题三模式与其他训练模块同口径），经 progress 展示入口具名导入
import { SessionLimitGuard, useSessionLimitReached } from '@/features/progress/sessionLimit';

export default function DailyPuzzle() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  // 同伴数按本次题源日期展示；retry 时随引擎一起刷新。
  const [today, setToday] = useState(() => new Date());
  const completionCount = useMemo(() => getDailyCompletionCount(today), [today]);

  const engine = usePuzzleEngine({ mode: 'daily' });
  const dateKey = engine.state.sourceDateKey;
  const isDailyCompleted = usePuzzleStore((s) => s.isDailyCompleted);
  const markDailyCompleted = usePuzzleStore((s) => s.markDailyCompleted);
  const shouldDownshiftDifficulty = progressCommands.shouldDownshiftDifficulty;
  // P2-5.4: 每日题量上限（早退在全部 hooks 之后，见下）
  const sessionLimitReached = useSessionLimitReached();

  const alreadyCompleted = dateKey !== null && isDailyCompleted(dateKey);

  // 会话接线：选中状态 / recordLearningAnswer / 完成提交（submitResult + completeLearning）
  const { finalResult, selectedOptionId, handleSelect, handleRetry } = usePuzzleSession(engine, {
    // 完成标记与本次题目同源；跨午夜不得改记到新日期。
    onComplete: () => {
      if (engine.state.sourceDateKey !== null) {
        markDailyCompleted(engine.state.sourceDateKey);
      }
    },
    // 重试刷新同伴数日期；engine.reset() 同步重抽并刷新 sourceDateKey。
    onRetry: () => setToday(new Date()),
  });

  const handleNext = () => {
    engine.next();
  };

  // 每日题量上限（P1D-06 专批 B：开局判定）：挂载时已达上限则拦在开始前；
  // 进行中会话不再中途拦断（hook 内 mount 快照冻结），走完结算后下次进入再拦；
  // 早退位于全部 hooks 之后，避免守卫翻转触发 hooks 数量变化崩溃
  if (!finalResult && sessionLimitReached) {
    return <SessionLimitGuard />;
  }

  if (finalResult) {
    return (
      <PuzzleResult
        result={finalResult}
        isNewRecord={Boolean(finalResult._isNewRecord)}
        onRetry={handleRetry}
        onBackHome={() => navigate('/drill/puzzle')}
      />
    );
  }

  if (!engine.currentQuestion) {
    return (
      <div className="h-full flex items-center justify-center text-[var(--ivory-muted)]">
        {t('puzzle.daily.noQuestions')}
      </div>
    );
  }

  const progressValue =
    engine.state.questions.length > 0
      ? ((engine.state.currentIndex + (engine.isCurrentAnswered ? 1 : 0)) / engine.state.questions.length) * 100
      : 0;

  return (
    <div className="h-full overflow-auto">
      <div className="daily-puzzle-shell space-y-4">
        {/* 顶部精简栏：退出 / 题号 / 同伴 / 完成态 */}
        <header className="daily-puzzle-topbar">
          <BackLink
            onClick={() => navigate('/drill/puzzle')}
            label={t('puzzle.common.exit')}
            variant="button"
          />

          <h2 className="daily-puzzle-title">
            {t('puzzle.daily.title')}
            <span className="daily-puzzle-date font-numeric">{dateKey}</span>
          </h2>

          <div className="daily-puzzle-chips">
            <span className="daily-chip" aria-label={t('puzzle.daily.completionCount', { count: completionCount })}>
              <Users className="w-3.5 h-3.5" />
              <span className="font-numeric">{completionCount}</span>
            </span>
            {alreadyCompleted && (
              <motion.span
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="daily-chip daily-chip--done"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {t('puzzle.daily.alreadyCompletedShort')}
              </motion.span>
            )}
          </div>
        </header>

        {/* 进度条 + 连续答错降级提示 */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs">
            <Hash className="w-3.5 h-3.5 text-[var(--brass-bright)]" />
            <span className="font-numeric text-[var(--ivory-muted)]">
              {t('puzzle.card.progress', {
                current: engine.state.currentIndex + 1,
                total: engine.state.questions.length,
              })}
            </span>
            <Progress
              value={progressValue}
              className="flex-1 h-1 [&_[class*=indicator]]:bg-[var(--brass-bright)]"
              label={t('puzzle.card.progress', {
                current: engine.state.currentIndex + 1,
                total: engine.state.questions.length,
              })}
            />
            <span className="font-numeric text-[var(--brass-bright)]">{Math.round(progressValue)}%</span>
          </div>

          {shouldDownshiftDifficulty() && (
            <div className="px-3 py-2 rounded-lg bg-[var(--clay)]/15 border border-[var(--clay)]/30 text-xs text-[var(--clay-text)]">
              {t('puzzle.common.downshiftHint')}
            </div>
          )}
        </div>

        {/* 题目卡片 */}
        <PuzzleCard
          question={engine.currentQuestion}
          answerRecord={engine.currentAnswer}
          selectedOptionId={selectedOptionId}
          onSelectOption={handleSelect}
          onNext={handleNext}
          isLastQuestion={engine.state.currentIndex >= engine.state.questions.length - 1}
          questionProgress={{
            current: engine.state.currentIndex + 1,
            total: engine.state.questions.length,
          }}
        />

        {/* Footer strip：实时分数 + 今日提示（一行压缩） */}
        <footer className="daily-puzzle-footer">
          <div className="daily-puzzle-score">
            <span>
              {t('puzzle.common.correct')}:{' '}
              <span className="font-numeric text-[var(--success)]">{engine.state.correctCount}</span>
            </span>
            <span className="opacity-30">·</span>
            <span>
              {t('puzzle.common.wrong')}:{' '}
              <span className="font-numeric text-[var(--clay-text)]">{engine.state.wrongCount}</span>
            </span>
            <span className="opacity-30">·</span>
            <span className="text-[var(--ivory-dim)]">{t('puzzle.daily.fixedHint')}</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
