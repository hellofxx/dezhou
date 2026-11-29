import { useTranslation } from 'react-i18next';
import type { PracticeQuestion } from '../types';

interface ReviewScenarioCardProps {
  review: NonNullable<PracticeQuestion['review']>;
}

/** SRS 复习原文场景卡：只展示已解析的问题与场景，不暴露牌桌占位字段。 */
export function ReviewScenarioCard({ review }: ReviewScenarioCardProps) {
  const { t } = useTranslation();

  return (
    <div className="flex w-full max-w-2xl flex-col items-center gap-3 text-center">
      <span className="text-xs font-semibold uppercase tracking-wide text-[var(--brass-text)]">
        {t('academy.drill.reviewLabel')}
      </span>
      <h3 className="font-display text-xl leading-relaxed text-[var(--ivory)]">
        {review.front}
      </h3>
      {review.scenario ? (
        <p className="text-sm leading-relaxed text-[var(--ivory-dim)]">
          {review.scenario}
        </p>
      ) : null}
    </div>
  );
}
