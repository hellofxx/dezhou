import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { registerTheoryDataSource } from '@/shared/stores/theoryDataSourceRegistry';
import type { TheoryChapterIndexEntry, TheoryDataSource, TheoryLearningSnapshot } from '@/shared/types/theoryDataSource';
import { useProgressStore } from '@/features/progress/store';
import CourseDoneView from './CourseDoneView';
import type { LearningTrack } from '../types';

const CHAPTERS: readonly TheoryChapterIndexEntry[] = [
  { chapterId: 't3-position-value', levelId: 't3' },
  { chapterId: 't1-sixmax-table', levelId: 't1' },
  { chapterId: 't3-blind-battle', levelId: 't3' },
];

const baseProps = {
  isDrill: false,
  quizScore: 80,
  drillResult: null,
  nextLesson: undefined,
  relatedTracks: [] as LearningTrack[],
  completedLessons: [] as string[],
  backLabel: '返回课程目录',
  onBack: () => {},
  onNext: () => {},
  onRestart: () => {},
  onNavigateToTrack: () => {},
};

describe('CourseDoneView 关系回链与检查点门禁', () => {
  let container: HTMLDivElement;
  let root: Root;
  let snapshot: TheoryLearningSnapshot;
  let accessibleChapters: Set<string>;
  let isCheckpointUnlocked: (levelId: string, completed: readonly string[]) => boolean;

  beforeEach(() => {
    snapshot = { completedChapters: [], chapterAttempts: {}, quizScores: {} };
    accessibleChapters = new Set(CHAPTERS.map((chapter) => chapter.chapterId));
    isCheckpointUnlocked = vi.fn(
      (levelId: string, completed: readonly string[]) =>
        levelId === 't3' && completed.includes('t3-position-value'),
    );
    const source: TheoryDataSource = {
      findNextChapter: () => null,
      getLearningSnapshot: () => snapshot,
      getChapterCatalog: () => CHAPTERS,
      isChapterAccessible: (chapterId) => accessibleChapters.has(chapterId),
      isCheckpointUnlocked: (levelId, completed) => isCheckpointUnlocked(levelId, completed),
    };
    registerTheoryDataSource(source);
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  function relationButtons() {
    return [...container.querySelectorAll('button')].filter((button) => button.hasAttribute('aria-label'));
  }

  it('展示全部主/补充关系，并可点击理论章（不改动 progress 快照）', () => {
    const onNavigateTheory = vi.fn();
    const progressBefore = JSON.stringify(useProgressStore.getState());
    act(() => root.render(
      <CourseDoneView {...baseProps} lessonId="l1-position" variant="standard" onNavigateTheory={onNavigateTheory} />,
    ));
    const buttons = relationButtons();
    expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual([
      '位置价值的来源',
      '6-max 座位结构与位置分组',
      '盲注战：SB 与 BB 的强制博弈',
    ]);
    expect(buttons[0]!.textContent).toContain('先修概念');
    expect(buttons[1]!.textContent).toContain('实战应用');
    expect(buttons[2]!.textContent).toContain('进阶延伸');
    act(() => buttons[0]!.click());
    expect(onNavigateTheory).toHaveBeenCalledWith('/theory/chapter/t3-position-value');
    expect(JSON.stringify(useProgressStore.getState())).toBe(progressBefore);
    expect(snapshot).toEqual({ completedChapters: [], chapterAttempts: {}, quizScores: {} });
  });

  it('未关联课时显示提示，且不渲染任何理论章或检查点入口', () => {
    act(() => root.render(<CourseDoneView {...baseProps} lessonId="l1-unknown-relation" />));
    expect(container.textContent).toContain('尚未建立主关联');
    expect(relationButtons()).toHaveLength(0);
    expect(container.textContent).not.toContain('检查点自测');
    expect(isCheckpointUnlocked).not.toHaveBeenCalled();
  });

  it('检查点未解锁时只显示解锁说明，不提供检查点按钮', () => {
    const onNavigateTheory = vi.fn();
    act(() => root.render(
      <CourseDoneView {...baseProps} lessonId="l1-position" onNavigateTheory={onNavigateTheory} />,
    ));
    expect(container.textContent).toContain('完成本级全部核心章后可解锁检查点自测。');
    expect([...container.querySelectorAll('button')].some((button) => button.textContent?.includes('检查点自测'))).toBe(false);
    expect(isCheckpointUnlocked).toHaveBeenCalledWith('t3', []);
  });

  it('检查点已解锁时可进入对应理论 Level 检查点', () => {
    snapshot = {
      completedChapters: ['t3-position-value'],
      chapterAttempts: {},
      quizScores: {},
    };
    const onNavigateTheory = vi.fn();
    act(() => root.render(
      <CourseDoneView {...baseProps} lessonId="l1-position" onNavigateTheory={onNavigateTheory} />,
    ));
    const checkpoint = [...container.querySelectorAll('button')].find((button) =>
      button.textContent?.includes('检查点自测'),
    );
    expect(checkpoint).toBeTruthy();
    expect(container.textContent).not.toContain('完成本级全部核心章后可解锁检查点自测。');
    act(() => checkpoint!.click());
    expect(onNavigateTheory).toHaveBeenCalledWith('/theory/checkpoint/t3');
  });

  it('主理论章不可访问时禁用关系入口，即使进度完成也不暴露检查点', () => {
    snapshot = {
      completedChapters: ['t3-position-value'],
      chapterAttempts: {},
      quizScores: {},
    };
    accessibleChapters.delete('t3-position-value');
    const onNavigateTheory = vi.fn();
    act(() => root.render(
      <CourseDoneView {...baseProps} lessonId="l1-position" onNavigateTheory={onNavigateTheory} />,
    ));
    const buttons = relationButtons();
    expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual([
      '6-max 座位结构与位置分组',
      '盲注战：SB 与 BB 的强制博弈',
    ]);
    expect(container.textContent).toContain('位置价值的来源');
    expect(container.textContent).toContain('完成对应前置学习后即可解锁。');
    expect(container.querySelector('[role="note"]')).toBeTruthy();
    expect([...container.querySelectorAll('button')].some((button) => button.textContent?.includes('检查点自测'))).toBe(false);
    expect(isCheckpointUnlocked).not.toHaveBeenCalled();
  });
});
