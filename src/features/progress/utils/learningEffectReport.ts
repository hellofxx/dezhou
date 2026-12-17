import type { TrainingRecord } from '@/shared/types/training';
import { getModuleWeakness, TRAINING_MODULE_IDS, type ModuleWeaknessSnapshot } from './moduleWeakness';
import { getLearningWeakness, type TopicWeakness } from './learningWeakness';

export const LEARNING_EFFECT_WINDOW_DAYS = 14;
export const LEARNING_EFFECT_MIN_QUESTIONS = 10;

export interface LearningEffectWindow {
  sessions: number;
  totalQuestions: number;
  correctAnswers: number;
  /** 该窗口无题时为 null，禁止展示伪 0%。 */
  accuracy: number | null;
}

export interface LearningEffectReport {
  windowDays: number;
  minQuestions: number;
  recent: LearningEffectWindow;
  previous: LearningEffectWindow;
  /** 两个窗口都达到最小样本时才比较（百分点，1 位小数）。 */
  accuracyDeltaPoints: number | null;
  weakestModule: ModuleWeaknessSnapshot | null;
  weakestTopics: TopicWeakness[];
  detailCoverage: { tagged: number; total: number; ratio: number | null };
}

const DAY_MS = 24 * 60 * 60 * 1000;
const TRAINING_MODULES = new Set<string>(TRAINING_MODULE_IDS);

function summarizeWindow(
  records: readonly TrainingRecord[],
  start: number,
  endExclusive: number,
): LearningEffectWindow {
  const selected = records.filter((record) => record.createdAt >= start && record.createdAt < endExclusive);
  const totalQuestions = selected.reduce((sum, record) => sum + record.result.totalQuestions, 0);
  const correctAnswers = selected.reduce((sum, record) => sum + record.result.correctAnswers, 0);
  return {
    sessions: selected.length,
    totalQuestions,
    correctAnswers,
    accuracy: totalQuestions > 0 ? correctAnswers / totalQuestions : null,
  };
}

/**
 * 本地学习效果报告：四训练模块、近 14 天对比前 14 天；全部从现有记录派生，不新增 store。
 * 样本不足时 delta 为 null，由 UI 明确提醒而不下结论。
 */
export function buildLearningEffectReport(
  records: readonly TrainingRecord[],
  now: number = Date.now(),
): LearningEffectReport {
  const trainingRecords = records.filter((record) => TRAINING_MODULES.has(record.module));
  const windowMs = LEARNING_EFFECT_WINDOW_DAYS * DAY_MS;
  const recent = summarizeWindow(trainingRecords, now - windowMs, now + 1);
  const previous = summarizeWindow(trainingRecords, now - windowMs * 2, now - windowMs);
  const comparable = recent.totalQuestions >= LEARNING_EFFECT_MIN_QUESTIONS
    && previous.totalQuestions >= LEARNING_EFFECT_MIN_QUESTIONS
    && recent.accuracy !== null && previous.accuracy !== null;
  const details = trainingRecords.flatMap((record) => record.result.details);
  const tagged = details.filter((detail) =>
    typeof detail?.topic === 'string' && detail.topic.trim().length > 0).length;

  return {
    windowDays: LEARNING_EFFECT_WINDOW_DAYS,
    minQuestions: LEARNING_EFFECT_MIN_QUESTIONS,
    recent,
    previous,
    accuracyDeltaPoints: comparable
      ? Math.round((recent.accuracy! - previous.accuracy!) * 1000) / 10
      : null,
    weakestModule: getModuleWeakness(trainingRecords, now),
    weakestTopics: getLearningWeakness(trainingRecords, now).topics,
    detailCoverage: {
      tagged,
      total: details.length,
      ratio: details.length > 0 ? tagged / details.length : null,
    },
  };
}
