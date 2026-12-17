import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import LearningEffectReport from './LearningEffectReport';
import type { TrainingRecord } from '@/shared/types/training';
import type { QuestionResult } from '@/shared/types/common';

const NOW = Date.UTC(2026, 11, 17, 12);
const DAY = 24 * 60 * 60 * 1000;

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

afterEach(cleanup);

describe('LearningEffectReport 本地报告', () => {
  it('无记录时只展示空态，不显示百分比或提升结论', () => {
    const { getByRole, getByText, queryByText } = render(
      <LearningEffectReport records={[]} now={NOW} />,
    );
    expect(getByRole('heading', { name: '近 14 天学习效果' })).toBeTruthy();
    expect(getByText('完成一组训练后，这里会显示正确率变化与弱项。')).toBeTruthy();
    expect(queryByText('0%')).toBeNull();
  });

  it('有对比样本时展示两窗口正确率、百分点变化、当前关注与主题覆盖', () => {
    const records = [
      record('recent-range', 'range-trainer', 8, 10, NOW - 1000, [detail('open'), detail()]),
      record('recent-odds', 'pot-odds', 6, 10, NOW - 2000, [detail('outs'), detail('outs'), detail()]),
      record('previous', 'pot-odds', 5, 10, NOW - 14 * DAY - 1, []),
    ];
    const { getByRole, getByText } = render(<LearningEffectReport records={records} now={NOW} />);

    expect(getByRole('heading', { name: '近 14 天学习效果' })).toBeTruthy();
    expect(getByText('70%')).toBeTruthy();
    expect(getByText('50%')).toBeTruthy();
    expect(getByText('较前 14 天 +20.0 个百分点')).toBeTruthy();
    expect(getByText(/赔率计算器 · 55%/)).toBeTruthy();
    expect(getByText('3 / 5 条明细')).toBeTruthy();
  });

  it('对比样本不足时明确提示，不虚构变化值', () => {
    const records = [record('recent', 'range-trainer', 6, 10, NOW - 1000)];
    const { getByText } = render(<LearningEffectReport records={records} now={NOW} />);
    expect(getByText('两段各需至少 10 题才比较')).toBeTruthy();
  });
});
