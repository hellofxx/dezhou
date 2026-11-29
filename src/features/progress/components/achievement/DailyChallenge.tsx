import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Card, CardContent } from '@/shared/components/ui/card';
import { FOCUS_RING } from '@/shared/components/ui/focusRing';
import { Trophy, Flame, ArrowRight, CheckCircle2, Circle, Puzzle } from 'lucide-react';
import { useProgress } from '../../hooks/useProgress';
import { useProgressStore } from '../../store';
import type { TrainingRecord } from '../../types';
import type { TrainingModuleId } from '../../utils/moduleWeakness';
// 今日任务卡：合并每日挑战（训练器引导）与每日谜题入口；streak 统一读 progress store
// 依赖倒置：每日谜题完成状态经 achievementRegistry 查询，日期 key 复用 shared toLocalDateKey
import { getAchievementSources } from '@/shared/stores/achievementRegistry';
import { toLocalDateKey } from '@/shared/utils/toLocalDateKey';
import { MODULE_PRACTICE_ROUTES } from '../../utils/moduleRoutes';

interface DailyChallenge {
  id: string;
  date: string;
  type: 'range' | 'pot-odds' | 'gto';
  description: string;
  target: { accuracy?: number; time?: number; count: number };
  completed: boolean;
  reward: string;
}

const CHALLENGE_MODULES: Record<DailyChallenge['type'], TrainingModuleId> = {
  'range': 'range-trainer',
  'pot-odds': 'pot-odds',
  'gto': 'gto-simulator',
};

