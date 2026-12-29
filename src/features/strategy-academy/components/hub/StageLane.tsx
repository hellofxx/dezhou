import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ChevronDown, Lock } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { FOCUS_RING } from '@/shared/components/ui/focusRing';
import type { PokerVariant } from '@/shared/types/elo';
import { cn } from '@/shared/utils/cn';
import { hubFrom } from '@/shared/utils/courseBack';
import { getCourseNodeStatus } from '@/shared/utils/courseNodeStatus';
import {
  getChapterRelations,
  getLessonRelations,
  isCourseRelationCovered,
} from '@/shared/utils/courseRelationGraph';

interface StageLaneProps {
  mode: 'theory' | 'practice';
  variant: PokerVariant;
  title: string;
  step: string;
  icon: ReactNode;
  ids: readonly string[];
  doneIds: ReadonlySet<string>;
  chapterLabels: Readonly<Record<string, string>>;
  lessonLabels: Readonly<Record<string, string>>;
  emptyText: string;
  unavailable: boolean;
  known: boolean;
  nextId?: string;
  drillIds?: ReadonlySet<string>;
  stageIndex: number;
  lockedIds?: ReadonlySet<string>;
  /** 地图关系出口同样遵守真实可访问性：缺省视为全部可访问 */
  accessibleChapterIds?: ReadonlySet<string>;
  accessibleLessonIds?: ReadonlySet<string>;
}

function orderUnread(ids: readonly string[], done: ReadonlySet<string>): string[] {
  return [...ids.filter((id) => !done.has(id)), ...ids.filter((id) => done.has(id))];
}

function chipClass(done: boolean, highlight = false): string {
  return cn(
    'inline-flex min-h-11 items-center gap-1.5 rounded-md border px-3 py-2 text-xs font-medium transition-colors',
    FOCUS_RING,
    done
      ? 'border-[var(--walnut-border)] bg-[var(--walnut-raised)]/40 text-[var(--ivory-muted)]'
      : 'border-[var(--brass)]/40 bg-[var(--brass-glow)] text-[var(--ivory)] hover:border-[var(--brass)]',
    highlight && 'ring-1 ring-[var(--brass-bright)]/60',
  );
}

