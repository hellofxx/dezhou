import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { RotateCcw } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { readReviewResume, type ReviewResumeSnapshot } from '@/shared/utils/reviewResume';
export { readReviewResume };

/** 来源页顶部续轮提示：只在与 source 页同一条 history state 上显示，不落盘。 */
export default function ReviewResumeBanner({ snapshot }: { snapshot: ReviewResumeSnapshot }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const answered = snapshot.answers.length;
  const total = snapshot.items.length;
  return (
    <aside
      aria-label={t('common.reviewResume.title')}
      className="mx-auto mb-4 flex w-full max-w-[1400px] flex-col gap-3 rounded-lg border border-[var(--brass)]/30 bg-[var(--brass)]/10 p-3 sm:flex-row sm:items-center"
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <RotateCcw size={16} className="mt-0.5 shrink-0 text-[var(--brass-bright)]" aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-sm font-medium text-[var(--ivory)]">{t('common.reviewResume.title')}</p>
          <p className="text-xs leading-relaxed text-[var(--ivory-muted)]">
            {t('common.reviewResume.description', { answered, total })}
          </p>
        </div>
      </div>
      <Button
        className="min-h-11 w-full shrink-0 sm:w-auto"
        onClick={() => navigate('/', { replace: true, state: { reviewResume: snapshot } })}
      >
        {t('common.reviewResume.action')}
      </Button>
    </aside>
  );
}
