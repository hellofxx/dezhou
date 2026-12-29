import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { BookOpen, ChevronRight, Lock, ShieldCheck, Target } from 'lucide-react';
import { FOCUS_RING } from '@/shared/components/ui/focusRing';
import { cn } from '@/shared/utils/cn';
import { hubFrom } from '@/shared/utils/courseBack';
import type { PokerVariant } from '@/shared/types/elo';
import StageLane from './StageLane';
import StageRing from './StageRing';
import type { HubStage } from '../../utils/hubStages';

interface CourseStageCardProps {
  stage: HubStage;
  chapterLabels: Readonly<Record<string, string>>;
  lessonLabels: Readonly<Record<string, string>>;
  completedLessonIds: ReadonlySet<string>;
  completedChapterIds: ReadonlySet<string>;
  drillLessonIds: ReadonlySet<string>;
  variant?: PokerVariant;
  nextLessonId?: string;
  /** 真实可访问性（含门禁与课时先修）；缺省时地图不额外加锁 */
  accessibleChapterIds?: ReadonlySet<string>;
  accessibleLessonIds?: ReadonlySet<string>;
  /** 闭环步骤③（自查）仅标准变体显示，链接实战地图评估区锚点 */
  showCheckStep?: boolean;
}

function chipClass(done: boolean): string {
  return cn(
    'inline-flex min-h-11 items-center gap-1.5 rounded-md border px-3 py-2 text-xs font-medium transition-colors',
    FOCUS_RING,
    done
      ? 'border-[var(--walnut-border)] bg-[var(--walnut-raised)]/40 text-[var(--ivory-muted)]'
      : 'border-[var(--brass)]/40 bg-[var(--brass-glow)] text-[var(--ivory)] hover:border-[var(--brass)]',
  );
}

