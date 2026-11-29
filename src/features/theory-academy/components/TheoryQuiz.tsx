import { useState, useMemo, useEffect, useRef, useId } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, XCircle, ArrowRight, Flag, BookOpen } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { transitionFast } from '@/shared/utils/motion';
import { cn } from '@/shared/utils/cn';
import { Button } from '@/shared/components/ui/button';
import { FOCUS_RING } from '@/shared/components/ui/focusRing';
import { progressCommands } from '@/features/progress/api';
import { useTheoryStore } from '../store';
import { orderTheoryQuizQuestion } from '../utils/quizOrder';
import { resolveTheoryQuizQuestion } from '../utils/contentKeys';
import { getChapterDifficulty } from '../utils/theoryMeta';
import {
  drawQuizQuestions,
  getChapterAttemptNumber,
  getQuizDrawSize,
  isFirstChapterAttempt,
} from '../utils/quizDraw';
import type { TheoryChapter } from '../types';

interface TheoryQuizProps {
  chapter: TheoryChapter;
  /**
   * 全部题目作答完成时回调（score 0-100）。
   * wrongQuestionIds 为本次抽中且答错的稳定题 id 列表（供上层写入 SRS 复习队列）；
   * 仅作额外上报，不改变 score/correct/total 的判分口径。
   */
  onComplete: (
    score: number,
    correctAnswers: number,
    totalQuestions: number,
    wrongQuestionIds: string[],
  ) => void;
  /**
   * 答错解析内的「回顾本章」入口（Fix 3 反馈闭环）：回到完整阅读态。
   * 语义为弃本次作答进度（peek 补偿保进度对照）；重进时 attemptNumber 由 store 派生，
   * 同题同序，SRS/ELO 已作答时写入不重复。未注入时不渲染按钮。
   */
  onReview?: () => void;
}

/**
 * 章末小测：按 Level 抽题（T1–T3 抽 5 题 / T4–T9 抽 6 题，见 utils/quizDraw），
 * 选项经 quizOrder 重排后渲染（答案位置偏差治理）。
 *
 * 首次 / 练习二分（PRD §5.27.6）：
 * - 唯一判据是持久化的 `chapterAttempts[chapterId].attempts`（本次序号 = attempts + 1）；
 * - **首次作答**：每题作答经 progress.recordLearningAnswer（按章节 eloDimension）写入 ELO 与情绪；
 * - **重考（练习）**：不碰 ELO、不计入情绪计数，只把成绩交给上层写练习口径（bestScore / lastScore）；
 *   掌握度取首次成绩，故重考不可能把已掌握的章拉回待复习。
 *
 * 设计豁免（P0-B 2026-07-31 定性，登记于 TDD 5.9 反馈闭环系统）：
 * 章末小测为概念判断题、无 EV 语义，暂不接入五级判分体系
 * （沿用二元对错 + 解析），与 hand-history 不 emit 的豁免模式并列。
 */
