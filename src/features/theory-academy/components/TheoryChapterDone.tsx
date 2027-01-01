import { motion } from 'framer-motion';
import { TriangleAlert, ArrowLeft, CircleCheck, ClipboardCheck, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FOCUS_RING } from '@/shared/components/ui/focusRing';
import type { TheoryChapter, TheoryChapterSummary, TheoryLevelInfo } from '../types';
import { PracticeBridgeCard } from './PracticeBridgeCard';
import { getChapterRelations } from '@/shared/utils/courseRelationGraph';
import { NextChapterNav } from './NextChapterNav';
import { TheoryMistakeReview } from './TheoryMistakeReview';
import { Button } from '@/shared/components/ui/button';
import { ACADEMY_MASTERY_THRESHOLDS, getMasteryState } from '@/shared/utils/academyMasteryScale';

interface TheoryChapterDoneProps {
  result: { score: number; correct: number; total: number } | null;
  /** 首次正式测验成绩（掌握度口径）；缺省回退本次成绩。 */
  firstScore?: number;
  /** 已完成测验次数；大于 1 时并列展示首考成绩。 */
  attemptCount?: number;
  /** 本轮章末小测的错题 id（仅完成态展示，重考 / 回读 / 切章后清空）。 */
  wrongQuestionIds?: readonly string[];
  chapter: TheoryChapter;
  level: TheoryLevelInfo;
  levelCompleted: boolean;
  nextChapter: TheoryChapterSummary | undefined;
  nextChapterUnlocked: boolean;
  /** 当前 location.state：下一章页沿用同一返回来源 */
  nextChapterState?: unknown;
  onRetry: () => void;
  onBackToChapters: () => void;
  /** 5 题迁移速训入口（仅通过/已掌握且有成绩时由 TheoryChapterView 注入路由）；缺省时不渲染 */
  onTransferPractice?: () => void;
  /** 来源感知返回文案（nav.* 已解析）；缺省沿用章节目录文案 */
  backLabel?: string;
}

/**
 * 章末小测完成态（TheoryChapterView 的 done 阶段装配体）：
 * 得分摘要 + 实践桥接推荐（章节粒度被 Level 推荐覆盖时去重）+ 导航 + 检查点入口。
 */
