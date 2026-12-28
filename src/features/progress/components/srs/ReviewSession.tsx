/**
 * Dialog 复习会话：打开时冻结题目快照，逐题经 processReview 与统一学习入口记账。
 * label / front / back / options 为 i18n key，缺失翻译包时按需补加载。
 */

import { useCallback, useEffect, useMemo, useRef, useState, useId } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { RefreshCw, CircleCheck, CircleX, Eye, ArrowRight, Trophy, BookOpen } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/shared/components/ui/dialog';
import { Button } from '@/shared/components/ui/button';
import { transitionStandard } from '@/shared/utils/motion';
import { useProgressStore } from '../../store';
import { progressCommands } from '../../api';
import type { ReviewItem } from '@/shared/utils/spacedRepetition';
import {
  processReview,
  getTodayReviewItems,
  FAST_ANSWER_SECONDS,
  markReviewItemReviewedToday,
} from '@/shared/utils/spacedRepetition';
import { useEnsureReviewSourceI18n } from './useEnsureReviewSourceI18n';
import { getReviewRoute } from '../../utils/reviewRoute';
import {
  createReviewResumeSnapshot,
  type ReviewAnswerRecord,
  type ReviewResumeSnapshot,
} from '@/shared/utils/reviewResume';
import ReviewSummaryStat from './ReviewSummaryStat';

interface ReviewSessionProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 可选：外部预计算的今日待复习项；不传则组件内部从 store 实时读取 */
  initialItems?: ReviewItem[];
  /** 回看来源前冻结的本轮会话；只经 location.state 往返，不写入 store */
  resume?: ReviewResumeSnapshot | null;
  /** 回看来源时保存快照并跳转（由首页统一接线）；缺省退回普通打开来源页 */
  onReviewSource?: (route: string, snapshot: ReviewResumeSnapshot) => void;
  /** 本轮已结算：首页据此清掉恢复快照（保持总结页打开）。 */
  onReviewComplete?: () => void;
}

const CATEGORY_COLORS: Record<string, string> = {
  strategy: 'text-[var(--poker-indigo-bright)] bg-[var(--poker-indigo)]/15',
  range: 'text-[var(--poker-info)] bg-[var(--poker-info-bg)]',
  odds: 'text-[var(--poker-success)] bg-[var(--poker-success-bg)]',
  gto: 'text-[var(--poker-terra-bright)] bg-[var(--poker-terra)]/15',
  theory: 'text-[var(--poker-frost)] bg-[var(--poker-frost-bg)]',
};

const CATEGORY_LABELS: Record<string, string> = {
  strategy: 'review.category.strategy',
  range: 'review.category.range',
  odds: 'review.category.odds',
  gto: 'review.category.gto',
  theory: 'review.category.theory',
};

/** SRS 快速作答阈值（5 秒内答对计"快速"质量分）；秒级单源见 shared FAST_ANSWER_SECONDS */
const QUICK_ANSWER_MS = FAST_ANSWER_SECONDS * 1000;

