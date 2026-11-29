import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import TodayTrainingFocus from './TodayTrainingFocus';
import type { ModuleWeaknessSnapshot } from '../../utils/moduleWeakness';

const WEAKNESS: ModuleWeaknessSnapshot = {
  module: 'range-trainer',
  accuracy: 0.625,
  totalQuestions: 20,
  lastPlayedAt: 1,
  windowDays: 30,
};

function renderFocus(props: { weakness: ModuleWeaknessSnapshot | null; hasRecords: boolean }) {
  return render(
    <MemoryRouter>
      <TodayTrainingFocus {...props} />
    </MemoryRouter>,
  );
}

afterEach(cleanup);

describe('TodayTrainingFocus 今日训练焦点', () => {
  it('有足量弱项时前置模块、近 30 天口径与补练主动作', () => {
    const { getByRole, getByText } = renderFocus({ weakness: WEAKNESS, hasRecords: true });

    expect(getByRole('heading', { name: '今日重点 · 优先补强 手牌范围训练', level: 2 })).toBeTruthy();
    expect(getByText(/近 30 天正确率 62\.5% · 共 20 题/)).toBeTruthy();
    expect(getByText('统计范围：近 30 天 · 至少 10 题')).toBeTruthy();
    expect(getByRole('link', { name: '开始补练' }).getAttribute('href')).toBe('/drill/range');
    expect(getByRole('link', { name: '查看弱项分析' }).getAttribute('href')).toBe(
      '/progress?tab=overview&focus=range-trainer#module-stats',
    );
  });

  it('无记录时给出第一次训练入口，不展示虚构弱项', () => {
    const { getByRole, queryByRole } = renderFocus({ weakness: null, hasRecords: false });

    expect(getByRole('heading', { name: '从第一次有效训练开始', level: 2 })).toBeTruthy();
    expect(getByRole('link', { name: '开始第一次训练' }).getAttribute('href')).toBe('/drill/range');
    expect(queryByRole('link', { name: '查看弱项分析' })).toBeNull();
  });

  it('有记录但无足量样本时引导继续训练，不误报弱项', () => {
    const { getByRole, queryByText } = renderFocus({ weakness: null, hasRecords: true });

    expect(getByRole('heading', { name: '保持训练节奏', level: 2 })).toBeTruthy();
    expect(getByRole('link', { name: '选择训练模块' }).getAttribute('href')).toBe('/drill');
    expect(queryByText(/准确率最低的一项/)).toBeNull();
  });

  it('主动作与次级动作保留 44px 触摸高度', () => {
    const { getByRole } = renderFocus({ weakness: WEAKNESS, hasRecords: true });

    expect(getByRole('link', { name: '开始补练' }).classList.contains('min-h-11')).toBe(true);
    expect(getByRole('link', { name: '查看弱项分析' }).classList.contains('min-h-11')).toBe(true);
  });
});
