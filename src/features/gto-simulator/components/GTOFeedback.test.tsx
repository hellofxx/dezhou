/**
 * GTOFeedback 五级 / 二元反馈渲染测试（L2 · jsdom）
 *
 * 覆盖契约：
 *  - feedback 缺省时的旧二元显示（最优 / 次优 / 严重错误 + 接近最优提示）
 *  - 提供 feedback 时切到五级显示：grade 标题、EV 损失、正确动作、决策分析折叠区
 *  - wrong / blunder 底部「再做一题」回调
 *  - Exploit 模式：对手画像、剥削建议频率对比
 */

import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { useProgressStore } from '@/features/progress/store';
import { getOpponentProfile } from '@/shared/data/opponentProfiles';
import type { DecisionFeedback } from '@/shared/types/decisionFeedback';
import { GTOFeedback } from './GTOFeedback';

afterEach(() => cleanup());

beforeEach(() => {
  useProgressStore.setState({ mentorStyle: 'strict-math' });
});

function renderFeedback(props: Partial<ComponentProps<typeof GTOFeedback>>) {
  const base: ComponentProps<typeof GTOFeedback> = {
    isOptimal: false,
    evLoss: 0,
    explanation: 'explanation-body',
    gtoStrategy: null,
    calibration: 'calibrated',
    ...props,
  };
  return render(
    <MemoryRouter>
      <GTOFeedback {...base} />
      <LocationProbe />
    </MemoryRouter>,
  );
}

/** 路由探针：断言 chip 跳转目标（不经真实路由） */
function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{location.pathname}</div>;
}

function feedbackOf(partial: Partial<DecisionFeedback>): DecisionFeedback {
  return {
    grade: 'wrong',
    evLoss: 3,
    correctAction: 'fold',
    explanation: '因为对手范围很强',
    ...partial,
  };
}

/** 按完整文本内容查元素（用于多段拼接文案） */
function byFullText(container: HTMLElement, text: string): HTMLElement | undefined {
  return Array.from(container.querySelectorAll<HTMLElement>('div')).find(
    (node) => node.textContent === text,
  );
}

describe('GTOFeedback 旧二元显示（无 feedback）', () => {
  it('最优决策展示最优标签、手牌与 EV 损失', () => {
    renderFeedback({ isOptimal: true, evLoss: 0, handNotation: 'AA' });

    expect(screen.getByText('最优决策')).toBeTruthy();
    expect(screen.getByText('AA')).toBeTruthy();
    expect(screen.getByText('0.00 BB')).toBeTruthy();
    expect(screen.getByText('explanation-body')).toBeTruthy();
  });

  it('非最优按 EV 损失区分「次优决策」与「严重错误」', () => {
    renderFeedback({ isOptimal: false, evLoss: 1 });
    expect(screen.getByText('次优决策')).toBeTruthy();
    cleanup();

    renderFeedback({ isOptimal: false, evLoss: 4 });
    expect(screen.getByText('严重错误')).toBeTruthy();
  });

  it('EV 损失 < 0.3 BB 时提示接近最优', () => {
    renderFeedback({ isOptimal: false, evLoss: 0.2 });

    expect(screen.getByText('✓ 接近最优（EV 损失 < 0.3 BB）')).toBeTruthy();
  });

  it('提供 userEV / optimalEV 时渲染三栏 EV 对比', () => {
    renderFeedback({ isOptimal: false, evLoss: 3, userEV: -1.5, optimalEV: 2, heroEquity: 0.65 });

    expect(screen.getByText('-1.50 BB')).toBeTruthy();
    expect(screen.getByText('+2.00 BB')).toBeTruthy();
    expect(screen.getByText('65%')).toBeTruthy();
    expect(screen.getByText('你的 EV')).toBeTruthy();
    expect(screen.getByText('最优 EV')).toBeTruthy();
  });
});

describe('GTOFeedback 五级显示（提供 feedback）', () => {
  it('best 级别展示 grade 标题且不展示"正确动作"列', () => {
    renderFeedback({
      isOptimal: true,
      evLoss: 0,
      feedback: feedbackOf({ grade: 'best', evLoss: 0, correctAction: 'SHOULD-NOT-RENDER' }),
    });

    expect(screen.getByText('最优决策！')).toBeTruthy();
    expect(screen.getByText('0.00 BB')).toBeTruthy();
    expect(screen.queryByText('SHOULD-NOT-RENDER')).toBeNull();
  });

  it('wrong 级别展示正确动作、决策分析（默认展开）与相关课程入口', () => {
    renderFeedback({
      feedback: feedbackOf({ grade: 'wrong', evLoss: 3, relatedLessonId: 'l3-cbet' }),
      userAction: { action: 'call', amount: 2.5 },
    });

    expect(screen.getByText('决策错误')).toBeTruthy();
    expect(screen.getByText('3.00 BB')).toBeTruthy();
    // 正确动作列 + 对比视图的 GTO 最优列各出现一次
    expect(screen.getAllByText('fold')).toHaveLength(2);
    // DecisionAnalysis：wrong/blunder 默认展开
    expect(screen.getByText('收起分析')).toBeTruthy();
    expect(screen.getByText('你的决策')).toBeTruthy();
    expect(screen.getByText('call 2.5BB')).toBeTruthy();
    expect(screen.getByText('GTO 最优')).toBeTruthy();
    expect(screen.getByText('因为对手范围很强')).toBeTruthy();
    // relatedLessonId → 相关课程 chip 可点击，并由调用方注入的 navigate 跳转（shared 不拼路由）
    const chip = screen.getByRole('button', { name: '相关课程' });
    fireEvent.click(chip);
    expect(screen.getByTestId('location').textContent).toBe('/lesson/l3-cbet');
  });

  it('wrong / blunder 且提供 onTryAgain 时渲染「再做一题」并回调', () => {
    const onTryAgain = vi.fn();
    renderFeedback({
      feedback: feedbackOf({ grade: 'blunder', evLoss: 8 }),
      onTryAgain,
    });

    fireEvent.click(screen.getByRole('button', { name: '再做一题' }));

    expect(onTryAgain).toHaveBeenCalledTimes(1);
  });

  it('inaccuracy 级别的决策分析默认折叠，可点击展开', () => {
    renderFeedback({
      feedback: feedbackOf({ grade: 'inaccuracy', evLoss: 1 }),
      userAction: { action: 'call' },
    });

    expect(screen.getByText('查看分析')).toBeTruthy();
    expect(screen.queryByText('你的决策')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '查看分析' }));

    expect(screen.getByText('收起分析')).toBeTruthy();
    expect(screen.getByText('你的决策')).toBeTruthy();
  });
});

