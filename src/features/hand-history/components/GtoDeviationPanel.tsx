import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { HandHistory } from '../types';
import {
  analyzeHandDeviations,
  getDeviationSummary,
  getCachedDeviation,
  type DeviationResult,
  type DeviationSummary,
} from '../utils/gtoDeviation';
import { Target, TrendingDown, CircleCheck, TriangleAlert, CircleX, LoaderCircle } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { getGtoLessonIdForStreet } from '@/shared/utils/gtoStreetLesson';

interface GtoDeviationPanelProps {
  hand: HandHistory;
  heroName: string;
}

// HH-05 修复：label 复用 shared GRADE_DISPLAY_CONFIG 的 titleKey（i18n），消除重复实现。
// color/icon 保留本地（.grade-* 组件类与本地 lucide 图标显示需求不同）。
import { GRADE_DISPLAY_CONFIG } from '@/shared/types/decisionFeedback';

const GRADE_CONFIG: Record<string, { labelKey: string; color: string; icon: typeof CircleCheck }> = {
  best:          { labelKey: GRADE_DISPLAY_CONFIG.best.titleKey,       color: 'text-[var(--sage-text)]',         icon: CircleCheck },
  correct:       { labelKey: GRADE_DISPLAY_CONFIG.correct.titleKey,    color: 'text-[var(--sage-text)]',         icon: CircleCheck },
  inaccuracy:    { labelKey: GRADE_DISPLAY_CONFIG.inaccuracy.titleKey, color: 'text-[var(--brass-bright)]', icon: TriangleAlert },
  wrong:         { labelKey: GRADE_DISPLAY_CONFIG.wrong.titleKey,      color: 'text-[var(--clay-text)]',         icon: TriangleAlert },
  blunder:       { labelKey: GRADE_DISPLAY_CONFIG.blunder.titleKey,    color: 'text-[var(--danger-text)]', icon: CircleX },
};

const DEFAULT_GRADE = GRADE_CONFIG.best!;

// 学习入口的街名复用 handHistory.streets.* 文案；未知街名退回原始值，不伪造翻译。
const STREET_LABEL_KEYS: Record<string, string> = {
  preflop: 'handHistory.streets.preflop',
  flop: 'handHistory.streets.flop',
  turn: 'handHistory.streets.turn',
  river: 'handHistory.streets.river',
};

// 紧凑内联指标（不是统计卡）：text-sm 数值 + px-3/py-2 内边距塞进 4 列小格子，
// 与 shared StatCard 的 sm(text-lg)/p-3 档位与布尔 accent 语义都不同，故保留本地实现。
function StatBox({ label, value, accent = false }: { label: string; value: string | number; accent?: boolean }) {
  return (
    <div className="flex flex-col items-center px-3 py-2 rounded-lg bg-[var(--walnut-raised)]/40 border border-[var(--walnut-border)]">
      <span className={`text-sm font-bold font-numeric ${accent ? 'text-[var(--brass-bright)]' : 'text-[var(--ivory)]'}`}>
        {value}
      </span>
      <span className="text-[11px] text-[var(--ivory-muted)] font-display tracking-wide mt-0.5">{label}</span>
    </div>
  );
}

