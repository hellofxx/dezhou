import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Lock } from 'lucide-react';
import type { PokerVariant } from '@/shared/types/elo';
import { BackLink } from '@/shared/components/layout/BackLink';
import { FOCUS_RING } from '@/shared/components/ui/focusRing';
import {
  resolveCourseBack,
  stateForBackTarget,
  theoryMapFrom,
  type CourseBackTarget,
} from '@/shared/utils/courseBack';
import {
  getCoreChaptersOfLevel,
  getLevelSummariesByVariant,
  isLevelUnlockedByCompleted,
} from '../utils/theoryMeta';
import { resolveTheoryLevelTitle } from '../utils/titleKeys';

interface TheoryLockedViewProps {
  chapter: { id: string; title: string };
  level: { id: string; title: string; description: string; unlockRequirement: string };
  variant: PokerVariant;
  completedChapters: readonly string[];
  /** 定位测评免修 Level（与理论门禁同源；缺省 []） */
  creditLevels?: readonly string[];
  /** persist v5 存量宽限 Level（缺省 []） */
  legacyUnlockedLevels?: readonly string[];
  /** 返回目标（由调用方经 resolveCourseBack 解析）；缺省读 location.state 再解析 */
  back?: CourseBackTarget;
}

const EMPTY_LEVELS: readonly string[] = [];

/** 理论锁定章直达视图：展示所属 Level、所需前置与缺失核心章入口（PRD §5.25.2）。 */
export default function TheoryLockedView({
  chapter,
  level,
  variant,
  completedChapters,
  creditLevels = EMPTY_LEVELS,
  legacyUnlockedLevels = EMPTY_LEVELS,
  back,
}: TheoryLockedViewProps) {
  const { t } = useTranslation();
  const location = useLocation();
  const backTarget = back ?? resolveCourseBack(location.state);
  // 章内链接沿用进入来源；深链无来源时补理论地图，仍保留可解析的返回闭环
  const linkState = location.state ?? theoryMapFrom();
  const levelSummaries = getLevelSummariesByVariant(variant);
  const currentIndex = levelSummaries.findIndex((item) => item.id === level.id);
  const previousLevel = currentIndex > 0 ? levelSummaries[currentIndex - 1] : undefined;
  const missingCore = previousLevel
    ? getCoreChaptersOfLevel(previousLevel).filter(
        (item) => !completedChapters.includes(item.id),
      )
    : [];
  // 缺失核心章所在的前置 Level 自身是否已解锁：未解锁时只给说明，不给可点链接
  const previousUnlocked = previousLevel
    ? isLevelUnlockedByCompleted(
        previousLevel.id,
        completedChapters,
        creditLevels,
        legacyUnlockedLevels,
      )
    : false;
  const chapterLabel = t(`theory.chapterTitle.${chapter.id}`, { defaultValue: chapter.title });
  const levelLabel = resolveTheoryLevelTitle(t, level);
  const previousLabel = previousLevel ? resolveTheoryLevelTitle(t, previousLevel) : undefined;
  return (
    <div className="h-full overflow-auto">
      <div className="mx-auto max-w-2xl space-y-4 py-6">
        <BackLink to={backTarget.to} state={stateForBackTarget(backTarget)} label={t(backTarget.labelKey)} className="mb-4" />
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
                {missingCore.map((item) => {
                  const title = t(`theory.chapterTitle.${item.id}`, { defaultValue: item.title });
                  return previousUnlocked ? (
                    <Link
                      key={item.id}
                      to={`/theory/chapter/${item.id}`}
                      state={linkState}
                      className={`inline-flex min-h-11 items-center rounded-md border border-[var(--brass)]/40 px-3 py-2 text-xs font-medium text-[var(--ivory)] transition-colors hover:border-[var(--brass)] ${FOCUS_RING}`}
                    >
                      {title}
                    </Link>
                  ) : (
                    <span
                      key={item.id}
                      role="note"
                      aria-disabled="true"
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-dashed border-[var(--walnut-border)] px-3 py-2 text-xs text-[var(--ivory-muted)]"
                    >
                      <Lock size={12} aria-hidden="true" />
                      <span>
                        {title} · {t('theory.supplemental.lockedHint')}
                      </span>
                    </span>
                  );
                })}
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
