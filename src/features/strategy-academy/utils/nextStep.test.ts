import { describe, expect, it } from 'vitest';
import { findNextAccessibleLesson } from './nextStep';
import { getLevelSummariesByVariant } from './academyMeta';
import { buildLearningStages } from './learningStages';
import { resolveNextLessonId } from '@/shared/utils/courseNext';

const STANDARD = 'standard';
const standardLevels = getLevelSummariesByVariant(STANDARD);

function allLessonIds(levelIds?: readonly string[]): string[] {
  return standardLevels
    .filter((entry) => !levelIds || levelIds.includes(entry.id ?? String(entry.level)))
    .flatMap((entry) => entry.lessons.map((lesson) => lesson.id));
}

/** 与共享 resolver 交叉断言：薄适配器的结果必须来自同一份步进实现 */
function resolved(input: Parameters<typeof findNextAccessibleLesson>[0]): string | null {
  return resolveNextLessonId({
    stages: buildLearningStages(standardLevels).stages,
    variant: STANDARD,
    completedLessons: input.completedLessons,
    creditLevels: input.creditLevels,
    basicsCompleted: input.basicsCompleted,
    debugUnlocked: input.debugUnlocked,
  });
}

describe('findNextAccessibleLesson', () => {
  it('基础入门未完成不返回课时；完成后返回 L1 首课', () => {
    const locked = { variant: STANDARD, completedLessons: [], basicsCompleted: false } as const;
    expect(findNextAccessibleLesson(locked)).toBeNull();
    expect(resolved(locked)).toBeNull();
    const next = findNextAccessibleLesson({
      variant: STANDARD,
      completedLessons: [],
      basicsCompleted: true,
    });
    expect(next?.id).toBe('l1-basics');
    expect(next?.levelEntryId).toBe('l1');
    expect(resolved({ variant: STANDARD, completedLessons: [], basicsCompleted: true })).toBe('l1-basics');
  });

  it('逐级完成后进入下一可进入 Level', () => {
    const completed = allLessonIds(['l1']);
    const next = findNextAccessibleLesson({
      variant: STANDARD,
      completedLessons: completed,
      basicsCompleted: true,
    });
    expect(next?.levelEntryId).toBe('l2');
    expect(next?.id).toBe('l2-raise-sizing');
    expect(resolved({ variant: STANDARD, completedLessons: completed, basicsCompleted: true })).toBe('l2-raise-sizing');
  });

  it('定位测评免修条目被跳过：l1–l4 全免修但 L5 仍需实际完成 → null', () => {
    const creditLevels = ['l1', 'l2', 'l3', 'l4'];
    const next = findNextAccessibleLesson({
      variant: STANDARD,
      completedLessons: [],
      creditLevels,
      basicsCompleted: true,
    });
    expect(next).toBeNull();
    expect(resolved({ variant: STANDARD, completedLessons: [], creditLevels, basicsCompleted: true })).toBeNull();
  });

  it('L7 门禁遵循 L3+L5 先修：仅完成 L3 时不返回 L7 课时', () => {
    const completed = allLessonIds(['l1', 'l2', 'l3']);
    const next = findNextAccessibleLesson({
      variant: STANDARD,
      completedLessons: completed,
      basicsCompleted: true,
    });
    // L4 可进入，而非 L7
    expect(next?.levelEntryId).toBe('l4');
    expect(next?.id).toBe('l4-range-thinking');
    expect(resolved({ variant: STANDARD, completedLessons: completed, basicsCompleted: true })).toBe('l4-range-thinking');
  });

  it('全部完成返回 null；debug 旁路基础入门门禁', () => {
    const done = allLessonIds();
    expect(findNextAccessibleLesson({ variant: STANDARD, completedLessons: done, basicsCompleted: true })).toBeNull();
    expect(resolved({ variant: STANDARD, completedLessons: done, basicsCompleted: true })).toBeNull();
    const debugInput = { variant: STANDARD, completedLessons: [], basicsCompleted: false, debugUnlocked: true } as const;
    expect(findNextAccessibleLesson(debugInput)?.levelEntryId).toBe('l1');
    expect(findNextAccessibleLesson(debugInput)?.id).toBe('l1-basics');
    expect(resolved(debugInput)).toBe('l1-basics');
  });
});
