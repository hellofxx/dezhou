/**
 * AcademyQuizExplanation — 答题后的解析框（理论 / 策略两院共用）。
 *
 * correct / wrong 走 success / danger 底色并保留淡入；neutral 是理论检查点与定级测试的
 * 中性灰盒（原本无动效，此处保持静态，避免给既有页面引入新动画）。
 *
 * 零 i18n：标题文案、解析正文与附加操作（回顾门等）由消费者以 children 注入。
 */
import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { MOTION_DURATION, MOTION_EASE } from '@/shared/utils/motion';
import { cn } from '@/shared/utils/cn';

export type QuizExplanationTone = 'correct' | 'wrong' | 'neutral';

export interface AcademyQuizExplanationProps {
  tone: QuizExplanationTone;
  children: ReactNode;
  className?: string;
}

export function AcademyQuizExplanation({ tone, children, className }: AcademyQuizExplanationProps) {
  const classes = cn(
    'rounded-lg p-4 text-sm leading-relaxed',
    tone === 'correct' &&
      'bg-[var(--poker-success-bg)] border border-[var(--poker-success)]/30 text-[var(--poker-success)]/90',
    tone === 'wrong' &&
      'bg-[var(--poker-danger-bg)] border border-[var(--poker-danger)]/30 text-[var(--danger-text)]/90',
    tone === 'neutral' && 'border border-[var(--walnut-border)] bg-[var(--felt)]/40 text-[var(--ivory-dim)]',
    className,
  );

  if (tone === 'neutral') return <div className={classes}>{children}</div>;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: MOTION_DURATION.fast, ease: MOTION_EASE.out }}
      className={classes}
    >
      {children}
    </motion.div>
  );
}
