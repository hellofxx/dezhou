import { describe, expect, it } from 'vitest';
import type { TrainingRecord } from '@/shared/types/training';
import type { QuestionResult } from '@/shared/types/common';
import {
  buildLearningEffectReport,
  LEARNING_EFFECT_MIN_QUESTIONS,
  LEARNING_EFFECT_WINDOW_DAYS,
} from './learningEffectReport';

const NOW = Date.UTC(2026, 11, 17, 12);
const DAY = 24 * 60 * 60 * 1000;
const WINDOW = LEARNING_EFFECT_WINDOW_DAYS * DAY;

function detail(topic?: string): QuestionResult {
  return {
    question: 'q', isCorrect: false, timeTaken: 1000, userAnswer: 'a', correctAnswer: 'b',
    ...(topic ? { topic } : {}),
  };
}

function record(
  id: string,
  module: TrainingRecord['module'],
  correct: number,
  total: number,
  createdAt: number,
  details: QuestionResult[] = [],
): TrainingRecord {
  return {
    id, module, mode: 'quiz', createdAt,
    result: {
      sessionId: id, module, totalQuestions: total, correctAnswers: correct,
      accuracy: total > 0 ? correct / total : 0, averageTime: 4000, timestamp: createdAt, details,
    },
  };
}

describe('buildLearningEffectReport', () => {
  it('无记录时 accuracy / delta / coverage 用 null，不展示伪 0% 或提升', () => {
    const report = buildLearningEffectReport([], NOW);
    expect(report.recent).toEqual({ sessions: 0, totalQuestions: 0, correctAnswers: 0, accuracy: null });
    expect(report.previous.accuracy).toBeNull();
    expect(report.accuracyDeltaPoints).toBeNull();
    expect(report.weakestModule).toBeNull();
    expect(report.detailCoverage).toEqual({ tagged: 0, total: 0, ratio: null });
  });

  it('四训练模块按 14 天窗口切分，前窗与边界点归属明确，非训练模块不计入', () => {
    const report = buildLearningEffectReport([
      record('recent-edge', 'range-trainer', 6, 10, NOW - WINDOW),
      record('recent', 'pot-odds', 7, 10, NOW - 1000),
      record('previous-edge', 'gto-simulator', 4, 10, NOW - WINDOW - 1),
      record('previous-start', 'puzzle-trainer', 3, 10, NOW - WINDOW * 2),
      record('too-old', 'range-trainer', 0, 100, NOW - WINDOW * 2 - 1),
      record('non-training', 'strategy-academy', 0, 100, NOW - 1000),
    ], NOW);

    expect(report.recent).toMatchObject({ sessions: 2, totalQuestions: 20, correctAnswers: 13 });
    expect(report.previous).toMatchObject({ sessions: 2, totalQuestions: 20, correctAnswers: 7 });
    expect(report.accuracyDeltaPoints).toBe(30);
    expect(report.detailCoverage).toEqual({ tagged: 0, total: 0, ratio: null });
  });

  it('任一窗口不足 10 题时不下 delta 结论；最近 14 天 90% 仍是有效正确率', () => {
    const insufficient = buildLearningEffectReport([
      record('recent', 'range-trainer', 9, 10, NOW - 1000),
      record('previous', 'range-trainer', 9, LEARNING_EFFECT_MIN_QUESTIONS - 1, NOW - WINDOW - 1),
    ], NOW);
    expect(insufficient.recent.accuracy).toBe(0.9);
    expect(insufficient.accuracyDeltaPoints).toBeNull();

    const enough = buildLearningEffectReport([
      record('recent', 'range-trainer', 9, 10, NOW - 1000),
      record('previous', 'range-trainer', 5, 10, NOW - WINDOW - 1),
    ], NOW);
    expect(enough.accuracyDeltaPoints).toBe(40);
  });

  it('详情覆盖按训练模块统计 topic；weakest 复用 moduleWeakness 的 30 天口径', () => {
    const report = buildLearningEffectReport([
      record('recent', 'range-trainer', 6, 10, NOW - 1000, [detail('open'), detail()]),
      record('previous', 'pot-odds', 8, 10, NOW - WINDOW - 1, [detail('outs')]),
      record('non-training', 'theory-academy', 0, 10, NOW - 1000, [detail('theory')]),
    ], NOW);
    expect(report.detailCoverage).toEqual({ tagged: 2, total: 3, ratio: 2 / 3 });
    expect(report.weakestModule).toMatchObject({ module: 'range-trainer', accuracy: 0.6 });
  });
});
