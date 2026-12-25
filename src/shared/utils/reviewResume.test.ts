import { describe, expect, it } from 'vitest';
import type { ReviewItem } from './spacedRepetition';
import { createReviewResumeSnapshot, readReviewResume, type ReviewResumeSnapshot } from './reviewResume';

function item(id: string): ReviewItem {
  return {
    id, label: id, category: 'range', easeFactor: 2.5, interval: 1, repetitions: 0,
    nextReviewDate: '2026-01-01',
    metadata: { front: id + ' front', options: [{ text: 'A', isCorrect: false }, { text: 'B', isCorrect: true }] },
  };
}

function snapshot(): ReviewResumeSnapshot {
  return {
    items: [item('q1'), item('q2')],
    answers: [{ itemId: 'q1', isCorrect: false, timeTakenMs: 1200 }],
    currentIndex: 0, selectedOption: 0, showAnswer: false, elapsedMs: 4200,
  };
}

describe('reviewResume 导航态快照', () => {
  it('校验并读出合法的本轮续跑快照', () => {
    const s = snapshot();
    expect(readReviewResume({ reviewResume: s, from: 'other' })).toBe(s);
  });

  it('接受末题且所有答案都已记录的快照', () => {
    const s = snapshot();
    s.currentIndex = 1; s.showAnswer = true; s.selectedOption = null;
    s.answers.push({ itemId: 'q2', isCorrect: true, timeTakenMs: 800 });
    expect(readReviewResume({ reviewResume: s })?.answers).toHaveLength(2);
  });

  it('创建快照时复制题目和作答记录，不共享可变数组', () => {
    const s = snapshot();
    const copy = createReviewResumeSnapshot(s);
    expect(copy).not.toBe(s);
    expect(copy.items).not.toBe(s.items);
    expect(copy.answers).not.toBe(s.answers);
    expect(copy.answers[0]).not.toBe(s.answers[0]);
    copy.items[0] = item('other');
    copy.answers[0]!.isCorrect = true;
    expect(s.items[0]!.label).toBe('q1');
    expect(s.answers[0]!.isCorrect).toBe(false);
  });

  it('忽略外来或损坏的导航态，绝不抛错', () => {
    const base = snapshot();
    const cases: unknown[] = [
      null, undefined, [], 'review', {}, { reviewResume: null },
      { reviewResume: { ...base, items: [] } },
      { reviewResume: { ...base, items: [{ label: '缺少 id' }] } },
      { reviewResume: { ...base, currentIndex: 2 } },
      { reviewResume: { ...base, currentIndex: 0.5 } },
      { reviewResume: { ...base, answers: [{ itemId: 'q2', isCorrect: false, timeTakenMs: 1 }] } },
      { reviewResume: { ...base, answers: [{ itemId: 'q1', isCorrect: false, timeTakenMs: -1 }] } },
      { reviewResume: { ...base, answers: [...base.answers, { itemId: 'q2', isCorrect: true, timeTakenMs: 1 }] } },
      { reviewResume: { ...base, selectedOption: -1 } },
      { reviewResume: { ...base, selectedOption: 1.5 } },
      { reviewResume: { ...base, selectedOption: 2 } },
      { reviewResume: { ...base, selectedOption: 0, answers: [] } },
      { reviewResume: { ...base, selectedOption: 0, answers: [...base.answers, { itemId: 'q2', isCorrect: true, timeTakenMs: 1 }] } },
      { reviewResume: { ...base, currentIndex: 1, selectedOption: null, answers: [] } },
      { reviewResume: { ...base, showAnswer: 'false' } },
      { reviewResume: { ...base, elapsedMs: Number.POSITIVE_INFINITY } },
      { reviewResume: { ...base, elapsedMs: Number.NaN } },
    ];
    for (const state of cases) expect(readReviewResume(state)).toBeNull();
  });
});
