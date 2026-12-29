import { describe, expect, it } from 'vitest';
import { getCourseRelationReader } from '@/shared/data/courseRelations';
import { getAccessibleLessonIds } from '@/shared/utils/courseRelationAccess';
import { LOCAL_TRACK } from '../data/localTrack';
import { getCoreLevelLessons, getLevelSummariesByVariant, getQuizCountForLevel } from './academyMeta';
import { buildLearningStages } from './learningStages';
import {
  buildLocalBranchSummary,
  isLocalLessonUnlocked,
  listLocalBranchLessonIds,
} from './localTrackGate';

const standardLevels = getLevelSummariesByVariant('standard');
const lessonsOfLevel = (id: string): string[] =>
  standardLevels.find((entry) => entry.id === id)!.lessons.map((lesson) => lesson.id);

describe('本土独立分支与 L7 核心口径', () => {
  it('manifest 中带 branch 标记的课时恰为本土轨道 17 课，且不计入 L7 核心课', () => {
    const branchIds = listLocalBranchLessonIds('standard');
    expect(new Set(branchIds)).toEqual(new Set(LOCAL_TRACK.lessonIds));
    expect(branchIds).toHaveLength(17);

    const l7 = standardLevels.find((entry) => entry.id === 'l7')!;
    const coreIds = getCoreLevelLessons(l7).map((lesson) => lesson.id);
    expect(coreIds).not.toContain('local-limp-intro');
    expect(coreIds).toContain('l7-deepstack');
    expect(coreIds).toHaveLength(7);
  });

  it('getQuizCountForLevel(7) 只统计核心课题量', () => {
    const l7 = standardLevels.find((entry) => entry.id === 'l7')!;
    const coreQuiz = getCoreLevelLessons(l7).reduce((sum, lesson) => sum + (lesson.quizCount ?? 0), 0);
    expect(getQuizCountForLevel(7)).toBe(coreQuiz);
  });

  it('本土课门禁：需 L1–L3 核心完成，情绪识别课常开', () => {
    expect(isLocalLessonUnlocked('local-limp-intro', [])).toBe(false);
    expect(isLocalLessonUnlocked('local-mental-tilt-recognition', [])).toBe(true);
    const completed = [...lessonsOfLevel('l1'), ...lessonsOfLevel('l2'), ...lessonsOfLevel('l3')];
    expect(isLocalLessonUnlocked('local-limp-intro', completed)).toBe(true);
  });

  it('本土摘要与门禁按变体取 levels：标准变体常开课可进入，非标准变体无分支保持锁定', () => {
    const standard = buildLocalBranchSummary({ completedLessons: [] });
    expect(standard.unlocked).toBe(true);
    expect(standard.nextLessonId).toBe('local-mental-tilt-recognition');
    expect(isLocalLessonUnlocked('local-mental-tilt-recognition', [], false, 'standard')).toBe(true);
    expect(isLocalLessonUnlocked('local-mental-tilt-recognition', [], false, 'short-deck')).toBe(false);
    expect(isLocalLessonUnlocked('local-mental-tilt-recognition', [], false, 'heads-up')).toBe(false);

    const prerequisites = ['l1', 'l2', 'l3'].flatMap((levelId) =>
      getCoreLevelLessons(standardLevels.find((entry) => entry.id === levelId)!).map((lesson) => lesson.id),
    );
    const shortDeck = buildLocalBranchSummary({ completedLessons: prerequisites, variant: 'short-deck' });
    expect(shortDeck.unlocked).toBe(false);
    expect(shortDeck.nextLessonId).toBeUndefined();
    expect(buildLocalBranchSummary({ completedLessons: prerequisites, variant: 'heads-up' }).unlocked).toBe(false);
    expect(isLocalLessonUnlocked('local-limp-intro', prerequisites, false, 'short-deck')).toBe(false);

    const standardReady = buildLocalBranchSummary({ completedLessons: prerequisites, variant: 'standard' });
    expect(standardReady.unlocked).toBe(true);
    expect(standardReady.nextLessonId).toBe('local-limp-intro');
  });

  it('真实学习段快照的本土分支进入理论关系卡共用的可访问集合', () => {
    const snapshot = buildLearningStages(standardLevels);
    const accessible = (completedLessons: string[], debugUnlocked = false) =>
      getAccessibleLessonIds(
        snapshot.stages,
        { basicsCompleted: true, completedLessons },
        'standard',
        { debugUnlocked, branches: snapshot.accessBranches },
      );
    const prerequisites = ['l1', 'l2', 'l3'].flatMap((levelId) =>
      getCoreLevelLessons(standardLevels.find((entry) => entry.id === levelId)!).map((lesson) => lesson.id),
    );

    const initial = accessible([]);
    expect(initial.has('local-mental-tilt-recognition')).toBe(true);
    expect(initial.has('local-deep-implied-odds')).toBe(false);

    const relations = getCourseRelationReader('standard').list();
    expect(
      relations.some(
        (relation) =>
          relation.chapterId === 't8-mindset' &&
          relation.lessonId === 'local-mental-tilt-recognition',
      ),
    ).toBe(true);
    expect(
      relations.some(
        (relation) =>
          relation.chapterId === 't2-implied-odds' &&
          relation.lessonId === 'local-deep-implied-odds',
      ),
    ).toBe(true);

    const afterPrerequisites = accessible(prerequisites);
    expect(afterPrerequisites.has('local-deep-implied-odds')).toBe(true);
    expect(LOCAL_TRACK.lessonIds.every((lessonId) => afterPrerequisites.has(lessonId))).toBe(true);

    const debugUnlocked = accessible([], true);
    expect(LOCAL_TRACK.lessonIds.every((lessonId) => debugUnlocked.has(lessonId))).toBe(true);
  });
});
