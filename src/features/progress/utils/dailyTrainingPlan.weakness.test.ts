import { describe, expect, it } from 'vitest';
import { generateCrossModuleDailyPlan } from './dailyTrainingPlan';
import type { DailyRecommendation } from './dailyTrainingPlan';
import type { TrainingRecord } from '../types';

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.now();

function buildRecord(
  id: string,
  module: TrainingRecord['module'],
  correct: number,
  total: number,
  createdAt = NOW - 1000,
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

const weakCards = (plan: DailyRecommendation[]): DailyRecommendation[] =>
  plan.filter((recommendation) => recommendation.reason === 'weakSpot');

/** 每日计划不能保留第三套全历史弱项算法，必须复用 moduleWeakness 的 30 天 / ≥10 题口径。 */
describe('generateCrossModuleDailyPlan · 模块弱项统一口径', () => {
  it('无记录或样本不足 10 题时不出弱项卡（不再把未练模块自动钉成弱项）', () => {
    expect(weakCards(generateCrossModuleDailyPlan([], [], [], 0))).toEqual([]);
    const plan = generateCrossModuleDailyPlan([], [
      buildRecord('short', 'range-trainer', 0, 9),
      buildRecord('short-odds', 'pot-odds', 0, 9),
    ], [], 0);
    expect(weakCards(plan)).toEqual([]);
  });

  it('≥10 题且低于 80% 时按 moduleWeakness 选最弱区间卡并附正确率', () => {
    const plan = generateCrossModuleDailyPlan([], [
      buildRecord('range', 'range-trainer', 6, 10),
      buildRecord('odds', 'pot-odds', 8, 10),
    ], [], 0);
    expect(weakCards(plan)).toHaveLength(1);
    expect(weakCards(plan)[0]).toMatchObject({
      id: 'weak-range-trainer',
      type: 'range-quiz',
      reason: 'weakSpot',
      descParams: { accuracy: 60 },
    });
  });

  it('GTO / 谜题再弱也不遮蔽 range / odds 的弱项卡', () => {
    const plan = generateCrossModuleDailyPlan([], [
      buildRecord('gto', 'gto-simulator', 0, 30),
      buildRecord('puzzle', 'puzzle-trainer', 0, 30),
      buildRecord('range', 'range-trainer', 7, 10),
      buildRecord('odds', 'pot-odds', 9, 10),
    ], [], 0);
    expect(weakCards(plan).map((card) => card.id)).toEqual(['weak-range-trainer']);
  });

  it('30 天外低分不参与；近 30 天 90% 不再被全历史均值拖成弱项', () => {
    const plan = generateCrossModuleDailyPlan([], [
      buildRecord('old', 'range-trainer', 0, 100, NOW - 31 * DAY),
      buildRecord('recent', 'range-trainer', 9, 10),
    ], [], 0);
    expect(weakCards(plan)).toEqual([]);
  });

  it('多样性练习卡附带的正确率同样只取 30 天 / ≥10 题快照，不混入全历史均值', () => {
    const plan = generateCrossModuleDailyPlan([], [
      buildRecord('old', 'range-trainer', 0, 100, NOW - 31 * DAY),
      buildRecord('recent', 'range-trainer', 9, 10),
    ], [], 0);
    const practice = plan.find((card) => card.reason === 'dailyPractice' && card.type === 'range-quiz');

    expect(practice).toMatchObject({
      description: 'dashboard.dataPlan.descPracticeAccuracy',
      descParams: { accuracy: 90 },
    });
  });

  it('近 30 天样本不足 10 题时练习卡不附正确率（不退回全历史均值）', () => {
    const plan = generateCrossModuleDailyPlan([], [
      buildRecord('old', 'range-trainer', 0, 20, NOW - 40 * DAY),
      buildRecord('recent', 'range-trainer', 5, 5),
    ], [], 0);
    const practice = plan.find((card) => card.reason === 'dailyPractice' && card.type === 'range-quiz');

    expect(practice).toMatchObject({ description: 'dashboard.dataPlan.descPracticeNone' });
    expect(practice?.descParams).toBeUndefined();
  });
});
