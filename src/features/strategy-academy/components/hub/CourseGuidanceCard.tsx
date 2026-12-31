import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass, CircleCheck } from 'lucide-react';
import { useId } from 'react';
import { Button } from '@/shared/components/ui/button';
import { hubFrom } from '@/shared/utils/courseBack';
import { ACADEMY_MASTERY_THRESHOLDS } from '@/shared/utils/academyMasteryScale';
import { findLessonSummaryById } from '../../utils/academyMeta';
import type { CourseGuidance, CourseGuidanceReason } from '../../utils/courseGuidance';

interface CourseGuidanceCardProps {
  guidance: CourseGuidance;
  onOpenMap: () => void;
  /** 推荐下一实战但没有可用的规范关系（或理论快照未就绪）时如实提示，不改成第二个学习动作。 */
  relationNotice?: 'unavailable' | 'unlinked';
}

type Translate = (key: string, options?: Record<string, unknown>) => string;

function completionKeyOf(kind: CourseGuidance['completionKind']): string | undefined {
  if (kind === 'basics') return 'academy.courseHub.guidance.completion.basics';
  if (kind === 'review') return 'academy.courseHub.guidance.completion.review';
  if (kind === 'chapter') return 'academy.courseHub.guidance.completion.chapter';
  if (kind === 'lesson') return 'academy.courseHub.guidance.completion.lesson';
  return undefined;
}

function lessonTitle(t: Translate, lessonId: string): string {
  return t(`academy.lessonTitle.${lessonId}`, {
    defaultValue: findLessonSummaryById(lessonId)?.title ?? lessonId,
  });
}

function chapterTitle(t: Translate, chapterId: string): string {
  return t(`theory.chapterTitle.${chapterId}`, { defaultValue: chapterId });
}

/** h2 直接说明“做什么 + 目标名”，不再另起一行 text-lg 重复目标。 */
function headingText(t: Translate, guidance: CourseGuidance): string {
  const chapter = guidance.chapterId ? chapterTitle(t, guidance.chapterId) : '';
  const lesson = guidance.targetId ? lessonTitle(t, guidance.targetId) : '';
  const fallbacks: Record<CourseGuidance['kind'], string> = {
    basics: '基础入门',
    review: '复习今日到期题',
    concept: `先读这一章：${chapter}`,
    practice: `课时：${lesson}`,
    done: '路线学习任务已完成',
    blocked: '暂无可推荐任务',
  };
  return t(`academy.courseHub.guidance.heading.${guidance.kind}`, {
    chapter,
    lesson,
    defaultValue: fallbacks[guidance.kind],
  });
}

/** 完成标准按 completionKind + 目标名动态生成（章节/课时带目标名）；基础与复习复用既有通用文案。 */
function completionText(t: Translate, guidance: CourseGuidance): string | undefined {
  const baseKey = completionKeyOf(guidance.completionKind);
  if (!baseKey) return undefined;
  if (guidance.completionKind === 'chapter' && guidance.chapterId) {
    const chapter = chapterTitle(t, guidance.chapterId);
    return t('academy.courseHub.guidance.completion.chapterNamed', {
      chapter,
      defaultValue: `读完《${chapter}》并完成章末小测。`,
    });
  }
  if (guidance.completionKind === 'lesson' && guidance.targetId) {
    const lesson = lessonTitle(t, guidance.targetId);
    return t('academy.courseHub.guidance.completion.lessonNamed', {
      lesson,
      defaultValue: `读完《${lesson}》并完成课后小测。`,
    });
  }
  return t(baseKey);
}

/**
 * 课程首页唯一学习任务卡。只渲染一个指向 guidance.route 的主 CTA；
 * 目标、依据与完成标准都来自同一个 CourseGuidance，不另算推荐。
 * 完整地图入口是共享 Button（主行动态 quiet / 终态 secondary），不再用 bare 文字。
 */
