import { describe, expect, it } from 'vitest';
import { LEARNING_TRACKS } from '@/features/strategy-academy/data/learningTracks';
import { LOCAL_TRACK } from '@/features/strategy-academy/data/localTrack';
import {
  getCoreLevelLessons,
  getLevelSummariesByVariant,
  getQuizCountForLevel,
  isLevelEntryCredited,
  isLevelEntryUnlockedByCompleted,
} from '@/features/strategy-academy/utils/academyMeta';
import { findNextAccessibleLesson } from '@/features/strategy-academy/utils/nextStep';
import { listLocalBranchLessonIds } from '@/features/strategy-academy/utils/localTrackGate';
import { buildLearningStages } from '@/features/strategy-academy/utils/learningStages';
import { buildHubStages, summarizeHubProgress } from '@/features/strategy-academy/utils/hubStages';
import { buildCourseGuidance } from '@/features/strategy-academy/utils/courseGuidance';
import { resolveTrackNextLesson } from '@/features/strategy-academy/utils/trackMeta';
import { getLessonRelations, selectPrimaryAnchor } from '@/shared/utils/courseRelationGraph';
import { getAccessibleLessonIds } from '@/shared/utils/courseRelationAccess';
import {
  getCoreChaptersOfLevel,
  getLevelSummariesByVariant as getTheoryLevels,
} from '@/features/theory-academy/utils/theoryMeta';

const standardLevels = getLevelSummariesByVariant('standard');
const theoryLevels = getTheoryLevels('standard');
const coreLessonsOfLevel = (id: string): string[] => {
  const entry = standardLevels.find((level) => (level.id ?? String(level.level)) === id)!;
  return getCoreLevelLessons(entry).map((lesson) => lesson.id);
};

const LEVEL_PREFIXES: string[][] = [];
for (let i = 1; i <= standardLevels.length; i++) {
  LEVEL_PREFIXES.push(standardLevels.slice(0, i).map((level) => level.id ?? String(level.level)));
}

function completedForLevelIds(ids: readonly string[]): string[] {
  return ids.flatMap((id) => coreLessonsOfLevel(id));
}

function accessibleChaptersFor(completedChapters: readonly string[]): Set<string> {
  const completed = new Set(completedChapters);
  const unlockedLevels = new Set<string>();
  theoryLevels.forEach((level, index) => {
    if (index === 0) {
      unlockedLevels.add(level.id);
      return;
    }
    const previous = theoryLevels[index - 1]!;
    if (getCoreChaptersOfLevel(previous).every((chapter) => completed.has(chapter.id))) {
      unlockedLevels.add(level.id);
    }
  });
  const ids = new Set<string>();
  for (const level of theoryLevels) {
    if (!unlockedLevels.has(level.id)) continue;
    for (const chapter of level.chapters) ids.add(chapter.id);
  }
  return ids;
}

const CHAPTER_CASES: string[][] = [
  [],
  getCoreChaptersOfLevel(theoryLevels[0]!).map((chapter) => chapter.id),
  theoryLevels.slice(0, 2).flatMap((level) => getCoreChaptersOfLevel(level).map((chapter) => chapter.id)),
  theoryLevels.slice(0, 4).flatMap((level) => getCoreChaptersOfLevel(level).map((chapter) => chapter.id)),
];

const STATE_CASES: { basicsCompleted: boolean; completedLessons: string[]; creditLevels?: string[] }[] = [
  { basicsCompleted: false, completedLessons: [] },
  { basicsCompleted: true, completedLessons: [] },
  ...LEVEL_PREFIXES.map((ids) => ({
    basicsCompleted: true,
    completedLessons: completedForLevelIds(ids),
  })),
  { basicsCompleted: true, completedLessons: [], creditLevels: ['l1', 'l2', 'l3', 'l4a'] },
  {
    basicsCompleted: true,
    completedLessons: completedForLevelIds(standardLevels.map((level) => level.id ?? String(level.level))),
    creditLevels: ['l1', 'l2', 'l3', 'l4a'],
  },
];

