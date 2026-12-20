import type { HandNotation } from '@/shared/types/poker';
import { GRID_RANKS } from '@/shared/constants/poker';

/**
 * 从行列索引获取手牌表示
 */
export function getHandFromGrid(row: number, col: number): HandNotation {
  if (row === col) {
    // 对子
    return `${GRID_RANKS[row]}${GRID_RANKS[col]}`;
  }

  if (col > row) {
    // 上三角 = 同花
    return `${GRID_RANKS[row]}${GRID_RANKS[col]}s`;
  }

  // 下三角 = 非同花
  return `${GRID_RANKS[col]}${GRID_RANKS[row]}o`;
}
