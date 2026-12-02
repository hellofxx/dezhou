/**
 * usePuzzleSession 会话接线回归测试（Task 3.4 BUG-PZL-001）。
 *
 * 场景：会话完成 → 结果页"再试一次"（handleRetry）→ 新会话完成。
 * 旧实现 handleRetry 未重置 submittedRef，重试后的第二次会话结束时
 * 提交 effect 被 `!submittedRef.current` 挡住，导致：
 *  - submitResult 不执行（best/history 不更新）
 *  - completeLearning 不执行（Streak 与 progress 全局统计漏记）
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { createLocalStorageStub } from '@/shared/utils/localStorageStub';
import { progressCommands } from '@/features/progress/api';
import { useProgressStore } from '@/features/progress/store';
import { DEFAULT_EMOTION_STATE } from '@/features/progress/types';

import { usePuzzleEngine, type UsePuzzleEngineReturn } from './usePuzzleEngine';
import { usePuzzleSession } from './usePuzzleSession';
import { usePuzzleStore } from '../store';
import { getPuzzlesByTheme } from '../data/puzzleBank';

/** 测试 harness：theme 模式 1 题，驱动引擎 + 会话接线 */
let api: { engine: UsePuzzleEngineReturn; retry: () => void } | null = null;

function Harness() {
  const engine = usePuzzleEngine({ mode: 'theme', theme: 'preflop-rfi', questionCount: 1 });
  const { handleRetry } = usePuzzleSession(engine);
  api = { engine, retry: handleRetry };
  return null;
}

/** 作答当前题；默认答对，也可用于构造连续错题。 */
function answerCurrent(isCorrect = true) {
  const engine = api?.engine;
  if (!engine) throw new Error('harness not mounted');
  const question = engine.currentQuestion;
  if (!question) throw new Error('no question');
  const option = question.options.find((o) => o.isCorrect === isCorrect);
  if (!option) throw new Error('no matching option');
  act(() => {
    engine.answer(option.id);
  });
}

/** 完成一整轮会话：答对唯一一题 → next → completed */
function completeSession() {
  answerCurrent();
  const engine = api?.engine;
  if (!engine) throw new Error('harness not mounted');
  act(() => {
    engine.next();
  });
}

describe('usePuzzleSession retry 后二次会话提交（BUG-PZL-001）', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    vi.restoreAllMocks();
    const storageStub = createLocalStorageStub();
    vi.stubGlobal('localStorage', storageStub);
    vi.stubGlobal('window', { localStorage: storageStub });
    usePuzzleStore.getState().reset();
    useProgressStore.setState({ emotion: { ...DEFAULT_EMOTION_STATE } });
    api = null;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('第一次完成提交一次；retry 后第二次完成也必须提交', () => {
    const recordLearningAnswer = vi.spyOn(progressCommands, 'recordLearningAnswer')
      .mockImplementation(() => undefined);
    const completeLearning = vi.spyOn(progressCommands, 'completeLearning')
      .mockImplementation(() => undefined);
    // 题库 theme=1 题可完整跑完
    expect(getPuzzlesByTheme('preflop-rfi').length).toBeGreaterThanOrEqual(1);

    act(() => {
      root.render(<Harness />);
    });

    // 第一次会话完成
    completeSession();
    expect(usePuzzleStore.getState().history).toHaveLength(1);
    expect(recordLearningAnswer).toHaveBeenCalledTimes(1);
    expect(recordLearningAnswer.mock.calls[0]?.[0]).toMatchObject({
      action: 'puzzle',
      isCorrect: true,
    });
    expect(completeLearning).toHaveBeenCalledTimes(1);
    expect(completeLearning.mock.calls[0]?.[0]).toMatchObject({
      action: 'puzzle',
      record: { module: 'puzzle-trainer' },
    });

    // 再试一次 → 新会话完成
    act(() => {
      api?.retry();
    });
    expect(api?.engine.state.status).toBe('playing');

    completeSession();
    expect(usePuzzleStore.getState().history).toHaveLength(2);
    expect(recordLearningAnswer).toHaveBeenCalledTimes(2);
    expect(recordLearningAnswer.mock.calls[1]?.[0]).toMatchObject({
      action: 'puzzle',
      isCorrect: true,
    });
    expect(recordLearningAnswer.mock.calls[0]?.[0]?.answerKey)
      .not.toBe(recordLearningAnswer.mock.calls[1]?.[0]?.answerKey);
    expect(completeLearning).toHaveBeenCalledTimes(2);
  });

  it('同一题卸载后重挂载再答，仍真实触发第二次 Emotion 副作用', () => {
    const recordAnswer = vi.spyOn(useProgressStore.getState(), 'recordAnswer');

    act(() => {
      root.render(<Harness />);
    });
    const firstQuestionId = api?.engine.currentQuestion?.id;
    answerCurrent(false);
    expect(recordAnswer).toHaveBeenCalledTimes(1);
    expect(progressCommands.getEmotionSnapshot()).toMatchObject({
      dailyQuestionsAnswered: 1,
      consecutiveWrongCount: 1,
    });

    act(() => root.unmount());
    root = createRoot(container);
    act(() => {
      root.render(<Harness />);
    });
    expect(api?.engine.currentQuestion?.id).toBe(firstQuestionId);
    answerCurrent(false);

    expect(recordAnswer).toHaveBeenCalledTimes(2);
    expect(progressCommands.getEmotionSnapshot()).toMatchObject({
      dailyQuestionsAnswered: 2,
      consecutiveWrongCount: 2,
    });
  });
});
