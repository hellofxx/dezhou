/**
 * RangeTrainerHome 组件回归测试（jsdom）：
 * - RNG-002：点击「已选中」的位置按钮后预设不被永久清空
 *   （修复前自动选预设 effect 依赖缺 selectedPreset，重选同位置时 effect 不重跑）
 * - RNG-003：短牌变体下 Home 页范围占比按 630 组合计算
 *   （修复前 RangeInfo 未收到 variant，按标准 1326 计算导致占比偏低约一半）
 * 不引入 testing-library，直接用 react-dom/client + act 渲染（对齐 TheoryQuiz 测试模式）。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { Position } from '@/shared/types/position';
import RangeTrainerHome from './RangeTrainerHome';
import { useRangeTrainerStore, INITIAL_QUIZ_STATE } from '../store';
import { PRESET_RANGES, getPresetsForVariantAndPlayerCount } from '../constants';
import { countRangeCombos } from '../utils/rangeCombos';
import { progressCommands } from '@/features/progress/api';
import { useProgressStore } from '@/features/progress/store';

function findButtonByText(container: HTMLElement, text: string): HTMLButtonElement {
  const btn = Array.from(container.querySelectorAll('button')).find((b) =>
    b.textContent?.trim() === text,
  );
  if (!btn) {
    const all = Array.from(container.querySelectorAll('button'))
      .map((b) => JSON.stringify(b.textContent?.trim()))
      .join(', ');
    throw new Error(`未找到按钮：${text}；现有按钮：[${all}]`);
  }
  return btn;
}

function click(el: HTMLElement) {
  act(() => {
    el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
}

/** 重置 range-trainer store 至初始状态（模块单例，避免用例间污染） */
function resetRangeStore() {
  useRangeTrainerStore.setState({
    gameVariant: 'standard',
    playerCount: 6,
    presets: PRESET_RANGES,
    learnState: {
      selectedPreset: null,
      selectedPosition: Position.UTG,
      selectedActionType: 'open',
      highlightedHand: null,
    },
    quizState: { ...INITIAL_QUIZ_STATE },
  });
}

