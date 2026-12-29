import { describe, expect, it } from 'vitest';
import { ACADEMY_MASTERY_THRESHOLDS } from './academyMasteryScale';
import { getCourseNodeStatus, type CourseNodeStatus } from './courseNodeStatus';

const base = { completed: false, exempt: false, accessible: true } as const;

describe('getCourseNodeStatus 节点状态矩阵', () => {
  it('可访问未读节点为 unread，不再因不是下一章而落 locked', () => {
    const result = getCourseNodeStatus({ ...base, firstScore: undefined });
    expect(result.status).toBe('unread');
    expect(result.badgeScore).toBeUndefined();
  });

  it('不可访问节点为 locked，即使已有成绩也不解锁', () => {
    for (const completed of [false, true]) {
      const result = getCourseNodeStatus({
        completed,
        exempt: false,
        firstScore: 95,
        accessible: false,
      });
      expect(result.status).toBe('locked');
      expect(result.badgeScore).toBeUndefined();
    }
  });

  it('免修节点为 exempt，优先于完成 / 解锁 / 成绩状态', () => {
    for (const completed of [false, true]) {
      for (const accessible of [false, true]) {
        const result = getCourseNodeStatus({
          completed,
          exempt: true,
          firstScore: 90,
          accessible,
        });
        expect(result.status).toBe('exempt');
        expect(result.badgeScore).toBeUndefined();
      }
    }
  });

  it('已完成但无首考分显示 completed', () => {
    const result = getCourseNodeStatus({ ...base, completed: true });
    expect(result.status).toBe('completed');
    expect(result.badgeScore).toBeUndefined();
  });

  it('已完成按首考分走三态阈值：mastered / passing / needs-review', () => {
    const { mastered, passing } = ACADEMY_MASTERY_THRESHOLDS;
    const cases: Array<[number, CourseNodeStatus]> = [
      [0, 'needs-review'],
      [passing - 1, 'needs-review'],
      [passing, 'passing'],
      [mastered - 1, 'passing'],
      [mastered, 'mastered'],
      [100, 'mastered'],
    ];
    for (const [firstScore, expected] of cases) {
      const result = getCourseNodeStatus({ ...base, completed: true, firstScore });
      expect(result.status, String(firstScore)).toBe(expected);
      expect(result.badgeScore).toBe(firstScore);
    }
  });

  it('首考 55 即使历史最佳是 90 也只按首考判待复习', () => {
    const result = getCourseNodeStatus({ ...base, completed: true, firstScore: 55 });
    expect(result.status).toBe('needs-review');
    expect(result.badgeScore).toBe(55);
  });

  it('isCurrentStep 与状态正交：true/false 不改变 status 与徽章分', () => {
    const inputs = [
      { ...base },
      { ...base, completed: true },
      { ...base, completed: true, firstScore: 55 },
      { ...base, completed: true, firstScore: 70 },
      { ...base, completed: true, firstScore: 90 },
      { ...base, accessible: false },
      { ...base, exempt: true },
    ];
    for (const input of inputs) {
      const off = getCourseNodeStatus(input, false);
      const on = getCourseNodeStatus(input, true);
      expect(on.status).toBe(off.status);
      expect(on.badgeScore).toBe(off.badgeScore);
      expect(off.isCurrentStep).toBe(false);
      expect(on.isCurrentStep).toBe(true);
    }
  });
});