describe('GTOFeedback 非标定场景', () => {
  it('启发式场景隐藏 EV 与五级评级，展示参考动作与说明', () => {
    renderFeedback({
      isOptimal: false,
      evLoss: 3,
      calibration: 'heuristic',
      recommendedAction: 'raise 2.5BB',
      gtoStrategy: { fold: 0, call: 0.2, raise: 0.8, raiseAmount: 2.5 },
      explanation: 'heuristic-explanation',
    });

    expect(screen.getByText('偏离参考策略')).toBeTruthy();
    expect(screen.getByText('参考动作')).toBeTruthy();
    expect(screen.getByText('raise 2.5BB')).toBeTruthy();
    expect(screen.getByText('参考频率分布')).toBeTruthy();
    expect(screen.getByText(/不提供精确 EV/)).toBeTruthy();
    expect(screen.queryByText('3.00 BB')).toBeNull();
    expect(screen.queryByText('次优决策')).toBeNull();
  });

  it('无可用数据时展示不可用说明', () => {
    renderFeedback({
      isOptimal: false,
      evLoss: 0,
      calibration: 'unavailable',
      recommendedAction: 'fold',
      gtoStrategy: { fold: 0.2, call: 0, raise: 0.8, raiseAmount: 2.5 },
    });

    expect(screen.getByText(/无可用策略数据/)).toBeTruthy();
    expect(screen.getByText('参考动作')).toBeTruthy();
    expect(screen.queryByText('参考频率分布')).toBeNull();
    expect(screen.queryByText(/Raise 80%/)).toBeNull();
  });
});

describe('GTOFeedback 频率条与 Exploit 建议', () => {
  it('渲染 GTO 频率条、百分比与建议加注大小', () => {
    const { container } = renderFeedback({
      gtoStrategy: { fold: 0.1, call: 0.3, raise: 0.6, raiseAmount: 3 },
    });

    expect(screen.getByText('GTO 频率分布')).toBeTruthy();
    expect(screen.getByText('Raise 60%')).toBeTruthy();
    expect(screen.getByText('Call 30%')).toBeTruthy();
    expect(screen.getByText('Fold 10%')).toBeTruthy();
    expect(screen.getByText('建议加注大小: 3 BB')).toBeTruthy();
    // 频率条宽度按频率设置
    const bars = Array.from(container.querySelectorAll<HTMLElement>('div[style*="width"]'));
    expect(bars.map((bar) => bar.style.width)).toEqual(['60%', '30%', '10%']);
  });

  it('Exploit 模式展示对手画像与 GTO → 剥削频率对比', () => {
    const { container } = renderFeedback({
      gtoStrategy: { fold: 0.2, call: 0.4, raise: 0.4 },
      exploitMode: true,
      exploitStrategy: { fold: 0.1, call: 0.4, raise: 0.5 },
      selectedOpponent: 'nit',
    });

    expect(screen.getByText(/对手:/)).toBeTruthy();
    expect(screen.getByText(/Nit \(超紧\)/)).toBeTruthy();
    expect(screen.getByText('VPIP 10%')).toBeTruthy();
    expect(screen.getByText('剥削建议（vs NIT）')).toBeTruthy();
    expect(byFullText(container, 'GTO: R40/C40/F20 → 剥削: R50/C40/F10')).toBeTruthy();
    // GTO 与剥削两段频率条各自的百分比行
    expect(screen.getByText('Raise 50%')).toBeTruthy();
  });

  it.each(['nit', 'maniac', 'calling_station'])(
    '%s 对手名称使用 ivory token，画像色仅保留在 glyph 底色',
    (opponentId) => {
      const opponent = getOpponentProfile(opponentId);
      renderFeedback({ exploitMode: true, selectedOpponent: opponentId });
      const opponentName = screen.getByText(/对手:/);

      expect(opponentName.className).toContain('text-[var(--ivory)]');
      expect(opponentName.style.color).not.toBe(opponent.color);
      expect(opponentName.getAttribute('style')).toBeNull();

      const expectedBackground = document.createElement('span');
      expectedBackground.style.backgroundColor = `color-mix(in srgb, ${opponent.color} 19%, transparent)`;
      const glyphFrame = opponentName.parentElement?.parentElement?.querySelector('svg')?.parentElement;
      expect(glyphFrame?.style.backgroundColor).toBe(expectedBackground.style.backgroundColor);
    },
  );

  it('未启用 Exploit 或缺少对手时只展示 GTO 频率条', () => {
    renderFeedback({ gtoStrategy: { fold: 0.2, call: 0.4, raise: 0.4 } });

    expect(screen.getByText('GTO 频率分布')).toBeTruthy();
    expect(screen.queryByText(/对手:/)).toBeNull();
    expect(screen.queryByText(/剥削建议/)).toBeNull();
  });
});
