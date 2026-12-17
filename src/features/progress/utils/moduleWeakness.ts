import type { TrainingRecord } from '../types';

export const TRAINING_MODULE_IDS = [
  'range-trainer',
  'pot-odds',
  'gto-simulator',
  'puzzle-trainer',
] as const;

export type TrainingModuleId = (typeof TRAINING_MODULE_IDS)[number];

export interface ModuleWeaknessSnapshot {
  module: TrainingModuleId;
  accuracy: number;
  totalQuestions: number;
  lastPlayedAt: number;
  windowDays: number;
}

export const MODULE_WEAKNESS_WINDOW_DAYS = 30;
export const MODULE_WEAKNESS_MIN_QUESTIONS = 10;

const MODULE_ORDER = new Map<TrainingModuleId, number>(
  TRAINING_MODULE_IDS.map((module, index) => [module, index]),
);

function isTrainingModule(module: string): module is TrainingModuleId {
  return MODULE_ORDER.has(module as TrainingModuleId);
}

/** 同一口径的候选快照（已按正确率 / 题量 / 最近时间 / 模块顺序排序）；消费方需要筛选子集时使用。 */
export function getModuleWeaknessRanking(
  records: readonly TrainingRecord[],
  now: number = Date.now(),
): ModuleWeaknessSnapshot[] {
  const cutoff = now - MODULE_WEAKNESS_WINDOW_DAYS * 24 * 60 * 60 * 1000;
  const byModule = new Map<TrainingModuleId, {
    total: number;
    correct: number;
    lastPlayedAt: number;
  }>();

  for (const record of records) {
    if (record.createdAt < cutoff || !isTrainingModule(record.module)) continue;
    const stats = byModule.get(record.module) ?? {
      total: 0,
      correct: 0,
      lastPlayedAt: record.createdAt,
    };
    stats.total += record.result.totalQuestions;
    stats.correct += record.result.correctAnswers;
    stats.lastPlayedAt = Math.max(stats.lastPlayedAt, record.createdAt);
    byModule.set(record.module, stats);
  }

  return [...byModule.entries()]
    .filter(([, stats]) => stats.total >= MODULE_WEAKNESS_MIN_QUESTIONS)
    .toSorted(([moduleA, statsA], [moduleB, statsB]) =>
      statsA.correct / statsA.total - statsB.correct / statsB.total ||
      statsB.total - statsA.total ||
      statsB.lastPlayedAt - statsA.lastPlayedAt ||
      MODULE_ORDER.get(moduleA)! - MODULE_ORDER.get(moduleB)!
    )
    .map(([module, stats]): ModuleWeaknessSnapshot => ({
      module,
      accuracy: stats.correct / stats.total,
      totalQuestions: stats.total,
      lastPlayedAt: stats.lastPlayedAt,
      windowDays: MODULE_WEAKNESS_WINDOW_DAYS,
    }));
}

export function getModuleWeakness(
  records: readonly TrainingRecord[],
  now: number = Date.now(),
): ModuleWeaknessSnapshot | null {
  return getModuleWeaknessRanking(records, now)[0] ?? null;
}
