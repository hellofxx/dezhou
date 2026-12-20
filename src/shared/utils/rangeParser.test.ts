import { describe, expect, it } from 'vitest';
import { getHandFromGrid } from './rangeParser';

describe('getHandFromGrid', () => {
  it('对子 / 上三角同花 / 下三角非同花按行列规则输出规范手牌', () => {
    expect(getHandFromGrid(0, 0)).toBe('AA');
    expect(getHandFromGrid(12, 12)).toBe('22');
    expect(getHandFromGrid(0, 1)).toBe('AKs');
    expect(getHandFromGrid(3, 2)).toBe('QJo');
    expect(getHandFromGrid(1, 0)).toBe('AKo');
  });
});
