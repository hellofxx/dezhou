import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Calculator, ClipboardList, Gamepad2, Puzzle, Target, TrendingDown } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import {
  buildModuleStatsPath,
  DRILL_MODES,
  getModuleWeakness,
  MODULE_DRILL_MODES,
  MODULE_PRACTICE_ROUTES,
  TRAINING_MODULE_IDS,
  useProgressState,
  type ModuleDrillMode,
  type TrainingModuleId,
} from '@/features/progress';
import { FOCUS_RING } from '@/shared/components/ui/focusRing';
import { cn } from '@/shared/utils/cn';

/**
 * DrillHub — 训练枢纽。
 *
 * 四张训练台卡片（范围 / 赔率 / GTO / 谜题），`?mode=` 决定哪张被高亮，
 * 让导航、学习旅程与进度页可以「带意图」地把用户送进正确的那张台子。
 * 底部「今日优先补强」只读 progress 公共入口（`@/features/progress`），
 * 不做跨模块深引，也不自己维护训练记录。
 */

interface DrillEntry {
  icon: LucideIcon;
  titleKey: string;
  descKey: string;
  labelKey: string;
  accent: 'brass' | 'info' | 'frost' | 'success';
}

const DRILLS: Record<TrainingModuleId, DrillEntry> = {
  'range-trainer': {
    icon: Target,
    titleKey: 'rangeTrainer.drillHub.range',
    descKey: 'rangeTrainer.drillHub.rangeDesc',
    labelKey: 'nav.rangeTrainer',
    accent: 'brass',
  },
  'pot-odds': {
    icon: Calculator,
    titleKey: 'rangeTrainer.drillHub.odds',
    descKey: 'rangeTrainer.drillHub.oddsDesc',
    labelKey: 'nav.potOdds',
    accent: 'info',
  },
  'gto-simulator': {
    icon: Gamepad2,
    titleKey: 'rangeTrainer.drillHub.gto',
    descKey: 'rangeTrainer.drillHub.gtoDesc',
    labelKey: 'nav.gtoSimulator',
    accent: 'frost',
  },
  'puzzle-trainer': {
    icon: Puzzle,
    titleKey: 'rangeTrainer.drillHub.puzzle',
    descKey: 'rangeTrainer.drillHub.puzzleDesc',
    labelKey: 'nav.puzzle',
    accent: 'success',
  },
};

function normalizeMode(raw: string | null): ModuleDrillMode | null {
  if (raw === null) return null;
  return DRILL_MODES.find((mode) => mode === raw) ?? null;
}

export default function DrillHub() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const activeMode = normalizeMode(searchParams.get('mode'));

  const records = useProgressState((s) => s.records);
  const recordsLoaded = useProgressState((s) => s.recordsLoaded);
  const weakest = useMemo(() => getModuleWeakness(records), [records]);

  let weaknessHref: string | null = null;
  if (weakest !== null) {
    weaknessHref = buildModuleStatsPath(weakest.module, activeMode);
  }

  let weaknessText: string;
  if (!recordsLoaded) {
    weaknessText = t('rangeTrainer.drillHub.weakness.loading');
  } else if (weakest === null) {
    weaknessText = t('rangeTrainer.drillHub.weakness.empty');
  } else {
    const weakestDrill = DRILLS[weakest.module];
    weaknessText = t('rangeTrainer.drillHub.weakness.summary', {
      module: t(weakestDrill.labelKey),
      accuracy: `${Math.round(weakest.accuracy * 100)}%`,
    });
  }

  return (
    <div className="h-full overflow-auto">
      <div className="py-4 space-y-4">
        <header>
          <h2 className="text-2xl font-bold text-[var(--ivory)]">{t('rangeTrainer.drillHub.title')}</h2>
          <p className="mt-1 text-sm text-[var(--ivory-dim)]">{t('rangeTrainer.drillHub.subtitle')}</p>
        </header>

        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 list-none p-0 m-0">
          {TRAINING_MODULE_IDS.map((module) => {
            const drill = DRILLS[module];
            const Icon = drill.icon;
            const isActive = MODULE_DRILL_MODES[module] === activeMode;
            return (
              <li key={module} className="min-w-0">
                <Link
                  to={MODULE_PRACTICE_ROUTES[module]}
                  data-active={isActive ? 'true' : undefined}
                  aria-current={isActive ? 'true' : undefined}
                  className={cn('drill-hub-card', FOCUS_RING)}
                >
                  <span className="drill-hub-head">
                    <span className="drill-hub-icon" data-accent={drill.accent} aria-hidden="true">
                      <Icon className="w-6 h-6" />
                    </span>
                    <span className="drill-hub-title">{t(drill.titleKey)}</span>
                  </span>
                  <span className="drill-hub-desc">{t(drill.descKey)}</span>
                  <span className="drill-hub-cta">
                    {t('rangeTrainer.drillHub.start')}
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>

        <section className="panel" aria-labelledby="drill-hub-weakness">
          <div className="flex flex-wrap items-start gap-3">
            <span className="drill-hub-icon" data-accent="brass" aria-hidden="true">
              <TrendingDown className="w-5 h-5" />
            </span>
            <div className="flex-1 min-w-[12rem]">
              <h3 id="drill-hub-weakness" className="panel-title mb-1">
                {t('rangeTrainer.drillHub.weakness.title')}
              </h3>
              <p role="status" aria-live="polite" className="m-0 text-xs leading-relaxed text-[var(--ivory-muted)]">
                {weaknessText}
              </p>
            </div>
            {recordsLoaded && weaknessHref !== null ? (
              <Link
                to={weaknessHref}
                className={cn(
                  'inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md border border-[var(--walnut-border)] px-3 text-xs font-semibold text-[var(--ivory-dim)] transition-colors hover:border-[var(--brass)]/50 hover:text-[var(--ivory)]',
                  FOCUS_RING,
                )}
              >
                {t('rangeTrainer.drillHub.weakness.cta')}
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            ) : null}
          </div>
        </section>

        <div className="flex justify-end">
          <Link
            to="/hand-history"
            className={cn(
              'inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 text-xs font-semibold text-[var(--ivory-muted)] transition-colors hover:text-[var(--brass-bright)]',
              FOCUS_RING,
            )}
          >
            <ClipboardList className="w-4 h-4" aria-hidden="true" />
            {t('rangeTrainer.drillHub.review')}
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
