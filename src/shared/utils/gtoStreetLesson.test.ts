import { describe, expect, it } from 'vitest';
import { getGtoLessonIdForStreet } from './gtoStreetLesson';

/**
 * GTO 偏差街 → 关联课程映射（单源）。
 * 锁定 GTOSessionPage 原有按街语义：preflop→l4-gto-basics、flop→l3-cbet，
 * 其余 streets 一律归入多街课程 l3-multistreet；空值 / 大小写 / 首尾空白不得改变映射。
 */
describe('getGtoLessonIdForStreet', () => {
  it('按街映射唯一关联课程 id', () => {
    expect(getGtoLessonIdForStreet('preflop')).toBe('l4-gto-basics');
    expect(getGtoLessonIdForStreet('flop')).toBe('l3-cbet');
    expect(getGtoLessonIdForStreet('turn')).toBe('l3-multistreet');
    expect(getGtoLessonIdForStreet('river')).toBe('l3-multistreet');
  });

  it('大小写与首尾空白不改变映射', () => {
    expect(getGtoLessonIdForStreet('PreFlop')).toBe('l4-gto-basics');
    expect(getGtoLessonIdForStreet(' FLOP ')).toBe('l3-cbet');
    expect(getGtoLessonIdForStreet('Turn')).toBe('l3-multistreet');
  });

  it('空值与未知街名回退到多街课程（与原 else 分支一致）', () => {
    expect(getGtoLessonIdForStreet('')).toBe('l3-multistreet');
    expect(getGtoLessonIdForStreet('showdown')).toBe('l3-multistreet');
    expect(getGtoLessonIdForStreet(undefined as unknown as string)).toBe('l3-multistreet');
    expect(getGtoLessonIdForStreet(null as unknown as string)).toBe('l3-multistreet');
  });
});