export function TheoryQuiz({ chapter, onComplete, onReview }: TheoryQuizProps) {
  const { t } = useTranslation();
  const quizId = useId();
  const chapterAttempts = useTheoryStore((s) => s.progress.chapterAttempts);
  const flaggedQuestions = useTheoryStore((s) => s.progress.flaggedQuestions);
  const toggleFlagQuestion = useTheoryStore((s) => s.toggleFlagQuestion);

  // 本次作答序号（持久化单一事实源）→ 抽题种子与首次 / 练习判定都从这里取
  const attemptNumber = getChapterAttemptNumber(chapterAttempts, chapter.id);
  const isPractice = !isFirstChapterAttempt(chapterAttempts, chapter.id);
  const previousAttempt = chapterAttempts?.[chapter.id];

  // 渲染层 key 覆盖：先 t() 解析（key 缺失回退数据层中文），再抽题，最后重排选项
  // （数值升序 / id 稳定种子洗牌）——选项种子只依赖题 id，zh/en 顺序一致，源数据不变
  const orderedQuestions = useMemo(() => {
    const resolved = chapter.quiz.map((q) => resolveTheoryQuizQuestion(t, q));
    const drawn = drawQuizQuestions(resolved, {
      chapterId: chapter.id,
      attemptNumber,
      size: getQuizDrawSize(chapter.level),
    });
    return drawn.map((q) => orderTheoryQuizQuestion(q));
  }, [chapter.quiz, chapter.id, chapter.level, attemptNumber, t]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  // 答错的题 id（供上层写 SRS 复习队列）。用 ref 而非 state：只在事件处理器内追加、
  // 不参与渲染，且组件由上层 key={retryCount} 重挂载即可自然重置，无需手动清空。
  const wrongQuestionIdsRef = useRef<string[]>([]);

  // 防御：空题库（理论章节无小测）时自动按完成处理，避免 onComplete 永不触发导致卡死在空白小测页。
  // 用 effect 触发（而非渲染期调用父 setState）；完成后父组件切至 done 会卸载本组件，不会循环。
  // 正常由 theoryIntegrity 测试保证题量（standard / heads-up 8–12，short-deck 3–5），此为防御性兜底。
  // P1F-03：completedRef 一次性守卫（对齐 TrainingSession 防重入模式）——StrictMode 下 effect
  // 双跑不会重置 ref，onComplete 仅触发一次，避免 recordChapterAttempt 双调、训练事件双 emit。
  const isEmpty = orderedQuestions.length === 0;
  const completedRef = useRef(false);
  useEffect(() => {
    if (isEmpty && !completedRef.current) {
      completedRef.current = true;
      onComplete(100, 0, 0, []);
    }
  }, [isEmpty, onComplete]);

  const question = orderedQuestions[currentIndex];
  if (!question) return null;

  const isCorrect = selectedIndex === question.correctIndex;

  const handleSelect = (index: number) => {
    if (showExplanation) return;
    setSelectedIndex(index);
    setShowExplanation(true);
    const correct = index === question.correctIndex;
    if (correct) setCorrectCount((c) => c + 1);
    else wrongQuestionIdsRef.current = [...wrongQuestionIdsRef.current, question.id];
    progressCommands.recordLearningAnswer({
      action: isPractice ? 'theory-practice' : 'theory-first',
      answerKey: `${chapter.id}:${attemptNumber}:${quizId}:${question.id}`,
      isCorrect: correct,
      eloDimension: chapter.eloDimension,
      difficulty: getChapterDifficulty(chapter.level),
    });
  };

  const handleNext = () => {
    if (currentIndex < orderedQuestions.length - 1) {
      setCurrentIndex((i) => i + 1);
      setSelectedIndex(null);
      setShowExplanation(false);
    } else {
      // 最后一题：得分交由父组件（TheoryChapterView 的 done 阶段）统一展示
      const score = Math.round((correctCount / orderedQuestions.length) * 100);
      onComplete(score, correctCount, orderedQuestions.length, [...wrongQuestionIdsRef.current]);
    }
  };

  return (
    <div className="space-y-6">
      {/* 作答状态条：首次 / 练习口径 + 本次抽题数（练习态附带首次成绩作参照） */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-numeric text-[var(--ivory-muted)]">
        {isPractice ? (
          <>
            <span>{t('theory.quiz.attemptCount', { count: attemptNumber - 1 })}</span>
            <span aria-hidden="true">·</span>
            <span className="text-[var(--brass-text)]">{t('theory.quiz.practiceAttempt')}</span>
          </>
        ) : (
          <span className="text-[var(--ivory-dim)]">{t('theory.quiz.firstAttempt')}</span>
        )}
        <span aria-hidden="true">·</span>
        <span>{t('theory.quiz.drawCount', { count: orderedQuestions.length })}</span>
        {isPractice && previousAttempt && (
          <>
            <span aria-hidden="true">·</span>
            <span>
              {t('theory.quiz.firstScoreLabel')} {previousAttempt.firstScore}
            </span>
          </>
        )}
      </div>
      {isPractice && (
        <p className="rounded-lg border border-[var(--brass)]/30 bg-[var(--brass)]/10 px-3 py-2 text-xs text-[var(--ivory-dim)]">
          {t('theory.quiz.practiceBanner')}
        </p>
      )}

      <div
        className="flex items-center gap-1.5"
        role="progressbar"
        aria-valuenow={currentIndex + 1}
        aria-valuemin={1}
        aria-valuemax={orderedQuestions.length}
        aria-label={t('theory.quizProgress', { current: currentIndex + 1, total: orderedQuestions.length })}
      >
        {orderedQuestions.map((_, i) => (
          <div
            key={i}
            className={cn(
              'h-1.5 flex-1 rounded-full transition-colors',
              i < currentIndex
                ? 'bg-[var(--brass-bright)]'
                : i === currentIndex
                  ? 'bg-[var(--brass)]'
                  : 'bg-[var(--walnut-raised)]'
            )}
          />
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={currentIndex}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0 }}
          transition={transitionFast}
        >
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs text-[var(--ivory-muted)] font-numeric">
              {t('theory.quizProgress', { current: currentIndex + 1, total: orderedQuestions.length })}
            </p>
            <button
              onClick={() => toggleFlagQuestion(question.id)}
              aria-label={flaggedQuestions.includes(question.id) ? t('theory.flaggedQuestion') : t('theory.flagQuestion')}
              className={cn(
                'p-2 min-h-11 min-w-11 rounded transition-colors',
                FOCUS_RING,
                flaggedQuestions.includes(question.id)
                  ? 'text-[var(--poker-gold)] bg-[var(--poker-gold)]/15'
                  : 'text-[var(--ivory-muted)] hover:text-[var(--ivory)]'
              )}
            >
              <Flag className="w-4 h-4" />
            </button>
          </div>
          <h3 className="font-display text-[17px] text-[var(--ivory)] mb-5 leading-snug">
            {question.question}
          </h3>

          <div className="space-y-2.5">
            {question.options.map((option, index) => {
              const isSelected = selectedIndex === index;
              const isCorrectOption = index === question.correctIndex;
              return (
                <button
                  key={index}
                  onClick={() => handleSelect(index)}
                  disabled={showExplanation}
                  aria-label={t('theory.quiz.optionAria', { letter: String.fromCharCode(65 + index), option })}
                  className={cn(
                    'w-full text-left min-h-11 px-4 py-3 rounded-lg border text-sm transition-all duration-200',
                    FOCUS_RING,
                    !showExplanation &&
                      'border-[var(--walnut-border)] bg-[var(--felt)] hover:border-[var(--brass)]/50 hover:bg-[var(--felt-raised)]/40 text-[var(--ivory-dim)]',
                    showExplanation && isCorrectOption && 'border-[var(--poker-success)]/50 bg-[var(--poker-success-bg)] text-[var(--poker-success)]',
                    showExplanation && isSelected && !isCorrectOption && 'border-[var(--poker-danger)]/50 bg-[var(--poker-danger-bg)] text-[var(--danger-text)]',
                    showExplanation && !isSelected && !isCorrectOption &&
                      'border-[var(--walnut-border)]/50 bg-[var(--felt)]/50 text-[var(--ivory-muted)] opacity-60'
                  )}
                >
                  <span className="flex items-center gap-3">
                    <span className="w-5 h-5 rounded-full border border-current flex items-center justify-center text-[11px] shrink-0 font-numeric">
                      {String.fromCharCode(65 + index)}
                    </span>
                    {option}
                    {showExplanation && isCorrectOption && <CheckCircle2 className="w-4 h-4 ml-auto shrink-0" />}
                    {showExplanation && isSelected && !isCorrectOption && <XCircle className="w-4 h-4 ml-auto shrink-0" />}
                  </span>
                </button>
              );
            })}
          </div>

          {showExplanation && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={transitionFast}
              className={cn(
                'mt-4 rounded-lg p-4 text-sm leading-relaxed',
                isCorrect
                  ? 'bg-[var(--poker-success-bg)] border border-[var(--poker-success)]/30 text-[var(--poker-success)]/90'
                  : 'bg-[var(--poker-danger-bg)] border border-[var(--poker-danger)]/30 text-[var(--danger-text)]/90'
              )}
            >
              <p className="font-semibold mb-1">{isCorrect ? t('theory.quiz.correct') : t('theory.quiz.incorrect')}</p>
              <p>{question.explanation}</p>
              {!isCorrect && onReview ? (
                <div className="mt-3">
                  <Button variant="quiet" size="sm" onClick={onReview}>
                    <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    {t('theory.quiz.reviewChapter')}
                  </Button>
                </div>
              ) : null}
            </motion.div>
          )}

          {showExplanation && (
            <div className="mt-5 flex justify-end">
              <Button variant="default" onClick={handleNext} className="min-h-11">
                {currentIndex < orderedQuestions.length - 1 ? t('theory.quiz.next') : t('theory.quiz.viewResult')}
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
