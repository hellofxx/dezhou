import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import Leaderboard from './Leaderboard';
import { useProgressStore } from '../../store';
import type { TrainingRecord } from '../../types';

/**
 * Leaderboard 排行榜（jsdom）。
 *
 * 契约：
 * - 三个维度标签页（总分 / 正确率 / 训练量）切换排序口径；
 * - 榜单对外宣示「演示数据」：对手全部为虚构角色（不得出现真实牌手姓名）；
 * - 有训练记录后，用户条目由 progress store 汇总派生（score = 会话数*30 + 正确率*1000），
 *   既插入演示榜单参与排序，也在「我的排名」摘要行展示当前口径下的名次与数值；
 * - 新用户不进入虚构排名，只展示个人基准空态与首次训练入口。
 */

function buildRecord(id: string, correct: number, total: number): TrainingRecord {
  return {
    id,
    module: 'range-trainer',
    mode: 'quiz',
    createdAt: Date.now(),
    result: {
      sessionId: id,
      module: 'range-trainer',
      totalQuestions: total,
      correctAnswers: correct,
      accuracy: total > 0 ? correct / total : 0,
      averageTime: 4000,
      timestamp: Date.now(),
      details: [],
    },
  };
}

function LocationProbe() {
  const location = useLocation();
  return <div data-probe>{location.pathname}</div>;
}

function renderLeaderboard() {
  return render(
    <MemoryRouter>
      <Leaderboard />
      <LocationProbe />
    </MemoryRouter>,
  );
}

/** 榜单行（含 gap-x-3 的 flex 行），返回该行最后一格（数值列）文本 */
function rowValue(container: HTMLElement, name: string): string | null {
  const row = Array.from(container.querySelectorAll<HTMLElement>('div'))
    .filter((el) => el.className.includes('gap-x-3'))
    .find((el) => (el.textContent ?? '').includes(name));
  if (!row) return null;
  return row.lastElementChild?.textContent?.trim() ?? null;
}

beforeEach(() => {
  useProgressStore.setState({
    records: [buildRecord('r1', 5, 10), buildRecord('r2', 5, 10)],
    recordsLoaded: true,
  });
});

afterEach(() => {
  cleanup();
  useProgressStore.setState({ records: [], recordsLoaded: true });
});

describe('Leaderboard 排行榜', () => {
  it('渲染标题、演示数据说明、三个维度标签与含用户条目的完整榜单', () => {
    const { container } = renderLeaderboard();
    const text = container.textContent ?? '';

    expect(text).toContain('排行榜');
    expect(text).toContain('演示数据');
    // 三个维度标签（按按钮取，摘要行也有同名度量名）
    const tabLabels = Array.from(container.querySelectorAll('button')).map((b) => b.textContent);
    for (const tab of ['总分', '正确率', '训练量']) {
      expect(tabLabels).toContain(tab);
    }
    // 19 位虚构对照玩家 + 用户条目
    expect(text).toContain('Vera Kaine');
    expect(text).toContain('Anton Reyes');
    expect(text).toContain('你');
    // 真实牌手姓名已全部移除
    expect(text).not.toContain('Phil Ivey');
    expect(text).not.toContain('Negreanu');
  });

  it('视觉标题保留 h2，且页面不渲染 h1（内容区不做文案去重）', () => {
    const { container } = renderLeaderboard();

    const title = container.querySelector('h2');
    expect(title?.textContent).toBe('排行榜');
    expect(container.querySelector('h1')).toBeNull();
  });

  it('「我的排名」摘要行展示当前口径下的名次与数值', () => {
    const { container } = renderLeaderboard();
    const text = container.textContent ?? '';

    // 总分 560 为全榜最低 → 第 20 名
    expect(text).toContain('我的排名');
    expect(text).toContain('#20');

    fireEvent.click(Array.from(container.querySelectorAll('button')).find((b) => b.textContent === '训练量')!);

    // 训练量维度同样垫底（2 次）
    expect(container.textContent).toContain('#20');
  });

  it('总分口径：用户分数 = 会话数*30 + 正确率*1000', () => {
    const { container } = renderLeaderboard();

    // 2 次会话全部 50% → 2*30 + 500 = 560
    expect(rowValue(container, '你')).toBe('560');
    // 榜首为分数最高的对照玩家
    expect(rowValue(container, 'Vera Kaine')).toBe('9850');
  });

  it('切到正确率口径展示百分比并重排', () => {
    const { container, getByText } = renderLeaderboard();

    fireEvent.click(getByText('正确率'));

    expect(rowValue(container, '你')).toBe('50.0%');
    expect(rowValue(container, 'Vera Kaine')).toBe('94.0%');
  });

  it('切到训练量口径展示会话数', () => {
    const { container, getByText } = renderLeaderboard();

    fireEvent.click(getByText('训练量'));

    expect(rowValue(container, '你')).toBe('2');
    expect(rowValue(container, 'Vera Kaine')).toBe('312');
  });

  it('空记录时展示个人基准空态，不渲染虚构排名', () => {
    useProgressStore.setState({ records: [] });
    const { container, getByRole, queryByText } = renderLeaderboard();

    expect(container.textContent).toContain('完成训练后生成个人基准');
    expect(queryByText('Vera Kaine')).toBeNull();
    expect(rowValue(container, '你')).toBeNull();
    fireEvent.click(getByRole('button', { name: '开始第一次训练' }));
    expect(container.querySelector('[data-probe]')?.textContent).toBe('/drill/range');
  });

  it('记录恢复期间只展示加载屏障，不提前渲染个人基准空态', () => {
    useProgressStore.setState({ records: [], recordsLoaded: false });
    const { container, getByRole, queryByText } = renderLeaderboard();

    expect(getByRole('status').textContent).toContain('正在加载训练记录…');
    expect(container.querySelector('.animate-pulse')).not.toBeNull();
    expect(queryByText('完成训练后生成个人基准')).toBeNull();
    expect(queryByText('Vera Kaine')).toBeNull();
    expect(container.textContent).not.toContain('0.0%');
  });
});
