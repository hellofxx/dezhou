/**
 * 两院共用的掌握度阈值与状态判定（展示层，不门禁）。
 *
 * 唯一事实源：≥80 已掌握，60–79 通过，<60 待复习。
 * 只做分数到掌握度结论的映射，不读写成绩、不参与解锁或完成判定。
 */
import type { MasteryState } from '@/shared/types/academy';

export const ACADEMY_MASTERY_THRESHOLDS = { mastered: 80, passing: 60 } as const;

export interface MasteryThresholds {
  mastered: number;
  passing: number;
}

export function getMasteryState(
  score: number | undefined,
  thresholds: MasteryThresholds = ACADEMY_MASTERY_THRESHOLDS,
): MasteryState {
  if (typeof score !== 'number') return 'untested';
  if (score >= thresholds.mastered) return 'mastered';
  if (score >= thresholds.passing) return 'passing';
  return 'needsReview';
}
