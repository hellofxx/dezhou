import { describe, expect, it } from 'vitest';
import {
  getAccessibleLessonIds,
  inferLessonVariantFromId,
  isCourseStageUnlockedByCompleted,
  isLessonAccessibleInStageSnapshot,
  isStageCredited,
  type CourseAccessOptions,
  type CourseAccessProgress,
  type CourseAccessStage,
} from './courseRelationAccess';

/** 可访问性单源（unit / Node）：store、枢纽与理论推荐共享同一套判定。 */

const L1: CourseAccessStage = { id: 'l1', level: 1, lessonIds: ['l1-basics'] };
const L2: CourseAccessStage = { id: 'l2', level: 2, lessonIds: ['l2-a', 'l2-b'] };
const L3: CourseAccessStage = { id: 'l3', level: 3, lessonIds: ['l3-a'] };
const L4A: CourseAccessStage = { id: 'l4a', level: 4, lessonIds: ['l4a-a'] };
const L4B: CourseAccessStage = {
  id: 'l4b',
  level: 4,
  prerequisiteStageIds: ['l4a'],
  lessonIds: ['l4b-a'],
};
const L5: CourseAccessStage = { id: 'l5', level: 5, lessonIds: ['l5-a'] };
const STAGES: readonly CourseAccessStage[] = [L1, L2, L3, L4A, L4B, L5];

function progress(overrides: Partial<CourseAccessProgress> = {}): CourseAccessProgress {
  return { basicsCompleted: true, completedLessons: [], creditLevels: [], ...overrides };
}

function unlocked(
  stage: CourseAccessStage,
  state: CourseAccessProgress,
  options: CourseAccessOptions = {},
  stages: readonly CourseAccessStage[] = STAGES,
): boolean {
  return isCourseStageUnlockedByCompleted(stage, stages, state, options);
}