export default function ReviewSession({ open, onOpenChange, initialItems, resume, onReviewSource, onReviewComplete }: ReviewSessionProps) {
  const { t } = useTranslation(); const navigate = useNavigate();
  const { recordLearningAnswer, completeLearning } = progressCommands;
  const reviewSessionId = useId();
  const storeReviewItems = useProgressStore((s) => s.reviewItems);

  const liveItems = useMemo(() => {
    if (initialItems && initialItems.length > 0) return initialItems;
    return getTodayReviewItems(storeReviewItems);
  }, [initialItems, storeReviewItems]);
  const liveItemsRef = useRef(liveItems);
  const [todayItems, setTodayItems] = useState<readonly ReviewItem[]>(resume?.items ?? liveItems);
  useEffect(() => {
    liveItemsRef.current = liveItems;
  }, [liveItems]);

  // front / back / label 存的是跨模块 i18n key，本组件渲染于 Dashboard 路由（其分组不含这些包）
  // → 按需补加载，注入后由 bindI18nStore:'added' 触发重渲染，t() 即命中译文
  useEnsureReviewSourceI18n(todayItems);

  const [currentIndex, setCurrentIndex] = useState(resume?.currentIndex ?? 0);
  const [answers, setAnswers] = useState<ReviewAnswerRecord[]>(resume?.answers ?? []);
  const [showAnswer, setShowAnswer] = useState(resume?.showAnswer ?? false); // 自评模式：是否已显示答案
  const [selectedOption, setSelectedOption] = useState<number | null>(resume?.selectedOption ?? null); // 多选题：当前选中
  const [isFinished, setIsFinished] = useState(false);
  const sessionStartRef = useRef<number>(Date.now() - (resume?.elapsedMs ?? 0));
  const questionStartRef = useRef<number>(Date.now());
  const sessionGenerationRef = useRef(0); const completedRef = useRef(false); const openedRef = useRef(false);

  // 打开：优先恢复本轮快照；否则从今日队列开新轮。切题时的单题状态在 handleNext 中清，
  // 不再由 currentIndex effect 覆盖恢复出来的反馈态。
  useEffect(() => {
    if (!open) { openedRef.current = false; return; }
    if (openedRef.current) return;
    openedRef.current = true;
    if (resume) {
      setTodayItems(resume.items); setCurrentIndex(resume.currentIndex); setAnswers(resume.answers);
      setShowAnswer(resume.showAnswer); setSelectedOption(resume.selectedOption);
      setIsFinished(false); completedRef.current = false; sessionGenerationRef.current += 1;
      sessionStartRef.current = Date.now() - resume.elapsedMs; questionStartRef.current = Date.now();
      return;
    }
    setTodayItems(liveItemsRef.current); setCurrentIndex(0); setAnswers([]); setShowAnswer(false);
    setSelectedOption(null); setIsFinished(false); completedRef.current = false; sessionGenerationRef.current += 1;
    sessionStartRef.current = Date.now(); questionStartRef.current = Date.now();
  }, [open, resume]);

  const currentItem = todayItems[currentIndex];
  const totalCount = todayItems.length;

  // 提交一题的答案（多选或自评共用）
  const submitAnswer = useCallback(
    (isCorrect: boolean) => {
      if (!currentItem || answers.length > currentIndex) return;
      const timeTakenMs = Date.now() - questionStartRef.current;

      // quality 评分：答对+快→5，答对→4，答错→1（自评"记得"=5，"不记得"=1）
      // PROG-04：5000ms（5 秒）快速作答阈值命名化，避免魔法数字
      const quality = isCorrect ? (timeTakenMs < QUICK_ANSWER_MS ? 5 : 4) : 1;
      const updated = markReviewItemReviewedToday(processReview(currentItem, quality));
      recordLearningAnswer({
        action: 'review', answerKey: `${reviewSessionId}:${sessionGenerationRef.current}:${currentItem.id}`,
        isCorrect, timeTakenMs, reviewItem: updated,
      });

      setAnswers((prev) => [
        ...prev,
        { itemId: currentItem.id, isCorrect, timeTakenMs },
      ]);
    },
    [answers.length, currentIndex, currentItem, recordLearningAnswer, reviewSessionId]
  );

  // 多选题：点击选项
  const handleSelectOption = useCallback(
    (idx: number) => {
      if (selectedOption !== null || !currentItem?.metadata?.options) return;
      setSelectedOption(idx);
      const option = currentItem.metadata.options[idx];
      const isCorrect = !!option?.isCorrect;
      submitAnswer(isCorrect);
    },
    [selectedOption, currentItem, submitAnswer]
  );

  // 自评模式：点击"记得 / 不记得"
  const handleSelfEval = useCallback(
    (isCorrect: boolean) => {
      if (!showAnswer) return; // 必须先显示答案
      submitAnswer(isCorrect);
    },
    [showAnswer, submitAnswer]
  );

  // 下一题 / 完成
  const handleNext = useCallback(() => {
    if (answers.length >= totalCount) {
      if (completedRef.current) return;
      completedRef.current = true; completeLearning({ action: 'review' }); setIsFinished(true); onReviewComplete?.();
    } else {
      setCurrentIndex((i) => i + 1);
      setShowAnswer(false); setSelectedOption(null); questionStartRef.current = Date.now();
    }
  }, [answers.length, totalCount, completeLearning, onReviewComplete]);

  // 关闭 Dialog
  const handleClose = useCallback(() => {
    onOpenChange(false);
  }, [onOpenChange]);

  const handleReviewSource = () => {
    if (!currentItem) return;
    const route = getReviewRoute(currentItem);
    const snapshot = createReviewResumeSnapshot({ items: [...todayItems], answers, currentIndex, selectedOption, showAnswer,
      elapsedMs: Math.max(0, Date.now() - sessionStartRef.current) });
    if (onReviewSource) onReviewSource(route, snapshot);
    else { onOpenChange(false); navigate(route); }
  };

  // 渲染模式判定
  const renderMode: 'multiple-choice' | 'self-eval' | 'minimal' = (() => {
    if (!currentItem) return 'minimal';
    if (currentItem.metadata?.options && currentItem.metadata.options.length > 0) {
      return 'multiple-choice';
    }
    if (currentItem.metadata?.front || currentItem.metadata?.back) {
      return 'self-eval';
    }
    return 'minimal';
  })();

  const hasAnswered = selectedOption !== null;
  const correctOptionIdx = currentItem?.metadata?.options?.findIndex((o) => o.isCorrect) ?? -1;

  // 空状态：今日无复习项
  if (todayItems.length === 0) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="bg-[var(--felt)] border-[var(--walnut-border)] text-[var(--ivory)]">
          <DialogHeader>
            <DialogTitle className="text-[var(--ivory)] flex items-center gap-2">
              <CircleCheck size={20} className="text-[var(--poker-success)]" />
              {t('review.empty.title', { defaultValue: '今日复习已完成 ✓' })}
            </DialogTitle>
            <DialogDescription className="text-[var(--ivory-muted)]">
              {t('review.empty.subtitle', {
                defaultValue: '今天没有待复习的内容，下次训练后再来吧！',
              })}
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end pt-2">
            <Button onClick={handleClose}>
              {t('common.ui.confirm', { defaultValue: '确认' })}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // 完成总结页
  if (isFinished) {
    const correctCount = answers.filter((a) => a.isCorrect).length;
    const totalTimeMs = Date.now() - sessionStartRef.current;
    const accuracy = answers.length > 0 ? (correctCount / answers.length) * 100 : 0;
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="bg-[var(--felt)] border-[var(--walnut-border)] text-[var(--ivory)]">
          <DialogHeader>
            <DialogTitle className="text-[var(--ivory)] flex items-center gap-2 justify-center">
              <Trophy size={24} className="text-[var(--brass-bright)]" />
              {t('review.complete.title', { defaultValue: '今日复习已完成 ✓' })}
            </DialogTitle>
            <DialogDescription className="text-[var(--ivory-muted)] text-center">
              {t('review.complete.subtitle', {
                defaultValue: '保持节奏，记忆会更牢固',
              })}
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-3 gap-3 py-2">
            <ReviewSummaryStat
              label={t('review.complete.total', { defaultValue: '总题数' })}
              value={`${answers.length}`}
            />
            <ReviewSummaryStat
              label={t('review.complete.correct', { defaultValue: '答对' })}
              value={`${correctCount}`}
              accent="green"
            />
            <ReviewSummaryStat
              label={t('review.complete.accuracy', { defaultValue: '正确率' })}
              value={`${accuracy.toFixed(0)}%`}
              accent="brass"
            />
          </div>

          <div className="text-center text-xs text-[var(--ivory-muted)] pt-1">
            {t('review.complete.duration', {
              defaultValue: '用时 {{sec}} 秒',
              sec: Math.round(totalTimeMs / 1000),
            })}
          </div>

          <div className="flex justify-end pt-3">
            <Button onClick={handleClose}>
              {t('common.ui.confirm', { defaultValue: '确认' })}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // 主复习界面
  const progressPercent = totalCount > 0 ? (answers.length / totalCount) * 100 : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-[var(--felt)] border-[var(--walnut-border)] text-[var(--ivory)] max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-[var(--ivory)] flex items-center gap-2">
            <RefreshCw size={20} className="text-[var(--brass-bright)]" />
            {t('review.title', { defaultValue: '今日复习' })}
            <span className="ml-1 px-2 py-0.5 text-xs font-medium rounded-full bg-[var(--brass)]/20 text-[var(--brass-bright)]">
              {currentIndex + 1} / {totalCount}
            </span>
          </DialogTitle>
          <DialogDescription className="text-[var(--ivory-muted)]">
            {t('review.subtitle', {
              defaultValue: '按类别混合复习，巩固长期记忆',
            })}
          </DialogDescription>
        </DialogHeader>

        <div className="h-1.5 bg-[var(--walnut-raised)] rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-[var(--brass)] to-[var(--poker-info)] rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${progressPercent}%` }}
            transition={transitionStandard}
          />
        </div>

        {currentItem && (
          <div className="space-y-4">
            {/* 分类标签 + 题干 */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span
                  className={`text-[11px] px-1.5 py-0.5 rounded ${
                    CATEGORY_COLORS[currentItem.category] ?? CATEGORY_COLORS.strategy
                  }`}
                >
                  {t(CATEGORY_LABELS[currentItem.category] ?? 'review.category.strategy')}
                </span>
                {/* label 与 front 同属一个复习项，共用 metadata.params 插值 */}
                <span className="min-w-0 truncate text-xs text-[var(--ivory-muted)]">
                  {t(currentItem.label, currentItem.metadata?.params ?? {})}
                </span>
              </div>

              <div className="p-3 rounded-lg bg-[var(--walnut-raised)]/30 border border-[var(--walnut-border)]/40">
                <p className="text-sm text-[var(--ivory)] leading-relaxed">
                  {currentItem.metadata?.front
                    ? t(currentItem.metadata.front, currentItem.metadata.params ?? {})
                    : t('review.defaultFront', {
                        defaultValue: '请回忆该知识点的关键内容，然后点击"显示答案"自评。',
                      })}
                </p>
              </div>
            </div>

            {/* 渲染模式：多选题 / 自评 / 退化自评 */}
            <AnimatePresence mode="wait">
              {renderMode === 'multiple-choice' && currentItem.metadata?.options ? (
                <motion.div
                  key="mc"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="space-y-2"
                >
                  {currentItem.metadata.options.map((opt, idx) => {
                    const isSelected = selectedOption === idx;
                    const isCorrectOpt = !!opt.isCorrect;
                    const showFeedback = hasAnswered;
                    let optionClass =
                      'border-[var(--walnut-border)] bg-[var(--walnut-raised)]/40 hover:bg-[var(--walnut-raised)]/70 hover:border-[var(--brass-muted)]/60';
                    if (showFeedback) {
                      if (isCorrectOpt) {
                        optionClass = 'border-[var(--poker-success)]/60 bg-[var(--poker-success)]/15 text-[var(--poker-success)]';
                      } else if (isSelected) {
                        optionClass = 'border-[var(--poker-danger)]/60 bg-[var(--poker-danger)]/15 text-[var(--danger-text)]';
                      } else {
                        optionClass = 'border-[var(--walnut-border)]/40 bg-[var(--walnut-raised)]/20 opacity-60';
                      }
                    }
                    return (
                      <Button variant="bare"
                        key={idx}
                        onClick={() => handleSelectOption(idx)}
                        disabled={hasAnswered}
                        className={`w-full text-left px-3 py-2.5 rounded-md border text-sm transition-all flex items-center justify-between gap-2 ${optionClass}`}
                      >
                        <span className="text-[var(--ivory)]">{t(opt.text ?? '', currentItem.metadata?.params ?? {})}</span>
                        {showFeedback && isCorrectOpt && (
                          <CircleCheck size={16} className="text-[var(--poker-success)] shrink-0" />
                        )}
                        {showFeedback && isSelected && !isCorrectOpt && (
                          <CircleX size={16} className="text-[var(--danger-text)] shrink-0" />
                        )}
                      </Button>
                    );
                  })}

                  {/* 选项解析（答对/答错后显示） */}
                  {hasAnswered && currentItem.metadata.options[selectedOption ?? correctOptionIdx]?.explanation && (
                    <div className="p-2.5 rounded-md bg-[var(--walnut-raised)]/40 border border-[var(--walnut-border)]/40 text-xs text-[var(--ivory-dim)]">
                      {t(currentItem.metadata.options[selectedOption ?? correctOptionIdx]?.explanation ?? '')}
                    </div>
                  )}
                </motion.div>
              ) : renderMode === 'self-eval' ? (
                <motion.div
                  key="self"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="space-y-2"
                >
                  {showAnswer ? (
                    <div className="p-3 rounded-lg bg-[var(--brass)]/10 border border-[var(--brass)]/30">
                      <div className="text-[11px] uppercase tracking-wider text-[var(--brass-bright)] mb-1">
                        {t('review.answerLabel', { defaultValue: '答案' })}
                      </div>
                      <p className="text-sm text-[var(--ivory)] leading-relaxed">
                        {currentItem.metadata?.back
                          ? t(currentItem.metadata.back, currentItem.metadata?.params ?? {})
                          : ''}
                      </p>
                    </div>
                  ) : (
                    <Button variant="bare"
                      onClick={() => setShowAnswer(true)}
                      className="w-full px-3 py-2.5 rounded-md border border-[var(--walnut-border)] bg-[var(--walnut-raised)]/40 hover:bg-[var(--walnut-raised)]/70 text-sm text-[var(--ivory)] flex items-center justify-center gap-2 transition-all"
                    >
                      <Eye size={16} className="text-[var(--brass-bright)]" />
                      {t('review.showAnswer', { defaultValue: '显示答案' })}
                    </Button>
                  )}

                  {/* 自评按钮（仅在显示答案后出现） */}
                  {showAnswer && (
                    <div className="grid grid-cols-2 gap-2">
                      <Button variant="bare"
                        onClick={() => handleSelfEval(false)}
                        className="px-3 py-2.5 rounded-md border border-[var(--poker-danger)]/40 bg-[var(--poker-danger-bg)] hover:bg-[var(--poker-danger)]/20 text-sm text-[var(--danger-text)] font-medium transition-all"
                      >
                        <CircleX size={16} className="inline mr-1" />
                        {t('review.forgot', { defaultValue: '不记得' })}
                      </Button>
                      <Button variant="bare"
                        onClick={() => handleSelfEval(true)}
                        className="px-3 py-2.5 rounded-md border border-[var(--poker-success)]/40 bg-[var(--poker-success-bg)] hover:bg-[var(--poker-success)]/20 text-sm text-[var(--poker-success)] font-medium transition-all"
                      >
                        <CircleCheck size={16} className="inline mr-1" />
                        {t('review.remembered', { defaultValue: '记得' })}
                      </Button>
                    </div>
                  )}
                </motion.div>
              ) : (
                // minimal 模式：仅展示 label，自评
                <motion.div
                  key="minimal"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="space-y-2"
                >
                  <div className="p-3 rounded-lg bg-[var(--walnut-raised)]/30 border border-[var(--walnut-border)]/40 text-sm text-[var(--ivory-dim)]">
                    {t('review.minimalHint', {
                      defaultValue: '请回忆该知识点的关键内容，自评是否记得。',
                    })}
                  </div>
                  {!showAnswer ? (
                    <Button variant="bare"
                      onClick={() => setShowAnswer(true)}
                      className="w-full px-3 py-2.5 rounded-md border border-[var(--walnut-border)] bg-[var(--walnut-raised)]/40 hover:bg-[var(--walnut-raised)]/70 text-sm text-[var(--ivory)] flex items-center justify-center gap-2"
                    >
                      <Eye size={16} className="text-[var(--brass-bright)]" />
                      {t('review.showAnswer', { defaultValue: '显示答案' })}
                    </Button>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <Button variant="bare"
                        onClick={() => handleSelfEval(false)}
                        className="px-3 py-2.5 rounded-md border border-[var(--poker-danger)]/40 bg-[var(--poker-danger-bg)] hover:bg-[var(--poker-danger)]/20 text-sm text-[var(--danger-text)] font-medium"
                      >
                        {t('review.forgot', { defaultValue: '不记得' })}
                      </Button>
                      <Button variant="bare"
                        onClick={() => handleSelfEval(true)}
                        className="px-3 py-2.5 rounded-md border border-[var(--poker-success)]/40 bg-[var(--poker-success-bg)] hover:bg-[var(--poker-success)]/20 text-sm text-[var(--poker-success)] font-medium"
                      >
                        {t('review.remembered', { defaultValue: '记得' })}
                      </Button>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
            {answers[currentIndex]?.isCorrect === false && (
              <div className="space-y-2 rounded-md border border-[var(--brass)]/25 bg-[var(--brass)]/10 p-3"><p role="status" className="text-xs leading-relaxed text-[var(--ivory-muted)]">{t('review.wrongFeedback')}</p>
                <Button variant="outline" onClick={handleReviewSource} className="min-h-11 gap-2"><BookOpen size={16} />{t('review.reviewSource')}</Button>
              </div>)}
            {(hasAnswered || (showAnswer && answers.length > currentIndex)) && (
              <Button
                onClick={handleNext}
                className="w-full"
              >
                {answers.length >= totalCount
                  ? t('review.finish', { defaultValue: '完成复习' })
                  : t('review.next', { defaultValue: '下一题' })}
                <ArrowRight size={16} className="ml-1" />
              </Button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
