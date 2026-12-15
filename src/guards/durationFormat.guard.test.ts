import { describe, expect, it } from 'vitest';
import { STANDARD_LEVEL_SUMMARIES } from '@/features/strategy-academy/data/lessons/manifest/standard';
import { SHORT_DECK_LEVEL_SUMMARIES } from '@/features/strategy-academy/data/lessons/manifest/short-deck';
import { HEADS_UP_LEVEL_SUMMARIES } from '@/features/strategy-academy/data/lessons/manifest/heads-up';
import {
  STANDARD_LEVEL_SUMMARIES as THEORY_STANDARD,
  SHORT_DECK_LEVEL_SUMMARIES as THEORY_SHORT_DECK,
  HEADS_UP_LEVEL_SUMMARIES as THEORY_HEADS_UP,
} from '@/features/theory-academy/data/levels/manifest';

const DURATION = /^\d+ min$/;

describe('课时/章节时长格式统一', () => {
  it('策略学院三变体课时时长均为 N min', () => {
    const bad: string[] = [];
    for (const level of [
      ...STANDARD_LEVEL_SUMMARIES,
      ...SHORT_DECK_LEVEL_SUMMARIES,
      ...HEADS_UP_LEVEL_SUMMARIES,
    ]) {
      for (const lesson of level.lessons) {
        if (!DURATION.test(lesson.duration)) bad.push(`${lesson.id}=${lesson.duration}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('理论学院三变体章节时长均为 N min', () => {
    const bad: string[] = [];
    for (const level of [...THEORY_STANDARD, ...THEORY_SHORT_DECK, ...THEORY_HEADS_UP]) {
      for (const chapter of level.chapters) {
        if (!DURATION.test(chapter.duration)) bad.push(`${chapter.id}=${chapter.duration}`);
      }
    }
    expect(bad).toEqual([]);
  });
});