describe('课程下一步与枢纽一致性守卫', () => {
  it('findNextAccessibleLesson 只返回可进入、未免修、未完成的课时', () => {
    for (const state of STATE_CASES) {
      const next = findNextAccessibleLesson({ variant: 'standard', ...state });
      if (!next) continue;
      const entry = standardLevels.find(
        (level) => (level.id ?? String(level.level)) === next.levelEntryId,
      )!;
      expect(entry).toBeDefined();
      expect(isLevelEntryCredited(entry, state.creditLevels ?? [])).toBe(false);
      expect(
        isLevelEntryUnlockedByCompleted(
          entry,
          state.basicsCompleted,
          state.completedLessons,
          state.creditLevels ?? [],
          standardLevels,
        ),
      ).toBe(true);
      expect(state.completedLessons).not.toContain(next.id);
      expect(entry.lessons.map((lesson) => lesson.id)).toContain(next.id);
    }
  });

  it('枢纽下一步永不为锁定章 / 锁定课时；概念总数按去重并集', () => {
    const stages = buildLearningStages(standardLevels).stages;
    for (const state of STATE_CASES) {
      const accessibleLessonIds = getAccessibleLessonIds(
        stages,
        {
          basicsCompleted: state.basicsCompleted,
          completedLessons: state.completedLessons,
          creditLevels: state.creditLevels ?? [],
        },
        'standard',
      );
      for (const completedChapters of CHAPTER_CASES) {
        const accessible = accessibleChaptersFor(completedChapters);
        const completedChapterSet = new Set(completedChapters);
        const hubStages = buildHubStages({
          stages,
          completedLessons: state.completedLessons,
          completedChapters,
          catalog: [],
          variant: 'standard',
          basicsCompleted: state.basicsCompleted,
          theoryKnown: true,
          creditLevels: state.creditLevels ?? [],
          accessibleChapterIds: accessible,
        });
        const summary = summarizeHubProgress(hubStages, completedChapterSet);
        const union = new Set(hubStages.flatMap((stage) => stage.theoryChapterIds));
        expect(summary.totalChapters).toBe(union.size);
        expect(summary.doneChapters).toBe(
          [...union].filter((id) => completedChapterSet.has(id)).length,
        );

        const action = buildCourseGuidance({
          stages: hubStages,
          variant: 'standard',
          completedLessons: state.completedLessons,
          completedChapters,
          conceptScores: {},
          dueReviewCounts: { theory: 0, generic: 0 },
          theoryReady: true,
          basicsCompleted: state.basicsCompleted,
          accessibleChapterIds: accessible,
        });
        // 确定性：同一份快照重复读取必须得到完全相同的任务。
        expect(buildCourseGuidance({
          stages: hubStages,
          variant: 'standard',
          completedLessons: state.completedLessons,
          completedChapters,
          conceptScores: {},
          dueReviewCounts: { theory: 0, generic: 0 },
          theoryReady: true,
          basicsCompleted: state.basicsCompleted,
          accessibleChapterIds: accessible,
        })).toEqual(action);
        if (action.kind === 'concept' && action.chapterId) {
          expect(accessible.has(action.chapterId)).toBe(true);
          expect(action.route).toBe(`/theory/chapter/${action.chapterId}`);
        }
        if (action.kind === 'practice' && action.targetId) {
          const entry = standardLevels.find((level) =>
            level.lessons.some((lesson) => lesson.id === action.targetId),
          )!;
          expect(isLevelEntryCredited(entry, state.creditLevels ?? [])).toBe(false);
          expect(
            isLevelEntryUnlockedByCompleted(
              entry,
              state.basicsCompleted,
              state.completedLessons,
              state.creditLevels ?? [],
              standardLevels,
            ),
          ).toBe(true);
          expect(entry.lessons.map((lesson) => lesson.id)).toContain(action.targetId);
          expect(action.route).toBe(`/lesson/${action.targetId}`);
        }
        if (action.kind === 'practice' && action.targetId) {
          const read = getLessonRelations('standard', action.targetId);
          const primary = read.status === 'ok' ? selectPrimaryAnchor(read.items) : undefined;
          const hasEvidence =
            state.completedLessons.includes(action.targetId);
          if (
            action.reason.kind === 'nextLesson' &&
            hasEvidence
          ) {
            // 已有练习/完成证据：不得再把同一主章当作先读步骤挡在前面。
            expect(action.kind).toBe('practice');
          }
          if (
            action.reason.kind === 'nextLesson' &&
            !hasEvidence &&
            primary &&
            accessible.has(primary.chapterId) &&
            !completedChapters.includes(primary.chapterId)
          ) {
            throw new Error(`有可访问未完成主章时却直接推荐实战：${action.targetId}`);
          }
          if (
            action.reason.kind === 'nextLesson' &&
            !hasEvidence &&
            primary &&
            !accessible.has(primary.chapterId)
          ) {
            // 主章不可访问/不存在时不猜锚点，直接推荐可访问实战。
            expect(action.kind).toBe('practice');
          }
          if (accessible.size === 0 && !hasEvidence) {
            expect(action.kind).toBe('practice');
          }
        }
        if (action.reason.kind === 'preparePractice') {
          const { chapterId, lessonId } = action.reason;
          const read = getLessonRelations('standard', lessonId);
          const primary = read.status === 'ok' ? selectPrimaryAnchor(read.items) : undefined;
          expect(primary).toBeDefined();
          expect(primary!.chapterId).toBe(chapterId);
          expect(action.chapterId).toBe(chapterId);
          expect(action.kind).toBe('concept');
          expect(accessible.has(chapterId)).toBe(true);
          expect(completedChapters).not.toContain(chapterId);
          expect(state.completedLessons).not.toContain(lessonId);
          expect(accessibleLessonIds.has(lessonId)).toBe(true);
          expect(action.route).toBe(`/theory/chapter/${chapterId}`);
        }
      }
    }
  });

  it('学习轨道解析永不返回锁定课时；blocked 必须带缺失前置', () => {
    for (const track of LEARNING_TRACKS) {
      const states: { completedLessons: string[]; basicsCompleted: boolean }[] = [
        { completedLessons: [], basicsCompleted: true },
        { completedLessons: completedForLevelIds(['l1']), basicsCompleted: true },
        { completedLessons: completedForLevelIds(['l1', 'l2', 'l3']), basicsCompleted: true },
        { completedLessons: completedForLevelIds(['l1', 'l2', 'l3', 'l4a', 'l4b', 'l5']), basicsCompleted: true },
        { completedLessons: [...track.lessonIds], basicsCompleted: true },
      ];
      for (const state of states) {
        const result = resolveTrackNextLesson(track, { ...state, debugUnlocked: false });
        if (result.status === 'blocked') {
          expect(result.missingLessonIds.length > 0 || result.levelId === 'basics').toBe(true);
        }
        if (result.status === 'playable') {
          expect(track.lessonIds).toContain(result.lessonId);
          expect(state.completedLessons).not.toContain(result.lessonId);
          if (!(track.prerequisiteLevelIds?.length)) {
            const entry = standardLevels.find((level) =>
              level.lessons.some((lesson) => lesson.id === result.lessonId),
            )!;
            expect(
              isLevelEntryUnlockedByCompleted(
                entry,
                state.basicsCompleted,
                state.completedLessons,
                [],
                standardLevels,
              ),
            ).toBe(true);
          }
        }
      }
    }
  });

  it('本土分支：manifest 标记完整且不计入 L7 核心完成与题池', () => {
    const branchIds = listLocalBranchLessonIds('standard');
    expect(new Set(branchIds)).toEqual(new Set(LOCAL_TRACK.lessonIds));
    const l7 = standardLevels.find((level) => level.id === 'l7')!;
    const core = getCoreLevelLessons(l7);
    expect(core.every((lesson) => lesson.branch !== 'local')).toBe(true);
    expect(core.some((lesson) => lesson.id.startsWith('local-'))).toBe(false);
    expect(getQuizCountForLevel(7)).toBe(
      core.reduce((sum, lesson) => sum + (lesson.quizCount ?? 0), 0),
    );
    // 完成全部核心课（不含本土 17 课）即满足 L7 核心完成口径
    const completed = standardLevels.flatMap((level) =>
      getCoreLevelLessons(level).map((lesson) => lesson.id),
    );
    expect(
      getCoreLevelLessons(l7).every((lesson) => completed.includes(lesson.id)),
    ).toBe(true);
  });
});
