import type { Lesson } from '../../types';

/**
 * 以课程声明的 order 为唯一排序事实源：按 order 升序返回，并校验每级内 order 从 1 连续唯一。
 * 不再按数组下标重写 order —— 手工调整的 order 不会被静默覆盖，静态索引与运行时 loader 读取同一口径。
 */
export function orderLessons(lessons: Lesson[]): Lesson[] {
  const ordered = lessons.toSorted((left, right) => left.order - right.order);
  ordered.forEach((lesson, index) => {
    if (lesson.order !== index + 1) {
      throw new Error(
        `[strategy-academy] 课程 order 必须从 1 连续且唯一: ${lesson.id} order=${lesson.order}，期望 ${index + 1}`,
      );
    }
  });
  return ordered;
}
