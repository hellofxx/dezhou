/**
 * 课程完成面板（done 阶段）
 *
 * P2-01: 从 CourseView 抽取，用于收敛 done 阶段 JSX（约 84 行）。
 * 包含：成绩展示 + 来源感知返回/下一课按钮 + 理论推导回链 + 推荐下一步轨道卡列表。
 */
import type { ReactNode } from 'react';
import { TriangleAlert, CircleCheck, ArrowLeft, ArrowRight, RotateCcw, Trophy, Zap } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/components/ui/button';
import { ACADEMY_MASTERY_THRESHOLDS, getMasteryState } from '@/shared/utils/academyMasteryScale';
import type { AcademyBridgeItem } from '@/shared/types/academy';
import type { PokerVariant } from '@/shared/types/elo';
import { getTheoryDataSource } from '@/shared/stores/theoryDataSourceRegistry';
import { getLessonRelations } from '@/shared/utils/courseRelationGraph';
import { useTheoryLearningSnapshot } from '../hooks/useTheoryLearningSnapshot';
import { resolveTrackName, resolveTrackDescription, resolveTrackDuration } from '../utils/titleKeys';
import TheoryBridgeCard, { theoryChapterRoute } from './TheoryBridgeCard';
import RelationBridgeDisclosure from './RelationBridgeDisclosure';
import CourseMistakeReview from './CourseMistakeReview';
import type { DrillResult } from './drills/types';
import type { LearningTrack, QuizQuestion } from '../types';
import { COURSE_ICONS } from '@/shared/constants/icons';

/** 调用方未接线路由时的占位回调：区块可见但点击不跳转（CourseView 应传入自己的 navigate） */
const NOOP_NAVIGATE = () => {};

interface DoneActionButton {
  key: string;
  label: string;
  icon: ReactNode;
  iconAfter?: boolean;
  onClick: () => void;
  variant: 'default' | 'secondary' | 'outline';
}

export interface CourseDoneViewProps {
  isDrill: boolean;
  quizScore: number;
  /** 首次正式测验成绩（掌握度口径）；缺省回退本次成绩。 */
  firstScore?: number;
  /** 已完成测验次数；大于 1 时并列展示首考成绩。 */
  attemptCount?: number;
  /** 本轮测验答错题 id；仅用于本次结果复盘，不属于掌握度或持久化。 */
  wrongQuestionIds?: readonly string[];
  /** 本轮测验题库；按 id 复原本地化题面、正确选项与解析。 */
  quizQuestions?: readonly QuizQuestion[];
  drillResult: DrillResult | null;
  nextLesson: { id: string; title: string } | undefined;
  relatedTracks: LearningTrack[];
  completedLessons: readonly string[];
  hasPractice?: boolean;
  /** 本课理论锚点（事实源 `data/lessonMeta/*`）；为空或缺省时不渲染“查看理论推导”区块 */
  theoryAnchors?: string[];
  /** 关系驱动入口：传入课时与变体后展示全部主/补充关系、类型与可访问性 */
  lessonId?: string;
  variant?: PokerVariant;
  /** 理论章节跳转回调（CourseView 传入自己的 navigate）；缺省时区块可见但点击不跳转 */
  onNavigateTheory?: (route: string) => void;
  onBack: () => void;
  /** 返回入口文案（来源感知，由 CourseView 经 resolveCourseBack 提供） */
  backLabel: string;
  onNext: () => void;
  /** 直接重练小测（CourseView 传入 handleRetryQuiz：清空本轮成绩/错题/回执并进入 quiz）；缺省时不渲染重练按钮 */
  onRetryQuiz?: () => void;
  /** 5 题迁移速训入口（仅通过/已掌握且非训练课、有 lessonId 时由 CourseView 注入路由）；缺省时不渲染 */
  onTransferPractice?: () => void;
  onRestart: (target?: 'units' | 'practice') => void;
  onNavigateToTrack: (trackId: string) => void;
}

