import { describe, expect, it } from 'vitest';
import { pickWeakestByLatest } from './courseHubScores';

const none = () => undefined;

describe('pickWeakestByLatest 弱项链接仅作展示排序', () => {
  it('按 lastScore ?? firstScore 取低于 passing 的最低分，同分保留 ids 顺序', () => {
    const first = { a: 55, b: 40, c: 70, d: 40 };
    const latest = (id: string) => (id === 'a' ? 45 : undefined);
    // a: 45（最近成绩覆盖首考 55），b: 40，c: 70 通过，d: 40 同分但靠后
    expect(pickWeakestByLatest(['a', 'b', 'c', 'd'], first, latest, 60)).toBe('b');
    expect(pickWeakestByLatest(['d', 'b', 'a', 'c'], first, latest, 60)).toBe('d');
  });

  it('最近成绩回升到通过线以上时不再算弱项，回落时以最近成绩为准', () => {
    const first = { a: 30, b: 50 };
    const latest = (id: string) => (id === 'a' ? 65 : 20);
    expect(pickWeakestByLatest(['a', 'b'], first, latest, 60)).toBe('b');
    expect(pickWeakestByLatest(['b', 'a'], first, none, 60)).toBe('a');
  });

  it('0 分是合法成绩；无成绩或全部通过时返回 undefined', () => {
    expect(pickWeakestByLatest(['a', 'b'], { a: 80, b: 30 }, (id) => (id === 'b' ? 0 : undefined), 60)).toBe('b');
    expect(pickWeakestByLatest(['a', 'b'], { a: 90, b: 60 }, none, 60)).toBeUndefined();
    expect(pickWeakestByLatest(['a'], {}, none, 60)).toBeUndefined();
    expect(pickWeakestByLatest([], { a: 10 }, none, 60)).toBeUndefined();
  });

  it('非有限成绩忽略并回落首考，不修改输入', () => {
    const first = { a: 35, b: 50 };
    const ids = ['a', 'b'];
    expect(pickWeakestByLatest(ids, first, (id) => (id === 'a' ? Number.NaN : undefined), 60)).toBe('a');
    expect(ids).toEqual(['a', 'b']);
    expect(first).toEqual({ a: 35, b: 50 });
  });
});
