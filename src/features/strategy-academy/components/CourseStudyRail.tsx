import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BookMarked, Clock, CircleQuestionMark } from 'lucide-react';
import { cn } from '@/shared/utils/cn';
import { theoryMapFrom } from '@/shared/utils/courseBack';
import { FOCUS_RING } from '@/shared/components/ui/focusRing';
import { AcademyStudyRail } from '@/shared/components/academy';
import type { Lesson, LevelSummary } from '../types';
import { resolveLessonTitle, resolveLevelTitle } from '../utils/titleKeys';
import { COURSE_ICONS } from '@/shared/constants/icons';

interface CourseStudyRailProps {
  lesson: Lesson;
  levelEntry: LevelSummary;
  completedLessons: string[];
  /** 当前可进入的课时集合（缺省视为全部可点）；不在集合内的课时渲染锁定非链接说明 */
  accessibleLessonIds?: ReadonlySet<string>;
}

/**
 * 课时页学习导轨（xl 起显示）：本 Level 课程列表 + 完成进度 + 课时元信息。
 * 只接收展示数据，不读 store；课时切换走真实路由。
 * 骨架由共享 `AcademyStudyRail` 承担，本层只注入路由、来源 state、标题与尾部元信息。
 */
export function CourseStudyRail({
  lesson,
  levelEntry,
  completedLessons,
  accessibleLessonIds,
}: CourseStudyRailProps) {
  const { t } = useTranslation();
  const LevelIcon = COURSE_ICONS[levelEntry.icon];
  // 导轨切换课时沿用当前来源 state，返回目标与文案保持不变（§17 R1）
  const location = useLocation();
  const currentIndex = levelEntry.lessons.findIndex((item) => item.id === lesson.id);
  const completedInLevel = levelEntry.lessons.filter((item) =>
    completedLessons.includes(item.id),
  ).length;
  const progress =
    levelEntry.lessons.length > 0
      ? Math.round((completedInLevel / levelEntry.lessons.length) * 100)
      : 0;

  return (
    <AcademyStudyRail
      headerLeading={
        <>
          <LevelIcon size={16} aria-hidden="true" />
          <span className="font-numeric">L{levelEntry.level}</span>
        </>
      }
      headerTitle={resolveLevelTitle(t, levelEntry)}
      counterText={t('academy.courseView.lessonOf', {
        current: currentIndex >= 0 ? currentIndex + 1 : 0,
        total: levelEntry.lessons.length,
      })}
      rightText={`${completedInLevel}/${levelEntry.lessons.length}`}
      progressValue={progress}
      progressLabel={t('academy.courseView.railTitle')}
      sectionLabel={t('academy.courseView.railTitle')}
      navAriaLabel={t('academy.courseView.railTitle')}
      items={levelEntry.lessons.map((item) => {
        const locked = accessibleLessonIds !== undefined && !accessibleLessonIds.has(item.id);
        return {
          id: item.id,
          to: `/lesson/${item.id}`,
          linkState: location.state,
          orderLabel: String(item.order).padStart(2, '0'),
          title: resolveLessonTitle(t, item),
          done: completedLessons.includes(item.id),
          isCurrent: item.id === lesson.id,
          locked,
          lockedLabel: locked ? t('academy.courseHub.lanes.lockedPractice') : undefined,
        };
      })}
    >
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[var(--walnut-border)]/60 pt-2 text-[11px] text-[var(--ivory-muted)]">
        <span className="inline-flex items-center gap-1 font-numeric">
          <Clock size={12} aria-hidden="true" />
          {lesson.duration}
        </span>
        <span className="inline-flex items-center gap-1">
          <CircleQuestionMark size={12} aria-hidden="true" />
          {t('academy.courseView.quizCount', { count: lesson.quiz.length })}
        </span>
      </div>

      {/* 词汇表桥：跨院路由先例 AcademyHome 工具区（/theory/glossary） */}
      <Link
        to="/theory/glossary"
        state={theoryMapFrom()}
        className={cn(
          'mt-3 flex min-h-11 items-center gap-2 rounded-md px-2 py-2 text-xs transition-colors',
          'text-[var(--ivory-dim)] hover:bg-[var(--walnut-light)]/40 hover:text-[var(--ivory)]',
          FOCUS_RING,
        )}
      >
        <BookMarked size={14} className="shrink-0 text-[var(--brass-text)]" aria-hidden="true" />
        {t('academy.courseView.glossaryEntry')}
      </Link>
    </AcademyStudyRail>
  );
}
