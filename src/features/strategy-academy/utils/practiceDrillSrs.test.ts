import { describe, expect, it } from 'vitest';
import { buildPracticeDrillReviewItem } from './practiceDrillSrs';
import type { PracticeQuestion } from '../types';

const question: PracticeQuestion = {
  id: 'l1-basics-p1',
  scenario: {
    heroHand: ['Ah', 'Kh'],
    heroPosition: 'BTN',
    previousActions: [],
    street: 'preflop',
    potSize: 1.5,
    effectiveStack: 100,
  },
  options: [
    { action: 'Fold', isCorrect: false, explanation: 'bad' },
    { action: 'Raise', isCorrect: true, explanation: 'good' },
  ],
  difficulty: 'beginner',
};

describe('buildPracticeDrillReviewItem', () => {
  it('id / label / front / options 使用稳定题 id 与 i18n key，并保留原选项索引', () => {
    const item = buildPracticeDrillReviewItem(question, 'l1-basics');
    expect(item.id).toBe('strategy:l1-basics-p1');
    expect(item.label).toBe('academy.practice.srsLabel');
    expect(item.category).toBe('strategy');
    expect(item.metadata).toMatchObject({
      source: 'strategy',
      route: '/lesson/l1-basics',
      front: 'academy.practice.srsFront',
      params: { position: 'BTN', hand: 'Ah Kh', pot: 1.5 },
      difficulty: 'beginner',
      back: 'academy.lessonPractice.l1-basics-p1.option.1.explanation',
    });
    expect(item.metadata?.options).toEqual([
      {
        text: 'academy.lessonPractice.l1-basics-p1.option.0.action',
        isCorrect: false,
        explanation: 'academy.lessonPractice.l1-basics-p1.option.0.explanation',
      },
      {
        text: 'academy.lessonPractice.l1-basics-p1.option.1.action',
        isCorrect: true,
        explanation: 'academy.lessonPractice.l1-basics-p1.option.1.explanation',
      },
    ]);
  });

  it('没有课时回链时落 /academy，避免拼出死链', () => {
    expect(buildPracticeDrillReviewItem(question).metadata?.route).toBe('/academy');
  });
});
