import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import { render, cleanup, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import DrillHub from './DrillHub';
import { useProgressStore } from '@/features/progress/store';
import { TRAINING_MODULE_IDS, type TrainingRecord } from '@/features/progress';

/**
 * DrillHub 训练枢纽（jsdom）。
 *
 * 契约：
 * - 四张训练台分别链接到二级站（/drill/range、/drill/odds、/gto-simulator、/drill/puzzle）；
 * - `?mode=` 命中对应卡（data-active + aria-current），未知值不高亮；
 * - 「今日优先补强」复用 progress 近 30 天弱项快照，加载完成前不显示入口；
 * - 弱项入口深链到 /progress?tab=overview&focus=<module>#module-stats，
 *   当前模式有效时保留 fromMode。
 */

const DRILL_ROUTES = ['/drill/range', '/drill/odds', '/gto-simulator', '/drill/puzzle'];

function buildRecord(
  id: string,
  correct: number,
  total: number,
  module: TrainingRecord['module'],
): TrainingRecord {
  return {
    id,
    module,
    mode: 'quiz',
    createdAt: Date.now(),
    result: {
      sessionId: id,
      module,
      totalQuestions: total,
      correctAnswers: correct,
      accuracy: total > 0 ? correct / total : 0,
      averageTime: 4000,
      timestamp: Date.now(),
      details: [],
    },
  };
}

function renderHub(entry = '/drill') {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <DrillHub />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  useProgressStore.setState({ records: [], recordsLoaded: true });
});

afterEach(() => {
  cleanup();
  useProgressStore.setState({ records: [], recordsLoaded: false });
});

describe('DrillHub 训练枢纽', () => {
  it('渲染四张训练台并链接到冻结路由', () => {
    const { container } = renderHub();
    const hrefs = Array.from(container.querySelectorAll('a')).map((a) => a.getAttribute('href'));

    for (const route of DRILL_ROUTES) {
      expect(hrefs).toContain(route);
    }
    expect(container.textContent ?? '').toContain('训练场');
  });

  it('?mode=odds 时只高亮赔率卡，其他卡不高亮', () => {
    const { container } = renderHub('/drill?mode=odds');
    const active = Array.from(container.querySelectorAll('[data-active="true"]'));

    expect(active).toHaveLength(1);
    expect(active[0]?.getAttribute('href')).toBe('/drill/odds');
    expect(active[0]?.getAttribute('aria-current')).toBe('true');
  });

  it('未知 mode 不高亮任何卡', () => {
    const { container } = renderHub('/drill?mode=unknown');

    expect(container.querySelectorAll('[data-active="true"]')).toHaveLength(0);
  });

  it('记录加载中展示加载态且不显示弱项 CTA', () => {
    useProgressStore.setState({
      recordsLoaded: false,
      records: [buildRecord('loading', 4, 10, 'range-trainer')],
    });

    renderHub();

    const status = screen.getByRole('status');
    expect(status.getAttribute('aria-live')).toBe('polite');
    expect(status.textContent).toContain('正在读取训练记录…');
    expect(screen.queryByRole('link', { name: '查看弱项分析' })).toBeNull();
  });

  it('无足量记录时展示弱项空态且不显示 CTA', () => {
    const { container } = renderHub();

    expect(container.textContent ?? '').toContain('近 30 天完成至少 10 题后');
    expect(screen.queryByRole('link', { name: '查看弱项分析' })).toBeNull();
  });

  it('题量充足时按加权正确率给出最弱模块，并深链到弱项分析', () => {
    useProgressStore.setState({
      records: [
        buildRecord('range-a', 9, 10, 'range-trainer'),
        buildRecord('range-b', 0, 10, 'range-trainer'),
        buildRecord('odds', 4, 10, 'pot-odds'),
        // 题量不足 10，不参与弱项判定
        buildRecord('puzzle', 0, 3, 'puzzle-trainer'),
      ],
    });

    const { container } = renderHub();
    const text = container.textContent ?? '';
    const cta = screen.getByRole('link', { name: '查看弱项分析' });

    expect(text).toContain('赔率计算器');
    expect(text).toContain('40%');
    expect(cta.getAttribute('href')).toBe(
      '/progress?tab=overview&focus=pot-odds#module-stats',
    );
  });

  it('理论与学院模块即使正确率最低也不参与训练弱项判定', () => {
    useProgressStore.setState({
      records: [
        buildRecord('theory', 0, 100, 'theory-academy'),
        buildRecord('academy', 0, 100, 'strategy-academy'),
        buildRecord('odds', 5, 10, 'pot-odds'),
      ],
    });

    const { container } = renderHub();
    const text = container.textContent ?? '';
    const cta = screen.getByRole('link', { name: '查看弱项分析' });

    expect(text).toContain('赔率计算器');
    expect(text).toContain('50%');
    expect(text).not.toContain('理论地图');
    expect(text).not.toContain('实战地图');
    expect(cta.getAttribute('href')).toBe(
      '/progress?tab=overview&focus=pot-odds#module-stats',
    );
  });

  it.each(TRAINING_MODULE_IDS)('%s 为最弱模块时深链到对应模块统计', (module) => {
    useProgressStore.setState({ records: [buildRecord('weak', 4, 10, module)] });

    renderHub();
    const cta = screen.getByRole('link', { name: '查看弱项分析' });

    expect(cta.getAttribute('href')).toBe(
      `/progress?tab=overview&focus=${module}#module-stats`,
    );
  });

  it('当前模式有效时在弱项深链中保留 fromMode', () => {
    useProgressStore.setState({ records: [buildRecord('weak', 4, 10, 'range-trainer')] });

    renderHub('/drill?mode=odds');
    const cta = screen.getByRole('link', { name: '查看弱项分析' });

    expect(cta.getAttribute('href')).toBe(
      '/progress?tab=overview&focus=range-trainer&fromMode=odds#module-stats',
    );
  });

  it('当前 mode 未知时不在弱项深链中追加 fromMode', () => {
    useProgressStore.setState({ records: [buildRecord('weak', 4, 10, 'range-trainer')] });

    renderHub('/drill?mode=unknown');
    const cta = screen.getByRole('link', { name: '查看弱项分析' });

    expect(cta.getAttribute('href')).toBe(
      '/progress?tab=overview&focus=range-trainer#module-stats',
    );
  });
});
