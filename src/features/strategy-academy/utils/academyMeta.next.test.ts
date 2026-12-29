import { describe, expect, it } from 'vitest';
import { getNextLessonSummary } from './academyMeta';

describe('academyMeta.getNextLessonSummary 可访问性过滤', () => {
  it('未传可访问集合时按同变体目录顺序返回下一课', () => {
    expect(getNextLessonSummary('l1-basics')?.id).toBe('l1-position');
  });

  it('下一课不在可访问集合内时返回 undefined，避免未解锁下一课抢占主 CTA', () => {
    expect(getNextLessonSummary('l1-basics', new Set(['l1-basics']))).toBeUndefined();
    expect(getNextLessonSummary('l1-basics', new Set(['l1-basics', 'l1-position']))?.id).toBe('l1-position');
  });
});