export function GtoDeviationPanel({ hand, heroName }: GtoDeviationPanelProps) {
  const { t } = useTranslation();
  const [result, setResult] = useState<DeviationResult | null>(null);
  const [summary, setSummary] = useState<DeviationSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState({ completed: 0, total: 0 });

  useEffect(() => {
    // Check cache first
    const cached = getCachedDeviation(hand.id);
    if (cached) {
      setResult(cached);
      setSummary(getDeviationSummary(cached));
      // 上一手牌的分析仍在进行时切到已缓存手牌：若不重置 loading，
      // 旧的 then 回调已被 cancelled 短路，面板将永久停留在 loading 态
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    analyzeHandDeviations([hand], heroName, (completed, total) => {
      if (!cancelled) setProgress({ completed, total });
    }).then((results) => {
      if (cancelled) return;
      const r = results.find(x => x.handId === hand.id);
      if (r) {
        setResult(r);
        setSummary(getDeviationSummary(r));
      }
      setLoading(false);
    });

    return () => { cancelled = true; };
  }, [hand, heroName]);

  if (loading) {
    return (
      <div className="p-3 rounded-xl border border-[var(--walnut-border)] bg-[var(--walnut-raised)]/20">
        <div className="flex items-center gap-2 text-xs text-[var(--ivory-muted)]">
          <LoaderCircle size={14} className="animate-spin" />
          <span>
            {progress.total > 0
              ? t('handHistory.deviation.loadingWithProgress', { completed: progress.completed, total: progress.total })
              : t('handHistory.deviation.loading')}
          </span>
        </div>
      </div>
    );
  }

  if (!result || !summary) return null;

  const { totalDecisions, availableTotal, unavailableCount, optimalCount, averageEvLoss, worstDecision } = summary;
  // 统计分母只含可用决策：不可用项既不进最优率，也不进平均 / 最差 EV
  const optimalPct = availableTotal > 0 ? Math.round((optimalCount / availableTotal) * 100) : 0;
  const hasAvailable = availableTotal > 0;
  const worstStreet = worstDecision?.street ?? '';
  const worstStreetLabelKey = STREET_LABEL_KEYS[worstStreet.trim().toLowerCase()];
  const worstStreetLabel = worstStreetLabelKey ? t(worstStreetLabelKey) : worstStreet;

  return (
    <div className="space-y-3">
      {/* Header + 诚实口径说明：启发式估算，非求解器 GTO */}
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Target size={14} className="text-[var(--brass-bright)]" />
          <span className="text-xs font-display font-semibold text-[var(--ivory-dim)] tracking-wide">{t('handHistory.deviation.title')}</span>
        </div>
        <p className="text-xs leading-relaxed text-[var(--ivory-muted)]">{t('handHistory.deviation.heuristicNote')}</p>
      </div>

      {hasAvailable ? (
        <>
          {/* Stats grid（仅可用决策） */}
          <div className="grid grid-cols-4 gap-2">
            <StatBox label={t('handHistory.deviation.decisions')} value={availableTotal} />
            <StatBox label={t('handHistory.deviation.optimal')} value={`${optimalPct}%`} accent={optimalPct >= 70} />
            <StatBox label={t('handHistory.deviation.avgEvLoss')} value={`${averageEvLoss}BB`} />
            <StatBox
              label={t('handHistory.deviation.worstDecision')}
              value={worstDecision ? `${worstDecision.evLoss}BB` : '—'}
            />
          </div>

          {unavailableCount > 0 && (
            <p className="text-xs text-[var(--ivory-muted)]">
              {t('handHistory.deviation.partialUnavailable', { unavailable: unavailableCount, total: totalDecisions })}
            </p>
          )}
        </>
      ) : (
        <div
          role="status"
          className="flex items-start gap-2 px-2.5 py-2 rounded-lg bg-[var(--clay)]/8 border border-[var(--clay)]/20 text-xs text-[var(--ivory-dim)]"
        >
          <TriangleAlert size={14} className="text-[var(--clay-text)] shrink-0" />
          <div className="space-y-1">
            <p className="font-semibold">{t('handHistory.deviation.unavailable.title')}</p>
            <p className="text-[var(--ivory-muted)]">{t('handHistory.deviation.unavailable.description')}</p>
            <p className="text-[var(--ivory-muted)]">
              {t('handHistory.deviation.unavailable.count', { count: unavailableCount })}
            </p>
          </div>
        </div>
      )}

      {/* Decision list */}
      {result.deviations.length > 0 && (
        <div className="space-y-1.5">
          <span className="text-[11px] uppercase tracking-wider text-[var(--ivory-muted)] font-display font-semibold">
            {t('handHistory.deviation.streetComparison')}
          </span>
          {result.deviations.map((d, i) => {
            const available = d.available === true;
            const cfg = GRADE_CONFIG[d.grade] ?? DEFAULT_GRADE;
            const Icon = available ? cfg.icon : TriangleAlert;
            const color = available ? cfg.color : 'text-[var(--ivory-muted)]';
            return (
              <div
                key={i}
                className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[var(--walnut-raised)]/30 border border-[var(--walnut-border)]/60 text-xs"
              >
                <div className="flex items-center gap-2">
                  <Icon size={12} className={color} />
                  <span className="text-[var(--ivory-dim)] capitalize">{d.street}</span>
                  <span className="text-[var(--ivory-muted)]">{t('handHistory.deviation.youActed', { action: d.action })}</span>
                </div>
                {available ? (
                  <div className="flex items-center gap-2">
                    <span className="text-[var(--ivory-muted)]">{t('handHistory.deviation.gtoActed', { action: d.gtoAction })}</span>
                    {d.evLoss > 0 && (
                      <span className={`font-numeric font-semibold ${cfg.color}`}>
                        -{d.evLoss}BB
                      </span>
                    )}
                    <span className={`text-[11px] ${cfg.color}`}>{t(cfg.labelKey)}</span>
                  </div>
                ) : (
                  <span className="text-xs text-[var(--ivory-muted)]">{t('handHistory.deviation.unavailable.row')}</span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Overall assessment（仅可用决策且确有损失时） */}
      {hasAvailable && averageEvLoss > 0 && (
        <div className="flex items-center gap-2 px-2.5 py-2 rounded-lg bg-[var(--clay)]/8 border border-[var(--clay)]/20 text-xs text-[var(--ivory-dim)]">
          <TrendingDown size={14} className="text-[var(--clay-text)] shrink-0" />
          <span>
            {t('handHistory.deviation.avgLossPerHand', { evLoss: averageEvLoss })}
            {worstDecision && t('handHistory.deviation.worstOnStreet', { street: worstDecision.street })}
          </span>
        </div>
      )}

      {/* 下一步学习入口（安静提示组）：仅可用且确有 EV 损失时渲染，每手只给一门按最差偏差街映射的课 */}
      {hasAvailable && averageEvLoss > 0 && worstDecision && worstDecision.evLoss > 0 && (
        <div className="space-y-2 px-2.5 py-2 rounded-lg bg-[var(--walnut-raised)]/30 border border-[var(--walnut-border)]/60">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-[var(--ivory-dim)]">
              {t('handHistory.deviation.learning.title', { street: worstStreetLabel })}
            </p>
            <p className="text-xs leading-relaxed text-[var(--ivory-muted)]">
              {t('handHistory.deviation.learning.body', { street: worstStreetLabel })}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Button asChild variant="quiet" size="sm" className="min-h-11">
              <Link to={`/lesson/${getGtoLessonIdForStreet(worstDecision.street)}`}>
                {t('handHistory.deviation.learning.lessonCta')}
              </Link>
            </Button>
            <Button asChild variant="link" size="sm" className="min-h-11 px-2.5">
              <Link to="/gto-simulator">{t('handHistory.deviation.learning.practiceCta')}</Link>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
