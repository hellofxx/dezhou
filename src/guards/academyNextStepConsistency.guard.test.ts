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
import { ACADEMY_MASTERY_THRESHOLDS } from '@/features/strategy-academy/utils/academyMastery';
import type { LessonAttemptRecord } from '@/features/strategy-academy/types';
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

interface GuardState {
  basicsCompleted: boolean;
  completedLessons: string[];
  creditLevels?: string[];
  lessonAttempts?: Record<string, LessonAttemptRecord>;
  quizScores?: Record<string, number>;
  conceptScores?: Record<string, number>;
}

function attemptRecord(firstScore: number): LessonAttemptRecord {
  return {
    attempts: 1,
    firstScore,
    firstCorrect: firstScore,
    firstTotal: 100,
    bestScore: firstScore,
    lastScore: firstScore,
    lastAt: 1_700_000_000_000,
  };
}

const STATE_CASES: GuardState[] = [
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
  // 部分完成：只完成 L1 第一课，下一课 l1-position 的 prerequisite 主章尚未读。
  { basicsCompleted: true, completedLessons: ['l1-basics'] },
  // L2 部分完成：l2-3bet-basics 未完成时，依赖它的 l2-4bet-strategy / l2-squeeze 仍不可访问。
  { basicsCompleted: true, completedLessons: [...completedForLevelIds(['l1']), 'l2-raise-sizing'] },
  // 已有 lessonAttempts（低首考）但未完成：合法落到 weakLesson，而非 preparePractice。
  { basicsCompleted: true, completedLessons: [], lessonAttempts: { 'l1-basics': attemptRecord(40) } },
  // 只有 quizScores 记录未完成：同样属于练习证据。
  { basicsCompleted: true, completedLessons: [], quizScores: { 'l1-basics': 40 } },
  // 已完成但首考低分：不再被 weakLesson 重复推荐（交给复习承接）。
  { basicsCompleted: true, completedLessons: ['l1-basics'], lessonAttempts: { 'l1-basics': attemptRecord(30) } },
  // 已完成概念章即使低分也不再 weakConcept；未完成时可 weakConcept。
  { basicsCompleted: true, completedLessons: [], conceptScores: { 't1-combinatorics': 30 } },
  // 下一课已有练习证据：即使存在可访问未完成 prerequisite 主章，也直接 practice nextLesson。
  { basicsCompleted: true, completedLessons: ['l1-basics'], lessonAttempts: { 'l1-position': attemptRecord(80) } },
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
    const seen = {
      preparePractice: 0,
      weakLesson: 0,
      weakConcept: 0,
      nextConcept: 0,
      evidenceNextLesson: 0,
    };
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

        const lessonAttempts = state.lessonAttempts ?? {};
        const quizScores = state.quizScores ?? {};
        const conceptScores = state.conceptScores ?? {};
        const lessonScores: Record<string, number | undefined> = {};
        for (const stage of stages) {
          for (const id of stage.lessonIds) {
            lessonScores[id] = lessonAttempts[id]?.firstScore ?? quizScores[id];
          }
        }
        const guidanceInput = {
          stages: hubStages,
          variant: 'standard' as const,
          completedLessons: state.completedLessons,
          completedChapters,
          conceptScores,
          lessonScores,
          dueReviewCounts: { theory: 0, generic: 0 },
          theoryReady: true,
          basicsCompleted: state.basicsCompleted,
          accessibleChapterIds: accessible,
          accessibleLessonIds,
          lessonAttempts,
          quizScores,
        };
        const action = buildCourseGuidance(guidanceInput);
        // 确定性：同一份快照重复读取必须得到完全相同的任务。
        expect(buildCourseGuidance(guidanceInput)).toEqual(action);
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
          expect(accessibleLessonIds.has(action.targetId)).toBe(true);
          expect(state.completedLessons).not.toContain(action.targetId);
          expect(hubStages.some((stage) => stage.nonExemptLessonIds.includes(action.targetId!))).toBe(true);
          if (action.reason.kind === 'weakLesson') {
            expect(lessonScores[action.targetId]).toBeLessThan(ACADEMY_MASTERY_THRESHOLDS.passing);
            seen.weakLesson += 1;
          }
          if (action.reason.kind === 'nextLesson') {
            const hasEvidence =
              state.completedLessons.includes(action.targetId) ||
              lessonAttempts[action.targetId] !== undefined ||
              quizScores[action.targetId] !== undefined;
            const read = getLessonRelations('standard', action.targetId);
            const primary = read.status === 'ok' ? selectPrimaryAnchor(read.items) : undefined;
            const hasOpenPrereqAnchor =
              primary?.type === 'prerequisite' &&
              accessible.has(primary.chapterId) &&
              !completedChapters.includes(primary.chapterId);
            if (!hasEvidence && hasOpenPrereqAnchor) {
              throw new Error(`有可访问未完成 prerequisite 主章时却直接推荐实战：${action.targetId}`);
            }
            if (hasEvidence) seen.evidenceNextLesson += 1;
          }
        }
        if (action.reason.kind === 'weakConcept') {
          expect(action.targetId).toBeDefined();
          if (action.targetId) {
            expect(completedChapters).not.toContain(action.targetId);
            expect(accessible.has(action.targetId)).toBe(true);
          }
          seen.weakConcept += 1;
        }
        if (action.reason.kind === 'nextConcept') {
          expect(action.targetId).toBeDefined();
          if (action.targetId) expect(completedChapters).not.toContain(action.targetId);
          seen.nextConcept += 1;
        }
        if (action.reason.kind === 'preparePractice') {
          const { chapterId, lessonId } = action.reason;
          const read = getLessonRelations('standard', lessonId);
          const primary = read.status === 'ok' ? selectPrimaryAnchor(read.items) : undefined;
          expect(primary).toBeDefined();
          expect(primary!.chapterId).toBe(chapterId);
          expect(primary!.type).toBe('prerequisite');
          expect(action.chapterId).toBe(chapterId);
          expect(action.kind).toBe('concept');
          expect(accessible.has(chapterId)).toBe(true);
          expect(completedChapters).not.toContain(chapterId);
          expect(state.completedLessons).not.toContain(lessonId);
          expect(accessibleLessonIds.has(lessonId)).toBe(true);
          expect(lessonAttempts[lessonId]).toBeUndefined();
          expect(quizScores[lessonId]).toBeUndefined();
          expect(action.route).toBe(`/theory/chapter/${chapterId}`);
          seen.preparePractice += 1;
        }
      }
    }
    expect(seen.preparePractice).toBeGreaterThan(0);
    expect(seen.weakLesson).toBeGreaterThan(0);
    expect(seen.weakConcept).toBeGreaterThan(0);
    expect(seen.nextConcept).toBeGreaterThan(0);
    expect(seen.evidenceNextLesson).toBeGreaterThan(0);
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