function PracticeRelations({
  variant,
  lessonId,
  stageIndex,
  chapterLabels,
  accessibleChapterIds,
}: {
  variant: PokerVariant;
  lessonId: string;
  stageIndex: number;
  chapterLabels: Readonly<Record<string, string>>;
  accessibleChapterIds?: ReadonlySet<string>;
}) {
  const { t } = useTranslation();
  if (!isCourseRelationCovered(variant)) return null;
  const read = getLessonRelations(variant, lessonId);
  if (read.status === 'unavailable') {
    return <p className="m-0 text-[11px] text-[var(--ivory-muted)]">{t('academy.relation.unavailable')}</p>;
  }
  if (read.status !== 'ok') {
    return <p className="m-0 px-1 text-[11px] text-[var(--ivory-muted)]">{t('academy.relation.unlinked')}</p>;
  }
  const state = hubFrom(stageIndex);
  return (
    <div className="flex flex-col gap-1.5">
      <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
        {read.items.map((relation) => {
          const title = chapterLabels[relation.chapterId] ?? t(`theory.chapterTitle.${relation.chapterId}`, { defaultValue: relation.chapterId });
          const typeLabel = t(`academy.${relation.typeKey}`);
          const locked = accessibleChapterIds !== undefined && !accessibleChapterIds.has(relation.chapterId);
          return (
            <li key={`${relation.chapterId}-${relation.lessonId}`} className="rounded-md bg-[var(--felt)]/50 px-2 py-1.5">
              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
                {relation.isPrimary ? (
                    <span className="rounded-sm border border-[var(--brass)]/40 px-1 text-[11px] uppercase tracking-wider text-[var(--brass-text)]">
                    {t('academy.relation.primaryBadge')}
                  </span>
                ) : null}
                {locked ? (
                  <span
                    role="note"
                    aria-disabled="true"
                    title={t('academy.relation.unlockHint')}
                    className="inline-flex min-h-11 items-center gap-1 text-[11px] text-[var(--ivory-muted)]"
                  >
                    {title}
                    <Lock size={12} className="shrink-0" aria-hidden="true" />
                    <span className="sr-only">{t('academy.relation.unlockHint')}</span>
                  </span>
                ) : (
                  <Link
                    to={`/theory/chapter/${relation.chapterId}`}
                    state={state}
                    className={cn('min-h-11 inline-flex items-center text-[11px] text-[var(--ivory)] underline decoration-[var(--brass)]/50 underline-offset-2', FOCUS_RING)}
                  >
                    {title}
                  </Link>
                )}
                <span className="text-[11px] text-[var(--brass-text)]">{typeLabel}</span>
              </div>
              <p className="m-0 mt-0.5 text-[11px] leading-relaxed text-[var(--ivory-muted)]">
                <span className="sr-only">{t('academy.relation.whyLabel')}: </span>
                {t(`academy.${relation.rationaleKey}`)}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function ChapterExits({
  variant,
  chapterId,
  stageIndex,
  lessonLabels,
  accessibleLessonIds,
}: {
  variant: PokerVariant;
  chapterId: string;
  stageIndex: number;
  lessonLabels: Readonly<Record<string, string>>;
  accessibleLessonIds?: ReadonlySet<string>;
}) {
  const { t } = useTranslation();
  if (!isCourseRelationCovered(variant)) return null;
  const read = getChapterRelations(variant, chapterId);
  if (read.status !== 'ok') return null;
  const state = hubFrom(stageIndex);
  return (
    <ul className="m-0 mt-1 flex w-full list-none flex-col gap-1 p-0">
      {read.items.map((relation) => {
        const title =
          lessonLabels[relation.lessonId] ??
          t(`academy.lessonTitle.${relation.lessonId}`, { defaultValue: relation.lessonId });
        const typeLabel = t(`academy.${relation.typeKey}`);
        const locked = accessibleLessonIds !== undefined && !accessibleLessonIds.has(relation.lessonId);
        return (
          <li
            key={`${relation.chapterId}-${relation.lessonId}`}
            className="flex flex-wrap items-center gap-x-1.5 gap-y-1"
          >
            {relation.isPrimary ? (
              <span className="rounded-sm border border-[var(--brass)]/40 px-1 text-[11px] uppercase tracking-wider text-[var(--brass-text)]">
                {t('academy.relation.primaryBadge')}
              </span>
            ) : null}
            {locked ? (
              <span
                role="note"
                aria-disabled="true"
                title={t('academy.relation.unlockHint')}
                className="inline-flex min-h-11 items-center gap-1 text-[11px] text-[var(--ivory-muted)]"
              >
                {title}
                <Lock size={12} className="shrink-0" aria-hidden="true" />
                <span className="sr-only">{t('academy.relation.unlockHint')}</span>
              </span>
            ) : (
              <Link
                to={`/lesson/${relation.lessonId}`}
                state={state}
                className={cn('min-h-11 inline-flex items-center text-[11px] text-[var(--ivory)] underline decoration-[var(--brass)]/50 underline-offset-2', FOCUS_RING)}
              >
                {title}
              </Link>
            )}
            <span className="text-[11px] text-[var(--brass-text)]">{typeLabel}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** 课程枢纽单条泳道：关系直接展示，不依赖悬停；关系缺失或不覆盖同时给出降级。 */
export default function StageLane({
  mode,
  variant,
  title,
  step,
  icon,
  ids,
  doneIds,
  chapterLabels,
  lessonLabels,
  emptyText,
  unavailable,
  known,
  nextId,
  drillIds,
  stageIndex,
  lockedIds,
  accessibleChapterIds,
  accessibleLessonIds,
}: StageLaneProps) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const lockedText = t(
    mode === 'practice' ? 'academy.courseHub.lanes.lockedPractice' : 'academy.courseHub.lanes.lockedConcept',
  );
  const ordered = orderUnread(ids, doneIds);
  const visible = expanded ? ordered : ordered.slice(0, 2);
  const labels = mode === 'theory' ? chapterLabels : lessonLabels;
  const linkState = hubFrom(stageIndex);
  const relationCovered = isCourseRelationCovered(variant);

  return (
    <div className="min-w-0" data-hub-lane={mode}>
      <h4 className="m-0 mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--ivory-muted)]">
        <span className="font-numeric text-[var(--brass-text)]" aria-hidden="true">{step}</span>
        <span className="text-[var(--brass-text)]" aria-hidden="true">{icon}</span>
        {title}
        <span className="font-numeric text-[var(--ivory-dim)]">{known ? `${doneIds.size}/${ids.length}` : '—'}</span>
      </h4>
      {unavailable ? (
        <p className="m-0 text-xs leading-relaxed text-[var(--ivory-muted)]">{emptyText}</p>
      ) : ids.length === 0 ? (
        <p className="m-0 text-xs text-[var(--ivory-muted)]">{emptyText}</p>
      ) : (
        <>
          <div className="flex flex-wrap items-start gap-2">
            {visible.map((id) => {
              const done = doneIds.has(id);
              const node = getCourseNodeStatus(
                {
                  completed: done,
                  exempt: false,
                  firstScore: undefined,
                  accessible: !lockedIds?.has(id),
                },
                id === nextId,
              );
              if (node.status === 'locked') {
                return (
                  <span
                    key={id}
                    data-node-status={node.status}
                    role="note"
                    aria-disabled="true"
                    title={lockedText}
                    className={cn(chipClass(done), 'cursor-not-allowed border-dashed opacity-60')}
                  >
                    <span className="inline-flex min-w-0 max-w-full items-center gap-1.5">
                      <span className="truncate">{labels[id] ?? id}</span>
                      <Lock size={12} className="shrink-0" aria-hidden="true" />
                      <span className="sr-only">{lockedText}</span>
                    </span>
                  </span>
                );
              }
              return (
                <div
                  key={id}
                  data-node-status={node.status}
                  className={cn(chipClass(done, id === nextId), 'flex-col items-stretch gap-1')}
                >
                  <Link
                    to={mode === 'theory' ? `/theory/chapter/${id}` : `/lesson/${id}`}
                    state={linkState}
                    aria-current={node.isCurrentStep ? 'step' : undefined}
                    className={cn('inline-flex min-h-11 items-center gap-1.5', FOCUS_RING)}
                  >
                    <span className="inline-flex min-w-0 max-w-full items-center gap-1.5">
                      <span className="truncate">{labels[id] ?? id}</span>
                      {mode === 'practice' && drillIds?.has(id) ? (
                        <span className="rounded-sm border border-[var(--brass)]/40 px-1 text-[11px] uppercase tracking-wider text-[var(--brass-text)]">
                          {t('academy.courseHub.lanes.drillBadge')}
                        </span>
                      ) : null}
                    </span>
                  </Link>
                  {mode === 'practice' ? (
                    <PracticeRelations
                      variant={variant}
                      lessonId={id}
                      stageIndex={stageIndex}
                      chapterLabels={chapterLabels}
                      accessibleChapterIds={accessibleChapterIds}
                    />
                  ) : (
                    <ChapterExits
                      variant={variant}
                      chapterId={id}
                      stageIndex={stageIndex}
                      lessonLabels={lessonLabels}
                      accessibleLessonIds={accessibleLessonIds}
                    />
                  )}
                </div>
              );
            })}
          </div>
          {!relationCovered ? (
            <p className="mt-2 mb-0 text-xs leading-relaxed text-[var(--ivory-muted)]">
              {t('academy.relation.unavailable')}
            </p>
          ) : null}
          {ordered.length > 2 ? (
            <Button
              variant="bare"
              type="button"
              onClick={() => setExpanded((value) => !value)}
              aria-expanded={expanded}
              aria-label={`${title}: ${expanded ? t('academy.courseHub.lanes.collapse') : t('academy.courseHub.lanes.viewAll')}`}
              className={cn('mt-2 inline-flex min-h-11 min-w-11 items-center justify-center gap-1 px-2 text-xs text-[var(--ivory-muted)] hover:text-[var(--brass-bright)]', FOCUS_RING)}
            >
              {expanded ? t('academy.courseHub.lanes.collapse') : t('academy.courseHub.lanes.viewAll')}
              <ChevronDown size={14} className={cn('transition-transform', expanded && 'rotate-180')} aria-hidden="true" />
            </Button>
          ) : null}
        </>
      )}
    </div>
  );
}
