/** 地图泳道单条学习关系：默认折叠为统一 disclosure，去掉平铺 rationale 与双层内框。 */
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { FOCUS_RING } from '@/shared/components/ui/focusRing';
import type { PokerVariant } from '@/shared/types/elo';
import { hubFrom } from '@/shared/utils/courseBack';
import {
  getChapterRelations,
  getLessonRelations,
  isCourseRelationCovered,
} from '@/shared/utils/courseRelationGraph';

interface StageRelationListProps {
  mode: 'theory' | 'practice';
  variant: PokerVariant;
  id: string;
  stageIndex: number;
  chapterLabels: Readonly<Record<string, string>>;
  lessonLabels: Readonly<Record<string, string>>;
  accessibleChapterIds?: ReadonlySet<string>;
  accessibleLessonIds?: ReadonlySet<string>;
}

export default function StageRelationList({
  mode,
  variant,
  id,
  stageIndex,
  chapterLabels,
  lessonLabels,
  accessibleChapterIds,
  accessibleLessonIds,
}: StageRelationListProps) {
  const { t } = useTranslation();
  if (!isCourseRelationCovered(variant)) return null;
  const read = mode === 'practice' ? getLessonRelations(variant, id) : getChapterRelations(variant, id);
  if (read.status === 'unavailable') {
    return mode === 'practice' ? (
      <p className="m-0 text-[11px] text-[var(--ivory-muted)]">{t('academy.relation.unavailable')}</p>
    ) : null;
  }
  if (read.status !== 'ok') {
    return mode === 'practice' ? (
      <p className="m-0 text-[11px] text-[var(--ivory-muted)]">{t('academy.relation.unlinked')}</p>
    ) : null;
  }
  const items = read.items.map((relation) => {
    const targetId = mode === 'practice' ? relation.chapterId : relation.lessonId;
    const title =
      mode === 'practice'
        ? chapterLabels[relation.chapterId] ??
          t(`theory.chapterTitle.${relation.chapterId}`, { defaultValue: relation.chapterId })
        : lessonLabels[relation.lessonId] ??
          t(`academy.lessonTitle.${relation.lessonId}`, { defaultValue: relation.lessonId });
    const locked =
      mode === 'practice'
        ? accessibleChapterIds !== undefined && !accessibleChapterIds.has(relation.chapterId)
        : accessibleLessonIds !== undefined && !accessibleLessonIds.has(relation.lessonId);
    return {
      key: `${relation.chapterId}-${relation.lessonId}`,
      targetId,
      title,
      typeLabel: t(`academy.${relation.typeKey}`),
      isPrimary: relation.isPrimary,
      locked,
    };
  });
  const state = hubFrom(stageIndex);
  return (
    <details className="w-full" data-stage-relations>
      <summary
        className={`flex min-h-11 cursor-pointer items-center gap-1 text-[11px] text-[var(--ivory-muted)] hover:text-[var(--brass-bright)] ${FOCUS_RING}`}
      >
        {t('academy.relation.relationCount', { count: items.length })}
      </summary>
      <ul className="m-0 mt-1 flex w-full list-none flex-col gap-0.5 p-0">
        {items.map((item) => {
          const unlockHint = t('academy.relation.unlockHint');
          const hintId = `hub-relation-lock-${mode}-${stageIndex}-${item.key}`;
          return (
            <li key={item.key} className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
              {item.isPrimary ? (
                <span className="rounded-sm border border-[var(--brass)]/40 px-1 text-[11px] uppercase tracking-wider text-[var(--brass-text)]">
                  {t('academy.relation.primaryBadge')}
                </span>
              ) : null}
              {item.locked ? (
                <span
                  role="note"
                  aria-disabled="true"
                  title={unlockHint}
                  aria-describedby={hintId}
                  className="inline-flex min-h-11 items-center gap-1 text-[11px] text-[var(--ivory-muted)]"
                >
                  {item.title}
                  <Lock size={12} className="shrink-0" aria-hidden="true" />
                  <span id={hintId} className="sr-only">
                    {unlockHint}
                  </span>
                </span>
              ) : (
                <Link
                  to={
                    mode === 'practice'
                      ? `/theory/chapter/${item.targetId}`
                      : `/lesson/${item.targetId}`
                  }
                  state={state}
                  className={`inline-flex min-h-11 items-center text-[11px] text-[var(--ivory)] underline decoration-[var(--brass)]/50 underline-offset-2 ${FOCUS_RING}`}
                >
                  {item.title}
                </Link>
              )}
              <span className="text-[11px] text-[var(--brass-text)]">{item.typeLabel}</span>
            </li>
          );
        })}
      </ul>
    </details>
  );
}
