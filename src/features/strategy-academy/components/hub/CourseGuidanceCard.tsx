import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass, CircleCheck } from 'lucide-react';
import { useId } from 'react';
import { Button } from '@/shared/components/ui/button';
import { hubFrom } from '@/shared/utils/courseBack';
import { findLessonSummaryById } from '../../utils/academyMeta';
import type { CourseGuidance, CourseGuidanceReason } from '../../utils/courseGuidance';

interface CourseGuidanceCardProps {
  guidance: CourseGuidance;
  onOpenMap: () => void;
  /** 推荐下一实战但没有可用的规范关系（或理论快照未就绪）时如实提示，不改成第二个学习动作。 */
  relationNotice?: 'unavailable' | 'unlinked';
}

function completionKeyOf(kind: CourseGuidance['completionKind']): string | undefined {
  if (kind === 'basics') return 'academy.courseHub.guidance.completion.basics';
  if (kind === 'review') return 'academy.courseHub.guidance.completion.review';
  if (kind === 'chapter') return 'academy.courseHub.guidance.completion.chapter';
  if (kind === 'lesson') return 'academy.courseHub.guidance.completion.lesson';
  return undefined;
}

/**
 * 课程首页唯一学习任务卡。只渲染一个指向 guidance.route 的主 CTA；
 * 目标、依据与完成标准都来自同一个 CourseGuidance，不另算推荐。
 */
export default function CourseGuidanceCard({ guidance, onOpenMap, relationNotice }: CourseGuidanceCardProps) {
  const { t } = useTranslation();
  const titleId = useId();
  const reason = guidance.reason;
  const hasAction = guidance.kind !== 'blocked' && guidance.kind !== 'done';
  // 任务卡来自默认首页（非地图）：不带 stageIndex，返回时回 /lesson 任务视图而非完整地图。
  const linkState = hubFrom();
  const asideStep = guidance.kind === 'basics'
    ? 'basics'
    : guidance.kind === 'concept' || (guidance.kind === 'review' && reason.kind === 'reviewTheory')
      ? 'concept'
      : guidance.kind === 'practice' || guidance.kind === 'review'
        ? 'practice'
        : undefined;
  const asideItems = [
    { key: 'basics', label: t('academy.courseHub.guidance.target.basics') },
    { key: 'concept', label: t('academy.courseHub.lanes.theory') },
    { key: 'practice', label: t('academy.courseHub.lanes.practice') },
  ] as const;
  return (
    <section
      className="panel relative w-full max-w-3xl overflow-hidden"
      aria-labelledby={titleId}
      data-hub-guidance={guidance.kind}
      data-hub-target={guidance.targetId ?? guidance.id}
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-[3px] bg-[linear-gradient(180deg,var(--brass-bright),var(--brass-deep))]"
      />
      <div className="min-w-0 pl-2 xl:grid xl:grid-cols-[minmax(0,1fr)_180px] xl:gap-6">
        <div className="min-w-0">
        <p className="m-0 font-numeric text-3xs uppercase tracking-[0.2em] text-[var(--brass-text)]">
          {t('academy.courseHub.guidance.eyebrow')}
        </p>
        <h2 id={titleId} className="panel-title mb-1 mt-1">
          {t('academy.courseHub.guidance.title')}
        </h2>
        {hasAction ? (
          <>
            <p className="m-0 text-lg font-medium leading-snug text-[var(--ivory)]">
              {t(`academy.courseHub.guidance.target.${guidance.kind}`, {
                chapter: guidance.chapterId
                  ? t(`theory.chapterTitle.${guidance.chapterId}`, { defaultValue: guidance.chapterId })
                  : '',
                lesson: guidance.targetId
                  ? t(`academy.lessonTitle.${guidance.targetId}`, {
                      defaultValue: findLessonSummaryById(guidance.targetId)?.title ?? guidance.targetId,
                    })
                  : '',
              })}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ivory-dim)]">
              {reasonText(t, reason, guidance)}
            </p>
            {relationNotice ? (
              <p className="mt-1 text-xs text-[var(--ivory-muted)]" data-hub-relation-notice>
                {t(relationNotice === 'unavailable' ? 'academy.relation.unavailable' : 'academy.relation.unlinked')}
              </p>
            ) : null}
            {completionKeyOf(guidance.completionKind) ? (
              <p className="mt-2 text-xs text-[var(--ivory-muted)]">
                <span className="text-[var(--ivory-dim)]">{t('academy.courseHub.guidance.completion.label')}</span>
                {' '}
                {t(completionKeyOf(guidance.completionKind)!)}
              </p>
            ) : null}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button asChild className="min-h-11">
                <Link to={guidance.route} state={linkState} data-hub-action="next">
                  {t(`academy.courseHub.guidance.cta.${guidance.kind}`, {
                    defaultValue: t('academy.courseHub.guidance.cta.default'),
                  })}
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </>
        ) : (
          <div className="mt-2 flex items-start gap-3">
            <CircleCheck size={20} className="mt-0.5 shrink-0 text-[var(--brass-text)]" aria-hidden="true" />
            <div className="min-w-0">
              <p className="m-0 text-sm leading-relaxed text-[var(--ivory-dim)]">
                {t(`academy.courseHub.guidance.terminal.${guidance.kind}`)}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Button asChild variant="secondary" className="min-h-11">
                  <Link to={guidance.route} data-hub-action="all-courses">
                    {t(guidance.kind === 'blocked' ? 'academy.courseHub.map.academy' : 'academy.courseHub.guidance.openAllCourses')}
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        )}
        <div className="mt-4">
          <Button
            variant="bare"
            onClick={onOpenMap}
            className="inline-flex min-h-11 items-center gap-2 rounded-sm px-1 text-sm font-semibold text-[var(--ivory-dim)] transition-colors hover:text-[var(--brass-bright)]"
            data-hub-action="open-map"
          >
            <Compass size={16} aria-hidden="true" />
            {t('academy.courseHub.guidance.openMap')}
          </Button>
        </div>
        </div>
        <aside
          aria-label={t('academy.courseHub.guidance.asideTitle')}
          className="hidden xl:flex xl:flex-col xl:gap-2 xl:border-l xl:border-[var(--walnut-border)] xl:pl-5"
        >
          <p className="m-0 font-numeric text-3xs uppercase tracking-[0.2em] text-[var(--ivory-muted)]">
            {t('academy.courseHub.guidance.asideTitle')}
          </p>
          <ul className="m-0 list-none space-y-1 p-0">
            {asideItems.map((item) => (
              <li
                key={item.key}
                className={`rounded-sm px-2 py-1.5 text-xs ${
                  asideStep === item.key
                    ? 'border border-[var(--brass)]/40 bg-[var(--brass-bright)]/10 text-[var(--brass-bright)]'
                    : 'text-[var(--ivory-muted)]'
                }`}
              >
                {item.label}
              </li>
            ))}
          </ul>
          <p className="m-0 mt-1 text-[11px] leading-relaxed text-[var(--ivory-muted)]">
            {t('academy.courseHub.guidance.asideHint')}
          </p>
        </aside>
      </div>
    </section>
  );
}