export function TheoryChapterDone({
  result,
  wrongQuestionIds,
  firstScore,
  attemptCount = 1,
  chapter,
  level,
  levelCompleted,
  nextChapter,
  nextChapterUnlocked,
  nextChapterState,
  onRetry,
  onBackToChapters,
  onTransferPractice,
  backLabel,
}: TheoryChapterDoneProps) {
  const { t } = useTranslation();
  const masteryState = result ? getMasteryState(firstScore ?? result.score) : 'untested';
  const isMastered = masteryState === 'mastered';
  const isRetake = attemptCount > 1;
  // 检索练习 / 跨情境迁移：只给通过或已掌握的完成态安静入口；待复习与未测不展示。
  const showTransferPractice =
    Boolean(result) && Boolean(onTransferPractice) && (masteryState === 'passing' || masteryState === 'mastered');
  const OutcomeIcon =
    masteryState === 'mastered' ? Trophy : masteryState === 'passing' ? CircleCheck : TriangleAlert;
  const outcomeIconClass =
    masteryState === 'mastered'
      ? 'text-[var(--poker-success)]'
      : masteryState === 'passing'
        ? 'text-[var(--brass-bright)]'
        : 'text-[var(--poker-terra-bright)]';
  const outcomeTitle = isMastered
    ? t('theory.chapterView.masteredResult', { defaultValue: '本章已掌握' })
    : masteryState === 'passing'
      ? t('theory.chapterView.passingResult', { defaultValue: '通过，继续巩固' })
      : t('theory.chapterView.needsReviewResult', { defaultValue: '待复习，先补薄弱点' });
  const masteryBadgeLabel = isMastered
    ? t('theory.chapterView.masteryBadgeMastered', { defaultValue: '掌握度：已掌握' })
    : masteryState === 'passing'
      ? t('theory.chapterView.masteryBadgePassing', { defaultValue: '掌握度：通过' })
      : t('theory.chapterView.masteryBadgeNeedsReview', { defaultValue: '掌握度：待复习' });
  const thresholdArgs = {
    mastered: ACADEMY_MASTERY_THRESHOLDS.mastered,
    passing: ACADEMY_MASTERY_THRESHOLDS.passing,
  };
  const outcomeHint = isMastered
    ? t('theory.chapterView.masteryHintMastered', {
        defaultValue: '首次小测达到 {{mastered}} 分，已掌握本章核心。继续下一章吧。',
        ...thresholdArgs,
      })
    : masteryState === 'passing'
      ? t('theory.chapterView.masteryHintPassing', {
          defaultValue: '首次小测达到通过线，但未到 {{mastered}} 分掌握线。回看错题解析，再挑战一次。',
          ...thresholdArgs,
        })
      : t('theory.chapterView.masteryHintNeedsReview', {
          defaultValue: '首次小测未到 {{passing}} 分通过线。先回看解析并重学本章，再重新挑战。',
          ...thresholdArgs,
        });
  // 章节粒度桥接与 Level 粒度共存时的去重：章节推荐若已被 Level 推荐覆盖且本级已全部完成，
  // 只保留更宽的 Level 卡，避免同一列表在同屏重复渲染两次
  const chapterRecommendations = chapter.practiceRecommendations;
  const hasChapterRelations = getChapterRelations(level.variant, chapter.id).status === 'ok';
  const chapterCoveredByLevel =
    !!chapterRecommendations &&
    levelCompleted &&
    chapterRecommendations.lessons.every((lesson) =>
      level.practiceRecommendations.lessons.some((item) => item.id === lesson.id),
    );
  // 三档 CTA：<60 重考为主；60–79 下一章为主、重考次级；≥80 下一章为主、重考降为描边。
  // 下一章未解锁/不存在时，通过档改为重考为主，避免没有主 CTA。
  const nextAvailable = Boolean(nextChapter) && nextChapterUnlocked;
  const retryIsPrimary =
    masteryState === 'needsReview' ||
    masteryState === 'untested' ||
    (masteryState === 'passing' && !nextAvailable);
  const retryVariant = isMastered ? 'bare' : retryIsPrimary ? 'default' : 'secondary';
  const nextVariant = isMastered || masteryState === 'passing' ? 'default' : 'outline';
  const retryButtonClass = isMastered
    ? `inline-flex min-h-11 items-center justify-center gap-2 px-4 py-2 rounded-lg border border-[var(--walnut-border)] text-[var(--ivory-dim)] text-sm hover:text-[var(--ivory)] hover:border-[var(--brass)]/50 transition-colors ${FOCUS_RING}`
    : 'min-h-11';
  const nextNav = (
    <NextChapterNav
      nextChapter={nextChapter}
      unlocked={nextChapterUnlocked}
      state={nextChapterState}
      variant={nextVariant}
    />
  );
  const retryButton = (
    <Button variant={retryVariant} onClick={onRetry} className={retryButtonClass}>
      {t('theory.retryQuiz')}
    </Button>
  );
  const nextFirst = isMastered || masteryState === 'passing';

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      {/* 小测得分摘要 */}
      {result ? (
        <div className="panel text-center py-6" data-mastery-state={masteryState}>
          <OutcomeIcon size={36} className={`mx-auto mb-3 ${outcomeIconClass}`} aria-hidden="true" />
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ivory-muted)]">
            {masteryBadgeLabel}
          </p>
          <h2 className="font-display text-xl text-[var(--ivory)] mb-1">{outcomeTitle}</h2>
          <p className="text-sm text-[var(--ivory-dim)] mb-1">
            {t('theory.chapterView.answered', { correct: result.correct, total: result.total })}
          </p>
          <p className="font-numeric text-3xl text-[var(--brass-bright)]">
            {t('theory.chapterView.thisAttemptScore', {
              defaultValue: '本次得分 {{score}} 分',
              score: result.score,
            })}
          </p>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[var(--ivory-dim)]">{outcomeHint}</p>
          {isRetake ? (
            <p className="mx-auto mt-2 max-w-xl text-xs leading-relaxed text-[var(--ivory-muted)]">
              {t('theory.chapterView.firstQuizScore', {
                defaultValue: '首考 {{score}} 分',
                score: firstScore ?? result.score,
              })}
              {' · '}
              {t('theory.chapterView.retakeMasteryNote', {
                defaultValue: '重考只作练习；掌握度仍按首次正式小测成绩判定。',
              })}
            </p>
          ) : null}
        </div>
      ) : null}
      {/* 本轮错题复盘：完成态内对照原题回看，只读本轮，不写持久化 */}
      {result && wrongQuestionIds?.length ? (
        <TheoryMistakeReview wrongQuestionIds={wrongQuestionIds} questions={chapter.quiz} />
      ) : null}
      {/* 章节粒度实践推荐（被 Level 推荐覆盖时不重复展示） */}
      {(chapterRecommendations || hasChapterRelations) && !chapterCoveredByLevel ? (
        <PracticeBridgeCard
          recommendations={chapterRecommendations ?? { lessons: [] }}
          chapterId={chapter.id}
          variant={level.variant}
          subtitleKey="theory.bridge.chapterSubtitle"
        />
      ) : null}
      {/* Level 全部完成时展示实践桥接推荐 */}
      {levelCompleted ? (
        <PracticeBridgeCard
          recommendations={level.practiceRecommendations}
          variant={level.variant}
        />
      ) : null}
      <div className="panel flex flex-col-reverse gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {/* 单一来源感知返回（原「回到课程枢纽」直链与「返回目录」双返回已收敛） */}
          <Button variant="bare"
            onClick={onBackToChapters}
            className={`inline-flex min-h-11 items-center justify-center sm:justify-start gap-2 px-4 py-2 rounded-lg bg-[var(--walnut-raised)] text-[var(--ivory)] text-sm hover:bg-[var(--walnut-raised)]/80 transition-colors ${FOCUS_RING}`}
          >
            <ArrowLeft size={16} />
            {backLabel ?? t('theory.chapterView.backToChapters')}
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {nextFirst ? nextNav : null}
          {retryButton}
          {nextFirst ? null : nextNav}
        </div>
      </div>
      {showTransferPractice && onTransferPractice ? (
        <div className="flex justify-center">
          <Button variant="quiet" onClick={onTransferPractice} className="min-h-11 max-w-full whitespace-normal">
            {t('theory.chapterView.transferPractice', { defaultValue: '5 题速训：换个情境检验' })}
          </Button>
        </div>
      ) : null}
      {/* 检查点入口：本级核心章读完后可自查（不解锁下一级、不发证） */}
      {levelCompleted ? (
        <div className="max-w-3xl mx-auto">
          <Link
            to={`/theory/checkpoint/${level.id}`}
            className={`inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-[var(--poker-info)] hover:underline rounded ${FOCUS_RING}`}
          >
            <ClipboardCheck size={14} aria-hidden="true" />
            {t('theory.level.checkpointEntry')}
          </Link>
        </div>
      ) : null}
    </motion.div>
  );
}
