import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AcademyMasteryCard } from '@/shared/components/academy';
import type { MasterySummary } from '@/shared/types/academy';

export interface MasteryBlock {
  summary: MasterySummary;
  weakestId?: string;
  weakestTitle?: string;
  /** 最弱项成绩明细（首次 / 最近 / 最佳；仅展示，不改判定） */
  weakestScores?: { first?: number; latest?: number; best?: number };
}

interface CourseMasteryDualCardProps {
  strategy: MasteryBlock;
  theory?: MasteryBlock;
}

/** 课程枢纽双维掌握：概念掌握 × 实战掌握（首次成绩口径，只展示不门禁）。 */
export default function CourseMasteryDualCard({ strategy, theory }: CourseMasteryDualCardProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const labels = {
    mastered: t('academy.mastery.mastered'),
    passing: t('academy.mastery.passing'),
    needsReview: t('academy.mastery.needsReview'),
    untested: t('academy.mastery.untested'),
    total: t('academy.mastery.total'),
  };
  /** 理论卡只计核心章，沿用「总课时」会与分母口径冲突。 */
  const theoryLabels = { ...labels, total: t('academy.mastery.totalCoreChapters') };
  /** 可见 CTA 文案必须带课名/章名（课名不只放 aria-label）；弱项链接仅为次级巩固入口。 */
  const weakestCta = (key: string, label: string): string => `${t(key)} · ${label}`;
  const scoreDetail = (scores?: { first?: number; latest?: number; best?: number }): string | undefined => {
    if (!scores || typeof scores.first !== 'number') return undefined;
    return t('academy.mastery.scoreDetail', {
      first: scores.first,
      latest: scores.latest ?? '—',
      best: scores.best ?? '—',
    });
  };

  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <AcademyMasteryCard
        title={t('academy.courseHub.mastery.practiceTitle')}
        subtitle={t('academy.courseHub.mastery.subtitle')}
        summary={strategy.summary}
        labels={labels}
        weakest={
          strategy.weakestId
            ? {
                label: strategy.weakestTitle ?? strategy.weakestId,
                route: `/lesson/${strategy.weakestId}`,
                ctaLabel: weakestCta('academy.mastery.weakestCta', strategy.weakestTitle ?? strategy.weakestId),
                detail: scoreDetail(strategy.weakestScores),
                onNavigate: navigate,
              }
            : undefined
        }
      />
      {theory ? (
        <AcademyMasteryCard
          title={t('academy.courseHub.mastery.theoryTitle')}
          subtitle={t('academy.courseHub.mastery.subtitle')}
          summary={theory.summary}
          labels={theoryLabels}
          weakest={
            theory.weakestId
              ? {
                  label: theory.weakestTitle ?? theory.weakestId,
                  route: `/theory/chapter/${theory.weakestId}`,
                  ctaLabel: weakestCta('academy.mastery.weakestCtaChapter', theory.weakestTitle ?? theory.weakestId),
                  detail: scoreDetail(theory.weakestScores),
                  onNavigate: navigate,
                }
              : undefined
          }
        />
      ) : null}
    </div>
  );
}
