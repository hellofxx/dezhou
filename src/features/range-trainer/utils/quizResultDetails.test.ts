import { describe, expect, it } from 'vitest';
import { buildQuizResultDetails } from './quizResultDetails';

const questions = [
  { hand: 'AA', correctAction: 'raise' },
  { hand: 'KK', correctAction: 'call' },
  { hand: 'QQ', correctAction: 'fold' },
  { hand: 'JJ', correctAction: 'raise' },
];

describe('buildQuizResultDetails', () => {
  it('只发布已作答明细，写入稳定 topic 并区分 wrong / timeout / 答对无 errorKind', () => {
    const details = buildQuizResultDetails({
      actionType: 'open',
      questions,
      answers: ['raise', 'timeout', null, 'fold'],
      isCorrect: [true, false, false, false],
      timePerQuestion: [1200, 5000, 0, 3000],
      relatedLessonIds: ['l1-hand-selection', undefined, 'l3-draws', 'l3-bluffing'],
    });

    expect(details).toHaveLength(3);
    expect(details[0]).toMatchObject({
      question: 'AA', topic: 'open', isCorrect: true, relatedLessonId: 'l1-hand-selection',
    });
    expect(details[0]!.errorKind).toBeUndefined();
    expect(details[1]).toMatchObject({ question: 'KK', topic: 'open', errorKind: 'timeout' });
    expect(details[1]!.relatedLessonId).toBeUndefined();
    expect(details[2]).toMatchObject({
      question: 'JJ', topic: 'open', errorKind: 'wrong', relatedLessonId: 'l3-bluffing',
    });
  });

  it('空输入与非超时错题的口径稳定', () => {
    expect(buildQuizResultDetails({ actionType: 'defend', questions: [], answers: [], isCorrect: [], timePerQuestion: [] })).toEqual([]);
    const [detail] = buildQuizResultDetails({
      actionType: 'defend',
      questions: [questions[0]!],
      answers: ['fold'],
      isCorrect: [false],
      timePerQuestion: [100],
    });
    expect(detail?.errorKind).toBe('wrong');
    expect(detail?.topic).toBe('defend');
  });
});
