import { describe, expect, it } from 'vitest';
import { transferPracticeMode, transferPracticeRoute } from './transferPractice';

describe('transferPractice', () => {
  it('preflop 维度走 range 模式', () => {
    expect(transferPracticeMode('l1-position')).toBe('range');
    expect(transferPracticeRoute('l1-position')).toBe('/quick?quick=true&mode=range');
  });

  it.each(['l1-bankroll', 'l1-basics', 'unknown-lesson-id'])('非 preflop 维度（%s）统一走 mixed 模式', (lessonId) => {
    expect(transferPracticeMode(lessonId)).toBe('mixed');
    expect(transferPracticeRoute(lessonId)).toBe('/quick?quick=true&mode=mixed');
  });
});
