import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, BookMarked } from 'lucide-react';
import { cn } from '@/shared/utils/cn';
import { theoryMapFrom } from '@/shared/utils/courseBack';
import { FOCUS_RING } from '@/shared/components/ui/focusRing';
import { AcademyStudyRail } from '@/shared/components/academy';
import type { TheoryLevelInfo } from '../types';
import { resolveChapterTitle, resolveTheoryLevelTitle } from '../utils/titleKeys';
import { getCoreChaptersOfLevel } from '../utils/theoryMeta';
import { COURSE_ICONS } from '@/shared/constants/icons';

interface TheoryChapterRailProps {
  level: TheoryLevelInfo;
  currentChapterId: string;
  completedChapters: string[];
  /** 来源感知返回目标（/lesson 或 /theory，由章节页解析后注入） */
  backTo: string;
  /** 来源感知返回文案（nav.* 已解析） */
  backLabel: string;
}

/**
 * 章节页学习导轨（xl 起显示）：本级章节列表 + 完成进度 + 返回目录。
 * 只接收展示数据，不读 store；章节切换走真实路由。
 * 底部「返回」目标与文案由父组件按进入来源注入，不在本组件硬编码 /theory。
 * 骨架由共享 `AcademyStudyRail` 承担，本层只注入路由、来源 state、标题、补充阅读徽章与尾部链接。
 */
export function TheoryChapterRail({
  level,
  currentChapterId,
  completedChapters,
  backTo,
  backLabel,
}: TheoryChapterRailProps) {
  const { t } = useTranslation();
  const LevelIcon = COURSE_ICONS[level.icon];
  // 导轨切换章节沿用当前来源 state，返回目标与文案保持不变（§17 R1）
  const location = useLocation();
  const current = level.chapters.find((chapter) => chapter.id === currentChapterId);
  // 进度只按核心章计算（与解锁 / Level 完成度同源），增补章不进入分母也不抬高完成率
  const coreChapters = getCoreChaptersOfLevel(level);
  const completedInLevel = coreChapters.filter((chapter) =>
    completedChapters.includes(chapter.id),
  ).length;
  const progress =
    coreChapters.length > 0 ? Math.round((completedInLevel / coreChapters.length) * 100) : 0;

  return (
    <AcademyStudyRail
      headerLeading={
        <>
          <LevelIcon size={16} aria-hidden="true" />
          <span className="font-numeric">T{level.level}</span>
        </>
      }
      headerTitle={resolveTheoryLevelTitle(t, level)}
      counterText={t('theory.chapterView.chapterOf', {
        current: current?.order ?? 0,
        total: level.chapters.length,
      })}
      rightText={`${progress}%`}
      progressValue={progress}
      progressLabel={t('theory.chapterView.railTitle')}
      sectionLabel={t('theory.chapterView.railTitle')}
      navAriaLabel={t('theory.chapterView.railTitle')}
      items={level.chapters.map((chapter) => ({
        id: chapter.id,
        to: `/theory/chapter/${chapter.id}`,
        linkState: location.state,
        orderLabel: String(chapter.order).padStart(2, '0'),
        title: resolveChapterTitle(t, chapter),
        done: completedChapters.includes(chapter.id),
        isCurrent: chapter.id === currentChapterId,
        badge:
          chapter.supplemental === true ? (
            <span className="shrink-0 rounded-full border border-[var(--brass-deep)]/50 px-1.5 py-0.5 text-[11px] font-semibold text-[var(--brass-text)]">
              {t('theory.ladder.chapterStates.optional')}
            </span>
          ) : undefined,
      }))}
    >
      {/* 词汇表桥（Fix 4）：阅读中遇到生词的第二入口 */}
      <Link
        to="/theory/glossary"
        state={theoryMapFrom()}
        className={cn(
          'mt-3 flex min-h-11 items-center gap-1.5 border-t border-[var(--walnut-border)]/60 px-2 pt-2 text-xs text-[var(--ivory-muted)] transition-colors hover:text-[var(--ivory)]',
          FOCUS_RING,
        )}
      >
        <BookMarked size={14} aria-hidden="true" />
        {t('theory.chapterView.glossaryEntry')}
      </Link>
      <Link
        to={backTo}
        className={cn(
          'mt-1 flex min-h-11 items-center gap-1.5 px-2 text-xs text-[var(--ivory-muted)] transition-colors hover:text-[var(--ivory)]',
          FOCUS_RING,
        )}
      >
        <ArrowLeft size={14} aria-hidden="true" />
        {backLabel}
      </Link>
    </AcademyStudyRail>
  );
}