export default function CourseStageCard({
  stage,
  chapterLabels,
  lessonLabels,
  completedLessonIds,
  completedChapterIds,
  drillLessonIds,
  variant = 'standard',
  nextLessonId,
  accessibleChapterIds,
  accessibleLessonIds,
  showCheckStep = false,
}: CourseStageCardProps) {
  const { t } = useTranslation();
  const doneLessons = new Set(stage.lessonIds.filter((id) => completedLessonIds.has(id)));
  const doneChapters = new Set(stage.theoryChapterIds.filter((id) => completedChapterIds.has(id)));
  const lockedChapterIds = new Set(stage.lockedChapterIds);
  const lockedLessonIds = accessibleLessonIds
    ? new Set(stage.lessonIds.filter((id) => !accessibleLessonIds.has(id)))
    : undefined;
  const chapterChip = (id: string) => {
    const locked = lockedChapterIds.has(id);
    const hintId = `hub-stage-${stage.index}-chapter-lock-${id}`;
    const lockedLabel = t('academy.courseHub.lanes.lockedConcept');
    const content = (
      <>
        <span className="line-clamp-2 break-words text-left">{chapterLabels[id] ?? id}</span>
        {locked ? (
          <>
            <Lock size={12} className="shrink-0" aria-hidden="true" />
            <span id={hintId} className="sr-only">{lockedLabel}</span>
          </>
        ) : null}
      </>
    );
    return locked ? (
      <span
        key={id}
        role="note"
        aria-disabled="true"
        title={lockedLabel}
        aria-describedby={hintId}
        className={cn(chipClass(false), 'cursor-not-allowed border-dashed saturate-50')}
      >
        {content}
      </span>
    ) : (
      <Link
        key={id}
        to={`/theory/chapter/${id}`}
        state={hubFrom(stage.index)}
        className={chipClass(false)}
      >
        {content}
      </Link>
    );
  };
  return (
    <section
      id={`hub-stage-${stage.index}`}
      className="panel overflow-hidden"
      aria-labelledby={`hub-stage-${stage.index}-title`}
      data-hub-stage={stage.index}
      data-hub-theory-ratio={stage.totalChapters ? stage.doneChapters / stage.totalChapters : 0}
      data-hub-practice-ratio={stage.totalLessons ? stage.doneLessons / stage.totalLessons : 0}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="m-0 font-numeric text-3xs uppercase tracking-[0.2em] text-[var(--brass-text)]">
            {String(stage.index).padStart(2, '0')}
          </p>
          <h3 id={`hub-stage-${stage.index}-title`} className="mt-1 font-display text-base text-[var(--ivory)]">
            {t(stage.titleKey)}
          </h3>
          <p className="mt-0.5 text-xs text-[var(--ivory-muted)]">{t(stage.subtitleKey)}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[11px] uppercase tracking-wider text-[var(--ivory-muted)]">
            {stage.exempt
              ? t('academy.courseHub.status.exempt')
              : stage.complete
                ? t('academy.courseHub.status.done')
                : stage.current
                  ? t('academy.courseHub.status.current')
                  : stage.unlocked
                    ? t('academy.courseHub.status.unlocked', { defaultValue: '已解锁未开始' })
                    : t('academy.courseHub.status.locked')}
          </span>
          <div
            className="flex items-center gap-2"
            role="group"
            aria-label={t('academy.courseHub.loop.ringsLabel')}
          >
            <StageRing
              lane={t('academy.courseHub.lanes.theory')}
              icon={<BookOpen size={12} />}
              done={stage.doneChapters}
              total={stage.totalChapters}
              known={stage.theoryKnown}
              unavailable={stage.theoryUnavailable}
            />
            <StageRing
              lane={t('academy.courseHub.lanes.practice')}
              icon={<Target size={12} />}
              done={stage.doneLessons}
              total={stage.totalLessons}
              known
            />
          </div>
        </div>
      </div>

      <div className={cn('mt-4 grid gap-4', stage.unlocked ? 'md:grid-cols-2' : 'saturate-50')}>
        <StageLane
          mode="theory"
          variant={variant}
          title={t('academy.courseHub.lanes.theory')}
          step="01"
          icon={<BookOpen size={14} />}
          ids={stage.theoryChapterIds}
          doneIds={doneChapters}
          chapterLabels={chapterLabels}
          lessonLabels={lessonLabels}
          emptyText={stage.theoryUnavailable ? t('academy.courseHub.theoryUnavailable') : t('academy.courseHub.lanes.emptyTheory')}
          unavailable={stage.theoryUnavailable}
          known={stage.theoryKnown}
          stageIndex={stage.index}
          lockedIds={lockedChapterIds}
          accessibleChapterIds={accessibleChapterIds}
          accessibleLessonIds={accessibleLessonIds}
        />
        <StageLane
          mode="practice"
          variant={variant}
          title={t('academy.courseHub.lanes.practice')}
          step="02"
          icon={<Target size={14} />}
          ids={stage.lessonIds}
          doneIds={doneLessons}
          chapterLabels={chapterLabels}
          lessonLabels={lessonLabels}
          emptyText={t('academy.courseHub.lanes.emptyPractice')}
          unavailable={false}
          known
          nextLessonId={nextLessonId}
          drillIds={drillLessonIds}
          stageIndex={stage.index}
          lockedIds={lockedLessonIds}
          accessibleChapterIds={accessibleChapterIds}
          accessibleLessonIds={accessibleLessonIds}
        />
      </div>

{showCheckStep ? (
        <div className={cn('mt-3 border-t border-[var(--walnut-border)]/50 pt-2', !stage.unlocked && 'saturate-50')}>
          <Link
            to="/academy#assessment"
            className={cn(
              'inline-flex min-h-11 items-center gap-1.5 rounded-md px-1 text-xs text-[var(--ivory-muted)] transition-colors hover:text-[var(--brass-bright)]',
              FOCUS_RING,
            )}
          >
            <span className="font-numeric text-[var(--brass-text)]" aria-hidden="true">
              03
            </span>
            <ShieldCheck size={14} className="text-[var(--brass-text)]" aria-hidden="true" />
            {t('academy.courseHub.loop.check')}
            <span className="text-[var(--ivory-dim)]">· {t('academy.courseHub.loop.checkHint')}</span>
            <ChevronRight size={14} aria-hidden="true" />
          </Link>
        </div>
      ) : null}

      {stage.basicsChapterIds.length > 0 ? (
        <details className="mt-3 border-t border-[var(--walnut-border)]/50 pt-2" data-stage-basics>
          <summary className={cn('flex min-h-11 cursor-pointer items-center gap-1 text-xs font-semibold text-[var(--ivory-muted)] hover:text-[var(--brass-bright)]', FOCUS_RING)}>
            {t('academy.courseHub.basics.title')}
            <span className="font-numeric">({stage.basicsChapterIds.length})</span>
          </summary>
          <p className="mt-1 mb-0 text-[11px] leading-relaxed text-[var(--ivory-muted)]">
            {t('academy.courseHub.basics.hint')}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {stage.basicsChapterIds.map((id) => chapterChip(id))}
          </div>
        </details>
      ) : null}

      {stage.supplementalChapterIds.length > 0 ? (
        <details className="mt-3 border-t border-[var(--walnut-border)]/50 pt-2" data-stage-supplemental>
          <summary className={cn('flex min-h-11 cursor-pointer items-center gap-1 text-xs text-[var(--ivory-muted)] hover:text-[var(--brass-bright)]', FOCUS_RING)}>
            {t('academy.courseHub.supplemental.title')}
            <span className="font-numeric">({stage.supplementalChapterIds.length})</span>
          </summary>
          <div className="mt-2 flex flex-wrap gap-2">
            {stage.supplementalChapterIds.map((id) => chapterChip(id))}
          </div>
        </details>
      ) : null}
    </section>
  );
}