describe('courseRelationAccess', () => {
  it('基础入门未完成时锁住全部阶段；debugUnlocked 显式放行', () => {
    const locked = progress({ basicsCompleted: false });
    for (const stage of STAGES) expect(unlocked(stage, locked)).toBe(false);
    expect([...getAccessibleLessonIds(STAGES, locked, 'standard')]).toEqual([]);
    expect(unlocked(L1, locked, { debugUnlocked: true })).toBe(true);
    expect([...getAccessibleLessonIds(STAGES, locked, 'standard', { debugUnlocked: true })]).toEqual([
      'l1-basics',
      'l2-a',
      'l2-b',
      'l3-a',
      'l4a-a',
      'l4b-a',
      'l5-a',
    ]);
  });

  it('逐级完成全部实战课才推进下一段；已完成课始终可回看', () => {
    expect(unlocked(L1, progress())).toBe(true);
    expect(unlocked(L2, progress())).toBe(false);
    expect(unlocked(L2, progress({ completedLessons: ['l1-basics'] }))).toBe(true);
    expect(unlocked(L3, progress({ completedLessons: ['l1-basics'] }))).toBe(false);
    const throughL2 = progress({ completedLessons: ['l1-basics', 'l2-a', 'l2-b'] });
    expect(unlocked(L3, throughL2)).toBe(true);
    expect(unlocked(L4A, throughL2)).toBe(false);
    const throughL3 = progress({ completedLessons: ['l1-basics', 'l2-a', 'l2-b', 'l3-a'] });
    expect(unlocked(L4A, throughL3)).toBe(true);
    expect(unlocked(L4B, throughL3)).toBe(false);
    const throughL4A = progress({
      completedLessons: ['l1-basics', 'l2-a', 'l2-b', 'l3-a', 'l4a-a'],
    });
    expect(unlocked(L4B, throughL4A)).toBe(true);
    expect(unlocked(L5, throughL4A)).toBe(false);
    expect(unlocked(L5, progress({ completedLessons: [...throughL4A.completedLessons, 'l4b-a'] }))).toBe(true);
    expect([...getAccessibleLessonIds(STAGES, throughL2, 'standard')]).toEqual([
      'l1-basics',
      'l2-a',
      'l2-b',
      'l3-a',
    ]);
  });

  it('L1–L4 定位免修生效，高阶段免修不生效', () => {
    expect(unlocked(L3, progress({ basicsCompleted: false, creditLevels: ['l3'] }))).toBe(true);
    expect(unlocked(L2, progress({ basicsCompleted: false, creditLevels: ['l3'] }))).toBe(false);
    expect(unlocked(L1, progress({ basicsCompleted: false, creditLevels: ['l3'] }))).toBe(false);
    expect(unlocked(L4B, progress({ basicsCompleted: false, creditLevels: ['l4a'] }))).toBe(true);
    expect(unlocked(L5, progress({ basicsCompleted: false, creditLevels: ['l5'] }))).toBe(false);
    expect(isStageCredited(L3, ['l3'])).toBe(true);
    expect(isStageCredited(L5, ['l5'])).toBe(false);
    expect(isStageCredited(L3, [])).toBe(false);
  });

  it('声明前置阶段未完成或缺失时不解锁', () => {
    expect(
      unlocked(L4B, progress({ completedLessons: ['l1-basics', 'l2-a', 'l2-b', 'l3-a'] })),
    ).toBe(false);
    expect(unlocked(L4B, progress({ completedLessons: ['l4a-a'] }))).toBe(true);
    const orphan: CourseAccessStage = {
      id: 'orphan',
      level: 3,
      prerequisiteStageIds: ['missing'],
      lessonIds: ['l3-orphan'],
    };
    expect(isCourseStageUnlockedByCompleted(orphan, [L1, orphan], progress())).toBe(false);
  });

  it('可访问集合按当前变体过滤，已完成课保留，跨变体课绝不泄漏', () => {
    const mixed: readonly CourseAccessStage[] = [
      { id: 'mix', level: 1, lessonIds: ['l1-a', 'l1sd-a', 'l1hu-a'] },
    ];
    expect([...getAccessibleLessonIds(mixed, progress(), 'standard')]).toEqual(['l1-a']);
    expect([...getAccessibleLessonIds(mixed, progress(), 'short-deck')]).toEqual(['l1sd-a']);
    expect([...getAccessibleLessonIds(mixed, progress(), 'heads-up')]).toEqual(['l1hu-a']);
    expect(inferLessonVariantFromId('l1-a')).toBe('standard');
    expect(inferLessonVariantFromId('l1sd-a')).toBe('short-deck');
    expect(inferLessonVariantFromId('l1hu-a')).toBe('heads-up');
    expect(isLessonAccessibleInStageSnapshot(mixed, progress(), 'standard', 'l1sd-a')).toBe(false);
    const unlockedL1 = getAccessibleLessonIds(STAGES, progress(), 'standard');
    expect(unlockedL1.has('l1-basics')).toBe(true);
    expect(unlockedL1.has('l2-a')).toBe(false);
    expect(isLessonAccessibleInStageSnapshot(STAGES, progress(), 'standard', 'l1-basics')).toBe(true);
    expect(isLessonAccessibleInStageSnapshot(STAGES, progress(), 'standard', 'l2-a')).toBe(false);
    expect(
      isLessonAccessibleInStageSnapshot(STAGES, progress({ completedLessons: ['l1-basics'] }), 'standard', 'l1-basics'),
    ).toBe(true);
    expect(
      isLessonAccessibleInStageSnapshot(STAGES, progress(), 'standard', 'l5-a', { debugUnlocked: true }),
    ).toBe(true);
  });

  it('高阶段不接受自身或上游免修旁路，显式前置也必须实际完成', () => {
    expect(unlocked(L5, progress({ basicsCompleted: false, creditLevels: ['l4b'] }))).toBe(false);
    expect(unlocked(L5, progress({ basicsCompleted: false, creditLevels: ['l5'] }))).toBe(false);
    const gate: CourseAccessStage = {
      id: 'l5-gate',
      level: 5,
      prerequisiteStageIds: ['l3'],
      lessonIds: ['l5-gate-a'],
    };
    const withGate = [...STAGES, gate];
    expect(unlocked(gate, progress({ basicsCompleted: false, creditLevels: ['l3'] }), {}, withGate)).toBe(false);
    expect(unlocked(gate, progress({ basicsCompleted: false, creditLevels: ['l5-gate'] }), {}, withGate)).toBe(false);
  });

  it('独立分支只按自身先修或常开规则进入，并合并进当前变体可访问集合', () => {
    const branch = {
      id: 'local',
      lessonIds: ['local-a', 'local-open'],
      prerequisiteLessonIds: ['l1-a'],
      alwaysAccessibleLessonIds: ['local-open'],
    };
    expect([...getAccessibleLessonIds([], progress(), 'standard', { branches: [branch] })]).toEqual([
      'local-open',
    ]);
    expect([
      ...getAccessibleLessonIds([], progress({ completedLessons: ['l1-a'] }), 'standard', {
        branches: [branch],
      }),
    ]).toEqual(['local-a', 'local-open']);
    expect([
      ...getAccessibleLessonIds([], progress(), 'standard', {
        branches: [branch],
        debugUnlocked: true,
      }),
    ]).toEqual(['local-a', 'local-open']);
  });

  it('课时级先修未完成时不可访问；满足后可访问，debugUnlocked 放行', () => {
    const staged: readonly CourseAccessStage[] = [
      { id: 's1', level: 1, lessonIds: ['l1-a', 'l1-b'], lessonPrerequisites: { 'l1-b': ['l1-a'] } },
    ];
    expect([...getAccessibleLessonIds(staged, progress(), 'standard')]).toEqual(['l1-a']);
    expect(isLessonAccessibleInStageSnapshot(staged, progress(), 'standard', 'l1-b')).toBe(false);
    const completed = progress({ completedLessons: ['l1-a'] });
    expect([...getAccessibleLessonIds(staged, completed, 'standard')]).toEqual(['l1-a', 'l1-b']);
    expect(isLessonAccessibleInStageSnapshot(staged, completed, 'standard', 'l1-b')).toBe(true);
    expect([...getAccessibleLessonIds(staged, progress(), 'standard', { debugUnlocked: true })]).toEqual(['l1-a', 'l1-b']);
    // 无 lessonPrerequisites 的旧快照语义不变
    expect([...getAccessibleLessonIds(STAGES, progress(), 'standard')]).toEqual(['l1-basics']);
  });
});
