import { describe, it, expect } from 'vitest';
import { LEARNING_TRACKS, isTrackPrerequisiteMet } from './learningTracks';
import { LOCAL_TRACK } from './localTrack';
import { LEVELS } from './levels';
import type { LearningTrack } from '../types';

describe('P1E-02: isTrackPrerequisiteMet — 课程完成口径', () => {
  const trackNoPrereq: LearningTrack = {
    id: 'test-no-prereq',
    name: 'Test Track',
    description: '',
    icon: 'sprout',
    targetAudience: '',
    estimatedDuration: '',
    lessonIds: [],
    color: '#000',
  };

  it('无 prerequisiteLevelIds 时返回 true', () => {
    expect(isTrackPrerequisiteMet(trackNoPrereq, [])).toBe(true);
  });

  it('prerequisiteLevelIds 为空数组时返回 true', () => {
    expect(isTrackPrerequisiteMet({ ...trackNoPrereq, prerequisiteLevelIds: [] }, [])).toBe(true);
  });

  it('前置 Level 全部完成时返回 true', () => {
    // 取 l1 条目全部课程 ID 作为 completedLessons
    const l1 = LEVELS.find((l) => l.id === 'l1');
    expect(l1).toBeDefined();
    const completedLessons = l1!.lessons.map((l) => l.id);
    const track: LearningTrack = { ...trackNoPrereq, prerequisiteLevelIds: ['l1'] };
    expect(isTrackPrerequisiteMet(track, completedLessons)).toBe(true);
  });

  it('前置 Level 部分未完成时返回 false', () => {
    const l1 = LEVELS.find((l) => l.id === 'l1');
    expect(l1).toBeDefined();
    // 只完成第一课
    const completedLessons = [l1!.lessons[0]!.id];
    const track: LearningTrack = { ...trackNoPrereq, prerequisiteLevelIds: ['l1'] };
    expect(isTrackPrerequisiteMet(track, completedLessons)).toBe(false);
  });

  it('LOCAL_TRACK 前置为 l1/l2/l3（需全部完成）', () => {
    expect(LOCAL_TRACK.prerequisiteLevelIds).toEqual(['l1', 'l2', 'l3']);
    // 空完成列表 → false
    expect(isTrackPrerequisiteMet(LOCAL_TRACK, [])).toBe(false);
  });

  it('不存在的 Level id 返回 false', () => {
    const track: LearningTrack = { ...trackNoPrereq, prerequisiteLevelIds: ['l99'] };
    expect(isTrackPrerequisiteMet(track, [])).toBe(false);
  });
});


describe('学习轨道内容与解锁顺序对齐', () => {
  const track = (id: string): LearningTrack => {
    const found = LEARNING_TRACKS.find((entry) => entry.id === id);
    expect(found, id).toBeDefined();
    return found!;
  };
  const levelOf = (lessonId: string): number => {
    const level = LEVELS.find((entry) => entry.lessons.some((lesson) => lesson.id === lessonId));
    if (!level?.id) throw new Error(`未找到课时所在 Level: ${lessonId}`);
    return Number(level.id.replace('l', ''));
  };
  const assertLevelNonDecreasing = (lessonIds: string[]) => {
    const levels = lessonIds.map(levelOf);
    expect(levels).toEqual([...levels].sort((a, b) => a - b));
  };

  it('track-cash-game 补齐 L4 与 L5，且列出的 L7 课排在其前置之后', () => {
    const cash = track('track-cash-game');
    for (const id of [
      'l4-range-thinking',
      'l4-ev-thinking',
      'l4-gto-basics',
      'l5-bankroll',
      'l5-tilt',
      'l5-game-selection',
      'l5-session-review',
    ]) {
      expect(cash.lessonIds).toContain(id);
    }
    assertLevelNonDecreasing(cash.lessonIds);
    expect(cash.lessonIds.indexOf('l5-session-review')).toBeLessThan(cash.lessonIds.indexOf('l7-deepstack'));
  });

  it('track-tournament 在 L6 之前补齐 L5 职业素养课', () => {
    const tournament = track('track-tournament');
    for (const id of ['l5-tilt', 'l5-bankroll', 'l5-session-review']) {
      expect(tournament.lessonIds).toContain(id);
    }
    assertLevelNonDecreasing(tournament.lessonIds);
    expect(tournament.lessonIds.indexOf('l5-session-review')).toBeLessThan(tournament.lessonIds.indexOf('l6-icm'));
  });

  it('track-gto 覆盖 L3 前置与完整 L4 GTO 链，并包含 T5 推荐课', () => {
    const gto = track('track-gto');
    for (const id of [
      'l3-bet-sizing',
      'l3-check-range',
      'l3-cbet',
      'l4-gto-basics',
      'l4-game-tree',
      'l4-frequency-balance',
      'l4-mdf',
      'l4-mdf-real-cases',
      'l4-range-construction',
      'l4-bluffcatching',
    ]) {
      expect(gto.lessonIds).toContain(id);
    }
    assertLevelNonDecreasing(gto.lessonIds);
  });

  it('track-leak-fix 是有内容的漏损修复路径，按 L1→L8 顺序满足门禁', () => {
    const leakFix = track('track-leak-fix');
    expect(leakFix.lessonIds.length).toBeGreaterThan(0);
    for (const id of [
      'l1-leaks',
      'l4-opponent-reading',
      'l5-tilt',
      'l5-session-review',
      'l8-exploitative-adjustments',
    ]) {
      expect(leakFix.lessonIds).toContain(id);
    }
    assertLevelNonDecreasing(leakFix.lessonIds);
  });
});
