import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { TrainingRecord } from '@/shared/types/training';
import { useModuleLabel } from '../../hooks/useModuleLabel';
import { buildLearningEffectReport } from '../../utils/learningEffectReport';

interface LearningEffectReportProps {
  records: readonly TrainingRecord[];
  /** 测试可注入固定时钟；生产省略。 */
  now?: number;
}

function percent(value: number | null): string {
  return value === null ? '—' : `${Math.round(value * 1000) / 10}%`;
}

/**
 * 本地学习效果报告（纯派生）：近 14 天 vs 前 14 天正确率、最需关注模块与明细覆盖。
 * 无样本 / 样本不足时只展示范围提示，不给虚构的 0% 或提升结论。
 */
export default function LearningEffectReport({ records, now }: LearningEffectReportProps) {
  const { t } = useTranslation();
  const moduleLabel = useModuleLabel();
  const report = useMemo(
    () => buildLearningEffectReport(records, now),
    [records, now],
  );
  const recent = percent(report.recent.accuracy);
  const previous = percent(report.previous.accuracy);
  const delta = report.accuracyDeltaPoints === null
    ? t('progress.learningEffect.noComparison', { minQuestions: report.minQuestions })
    : t('progress.learningEffect.delta', {
        days: report.windowDays,
        points: `${report.accuracyDeltaPoints > 0 ? '+' : ''}${report.accuracyDeltaPoints.toFixed(1)}`,
      });
  const weakest = report.weakestModule
    ? t('progress.learningEffect.weakestValue', {
        module: moduleLabel(report.weakestModule.module),
        accuracy: Math.round(report.weakestModule.accuracy * 1000) / 10,
      })
    : t('progress.learningEffect.noWeakness');
  const coverage = report.detailCoverage.ratio === null
    ? t('progress.learningEffect.noCoverage')
    : t('progress.learningEffect.coverageValue', {
        tagged: report.detailCoverage.tagged,
        total: report.detailCoverage.total,
      });
  const statClass = 'rounded-lg border border-[var(--walnut-border)] bg-[var(--walnut-raised)]/30 p-3';
  const labelClass = 'text-[11px] uppercase tracking-wide text-[var(--ivory-muted)]';
  const valueClass = 'mt-1 font-display text-xl text-[var(--ivory)]';

  return (
    <section
      aria-labelledby="learning-effect-title"
      className="panel rounded-xl border border-[var(--walnut-border)] bg-[var(--surface)] p-4 md:p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="learning-effect-title" className="font-display text-[19px] text-[var(--ivory)]">
          {t('progress.learningEffect.title')}
        </h2>
        <p className="text-[11px] text-[var(--ivory-muted)]">
          {t('progress.learningEffect.scope', { minQuestions: report.minQuestions })}
        </p>
      </div>
      {report.recent.totalQuestions === 0 ? (
        <p className="mt-3 text-[13px] text-[var(--ivory-dim)]">{t('progress.learningEffect.empty')}</p>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className={statClass}>
            <div className={labelClass}>{t('progress.learningEffect.recentTitle', { days: report.windowDays })}</div>
            <div className={valueClass}>{recent}</div>
            <div className="mt-1 text-[11px] text-[var(--ivory-dim)]">
              {t('progress.learningEffect.questions', { count: report.recent.totalQuestions })}
            </div>
          </div>
          <div className={statClass}>
            <div className={labelClass}>{t('progress.learningEffect.previousTitle', { days: report.windowDays })}</div>
            <div className={valueClass}>{previous}</div>
            <div className="mt-1 text-[11px] text-[var(--ivory-dim)]">{delta}</div>
          </div>
          <div className={statClass}>
            <div className={labelClass}>{t('progress.learningEffect.weakestTitle')}</div>
            <div className="mt-1 text-sm text-[var(--ivory)]">{weakest}</div>
          </div>
          <div className={statClass}>
            <div className={labelClass}>{t('progress.learningEffect.coverageTitle')}</div>
            <div className="mt-1 text-sm text-[var(--ivory)]">{coverage}</div>
          </div>
        </div>
      )}
    </section>
  );
}