/** 获取今年第几天 */
function getDayOfYear(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

/**
 * 判定今日挑战是否达成（口径与文案承诺一致）：
 * 「完成 count 题且正确率 > accuracy%」按今日该模块累计答题数与加权正确率计算。
 * 修复：原判定只要求今日存在该模块任意记录，答 1 题即虚标"已完成"。
 */
export function isDailyChallengeCompleted(
  records: TrainingRecord[],
  moduleName: string,
  dateStr: string,
  target: { count: number; accuracy?: number },
): boolean {
  const todaysRecords = records.filter(
    (r) => toLocalDateKey(r.createdAt) === dateStr && r.module === moduleName,
  );
  const totalQuestions = todaysRecords.reduce((sum, r) => sum + r.result.totalQuestions, 0);
  if (totalQuestions < target.count) return false;
  if (target.accuracy === undefined) return true;
  const correct = todaysRecords.reduce((sum, r) => sum + r.result.correctAnswers, 0);
  return totalQuestions > 0 && correct / totalQuestions > target.accuracy / 100;
}

/** 基于日期种子生成每日挑战 */
function generateDailyChallenge(dateStr: string, dayOfYear: number): DailyChallenge {
  const types: DailyChallenge['type'][] = ['range', 'pot-odds', 'gto'];
  const type = types[dayOfYear % 3]!;
  const counts = [15, 20, 25, 30];
  const accuracies = [70, 75, 80, 85];
  const count = counts[dayOfYear % counts.length]!;
  const accuracy = accuracies[(dayOfYear + 1) % accuracies.length]!;

  // PROG-06：奖励名存 i18n key（dailyChallenge.reward*），渲染时 t() 解析
  const rewards: Record<string, string> = {
    'range': 'dailyChallenge.rewardRange',
    'pot-odds': 'dailyChallenge.rewardPotOdds',
    'gto': 'dailyChallenge.rewardGto',
  };

  return {
    id: `daily-${dateStr}`,
    date: dateStr,
    type,
    description: '',
    target: { count, accuracy },
    completed: false,
    reward: rewards[type]!,
  };
}

export default function DailyChallenge() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { records } = useProgress();
  // streak 展示统一读 progress store（全局唯一事实源，不再私有计算）
  const currentStreak = useProgressStore((s) => s.streak.currentStreak);
  const dailyKey = toLocalDateKey(Date.now());
  const puzzleDone = getAchievementSources().some((s) => s.isDailyPuzzleCompleted?.(dailyKey) ?? false);

  const today = new Date();
  // R3: 与每日谜题行统一用本地时区日期（原 toISOString 为 UTC，同卡双口径会在 00:00–08:00 错位）
  const dateStr = dailyKey;
  const dayOfYear = getDayOfYear(today);
  const challenge = useMemo(() => generateDailyChallenge(dateStr, dayOfYear), [dateStr, dayOfYear]);

  // Check if today's challenge is completed（口径：今日累计题数与加权正确率达成为准）
  const expectedModule = CHALLENGE_MODULES[challenge.type];
  const todayCompleted = useMemo(() => {
    return isDailyChallengeCompleted(records, expectedModule, dateStr, challenge.target);
  }, [records, dateStr, expectedModule, challenge]);

  const descriptionKey = challenge.type === 'range'
    ? 'dailyChallenge.rangeChallenge'
    : challenge.type === 'pot-odds'
      ? 'dailyChallenge.potOddsChallenge'
      : 'dailyChallenge.gtoChallenge';

  const targetPath = MODULE_PRACTICE_ROUTES[expectedModule];

  return (
    <Card className="bg-[var(--felt)] border-[var(--walnut-border)] h-full">
      <CardContent className="p-4 flex flex-col h-full">
        <div className="flex items-center gap-2 mb-3">
          <Trophy className="w-5 h-5 text-[var(--brass-bright)]" />
          <h2 className="font-display text-[17px] text-[var(--ivory)] tracking-wide">
            {t('dailyChallenge.title')}
          </h2>
          <div className="ml-auto flex items-center gap-1 text-xs text-[var(--brass-bright)]">
            <Flame className="w-3.5 h-3.5" />
            <span className="font-numeric">{currentStreak}</span>
            <span className="text-[var(--ivory-muted)]">{t('dailyChallenge.consecutiveDays')}</span>
          </div>
        </div>

        <div className="flex flex-col gap-3 flex-1">
          <div className="flex items-start gap-2">
            {todayCompleted ? (
              <CheckCircle2 className="w-5 h-5 text-[var(--brass-bright)] shrink-0 mt-0.5" />
            ) : (
              <Circle className="w-5 h-5 text-[var(--ivory-muted)] shrink-0 mt-0.5" />
            )}
            <div className="flex-1">
              <p className="text-sm text-[var(--ivory)]">
                {t(descriptionKey, { count: challenge.target.count, accuracy: challenge.target.accuracy })}
              </p>
              <div className="flex items-center gap-3 mt-1.5">
                <span className="text-xs text-[var(--ivory-muted)]">
                  {t('dailyChallenge.reward')}: {t(challenge.reward)}
                </span>
                <span className={`text-xs font-medium ${todayCompleted ? 'text-[var(--brass-bright)]' : 'text-[var(--ivory-muted)]'}`}>
                  {todayCompleted ? t('dailyChallenge.completed') : t('dailyChallenge.notCompleted')}
                </span>
              </div>
            </div>
          </div>

          {!todayCompleted && (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => navigate(targetPath)}
              className={`w-full min-h-11 flex items-center justify-center gap-2 py-2 rounded-md bg-[var(--brass-fill)] text-[var(--brass-fill-ink)] text-sm font-semibold hover:[background:var(--brass-fill-gradient-hover)] transition-colors ${FOCUS_RING}`}
            >
              {t('dailyChallenge.startChallenge')}
              <ArrowRight className="w-4 h-4" />
            </motion.button>
          )}

          {/* 每日谜题入口行：与每日挑战统一为今日任务 */}
          <button
            onClick={() => navigate('/puzzle/daily')}
            className={`w-full min-h-11 flex items-center gap-2 pt-3 border-t border-[var(--walnut-border)]/60 text-left group mt-auto ${FOCUS_RING}`}
          >
            {puzzleDone ? (
              <CheckCircle2 className="w-5 h-5 text-[var(--brass-bright)] shrink-0" />
            ) : (
              <Circle className="w-5 h-5 text-[var(--ivory-muted)] shrink-0" />
            )}
            <Puzzle className="w-4 h-4 text-[var(--ivory-dim)] shrink-0" />
            <span className="flex-1 text-sm text-[var(--ivory)]">{t('dailyChallenge.dailyPuzzle')}</span>
            <span className={`text-xs font-medium ${puzzleDone ? 'text-[var(--brass-bright)]' : 'text-[var(--ivory-muted)]'}`}>
              {puzzleDone ? t('dailyChallenge.completed') : t('dailyChallenge.notCompleted')}
            </span>
            <ArrowRight className="w-4 h-4 text-[var(--ivory-muted)] group-hover:text-[var(--brass-bright)] transition-colors" />
          </button>
        </div>
      </CardContent>
    </Card>
  );
}
