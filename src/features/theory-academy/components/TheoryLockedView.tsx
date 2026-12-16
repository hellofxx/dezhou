import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { PokerVariant } from '@/shared/types/elo';
import { BackLink } from '@/shared/components/layout/BackLink';
import { FOCUS_RING } from '@/shared/components/ui/focusRing';
import { getCoreChaptersOfLevel, getLevelSummariesByVariant } from '../utils/theoryMeta';
import { resolveTheoryLevelTitle } from '../utils/titleKeys';

interface TheoryLockedViewProps {
  chapter: { id: string; title: string };
  level: { id: string; title: string; description: string; unlockRequirement: string };
  variant: PokerVariant;
  completedChapters: readonly string[];
}

/** 理论锁定章直达视图：展示所属 Level、所需前置与缺失核心章入口（PRD §5.25.2）。 */
export default function TheoryLockedView({
  chapter,
  level,
  variant,
  completedChapters,
}: TheoryLockedViewProps) {
  const { t } = useTranslation();
  const levelSummaries = getLevelSummariesByVariant(variant);
  const currentIndex = levelSummaries.findIndex((item) => item.id === level.id);
  const previousLevel = currentIndex > 0 ? levelSummaries[currentIndex - 1] : undefined;
  const missingCore = previousLevel
    ? getCoreChaptersOfLevel(previousLevel).filter(
        (item) => !completedChapters.includes(item.id),
      )
    : [];
  const chapterLabel = t(`theory.chapterTitle.${chapter.id}`, { defaultValue: chapter.title });
  const levelLabel = resolveTheoryLevelTitle(t, level);
  const previousLabel = previousLevel ? resolveTheoryLevelTitle(t, previousLevel) : undefined;
  return (
    <div className="h-full overflow-auto">
      <div className="mx-auto max-w-2xl space-y-4 py-6">
        <BackLink to="/theory" label={t('nav.backToTheoryMap')} className="mb-4" />
        <section className="panel space-y-3 p-5" aria-labelledby="theory-locked-title">
          <h2 id="theory-locked-title" className="font-display text-xl text-[var(--ivory)]">
            {t('theory.locked.title', { chapter: chapterLabel })}
          </h2>
          <p className="m-0 text-sm leading-relaxed text-[var(--ivory-muted)]">
            {t('theory.locked.desc', { level: levelLabel, previous: previousLabel ?? '' })}
          </p>
          {missingCore.length > 0 ? (
            <div className="space-y-2">
              <h2 className="m-0 text-xs font-semibold uppercase tracking-wider text-[var(--brass-text)]">
                {t('theory.locked.chaptersTitle', { previous: previousLabel ?? '' })}
              </h2>
              <div className="flex flex-wrap gap-2">
                {missingCore.map((item) => (
                  <Link
                    key={item.id}
                    to={`/theory/chapter/${item.id}`}
                    className={`inline-flex min-h-11 items-center rounded-md border border-[var(--brass)]/40 px-3 py-2 text-xs font-medium text-[var(--ivory)] transition-colors hover:border-[var(--brass)] ${FOCUS_RING}`}
                  >
                    {t(`theory.chapterTitle.${item.id}`, { defaultValue: item.title })}
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
