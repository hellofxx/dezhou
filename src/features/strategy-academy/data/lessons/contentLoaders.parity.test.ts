import { describe, expect, it } from 'vitest';
import { LEVELS } from '../courses';
import { LOCAL_LESSONS } from '../localLessons';
import { applyQuizBank } from '../../utils/applyQuizBank';
import { ALL_VARIANT_LESSON_SUMMARIES } from './manifest';
import {
  ACADEMY_LESSON_REQUESTS,
  ACADEMY_LOCAL_CONTENT,
  ACADEMY_STANDARD_LEVEL_CONTENT,
  ACADEMY_STANDARD_LEVEL_NUMBERS,
  ACADEMY_VARIANT_CONTENT,
  type AcademyContentRefs,
} from './contentLoaders.generated';
import { VARIANT_LESSON_INDEX } from './variants';
import type { QuizQuestion } from '../../types';

async function loadRefs(refs: AcademyContentRefs) {
  const [lessons, banks] = await Promise.all([
    Promise.all(refs.lessons.map((load) => load())),
    Promise.all(refs.quizBanks.map((load) => load())),
  ]);
  return applyQuizBank(
    lessons.flat(),
    Object.assign({}, ...banks) as Record<string, QuizQuestion[]>,
  );
}

describe('strategy content loader registry parity', () => {
  it('请求表覆盖全部 manifest 课程，且标准 Level 序列由 registry 生成', () => {
    expect(Object.keys(ACADEMY_LESSON_REQUESTS).toSorted()).toEqual(
      ALL_VARIANT_LESSON_SUMMARIES.map((lesson) => lesson.id).toSorted(),
    );
    expect(ACADEMY_STANDARD_LEVEL_NUMBERS).toEqual(
      [...new Set(LEVELS.map((level) => level.level))].toSorted((left, right) => left - right),
    );
  });

  it('每个标准 Level 的课程顺序与题库注入结果等同静态聚合', async () => {
    for (const level of ACADEMY_STANDARD_LEVEL_NUMBERS) {
      const refs = ACADEMY_STANDARD_LEVEL_CONTENT[level];
      expect(refs, `L${level}`).toBeDefined();
      const expected = LEVELS.filter((entry) => entry.level === level).flatMap(
        (entry) => entry.lessons,
      );
      expect(await loadRefs(refs!), `L${level}`).toEqual(expected);
    }
  });

  it('L7 在本土课之前保持标准课顺序，本土课顺序与 LOCAL_LESSONS 一致', async () => {
    const refs = ACADEMY_STANDARD_LEVEL_CONTENT[7]!;
    const loaded = await loadRefs(refs);
    const localIds = LOCAL_LESSONS.map((lesson) => lesson.id);
    expect(loaded.slice(-localIds.length).map((lesson) => lesson.id)).toEqual(localIds);
    expect(loaded.slice(0, -localIds.length).every((lesson) => !lesson.id.startsWith('local-'))).toBe(
      true,
    );
  });

  it('本土与两个变体 registry 的组合结果等同静态聚合', async () => {
    expect(await loadRefs(ACADEMY_LOCAL_CONTENT)).toEqual(LOCAL_LESSONS);
    expect(await loadRefs(ACADEMY_VARIANT_CONTENT['short-deck'])).toEqual(
      VARIANT_LESSON_INDEX['short-deck'],
    );
    expect(await loadRefs(ACADEMY_VARIANT_CONTENT['heads-up'])).toEqual(
      VARIANT_LESSON_INDEX['heads-up'],
    );
  });

  it('本土课请求固定走 local，变体课请求固定走对应变体', () => {
    for (const lesson of LOCAL_LESSONS) {
      expect(ACADEMY_LESSON_REQUESTS[lesson.id]).toEqual({ kind: 'local' });
    }
    for (const variant of ['short-deck', 'heads-up'] as const) {
      for (const lesson of VARIANT_LESSON_INDEX[variant]) {
        expect(ACADEMY_LESSON_REQUESTS[lesson.id]).toEqual({ kind: 'variant', variant });
      }
    }
  });
});
