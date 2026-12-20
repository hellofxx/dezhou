import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { hubFrom } from '@/shared/utils/courseBack';
import { findLessonSummaryById } from '../../utils/academyMeta';
import type { HubNextAction } from '../../utils/hubNextAction';
import type { NextStepSecondary } from '../../utils/buildNextStepSecondary';

interface NextActionCardProps {
  action: HubNextAction;
  secondary?: NextStepSecondary;
}

export default function NextActionCard({ action, secondary }: NextActionCardProps) {
  const { t } = useTranslation();
  if (action.kind === 'blocked') return null;

  const reason = t(action.reasonKey, {
    count: action.dueCount ?? 0,
    stage: action.stageTitleKey ? t(action.stageTitleKey) : '',
    chapter: action.chapterId
      ? t(`theory.chapterTitle.${action.chapterId}`, { defaultValue: action.chapterId })
      : '',
    lesson: action.targetId
      ? t(`academy.lessonTitle.${action.targetId}`, {
          defaultValue: findLessonSummaryById(action.targetId)?.title ?? action.targetId,
        })
      : '',
  });
  // 返回来源随下一步所属阶段锚定（无 stageIndex 时只标记 hub 来源）
  const linkState = hubFrom(action.stageIndex);
  const ctaKey =
    action.kind === 'basics'
      ? 'academy.courseHub.next.ctaBasics'
      : action.kind === 'review'
        ? 'academy.courseHub.next.ctaReview'
      : action.kind === 'done'
        ? 'academy.courseHub.next.ctaDone'
        : 'academy.courseHub.next.cta';

  return (
    <section
      className="panel relative overflow-hidden"
      aria-labelledby="course-hub-next-title"
      data-hub-kind={action.kind}
      data-hub-target={action.targetId ?? ''}
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-[3px] bg-[linear-gradient(180deg,var(--brass-bright),var(--brass-deep))]"
      />
      <div className="flex flex-wrap items-center justify-between gap-4 pl-2">
        <div className="min-w-0">
          <h2 id="course-hub-next-title" className="panel-title mb-1">
            {t('academy.courseHub.next.title')}
          </h2>
          <p className="m-0 text-sm leading-relaxed text-[var(--ivory-dim)]">{reason}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {secondary ? (
            <Link
              to={secondary.to}
              state={linkState}
              data-hub-action="secondary"
              className="inline-flex min-h-11 items-center rounded-md border border-[var(--walnut-border)] px-3 text-xs font-semibold text-[var(--ivory-dim)] transition-colors hover:border-[var(--brass)]/40 hover:text-[var(--ivory)]"
            >
              {secondary.typeKey
                ? t(secondary.labelKey, { type: t(`academy.${secondary.typeKey}`) })
                : t(secondary.labelKey)}
            </Link>
          ) : null}
          <Button asChild className="min-h-11" data-hub-action="next">
            <Link to={action.route} state={linkState}>
              {t(ctaKey)}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
