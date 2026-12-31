import { describe, expect, it } from 'vitest';
import type { Lesson } from '../../types';
import { orderLessons } from './orderLessons';

const lesson = (id: string, order: number): Lesson => ({ id, order }) as Lesson;

describe('orderLessons', () => {
  it('按声明 order 升序返回，不按数组下标重写', () => {
    const ordered = orderLessons([lesson('c', 3), lesson('a', 1), lesson('b', 2)]);
    expect(ordered.map((item) => item.id)).toEqual(['a', 'b', 'c']);
    expect(ordered.map((item) => item.order)).toEqual([1, 2, 3]);
  });

  it('order 重复时抛出，不静默重编号', () => {
    expect(() => orderLessons([lesson('a', 1), lesson('b', 1)])).toThrow(/连续且唯一/);
  });

  it('order 缺号时抛出', () => {
    expect(() => orderLessons([lesson('a', 1), lesson('b', 3)])).toThrow(/期望 2/);
  });
});