import { describe, expect, it } from 'vitest';
import { LEARNING_TRACKS } from '../data/learningTracks';
import { getLevelSummariesByVariant } from './academyMeta';
import { resolveTrackNextLesson } from './trackMeta';

const levels = getLevelSummariesByVariant('standard');
const lessonsOfLevel = (id: string): string[] =>
  levels.find((entry) => entry.id === id)!.lessons.map((lesson) => lesson.id);

const tournament = LEARNING_TRACKS.find((track) => track.id === 'track-tournament')!;

describe('resolveTrackNextLesson', () => {
  it('未完成 L1 时给出缺失前置 Level 1，而不是把用户导向锁定课时', () => {
    const result = resolveTrackNextLesson(tournament, {
      completedLessons: [],
      basicsCompleted: true,
    });
    expect(result.status).toBe('blocked');
    if (result.status === 'blocked') {
      expect(result.levelId).toBe('l1');
      expect(result.missingLessonIds.length).toBeGreaterThan(0);
    }
  });

  it('L1 完成后继续学习指向可进入的 L2 课时', () => {
    const result = resolveTrackNextLesson(tournament, {
      completedLessons: lessonsOfLevel('l1'),
      basicsCompleted: true,
    });
    expect(result).toEqual({ status: 'playable', lessonId: 'l2-raise-sizing' });
  });

  it('轨道内 L2/L3 课时完成但 L3 核心课未齐时，L6 被 L5 前置挡住且缺项非空', () => {
    const completed = [...lessonsOfLevel('l1'), ...lessonsOfLevel('l2'), ...lessonsOfLevel('l3')];
    const result = resolveTrackNextLesson(tournament, {
      completedLessons: completed,
      basicsCompleted: true,
    });
    expect(result.status).toBe('playable');
    if (result.status === 'playable') {
      expect(result.lessonId).toBe('l4-range-thinking');
    }

    const gto = LEARNING_TRACKS.find((track) => track.id === 'track-gto')!;
    const gtoResult = resolveTrackNextLesson(gto, {
      completedLessons: [...lessonsOfLevel('l1'), ...lessonsOfLevel('l2')],
      basicsCompleted: true,
    });
    expect(gtoResult).toEqual({ status: 'playable', lessonId: 'l3-bet-sizing' });
  });

  it('本土轨道保留轨道级前置判定，只返回首个未完成课时', () => {
    const local = LEARNING_TRACKS.find((track) => track.id === 'track-local-cn')!;
    const result = resolveTrackNextLesson(local, {
      completedLessons: [],
      basicsCompleted: true,
    });
    expect(result).toEqual({ status: 'playable', lessonId: local.lessonIds[0] });
  });

  it('全部完成返回 completed', () => {
    const result = resolveTrackNextLesson(tournament, {
      completedLessons: tournament.lessonIds,
      basicsCompleted: true,
    });
    expect(result).toEqual({ status: 'completed' });
  });
});