type Translate = (key: string, options?: Record<string, unknown>) => string;

/** 推荐理由只消费 guidance.reason；数字与阈值来自同一对象。 */
function reasonText(t: Translate, reason: CourseGuidanceReason, guidance: CourseGuidance): string {
  const chapterId = guidance.chapterId;
  const chapter = chapterId
    ? t(`theory.chapterTitle.${chapterId}`, { defaultValue: chapterId })
    : '';
  const lessonId = guidance.targetId;
  const lesson = lessonId
    ? t(`academy.lessonTitle.${lessonId}`, { defaultValue: findLessonSummaryById(lessonId)?.title ?? lessonId })
    : '';
  switch (reason.kind) {
    case 'basics': return t('academy.courseHub.guidance.reason.basics');
    case 'reviewTheory': return t('academy.courseHub.guidance.reason.reviewTheory', { count: reason.count ?? 0 });
    case 'reviewGeneric': return t('academy.courseHub.guidance.reason.reviewGeneric', { count: reason.count ?? 0 });
    case 'weakConcept':
      return typeof reason.score === 'number' && Number.isFinite(reason.score)
        ? t('academy.courseHub.guidance.reason.weakConcept', { chapter, score: reason.score, threshold: reason.threshold })
        : t('academy.courseHub.guidance.reason.weakConceptNoScore', { chapter });
    case 'weakLesson':
      return typeof reason.score === 'number' && Number.isFinite(reason.score)
        ? t('academy.courseHub.guidance.reason.weakLesson', { lesson, score: reason.score, threshold: reason.threshold })
        : t('academy.courseHub.guidance.reason.weakLessonNoScore', { lesson });
    case 'nextLesson': return t('academy.courseHub.guidance.reason.nextLesson');
    case 'nextConcept': return t('academy.courseHub.guidance.reason.nextConcept');
    case 'preparePractice':
      return t('academy.courseHub.guidance.reason.preparePractice', {
        chapter: t(`theory.chapterTitle.${reason.chapterId}`, { defaultValue: reason.chapterId }),
        lesson: t(`academy.lessonTitle.${reason.lessonId}`, {
          defaultValue: findLessonSummaryById(reason.lessonId)?.title ?? reason.lessonId,
        }),
      });
    case 'allDone': return t('academy.courseHub.guidance.reason.allDone');
    case 'blocked': return t('academy.courseHub.guidance.reason.blocked');
  }
}