describe('RangeTrainerHome 回归（RNG-002 / RNG-003）', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    resetRangeStore();
    progressCommands.switchActiveVariant('standard');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    resetRangeStore();
    progressCommands.switchActiveVariant('standard');
  });

  it('RNG-002：点击已选中的位置按钮，预设自动恢复而非永久清空', () => {
    act(() => {
      root.render(
        <MemoryRouter>
          <RangeTrainerHome />
        </MemoryRouter>,
      );
    });

    // 初始 effect 自动选中 UTG open 预设
    expect(useRangeTrainerStore.getState().learnState.selectedPreset?.id).toBe('utg-open');

    // 点击「已选中」的 UTG 按钮：setSelectedPosition 将 selectedPreset 置 null，
    // 但 position 值不变 → 修复前 effect（依赖缺 selectedPreset）不重跑，预设永久丢失
    click(findButtonByText(container, 'UTG'));

    // 修复后：effect 依赖含 selectedPreset，重跑并恢复匹配预设
    expect(useRangeTrainerStore.getState().learnState.selectedPreset?.id).toBe('utg-open');
  });

  it('挂载时以 progress.activeVariant 校正本地短牌变体与题库', () => {
    progressCommands.switchActiveVariant('short-deck');
    useRangeTrainerStore.setState({
      learnState: {
        ...useRangeTrainerStore.getState().learnState,
        selectedPreset: PRESET_RANGES.find((preset) => preset.id === 'utg-open')!,
      },
    });
    expect(useRangeTrainerStore.getState().gameVariant).toBe('standard');

    act(() => {
      root.render(
        <MemoryRouter>
          <RangeTrainerHome />
        </MemoryRouter>,
      );
    });

    expect(useRangeTrainerStore.getState().gameVariant).toBe('short-deck');
    expect(useRangeTrainerStore.getState().presets.some((preset) => preset.id === 'sd-co-open')).toBe(true);
    // 默认 UTG 在短牌题库无匹配项：回退到首个可用 CO Open，并同步位置/动作。
    expect(useRangeTrainerStore.getState().learnState.selectedPreset?.id).toBe('sd-co-open');
    expect(useRangeTrainerStore.getState().learnState.selectedPosition).toBe(Position.CO);
    const handCountLabel = Array.from(container.querySelectorAll('div')).find(
      (element) => element.textContent?.trim() === '手牌数',
    );
    expect(Number(handCountLabel?.previousElementSibling?.textContent?.trim())).toBeGreaterThan(0);
    const selectedCells = Array.from(container.querySelectorAll<HTMLElement>('div[title]')).filter(
      (cell) => cell.classList.contains('bg-[var(--brass-fill)]'),
    );
    expect(selectedCells.length).toBeGreaterThan(0);
    expect(useProgressStore.getState().activeVariant).toBe('short-deck');
  });

  it('短牌刷新竞态：旧变体 preset 不残留，统计与网格回到当前短牌范围', () => {
    progressCommands.switchActiveVariant('short-deck');
    const shortDeckPresets = getPresetsForVariantAndPlayerCount('short-deck', 6);
    const stalePreset = PRESET_RANGES.find((preset) => preset.id === 'co-open')!;
    useRangeTrainerStore.setState({
      gameVariant: 'short-deck',
      playerCount: 6,
      presets: shortDeckPresets,
      learnState: {
        selectedPreset: stalePreset,
        selectedPosition: Position.CO,
        selectedActionType: 'open',
        highlightedHand: null,
      },
    });

    act(() => {
      root.render(
        <MemoryRouter>
          <RangeTrainerHome />
        </MemoryRouter>,
      );
    });

    const state = useRangeTrainerStore.getState();
    expect(state.learnState.selectedPreset?.id).toBe('sd-co-open');
    expect(state.presets.includes(state.learnState.selectedPreset!)).toBe(true);
    const expectedHandCount = state.learnState.selectedPreset!.hands.length;
    expect(expectedHandCount).toBeGreaterThan(0);

    const handCountLabel = Array.from(container.querySelectorAll('div')).find(
      (element) => element.textContent?.trim() === '手牌数',
    );
    expect(handCountLabel?.previousElementSibling?.textContent?.trim()).toBe(String(expectedHandCount));
    const selectedCells = Array.from(container.querySelectorAll<HTMLElement>('div[title]')).filter(
      (cell) => cell.classList.contains('bg-[var(--brass-fill)]'),
    );
    expect(selectedCells).toHaveLength(expectedHandCount);
  });

  it('RNG-003：点击短牌同步 progress，Home 页范围占比按 630 组合计算', () => {
    act(() => {
      root.render(
        <MemoryRouter>
          <RangeTrainerHome />
        </MemoryRouter>,
      );
    });

    // 用户切换变体时，本地题库与 progress 活动变体必须同步。
    click(findButtonByText(container, '短牌德州 (6+)'));
    expect(useRangeTrainerStore.getState().gameVariant).toBe('short-deck');
    expect(useProgressStore.getState().activeVariant).toBe('short-deck');

    // 短牌无 UTG 预置，切到 CO（位置切换触发预设自动匹配 sd-co-open）
    act(() => {
      useRangeTrainerStore.getState().setSelectedPosition(Position.CO);
    });

    const preset = useRangeTrainerStore.getState().learnState.selectedPreset;
    expect(preset?.id).toBe('sd-co-open');

    // 期望占比 = sd-co-open 组合数 / 短牌 630 总组合（分母是本 bug 核心）
    // 修复前 RangeInfo 收不到 variant，按标准 1326 计算 → 占比偏低约一半
    const expectedPercent = ((countRangeCombos(preset!.hands) / 630) * 100).toFixed(1);
    expect(container.textContent).toContain(`${expectedPercent}%`);
  });
});
