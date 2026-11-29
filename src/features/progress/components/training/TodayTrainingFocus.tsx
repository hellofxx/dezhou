import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Target } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { useModuleLabel } from '../../hooks/useModuleLabel';
import {
  MODULE_WEAKNESS_MIN_QUESTIONS,
  MODULE_WEAKNESS_WINDOW_DAYS,
  type ModuleWeaknessSnapshot,
} from '../../utils/moduleWeakness';
import {
  buildDrillHubPath,
  buildModuleStatsPath,
  MODULE_PRACTICE_ROUTES,
} from '../../utils/moduleRoutes';

interface TodayTrainingFocusProps {
  weakness: ModuleWeaknessSnapshot | null;
  hasRecords: boolean;
}

export default function TodayTrainingFocus({ weakness, hasRecords }: TodayTrainingFocusProps) {
  const { t } = useTranslation();
  const moduleLabel = useModuleLabel();
  const module = weakness?.module ?? null;
  const scope = {
    days: MODULE_WEAKNESS_WINDOW_DAYS,
    minQuestions: MODULE_WEAKNESS_MIN_QUESTIONS,
  };
  const title = weakness
    ? t('progress.todayFocus.weaknessTitle', { module: moduleLabel(weakness.module) })
    : hasRecords
      ? t('progress.todayFocus.steadyTitle')
      : t('progress.todayFocus.emptyTitle');
  const description = weakness
    ? t('progress.todayFocus.weaknessSummary', {
        ...scope,
        accuracy: `${(weakness.accuracy * 100).toFixed(1)}%`,
        questions: weakness.totalQuestions,
      })
    : hasRecords
      ? t('progress.todayFocus.steadySummary', scope)
      : t('progress.todayFocus.emptySummary', scope);
  const primaryHref = module
    ? MODULE_PRACTICE_ROUTES[module]
    : hasRecords
      ? buildDrillHubPath()
      : MODULE_PRACTICE_ROUTES['range-trainer'];
  const primaryLabel = module
    ? t('progress.todayFocus.practice')
    : hasRecords
      ? t('progress.todayFocus.choose')
      : t('progress.todayFocus.start');

  return (
    <section
      aria-labelledby="today-training-focus-title"
      className="panel panel-live relative overflow-hidden border-[var(--brass)]/30 bg-[var(--hero-surface-gradient)] p-4 md:p-5"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-3 min-w-0">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[var(--brass)]/30 bg-[var(--brass)]/10 text-[var(--brass-text)]">
            <Target className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 id="today-training-focus-title" className="font-display text-[19px] leading-tight text-[var(--ivory)]">
              {title}
            </h2>
            <p className="mt-1 text-[13px] leading-relaxed text-[var(--ivory-dim)]">{description}</p>
            <p className="mt-1 text-[11px] text-[var(--ivory-muted)]">{t('progress.todayFocus.scope', scope)}</p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {module ? (
            <Button variant="outline" size="sm" asChild className="min-h-11">
              <Link to={buildModuleStatsPath(module)}>{t('progress.todayFocus.analysis')}</Link>
            </Button>
          ) : null}
          <Button size="sm" asChild className="min-h-11">
            <Link to={primaryHref}>
              {primaryLabel}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
