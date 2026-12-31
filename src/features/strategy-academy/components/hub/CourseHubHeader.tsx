import { useTranslation } from 'react-i18next';
import type { ReactNode } from 'react';
import { ProgressRing } from '@/shared/components/data-display/ProgressRing';
import type { PokerVariant } from '@/shared/types/elo';
import type { HubProgressSummary, HubStage } from '../../utils/hubStages';

interface CourseHubHeaderProps {
  summary: HubProgressSummary;
  currentStage: HubStage | undefined;
  theoryKnown: boolean;
  basicsCompleted: boolean;
  activeVariant?: PokerVariant;
  /** 变体 canonical 切换控件（主线唯一入口，随定位条同屏呈现） */
  variantSlot?: ReactNode;
  /** 默认任务视图只要阶段标题、最小进度数字与变体切换；不重复地图说明。 */
  compact?: boolean;
}

export default function CourseHubHeader({
  summary,
  currentStage,
  theoryKnown,
  basicsCompleted,
  activeVariant = 'standard',
  variantSlot,
  compact = false,
}: CourseHubHeaderProps) {
  const { t } = useTranslation();
  const ratio = summary.totalLessons === 0 ? 0 : summary.doneLessons / summary.totalLessons;
  const pct = Math.round(ratio * 100);
  const title = basicsCompleted
    ? currentStage
      ? t(currentStage.titleKey)
      : t('academy.courseHub.pathTitle')
    : t('academy.courseHub.basicsFirstTitle');
  const theoryProgress = theoryKnown ? `${summary.doneChapters}/${summary.totalChapters}` : '—';
  const practiceProgress = `${summary.doneLessons}/${summary.totalLessons}`;
  const showSummary = !(compact && basicsCompleted);

  return (
    <section className="panel relative overflow-hidden" aria-labelledby="course-hub-title">
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,var(--brass),transparent)]"
      />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 max-md:w-full">
          <p className="m-0 font-numeric text-3xs uppercase tracking-[0.2em] text-[var(--brass-text)]">
            {t('academy.courseHub.eyebrow')}
          </p>
          <h2 id="course-hub-title" className="mt-2 font-display text-[22px] tracking-wide text-[var(--ivory)]">
            {title}
          </h2>
          {showSummary ? (
            <p className="mt-1 text-sm text-[var(--ivory-dim)]">
              {basicsCompleted
                ? t('academy.courseHub.summary', {
                    done: summary.doneLessons,
                    total: summary.totalLessons,
                  })
                : t('academy.courseHub.basicsFirstSub')}
            </p>
          ) : null}
          {activeVariant !== 'standard' ? (
            <p className="mt-1 text-xs leading-relaxed text-[var(--ivory-muted)]">
              {t('academy.courseHub.variantNote')}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 max-md:w-full md:w-auto">
          {variantSlot}
          <div className="flex min-w-0 items-center gap-3">
            <ProgressRing
              value={ratio}
              size={76}
              variant="academy"
              ariaLabel={t('academy.courseHub.ringAria', { pct })}
              center={
                <span className="font-numeric text-base font-semibold text-[var(--brass-bright)]">
                  {pct}%
                </span>
              }
            />
            {compact ? (
              <p
                className="m-0 min-w-0 text-xs leading-snug text-[var(--ivory-dim)]"
                data-hub-progress-line
                aria-label={t('academy.courseHub.progressLineAria', {
                  theory: theoryProgress,
                  practice: practiceProgress,
                })}
              >
                <span className="whitespace-nowrap">
                  {t('academy.courseHub.lanes.theory')}{' '}
                  <span className="font-numeric text-[var(--ivory)]">{theoryProgress}</span>
                </span>
                <span aria-hidden="true" className="text-[var(--ivory-muted)]">{' · '}</span>
                <span className="whitespace-nowrap">
                  {t('academy.courseHub.lanes.practice')}{' '}
                  <span className="font-numeric text-[var(--ivory)]">{practiceProgress}</span>
                </span>
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
