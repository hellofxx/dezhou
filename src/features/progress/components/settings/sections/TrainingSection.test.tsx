/** 训练偏好 · 重看新手引导：确认后仅重置 onboarding，不清空训练记录与个人设置。 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { TrainingSection } from './TrainingSection';
import {
  DEFAULT_ONBOARDING,
  DEFAULT_STREAK_STATE,
  useProgressStore,
} from '../../../store';
import { DEFAULT_EMOTION_STATE } from '../../../types';
import type { TrainingRecord } from '../../../types';

const OLD_STARTED_AT = Date.now() - 60_000;
const ORIGINAL_RESET_ONBOARDING = useProgressStore.getState().resetOnboarding;

/** 用显式包装替换 action，避免 spyOn 在 persist setState 复制状态后串到下个用例 */
function spyOnResetOnboarding() {
  const spy = vi.fn(() => ORIGINAL_RESET_ONBOARDING());
  useProgressStore.setState({ resetOnboarding: spy });
  return spy;
}

function buildRecord(id: string): TrainingRecord {
  return {
    id,
    module: 'range-trainer',
    mode: 'quiz',
    createdAt: Date.now(),
    result: {
      sessionId: id,
      module: 'range-trainer',
      totalQuestions: 10,
      correctAnswers: 7,
      accuracy: 0.7,
      averageTime: 4000,
      timestamp: Date.now(),
      details: [],
    },
  };
}

const SEEDED_SETTINGS = {
  theme: 'light' as const,
  soundEnabled: false,
  defaultQuizTime: 30,
  defaultQuestionCount: 50,
  language: 'en' as const,
};

function seedStore(overrides: Record<string, unknown> = {}) {
  useProgressStore.setState({
    records: [],
    recordsLoaded: true,
    onboarding: { ...DEFAULT_ONBOARDING },
    settings: { theme: 'dark', soundEnabled: true, defaultQuizTime: 15, defaultQuestionCount: 20, language: 'zh' },
    emotion: { ...DEFAULT_EMOTION_STATE },
    streak: { ...DEFAULT_STREAK_STATE },
    ...overrides,
  });
}

function seedCompletedOnboarding() {
  useProgressStore.setState({
    records: [buildRecord('keep-1'), buildRecord('keep-2')],
    settings: SEEDED_SETTINGS,
    emotion: { ...DEFAULT_EMOTION_STATE, dailyQuestionLimit: 100 },
    streak: { ...DEFAULT_STREAK_STATE, currentStreak: 7, longestStreak: 11 },
    onboarding: {
      ...DEFAULT_ONBOARDING,
      completed: true,
      currentStep: 5,
      completedAt: OLD_STARTED_AT + 5_000,
      placementTestScore: 80,
      dailyGoalMinutes: 20,
      startedAt: OLD_STARTED_AT,
    },
  });
}

function expandTrainingSection() {
  render(<TrainingSection />);
  fireEvent.click(screen.getByRole('button', { name: /训练偏好/ }));
}

async function openResetDialog(): Promise<HTMLElement> {
  fireEvent.click(screen.getByRole('button', { name: '重新开始引导' }));
  return screen.findByRole('dialog');
}

beforeEach(() => {
  seedStore();
});

afterEach(() => {
  cleanup();
  useProgressStore.setState({ resetOnboarding: ORIGINAL_RESET_ONBOARDING });
  seedStore();
  vi.restoreAllMocks();
});

describe('TrainingSection 重看新手引导', () => {
  it('在训练偏好分区渲染入口说明与按钮', () => {
    expandTrainingSection();

    expect(screen.getByText('重看新手引导')).toBeTruthy();
    expect(
      screen.getByText('重新走一遍欢迎、定位测试、首次微练习与每日目标；不会清除训练记录。'),
    ).toBeTruthy();
    const trigger = screen.getByRole('button', { name: '重新开始引导' });
    expect(trigger.className).toContain('min-h-11');
    expect(trigger.querySelector('svg.lucide')).toBeTruthy();
  });

  it('取消确认不调用 resetOnboarding，训练记录与设置保持原样', async () => {
    seedCompletedOnboarding();
    const resetSpy = spyOnResetOnboarding();
    expandTrainingSection();

    const dialog = await openResetDialog();
    expect(within(dialog).getByText('重新开始新手引导？')).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: '取消' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
    expect(resetSpy).not.toHaveBeenCalled();
    const state = useProgressStore.getState();
    expect(state.onboarding.completed).toBe(true);
    expect(state.onboarding.currentStep).toBe(5);
    expect(state.onboarding.startedAt).toBe(OLD_STARTED_AT);
    expect(state.records.map((r) => r.id)).toEqual(['keep-1', 'keep-2']);
    expect(state.settings).toEqual(SEEDED_SETTINGS);
  });

  it('确认后重置 onboarding，同时保留训练记录、设置、连续与每日题量上限', async () => {
    seedCompletedOnboarding();
    const resetSpy = spyOnResetOnboarding();
    expandTrainingSection();

    const dialog = await openResetDialog();
    fireEvent.click(within(dialog).getByRole('button', { name: /重新开始引导/ }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
    expect(resetSpy).toHaveBeenCalledTimes(1);

    const state = useProgressStore.getState();
    expect(state.onboarding.completed).toBe(false);
    expect(state.onboarding.currentStep).toBe(0);
    expect(state.onboarding.startedAt).toBeGreaterThan(OLD_STARTED_AT);
    // resetOnboarding 只恢复 DEFAULT_ONBOARDING：定位结果与完成时间被清除，每日目标回到默认值
    expect(state.onboarding.dailyGoalMinutes).toBe(DEFAULT_ONBOARDING.dailyGoalMinutes);
    expect(state.onboarding).not.toHaveProperty('placementTestScore');
    expect(state.onboarding).not.toHaveProperty('completedAt');

    expect(state.records.map((r) => r.id)).toEqual(['keep-1', 'keep-2']);
    expect(state.settings).toEqual(SEEDED_SETTINGS);
    expect(state.emotion.dailyQuestionLimit).toBe(100);
    expect(state.streak.currentStreak).toBe(7);
    expect(state.streak.longestStreak).toBe(11);
  });

  it('确认对话框有可访问标题与说明，文案诚实区分引导与训练数据', async () => {
    seedCompletedOnboarding();
    const resetSpy = spyOnResetOnboarding();
    expandTrainingSection();

    fireEvent.click(screen.getByRole('button', { name: '重新开始引导' }));
    // 可访问名来自 DialogTitle（Radix 将标题关联为 dialog 的 aria-labelledby）
    const opened = await screen.findByRole('dialog', { name: '重新开始新手引导？' });
    expect(within(opened).getByRole('heading', { name: '重新开始新手引导？' })).toBeTruthy();
    expect(within(opened).getByText(/5 步引导/)).toBeTruthy();
    expect(within(opened).getByText(/重新选择每日目标/)).toBeTruthy();
    expect(within(opened).getByText(/个人设置都会保留/)).toBeTruthy();
    expect(within(opened).getByRole('button', { name: '取消' })).toBeTruthy();
    expect(within(opened).getByRole('button', { name: /重新开始引导/ })).toBeTruthy();

    fireEvent.keyDown(opened, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
    expect(resetSpy).not.toHaveBeenCalled();
  });
});
