import { describe, expect, it } from 'vitest';
import type { TrainingRecord } from '../types';
import {
  getModuleWeakness,
  getModuleWeaknessRanking,
  MODULE_WEAKNESS_MIN_QUESTIONS,
  MODULE_WEAKNESS_WINDOW_DAYS,
} from './moduleWeakness';

const NOW = new Date('2026-11-27T12:00:00Z').getTime();
const DAY = 24 * 60 * 60 * 1000;

function buildRecord(
  id: string,
  module: TrainingRecord['module'],
  correct: number,
  total: number,
  createdAt = NOW,
): TrainingRecord {
  return {
    id,
    module,
    mode: 'quiz',
    createdAt,
    result: {
      sessionId: id,
      module,
      totalQuestions: total,
      correctAnswers: correct,
      accuracy: total > 0 ? correct / total : 0,
      averageTime: 4000,
      timestamp: createdAt,
      details: [],
    },
  };
}

describe('getModuleWeakness', () => {
  it('ranking 返回全部达标候选并保持与 getModuleWeakness 相同的排序口径', () => {
    const ranking = getModuleWeaknessRanking([
      buildRecord('range', 'range-trainer', 6, 10),
      buildRecord('odds', 'pot-odds', 8, 10),
      buildRecord('gto', 'gto-simulator', 5, 10),
      buildRecord('short', 'puzzle-trainer', 0, 9),
    ], NOW);
    expect(ranking.map((item) => item.module)).toEqual([
      'gto-simulator', 'range-trainer', 'pot-odds',
    ]);
    expect(getModuleWeakness([
      buildRecord('range', 'range-trainer', 6, 10),
      buildRecord('odds', 'pot-odds', 8, 10),
      buildRecord('gto', 'gto-simulator', 5, 10),
    ], NOW)?.module).toBe('gto-simulator');
  });

  it('没有足量训练记录时返回 null', () => {
    expect(getModuleWeakness([], NOW)).toBeNull();
    expect(getModuleWeakness([
      buildRecord('short', 'range-trainer', 0, MODULE_WEAKNESS_MIN_QUESTIONS - 1),
    ], NOW)).toBeNull();
  });

  it('按题量加权选择近 30 天正确率最低的训练模块', () => {
    const result = getModuleWeakness([
      buildRecord('range-a', 'range-trainer', 8, 10),
      buildRecord('range-b', 'range-trainer', 0, 10),
      buildRecord('odds', 'pot-odds', 9, 20),
      buildRecord('gto', 'gto-simulator', 10, 10),
    ], NOW);

    expect(result).toMatchObject({
      module: 'range-trainer',
      accuracy: 0.4,
      totalQuestions: 20,
      lastPlayedAt: NOW,
      windowDays: MODULE_WEAKNESS_WINDOW_DAYS,
    });
  });

  it('不把非训练模块或 30 天前的低正确率算作弱项', () => {
      const result = getModuleWeakness([
        buildRecord('theory', 'theory-academy', 0, 100),
        buildRecord('academy', 'strategy-academy', 0, 100),
        buildRecord('history', 'hand-history', 0, 100),
        buildRecord('old', 'puzzle-trainer', 0, 100, NOW - 31 * DAY),
        buildRecord('puzzle', 'puzzle-trainer', 5, 10),
      ], NOW);

      expect(result?.module).toBe('puzzle-trainer');
      expect(result?.accuracy).toBe(0.5);
    });

  it('30 天边界记录仍参与统计', () => {
    const result = getModuleWeakness([
      buildRecord('boundary', 'pot-odds', 3, 10, NOW - MODULE_WEAKNESS_WINDOW_DAYS * DAY),
    ], NOW);

    expect(result?.module).toBe('pot-odds');
  });

  it('同正确率时依次按题量、最近训练时间、固定模块顺序决胜', () => {
    const byVolume = getModuleWeakness([
      buildRecord('range', 'range-trainer', 5, 10),
      buildRecord('odds', 'pot-odds', 10, 20),
    ], NOW);
    expect(byVolume?.module).toBe('pot-odds');

    const byRecency = getModuleWeakness([
      buildRecord('range', 'range-trainer', 5, 10, NOW - DAY),
      buildRecord('odds', 'pot-odds', 5, 10),
    ], NOW);
    expect(byRecency?.module).toBe('pot-odds');

    const byOrder = getModuleWeakness([
      buildRecord('odds', 'pot-odds', 5, 10),
      buildRecord('range', 'range-trainer', 5, 10),
    ], NOW);
    expect(byOrder?.module).toBe('range-trainer');
  });
});
