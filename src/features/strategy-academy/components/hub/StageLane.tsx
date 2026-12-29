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
import { isCourseRelationCovered } from '@/shared/utils/courseRelationGraph';
import StageRelationList from './StageRelationList';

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
  /** 主线下一课：复习 / 先读任务下仍由底层主线下一课提供，稳定标记当前位置 */
  nextLessonId?: string;
  drillIds?: ReadonlySet<string>;
  stageIndex: number;
  lockedIds?: ReadonlySet<string>;
  /** 地图关系出口同样遵守真实可访问性：缺省视为全部可访问 */
  accessibleChapterIds?: ReadonlySet<string>;
  accessibleLessonIds?: ReadonlySet<string>;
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

/** 课程枢纽单条泳道：目录固定顺序、chip 样式落在交互元素本身、关系出口默认折叠。 */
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
  nextLessonId,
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
  const visible = expanded ? ids : ids.slice(0, 2);
  const labels = mode === 'theory' ? chapterLabels : lessonLabels;
  const linkState = hubFrom(stageIndex);
  const relationCovered = isCourseRelationCovered(variant);
  const labelClass = mode === 'theory' ? 'line-clamp-2 break-words text-left' : 'truncate';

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
                id === nextLessonId,
              );
              if (node.status === 'locked') {
                const hintId = `hub-lock-${mode}-${stageIndex}-${id}`;
                return (
                  <span
                    key={id}
                    data-node-status={node.status}
                    role="note"
                    aria-disabled="true"
                    title={lockedText}
                    aria-describedby={hintId}
                    className={cn(chipClass(done), 'cursor-not-allowed border-dashed saturate-50')}
                  >
                    <span className="inline-flex min-w-0 max-w-full items-center gap-1.5">
                      <span className={labelClass}>{labels[id] ?? id}</span>
                      <Lock size={12} className="shrink-0" aria-hidden="true" />
                      <span id={hintId} className="sr-only">{lockedText}</span>
                    </span>
                  </span>
                );
              }
              return (
                <div
                  key={id}
                  data-node-status={node.status}
                  className="flex min-w-0 max-w-full flex-col items-start gap-1"
                >
                  <Link
                    to={mode === 'theory' ? `/theory/chapter/${id}` : `/lesson/${id}`}
                    state={linkState}
                    aria-current={node.isCurrentStep ? 'step' : undefined}
                    className={cn(chipClass(done, node.isCurrentStep), 'max-w-full')}
                  >
                    <span className="inline-flex min-w-0 max-w-full items-center gap-1.5">
                      <span className={labelClass}>{labels[id] ?? id}</span>
                      {mode === 'practice' && drillIds?.has(id) ? (
                        <span className="rounded-sm border border-[var(--brass)]/40 px-1 text-[11px] uppercase tracking-wider text-[var(--brass-text)]">
                          {t('academy.courseHub.lanes.drillBadge')}
                        </span>
                      ) : null}
                    </span>
                  </Link>
                  <StageRelationList
                    mode={mode}
                    variant={variant}
                    id={id}
                    stageIndex={stageIndex}
                    chapterLabels={chapterLabels}
                    lessonLabels={lessonLabels}
                    accessibleChapterIds={accessibleChapterIds}
                    accessibleLessonIds={accessibleLessonIds}
                  />
                </div>
              );
            })}
          </div>
          {!relationCovered ? (
            <p className="mt-2 mb-0 text-xs leading-relaxed text-[var(--ivory-muted)]">
              {t('academy.relation.unavailable')}
            </p>
          ) : null}
          {ids.length > 2 ? (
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