export default function CourseDoneView({
  isDrill,
  quizScore,
  firstScore,
  attemptCount = 1,
  wrongQuestionIds,
  quizQuestions,
  drillResult,
  nextLesson,
  relatedTracks,
  completedLessons,
  hasPractice = false,
  theoryAnchors,
  lessonId,
  variant = 'standard',
  onNavigateTheory,
  onBack,
  backLabel,
  onNext,
  onRetryQuiz,
  onTransferPractice,
  onRestart,
  onNavigateToTrack,
}: CourseDoneViewProps) {
  const { t } = useTranslation();
  // 训练没有掌握度门槛：不调用阈值判定，保持中性的完成图标。
  const masteryState = isDrill ? 'untested' : getMasteryState(firstScore ?? quizScore);
  const isMastered = masteryState === 'mastered';
  const isRetake = attemptCount > 1;
  const retryQuizLabel = t('academy.courseView.retryQuiz', { defaultValue: '重练小测' });
  const showRetryQuiz = !isDrill && Boolean(onRetryQuiz);
  // 检索练习 / 跨情境迁移：只在已通过（passing/mastered）的正式课时给出安静入口；待复习与训练课不展示。
  const showTransferPractice =
    !isDrill &&
    Boolean(lessonId) &&
    Boolean(onTransferPractice) &&
    (masteryState === 'passing' || masteryState === 'mastered');
  const nextIsPrimary = !isDrill && masteryState !== 'needsReview' && Boolean(nextLesson);
  const retryIsPrimary = showRetryQuiz && (masteryState === 'needsReview' || !nextIsPrimary);
  const restartIsPrimary = isDrill || (!nextIsPrimary && !retryIsPrimary);
  const restartVariant = restartIsPrimary ? 'default' : masteryState === 'passing' && !isDrill ? 'outline' : 'secondary';
  const OutcomeIcon = isDrill
    ? CircleCheck
    : masteryState === 'mastered'
      ? Trophy
      : masteryState === 'passing'
        ? CircleCheck
        : TriangleAlert;
  const outcomeIconClass =
    masteryState === 'mastered'
      ? 'text-[var(--poker-success)]'
      : masteryState === 'passing'
        ? 'text-[var(--brass-bright)]'
        : 'text-[var(--poker-terra-bright)]';
  const outcomeTitle = isMastered
    ? t('academy.courseView.lessonMastered', { defaultValue: '本课已掌握' })
    : masteryState === 'passing'
      ? t('academy.courseView.lessonPassing', { defaultValue: '通过，继续巩固' })
      : t('academy.courseView.lessonNeedsReview', { defaultValue: '待复习，先补薄弱点' });
  const thresholdArgs = {
    mastered: ACADEMY_MASTERY_THRESHOLDS.mastered,
    passing: ACADEMY_MASTERY_THRESHOLDS.passing,
  };
  const outcomeHint = isMastered
    ? t('academy.courseView.masteryHintMastered', {
        defaultValue: '首次测验达到 {{mastered}} 分，已掌握本课核心。继续下一课，把知识用起来。',
        ...thresholdArgs,
      })
    : masteryState === 'passing'
      ? t('academy.courseView.masteryHintPassing', {
          defaultValue: '首次测验达到通过线，但未到 {{mastered}} 分掌握线。回看错题解析，再重学一次。',
          ...thresholdArgs,
        })
      : t('academy.courseView.masteryHintNeedsReview', {
          defaultValue: '首次测验未到 {{passing}} 分通过线。先回看错题解析、重学本课，再重练一次。',
          ...thresholdArgs,
        });
  const masteryBadgeLabel = isMastered
    ? t('academy.courseView.masteryBadgeMastered', { defaultValue: '掌握度：已掌握' })
    : masteryState === 'passing'
      ? t('academy.courseView.masteryBadgePassing', { defaultValue: '掌握度：通过' })
      : t('academy.courseView.masteryBadgeNeedsReview', { defaultValue: '掌握度：待复习' });
  const anchors = theoryAnchors ?? [];
  const theorySnapshot = useTheoryLearningSnapshot();
  const theorySource = getTheoryDataSource();
  const relationRead = lessonId ? getLessonRelations(variant, lessonId) : null;
  const chapterCatalog = relationRead ? theorySource?.getChapterCatalog?.(variant) ?? [] : [];
  const relationItems: AcademyBridgeItem[] = relationRead?.status === 'ok'
    ? relationRead.items.map((relation) => {
        const key = 'theory.chapterTitle.' + relation.chapterId;
        const resolved = t(key);
        const accessible = theorySource?.isChapterAccessible?.(relation.chapterId) ?? true;
        return {
          id: relation.chapterId,
          label: resolved === key ? relation.chapterId : resolved,
          route: theoryChapterRoute(relation.chapterId),
          meta: t('academy.' + relation.typeKey),
          description: t('academy.' + relation.rationaleKey),
          disabled: !accessible,
          disabledReason: accessible ? undefined : t('academy.relation.unlockHint'),
        };
      })
    : [];
  let relationNotice: string | undefined;
  if (relationRead?.status === 'unavailable' || relationRead?.status === 'not-found') {
    relationNotice = t('academy.relation.unavailable');
  } else if (relationRead && relationRead.status === 'empty') {
    relationNotice = t('academy.relation.unlinked');
  }
  const primaryChapterId = relationRead?.status === 'ok' ? relationRead.primaryId : undefined;
  const checkpointLevelId = primaryChapterId
    ? chapterCatalog.find((entry) => entry.chapterId === primaryChapterId)?.levelId
    : undefined;
  const checkpointChapterAccessible = primaryChapterId
    ? theorySource?.isChapterAccessible?.(primaryChapterId) ?? true
    : false;
  const checkpointUnlocked = Boolean(
    checkpointLevelId &&
      checkpointChapterAccessible &&
      theorySource?.isCheckpointUnlocked &&
      theorySnapshot &&
      theorySource.isCheckpointUnlocked(checkpointLevelId, theorySnapshot.completedChapters),
  );
  const showCheckpointNote = Boolean(checkpointLevelId && checkpointChapterAccessible && !checkpointUnlocked);
  const hasRelationBridge = Boolean(lessonId && (relationItems.length > 0 || relationNotice));
  const hasLegacyBridge = !lessonId && anchors.length > 0;
  const actionButtons: DoneActionButton[] = [];
  if (showRetryQuiz && onRetryQuiz) {
    actionButtons.push({ key: 'retry', label: retryQuizLabel, icon: <RotateCcw size={16} />, onClick: onRetryQuiz, variant: retryIsPrimary ? 'default' : masteryState === 'mastered' ? 'outline' : 'secondary' });
  }
  if (nextLesson) {
    actionButtons.push({ key: 'next', label: t('academy.courseView.nextLesson', { defaultValue: '下一课：{{title}}', title: nextLesson.title }), icon: <ArrowRight size={16} />, iconAfter: true, onClick: onNext, variant: nextIsPrimary ? 'default' : 'outline' });
  }
  actionButtons.push({ key: 'restart', label: t('academy.courseView.restartLesson', { defaultValue: '重学本课' }), icon: <RotateCcw size={16} />, onClick: () => onRestart('units'), variant: restartVariant });
  // 三档 CTA 视觉顺序：唯一主 CTA（default）→ 次级（secondary）→ 描边（outline）
  const variantOrder = { default: 0, secondary: 1, outline: 2 } as const;
  actionButtons.sort((a, b) => variantOrder[a.variant] - variantOrder[b.variant]);
  return (
    <>
      <div
        className="panel p-8 text-center"
        {...(isDrill ? {} : { 'data-mastery-state': masteryState })}
      >
        <OutcomeIcon
          size={48}
          className={`mx-auto mb-4 ${isDrill ? 'text-[var(--success)]' : outcomeIconClass}`}
          aria-hidden="true"
        />
        {isDrill ? null : (
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ivory-muted)]">
            {masteryBadgeLabel}
          </p>
        )}
        <h2 className="font-display text-2xl text-[var(--ivory)] mb-2">
          {isDrill
            ? t('academy.courseView.drillComplete', { defaultValue: '训练完成！' })
            : outcomeTitle}
        </h2>
        {isDrill && drillResult ? (
          <>
            <p className="text-[var(--ivory-dim)] mb-1">
              {t('academy.courseView.drillScore', { defaultValue: '训练成绩' })}
            </p>
            <p className="font-numeric text-4xl text-[var(--brass-bright)] mb-2">
              {drillResult.correct}/{drillResult.total}
            </p>
            <p className="text-xs text-[var(--ivory-muted)] mb-8">
              {t('academy.courseView.drillStats', {
                defaultValue: '正确率 {{accuracy}}% · 用时 {{time}}s',
                accuracy: quizScore,
                time: (drillResult.timeTaken / 1000).toFixed(1),
              })}
            </p>
          </>
        ) : (
            <div className="mb-8 space-y-1">
              <p className="text-[var(--ivory-dim)]">
                {t('academy.courseView.quizScoreLabel', { defaultValue: '本次得分' })}
              </p>
              <p className="font-numeric text-4xl text-[var(--brass-bright)]">
                {quizScore}
                {t('academy.courseView.scoreUnit', { defaultValue: '分' })}
              </p>
              {isRetake ? (
                <p className="text-sm text-[var(--ivory-dim)]">
                  {t('academy.courseView.firstQuizScore', { defaultValue: '首考成绩' })}{' '}
                  {firstScore ?? quizScore}
                  {t('academy.courseView.scoreUnit', { defaultValue: '分' })}
                </p>
              ) : null}
              <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-[var(--ivory-dim)]">
                {outcomeHint}
              </p>
              {isRetake ? (
                <p className="mx-auto max-w-xl text-xs leading-relaxed text-[var(--ivory-muted)]">
                  {t('academy.courseView.retakeMasteryNote', {
                    defaultValue: '重考只作练习；掌握度仍按首次测验成绩判定。',
                  })}
                </p>
              ) : null}
            </div>
        )}
        {!isDrill && wrongQuestionIds && quizQuestions ? (
          <CourseMistakeReview
            wrongQuestionIds={wrongQuestionIds}
            questions={quizQuestions}
            className="my-6"
          />
        ) : null}
        <div className="flex items-center justify-center gap-3 flex-wrap">
          <Button variant="bare" onClick={onBack} className="inline-flex min-h-11 items-center gap-2 px-5 rounded-lg bg-[var(--walnut-raised)] text-[var(--ivory)] hover:bg-[var(--walnut-raised)]/80 transition-colors text-sm">
            <ArrowLeft size={16} aria-hidden="true" />
            {backLabel}
          </Button>
          {hasPractice && (
          <Button variant="bare" onClick={() => onRestart('practice')} className="inline-flex min-h-11 items-center gap-2 px-5 rounded-lg border border-[var(--brass-bright)]/50 text-[var(--brass-bright)] hover:bg-[var(--brass-bright)]/10 transition-colors text-sm">
              <Zap size={16} />
              {t('academy.courseView.restartPractice', { defaultValue: '重新实战' })}
            </Button>
          )}
          {actionButtons.map((action) => (
            <Button key={action.key} variant={action.variant} onClick={action.onClick}
              className={`min-h-11 max-w-full ${action.key === 'next' ? 'whitespace-normal' : ''}`}>
              {!action.iconAfter && action.icon}{action.label}{action.iconAfter && action.icon}
            </Button>
          ))}
        </div>
        {showTransferPractice && onTransferPractice ? (
          <div className="mt-4">
            <Button variant="quiet" onClick={onTransferPractice} className="min-h-11 max-w-full whitespace-normal">
              {t('academy.courseView.transferPractice', { defaultValue: '5 题速训：换个情境检验' })}
            </Button>
          </div>
        ) : null}
      </div>

      {(hasRelationBridge || hasLegacyBridge) && (
        <div className="mt-8">
          {hasRelationBridge && (
            <RelationBridgeDisclosure
              title={t('academy.theoryBridge.title')}
              subtitle={t('academy.theoryBridge.subtitle')}
              items={relationItems}
              primaryId={primaryChapterId}
              emptyMessage={relationNotice}
              onNavigate={onNavigateTheory ?? NOOP_NAVIGATE}
            />
          )}
          {hasLegacyBridge && (
            <TheoryBridgeCard anchors={anchors} onNavigate={onNavigateTheory ?? NOOP_NAVIGATE} />
          )}
          {checkpointUnlocked && checkpointLevelId && onNavigateTheory && (
            <div className="mt-3">
              <Button variant='bare' className='min-h-11' onClick={() => onNavigateTheory('/theory/checkpoint/' + checkpointLevelId)}>
                {t('academy.relation.checkpoint')}
              </Button>
            </div>
          )}
          {showCheckpointNote && (
            <p className="mt-3 text-xs text-[var(--ivory-muted)]">
              {t('academy.relation.checkpointLocked')}
            </p>
          )}
        </div>
      )}

      {relatedTracks.length > 0 && (
        <div className="mt-8">
          <h3 className="font-display text-base text-[var(--ivory)] mb-4 flex items-center gap-2">
            <ArrowRight size={16} className="text-[var(--brass-bright)]" />
            {t('academy.courseView.recommendedNext', { defaultValue: '推荐下一步' })}
          </h3>
          <div className="grid gap-3">
            {relatedTracks.map((track) => {
              const completedIn = track.lessonIds.filter((id) =>
                completedLessons.includes(id)
              ).length;
              const totalIn = track.lessonIds.length;
              const TrackIcon = COURSE_ICONS[track.icon];
              return (
                <Button variant="bare"
                  key={track!.id}
                  onClick={() => onNavigateToTrack(track!.id)}
                  className="panel p-4 text-left hover:border-[var(--brass-bright)]/50 transition-colors group"
                >
                  <div className="flex items-start gap-3">
                    <span className="text-2xl shrink-0"><TrackIcon size={24} aria-hidden="true" /></span>
                    <div className="flex-1 min-w-0">
                      <p className="font-display text-sm text-[var(--ivory)] group-hover:text-[var(--brass-bright)] transition-colors">
                        {resolveTrackName(t, track!)}
                      </p>
                      <p className="text-xs text-[var(--ivory-muted)] mt-1 line-clamp-2">
                        {resolveTrackDescription(t, track!)}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-xs text-[var(--ivory-dim)]">
                          {t('academy.courseView.trackInfo', {
                            defaultValue: '{{count}} 节课 · {{duration}}',
                            count: track!.lessonIds.length,
                            duration: resolveTrackDuration(t, track!),
                          })}
                        </span>
                        <span className="text-[11px] text-[var(--ivory-dim)] bg-[var(--walnut-raised)] px-1.5 py-0.5 rounded">
                          {t('academy.courseView.trackProgress', {
                            defaultValue: '{{completed}}/{{total}} 课时',
                            completed: completedIn,
                            total: totalIn,
                          })}
                        </span>
                      </div>
                    </div>
                    <ArrowRight size={16} className="text-[var(--ivory-muted)] group-hover:text-[var(--brass-bright)] transition-colors shrink-0 mt-1" />
                  </div>
                </Button>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
