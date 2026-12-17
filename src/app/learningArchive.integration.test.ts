/**
 * 跨模块集成：四 store 学习档案从真实状态捕获、JSON 往返、prepare → apply 后状态一致，
 * 以及坏分区在 prepare 阶段拒绝时零写入。位于 app 层以避开 feature 间直接 import 约束。
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createLocalStorageStub } from '@/shared/utils/localStorageStub';
import { registerLearningArchiveProvider } from '@/shared/stores/learningArchiveRegistry';
import type { LearningArchiveStores } from '@/shared/types/learningArchive';

let useProgressStore: typeof import('@/features/progress/store').useProgressStore;
let useAcademyStore: typeof import('@/features/strategy-academy/store').useAcademyStore;
let useTheoryStore: typeof import('@/features/theory-academy/store').useTheoryStore;
let usePuzzleStore: typeof import('@/features/puzzle-trainer/store').usePuzzleStore;
let collectLearningArchive: typeof import('@/features/progress/utils/learningArchiveBackup').collectLearningArchive;
let prepareLearningArchiveImport: typeof import('@/features/progress/utils/learningArchiveBackup').prepareLearningArchiveImport;

beforeAll(async () => {
  const storage = createLocalStorageStub();
  vi.stubGlobal('localStorage', storage);
  vi.stubGlobal('window', { localStorage: storage });

  const [progress, academy, theory, puzzle, backup, strategyArchive, theoryArchive, puzzleArchive] =
    await Promise.all([
      import('@/features/progress/store'),
      import('@/features/strategy-academy/store'),
      import('@/features/theory-academy/store'),
      import('@/features/puzzle-trainer/store'),
      import('@/features/progress/utils/learningArchiveBackup'),
      import('@/features/strategy-academy/utils/learningArchive'),
      import('@/features/theory-academy/utils/learningArchive'),
      import('@/features/puzzle-trainer/utils/learningArchive'),
    ]);
  useProgressStore = progress.useProgressStore;
  useAcademyStore = academy.useAcademyStore;
  useTheoryStore = theory.useTheoryStore;
  usePuzzleStore = puzzle.usePuzzleStore;
  collectLearningArchive = backup.collectLearningArchive;
  prepareLearningArchiveImport = backup.prepareLearningArchiveImport;
  registerLearningArchiveProvider(strategyArchive.academyLearningArchiveProvider);
  registerLearningArchiveProvider(theoryArchive.theoryLearningArchiveProvider);
  registerLearningArchiveProvider(puzzleArchive.puzzleLearningArchiveProvider);
});

afterAll(() => {
  vi.unstubAllGlobals();
});

describe('学习档案 v4 四 store 往返', () => {
  it('捕获覆盖四 store 且 schemaVersion 取实际 persist version；prepare 前无副作用', async () => {
    const baseline = await collectLearningArchive();
    expect(Object.keys(baseline.stores).toSorted()).toEqual([
      'progress',
      'puzzle-trainer',
      'strategy-academy',
      'theory-academy',
    ]);
    expect(baseline.stores.progress?.schemaVersion).toBe(
      useProgressStore.persist.getOptions().version,
    );
    expect(baseline.stores['strategy-academy']?.schemaVersion).toBe(
      useAcademyStore.persist.getOptions().version,
    );
    expect(baseline.stores['theory-academy']?.schemaVersion).toBe(
      useTheoryStore.persist.getOptions().version,
    );
    expect(baseline.stores['puzzle-trainer']?.schemaVersion).toBe(
      usePuzzleStore.persist.getOptions().version,
    );

    const progress = useProgressStore.getState();
    useProgressStore.setState({
      mentorStyle: 'encouraging',
      settings: { ...progress.settings, theme: 'light', soundEnabled: false },
      eloByVariant: {
        ...progress.eloByVariant,
        standard: { ...progress.eloByVariant.standard, overall: 2345, gamesPlayed: 77 },
      },
      streak: { ...progress.streak, currentStreak: 9, longestStreak: 12 },
    });
    useAcademyStore.setState({
      activeTrackId: 'track-gto',
      bookmarkedLessons: ['l1-basics'],
      activeVariant: 'short-deck',
    });
    const theory = useTheoryStore.getState().progress;
    useTheoryStore.setState({
      progress: { ...theory, bookmarkedChapters: ['t1-combinatorics'] },
    });
    usePuzzleStore.setState({
      rushBest: {
        mode: 'rush',
        bestScore: 1234,
        bestAccuracy: 1,
        bestTime: 60,
        achievedAt: 123456,
      },
      dailyCompleted: { '2026-01-01': true },
    });

    const target = await collectLearningArchive();
    // 还原到 baseline，再恢复到 target；整个过程只改内存 + persist，不写 indexDB / 记录。
    const goBaseline = await prepareLearningArchiveImport(baseline.stores);
    expect(goBaseline.ok).toBe(true);
    if (!goBaseline.ok) throw new Error(goBaseline.reason);
    goBaseline.apply();
    expect((await collectLearningArchive()).stores).toEqual(baseline.stores);

    const goTarget = await prepareLearningArchiveImport(target.stores);
    expect(goTarget.ok).toBe(true);
    if (!goTarget.ok) throw new Error(goTarget.reason);
    goTarget.apply();
    expect((await collectLearningArchive()).stores).toEqual(target.stores);
    expect(useProgressStore.getState().mentorStyle).toBe('encouraging');
    expect(useAcademyStore.getState().activeTrackId).toBe('track-gto');
    expect(useTheoryStore.getState().progress.bookmarkedChapters).toEqual(['t1-combinatorics']);
    expect(usePuzzleStore.getState().rushBest?.bestScore).toBe(1234);
  });

  it('一个 store 形状不匹配时整体 prepare 失败且不改任何 store', async () => {
    const baseline = await collectLearningArchive();
    const corrupt = JSON.parse(JSON.stringify(baseline.stores)) as LearningArchiveStores;
    const strategy = corrupt['strategy-academy'];
    if (!strategy) throw new Error('missing strategy snapshot');
    strategy.state.bookmarkedLessons = 'not-an-array';
    const before = JSON.stringify(useProgressStore.getState().eloByVariant);
    const beforeTrack = useAcademyStore.getState().activeTrackId;

    const prepared = await prepareLearningArchiveImport(corrupt);

    expect(prepared).toEqual({ ok: false, reason: 'invalid-state' });
    expect(JSON.stringify(useProgressStore.getState().eloByVariant)).toBe(before);
    expect(useAcademyStore.getState().activeTrackId).toBe(beforeTrack);
  });
});

