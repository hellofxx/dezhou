import type { TrainingResult } from '@/shared/types/common';

export type LearningActionKind =
  | 'training'
  | 'puzzle'
  | 'quick-drill'
  | 'course-first'
  | 'course-practice'
  | 'theory-first'
  | 'theory-practice'
  | 'checkpoint-first'
  | 'review'
  | 'onboarding-drill';

/**
 * 训练记录（跨模块事件总线载荷 + progress 持久化）
 *
 * PLAT-01 修复：类型从 features/progress/types 下沉到 shared，
 * 使 progress 内部事件总线与持久化记录共享同一跨模块契约。
 */
export interface TrainingRecord {
  id: string;
  module: 'range-trainer' | 'pot-odds' | 'gto-simulator' | 'strategy-academy' | 'puzzle-trainer' | 'hand-history' | 'theory-academy';
  mode: string;              // 'quiz', 'practice', etc.
  result: TrainingResult;
  /** 新记录显式标记学习动作；旧记录缺省时按 legacy-unknown 处理，不从 mode 猜测。 */
  learningAction?: LearningActionKind;
  createdAt: number;         // timestamp
}
