import { describe, expect, it } from 'vitest';
import { findNextAccessibleLesson } from './nextStep';
import { getLevelSummariesByVariant } from './academyMeta';

const STANDARD = 'standard';
const standardLevels = getLevelSummariesByVariant(STANDARD);

function allLessonIds(levelIds?: readonly string[]): string[] {
  return standardLevels
    .filter((entry) => !levelIds || levelIds.includes(entry.id ?? String(entry.level)))
    .flatMap((entry) => entry.lessons.map((lesson) => lesson.id));
}

describe('findNextAccessibleLesson', () => {
  it('基础入门未完成不返回课时；完成后返回 L1 首课', () => {
    expect(
      findNextAccessibleLesson({ variant: STANDARD, completedLessons: [], basicsCompleted: false }),
    ).toBeNull();
    const next = findNextAccessibleLesson({
      variant: STANDARD,
      completedLessons: [],
      basicsCompleted: true,
    });
    expect(next?.id).toBe(standardLevels[0]!.lessons[0]!.id);
    expect(next?.levelEntryId).toBe('l1');
  });

  it('逐级完成后进入下一可进入 Level', () => {
    const completed = allLessonIds(['l1']);
    const next = findNextAccessibleLesson({
      variant: STANDARD,
      completedLessons: completed,
      basicsCompleted: true,
    });
    expect(next?.levelEntryId).toBe('l2');
    expect(next?.id).toBe(standardLevels.find((l) => l.id === 'l2')!.lessons[0]!.id);
  });

  it('定位测评免修条目被跳过：l1–l4a 免修后指向 L4B 首课', () => {
    const creditLevels = ['l1', 'l2', 'l3', 'l4a'];
    const next = findNextAccessibleLesson({
      variant: STANDARD,
      completedLessons: [],
      creditLevels,
      basicsCompleted: true,
    });
    const l4b = standardLevels.find((l) => l.id === 'l4b')!;
    expect(next?.levelEntryId).toBe('l4b');
    expect(next?.id).toBe(l4b.lessons[0]!.id);
  });

  it('L7 门禁遵循 L3+L5 先修：仅完成 L3 时不返回 L7 课时', () => {
    const completed = allLessonIds(['l1', 'l2', 'l3']);
    const next = findNextAccessibleLesson({
      variant: STANDARD,
      completedLessons: completed,
      basicsCompleted: true,
    });
    // L4A 可进入，而非 L7
    expect(next?.levelEntryId).toBe('l4a');
  });

  it('全部完成返回 null；debug 旁路基础入门门禁', () => {
    expect(
      findNextAccessibleLesson({
        variant: STANDARD,
        completedLessons: allLessonIds(),
        basicsCompleted: true,
      }),
    ).toBeNull();
    expect(
      findNextAccessibleLesson({
        variant: STANDARD,
        completedLessons: [],
        basicsCompleted: false,
        debugUnlocked: true,
      })?.levelEntryId,
    ).toBe('l1');
  });
});
