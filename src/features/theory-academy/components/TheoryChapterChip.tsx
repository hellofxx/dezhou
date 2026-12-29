import { useTranslation } from 'react-i18next';
import { Award, Bookmark, BookmarkCheck, BookOpen, CircleCheck, Clock, CirclePlay } from 'lucide-react';
import { cn } from '@/shared/utils/cn';
import { FOCUS_RING } from '@/shared/components/ui/focusRing';
import { getCourseNodeStatus } from '@/shared/utils/courseNodeStatus';
import type { TheoryChapterSummary } from '../types';
import { resolveChapterTitle } from '../utils/titleKeys';
import { Button } from '@/shared/components/ui/button';

interface TheoryChapterChipProps {
  chapter: TheoryChapterSummary;
  completed: boolean;
  isNext: boolean;
  /** 首次正式成绩（首考分）；历史最佳分不得传入，徽章只展示首考口径 */
  firstScore: number | undefined;
  /** 章节是否可访问（由共享访问判定；缺省 true，不可访问才落 locked） */
  accessible?: boolean;
  /** 是否定位测评免修（只放宽门禁，不改完成证据；缺省 false） */
  exempt?: boolean;
  /** 是否已收藏（缺省 false） */
  bookmarked?: boolean;
  onOpen: () => void;
  /** 收藏切换；缺省时不渲染收藏按钮（纯展示场景） */
  onToggleBookmark?: () => void;
}

/**
 * 阶梯里的章节 chip：状态图标 + 标题 + 阅读时长 + 首考分徽章（增补章带「可选」标记）。
 * 状态由 shared courseNodeStatus 统一派生；可访问未读章显示「未读」而非假锁定。
 * 收藏按钮是 chip 的兄弟节点而非嵌套按钮（HTML 不允许 button 套 button），
 * 因此 <li> 内是「主按钮 + 收藏按钮」两段式结构。
 */
export function TheoryChapterChip({
  chapter,
  completed,
  isNext,
  firstScore,
  accessible = true,
  exempt = false,
  bookmarked = false,
  onOpen,
  onToggleBookmark,
}: TheoryChapterChipProps) {
  const { t } = useTranslation();
  const optional = chapter.supplemental === true;
  const title = resolveChapterTitle(t, chapter);
  const result = getCourseNodeStatus(
    { completed, exempt, firstScore, accessible },
    isNext,
  );
  const { status, badgeScore } = result;

  const stateLabel =
    status === 'exempt'
      ? t('theory.level.creditedBadge')
      : completed
        ? t('theory.ladder.chapterStates.done')
        : isNext
          ? t('theory.ladder.chapterStates.current')
          : status === 'locked'
            ? t('theory.ladder.chapterStates.locked')
            : t('theory.ladder.chapterStates.unread', { defaultValue: '未读' });

  const badgeStateWord =
    status === 'mastered'
      ? t('theory.mastery.mastered')
      : status === 'passing'
        ? t('theory.mastery.passing')
        : t('theory.mastery.needsReview');

  const badgeClass =
    status === 'mastered' ? 'pass' : status === 'passing' ? 'mid' : 'low';

  return (
    <li className="flex items-center gap-1">
      <Button variant="bare"
        type="button"
        onClick={onOpen}
        aria-label={`${stateLabel} · ${title}`}
        className={cn(
          'lesson-chip flex-1 min-w-0 min-h-11 rounded-full border px-3 py-1.5',
          (completed || status === 'exempt') && 'done',
          isNext && !completed && 'current',
          status === 'locked' && 'locked',
        )}
      >
        <span className="sr-only">{stateLabel} · </span>
        <span className="lesson-chip-icon" aria-hidden="true">
          {status === 'exempt' ? (
            <Award size={12} />
          ) : completed ? (
            <CircleCheck size={12} />
          ) : isNext ? (
            <CirclePlay size={12} />
          ) : (
            <BookOpen size={12} />
          )}
        </span>
        <span className="flex-1 min-w-0">
          <span className="block break-words leading-snug" title={title}>{title}</span>
        </span>
        <span className="flex items-center gap-1.5 shrink-0">
          {bookmarked && (
            <Bookmark size={12}
              className="text-[var(--brass-bright)]"
              aria-hidden="true"
            />
          )}
          {optional && !completed && status !== 'exempt' && status !== 'locked' && (
            <span className="px-1.5 py-0.5 rounded-full border border-[var(--brass-deep)]/50 text-[11px] font-semibold text-[var(--brass-text)]">
              {t('theory.ladder.chapterStates.optional')}
            </span>
          )}
          {completed && typeof badgeScore === 'number' && (
            <span className={cn('quiz-score-badge', badgeClass)}>
              {t('theory.ladder.firstScoreBadge', {
                state: badgeStateWord,
                score: badgeScore,
                defaultValue: '{{state}} {{score}}',
              })}
            </span>
          )}
          <span className="text-[11px] font-numeric text-[var(--ivory-muted)] inline-flex items-center gap-1 shrink-0">
            <Clock size={12} aria-hidden="true" />
            {chapter.duration.replace(/ ?(min|分钟)$/, '')}
          </span>
        </span>
      </Button>
      {onToggleBookmark && (
        <Button variant="bare"
          type="button"
          onClick={onToggleBookmark}
          aria-pressed={bookmarked}
          aria-label={`${bookmarked ? t('theory.bookmarks.remove') : t('theory.bookmarks.add')} · ${title}`}
          className={cn(
            'inline-flex min-h-11 min-w-11 items-center justify-center rounded-md transition-colors',
            FOCUS_RING,
            bookmarked
              ? 'text-[var(--brass-bright)]'
              : 'text-[var(--ivory-dim)] hover:text-[var(--ivory)]',
          )}
        >
          {bookmarked ? (
            <BookmarkCheck size={14} aria-hidden="true" />
          ) : (
            <Bookmark size={14} aria-hidden="true" />
          )}
        </Button>
      )}
    </li>
  );
}