export default function CourseGuidanceCard({ guidance, onOpenMap, relationNotice }: CourseGuidanceCardProps) {
  const { t } = useTranslation();
  const titleId = useId();
  const reason = guidance.reason;
  const hasAction = guidance.kind !== 'blocked' && guidance.kind !== 'done';
  // 任务卡来自默认首页（非地图）：不带 stageIndex，返回时回 /lesson 任务视图而非完整地图。
  const linkState = hubFrom();
  // 只有基础入门 / 概念 / 实战三类任务展示「所处环节」；到期复习、终态不强行归类。
  const hasAside = guidance.kind === 'basics' || guidance.kind === 'concept' || guidance.kind === 'practice';
  const asideStep = hasAside ? guidance.kind : undefined;
  const asideItems = [
    { key: 'basics', label: t('academy.courseHub.guidance.heading.basics') },
    { key: 'concept', label: t('academy.courseHub.lanes.theory') },
    { key: 'practice', label: t('academy.courseHub.lanes.practice') },
  ] as const;
  const heading = headingText(t, guidance);
  const completion = hasAction ? completionText(t, guidance) : undefined;
  const showMasteryGoal = hasAction && (guidance.completionKind === 'chapter' || guidance.completionKind === 'lesson');
  const mapButton = (
    <Button
      variant={hasAction ? 'quiet' : 'secondary'}
      onClick={onOpenMap}
      className="min-h-11"
      data-hub-action="open-map"
    >
      <Compass size={16} aria-hidden="true" />
      {t('academy.courseHub.guidance.openMap')}
    </Button>
  );
  return (
    <section
      className="panel relative w-full overflow-hidden px-5 py-6 md:px-7 md:py-7"
      aria-labelledby={titleId}
      data-hub-guidance={guidance.kind}
      data-hub-target={guidance.targetId ?? guidance.id}
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-[3px] bg-[linear-gradient(180deg,var(--brass-bright),var(--brass-deep))]"
      />
      <div className={hasAside ? 'min-w-0 pl-3 xl:grid xl:grid-cols-[minmax(0,1fr)_220px] xl:gap-8' : 'min-w-0 pl-3'}>
        <div className="min-w-0">
          <p className="m-0 font-numeric text-3xs uppercase tracking-[0.2em] text-[var(--brass-text)]">
            {t('academy.courseHub.guidance.eyebrow')}
          </p>
          <h2 id={titleId} className="mb-0 mt-2 font-display text-[22px] leading-tight tracking-wide text-[var(--ivory)] md:text-[26px]">
            {heading}
          </h2>
          {hasAction ? (
            <>
              <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-[var(--ivory-dim)]">
                {reasonText(t, reason)}
              </p>
              {relationNotice ? (
                <p className="mt-2 text-xs text-[var(--ivory-muted)]" data-hub-relation-notice>
                  {t(relationNotice === 'unavailable' ? 'academy.relation.unavailable' : 'academy.relation.unlinked')}
                </p>
              ) : null}
              {completion ? (
                <p className="mt-3 flex flex-wrap items-baseline gap-x-2 text-xs leading-relaxed text-[var(--ivory-muted)]">
                  <span className="text-[11px] tracking-[0.08em] text-[var(--brass-text)]">
                    {t('academy.courseHub.guidance.completion.label')}
                  </span>
                  {completion}
                </p>
              ) : null}
              {showMasteryGoal ? (
                <p className="mt-1 flex flex-wrap items-baseline gap-x-2 text-xs leading-relaxed text-[var(--ivory-muted)]" data-hub-mastery-goal>
                  <span className="text-[11px] tracking-[0.08em] text-[var(--brass-text)]">
                    {t('academy.courseHub.guidance.masteryGoal.label')}
                  </span>
                  {t('academy.courseHub.guidance.masteryGoal.text', {
                    mastered: ACADEMY_MASTERY_THRESHOLDS.mastered,
                    passing: ACADEMY_MASTERY_THRESHOLDS.passing,
                    defaultValue: `≥${ACADEMY_MASTERY_THRESHOLDS.mastered} 分算已掌握，${ACADEMY_MASTERY_THRESHOLDS.passing} 分及以上为通过，低于 ${ACADEMY_MASTERY_THRESHOLDS.passing} 分待复习。`,
                  })}
                </p>
              ) : null}
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Button asChild className="min-h-11 px-5">
                  <Link to={guidance.route} state={linkState} data-hub-action="next">
                    {t(`academy.courseHub.guidance.cta.${guidance.kind}`, {
                      defaultValue: t('academy.courseHub.guidance.cta.default'),
                    })}
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </Button>
                {mapButton}
              </div>
            </>
          ) : (
            <>
              <div className="mt-3 flex items-start gap-3">
                <CircleCheck size={20} className="mt-0.5 shrink-0 text-[var(--brass-text)]" aria-hidden="true" />
                <p className="m-0 min-w-0 max-w-2xl text-[15px] leading-relaxed text-[var(--ivory-dim)]">
                  {t(`academy.courseHub.guidance.terminal.${guidance.kind}`)}
                </p>
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Button asChild className="min-h-11 px-5">
                  <Link to={guidance.route} data-hub-action="all-courses">
                    {t(guidance.kind === 'blocked' ? 'academy.courseHub.map.academy' : 'academy.courseHub.guidance.openAllCourses')}
                  </Link>
                </Button>
                {mapButton}
              </div>
            </>
          )}
        </div>
        {hasAside ? (
          <aside
            aria-label={t('academy.courseHub.guidance.asideTitle')}
            className="hidden xl:flex xl:flex-col xl:justify-center xl:gap-3 xl:border-l xl:border-[var(--walnut-border)] xl:pl-7"
          >
            <p className="m-0 font-numeric text-3xs uppercase tracking-[0.2em] text-[var(--ivory-muted)]">
              {t('academy.courseHub.guidance.asideTitle')}
            </p>
            <ul className="m-0 list-none space-y-1.5 p-0">
              {asideItems.map((item) => (
                <li
                  key={item.key}
                  className={`flex items-center gap-2 rounded-md border px-3 py-2 text-xs ${
                    asideStep === item.key
                      ? 'border-[var(--brass)]/40 bg-[var(--brass-bright)]/10 font-medium text-[var(--brass-bright)]'
                      : 'border-transparent text-[var(--ivory-muted)]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`size-1.5 shrink-0 rounded-full ${asideStep === item.key ? 'bg-[var(--brass-bright)]' : 'bg-[var(--walnut-border)]'}`}
                  />
                  {item.label}
                </li>
              ))}
            </ul>
            <p className="m-0 mt-1 text-[11px] leading-relaxed text-[var(--ivory-muted)]">
              {t('academy.courseHub.guidance.asideHint')}
            </p>
          </aside>
        ) : null}
      </div>
    </section>
  );
}

/** 推荐理由只消费 guidance.reason；数字与阈值来自同一对象。 */
function reasonText(t: Translate, reason: CourseGuidanceReason): string {
  switch (reason.kind) {
    case 'basics': return t('academy.courseHub.guidance.reason.basics');
    case 'review':
      return t('academy.courseHub.guidance.reason.review', {
        theoryCount: reason.theoryCount,
        genericCount: reason.genericCount,
        defaultValue: `今天有 ${reason.theoryCount} 道理论复习、${reason.genericCount} 道通用复习到期。先复习这些内容，巩固快要遗忘的知识，再继续新内容。`,
      });
    case 'nextLesson': return t('academy.courseHub.guidance.reason.nextLesson');
    case 'nextConcept': return t('academy.courseHub.guidance.reason.nextConcept');
    case 'preparePractice':
      return t('academy.courseHub.guidance.reason.preparePractice', {
        chapter: chapterTitle(t, reason.chapterId),
        lesson: lessonTitle(t, reason.lessonId),
      });
    case 'allDone': return t('academy.courseHub.guidance.reason.allDone');
    case 'blocked': return t('academy.courseHub.guidance.reason.blocked');
  }
}
