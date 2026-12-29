import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { CourseLockedView } from './CourseLockedView';
import type { Lesson } from '../types';

/**
 * 课程锁定视图契约：
 * - Level 门禁：列出前置 Level 条目完成进度 + 首个未完成课程的「去完成」跳转
 * - 前置全部完成时显示「已完成」而非跳转按钮
 * - 无显式前置时回退到前一个 Level 的标题与首门未完成课程
 * - 课程级 prerequisite 缺失单独列出（显示课时标题而非裸 id），点击直达对应课程
 * - 前置 Level 汇总按当前 variant 获取；L1–L4 免修与门禁同源，L5+ 不免修
 * - 前置 Level 自身未解锁时只渲染说明文字，不渲染可点 CTA
 */

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{location.pathname}</div>;
}

function makeLesson(overrides: Partial<Lesson> = {}): Lesson {
  return {
    id: 'l2-raise-sizing',
    level: 2,
    order: 1,
    title: '加注大小',
    subtitle: '',
    duration: '6 min',
    content: [],
    quiz: [],
    ...overrides,
  };
}

function renderView(props: Partial<Parameters<typeof CourseLockedView>[0]> = {}) {
  return render(
    <MemoryRouter>
      <CourseLockedView
        lesson={makeLesson()}
        levelLocked
        prereqLevelIds={['l1']}
        missingPrereqLessonIds={[]}
        completedLessons={[]}
        {...props}
      />
      <Routes>
        <Route path="*" element={<LocationProbe />} />
      </Routes>
    </MemoryRouter>,
  );
}

afterEach(() => cleanup());

describe('CourseLockedView：Level 门禁', () => {
  it('列出前置 Level 进度，点击去完成直达首个未完成课程', () => {
    const { container } = renderView();
    expect(screen.getByRole('heading', { level: 2, name: '该课程尚未解锁' })).toBeTruthy();
    expect(screen.getByText('请先完成以下前置课程，再来学习本课程。')).toBeTruthy();
    expect(screen.getByText('基础入门')).toBeTruthy();
    expect(container.textContent).toContain('已完成 0/9 课时');
    const cta = screen.getByText('去完成').closest('button');
    expect(cta?.className).toContain('min-h-11');

    fireEvent.click(screen.getByText('去完成'));
    expect(screen.getByTestId('location').textContent).toBe('/lesson/l1-basics');
  });

  it('部分完成时进度与首个未完成课程同步', () => {
    const { container } = renderView({ completedLessons: ['l1-basics'] });
    expect(container.textContent).toContain('已完成 1/9 课时');
    fireEvent.click(screen.getByText('去完成'));
    expect(screen.getByTestId('location').textContent).toBe('/lesson/l1-position');
  });

  it('前置 Level 全部完成时展示已完成状态，无跳转按钮', () => {
    const { container } = renderView({
      completedLessons: [
        'l1-basics',
        'l1-position',
        'l1-hand-selection',
        'l1-bankroll',
        'l1-leaks',
        'drill-hand-ranking',
        'drill-position',
        'drill-outs',
        'drill-pot-odds',
      ],
    });
    expect(container.textContent).toContain('已完成 9/9 课时');
    expect(screen.getAllByText('已完成').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText('去完成')).toBeNull();
  });

  it('无显式前置时回退到前一个 Level 标题与首门未完成课程（含免修解锁）', () => {
    const lesson = makeLesson({ id: 'l4-range-thinking', level: 4 });
    const { container } = renderView({
      lesson,
      prereqLevelIds: [],
      creditLevels: ['l1', 'l2'],
    });
    expect(container.textContent).toContain('请先完成该 Level 的所有课程');
    expect(container.textContent).toContain('翻后策略');
    fireEvent.click(screen.getByText('去完成'));
    expect(screen.getByTestId('location').textContent).toBe('/lesson/l3-cbet');
  });

  it('前置 Level 汇总按当前 variant 获取（短牌首课而非标准首课）', () => {
    const lesson = makeLesson({ id: 'l4sd-preflop-ranges', level: 4 });
    const { container } = renderView({
      lesson,
      variant: 'short-deck',
      prereqLevelIds: ['l3'],
    });
    expect(container.textContent).toContain('已完成 0/4 课时');
    fireEvent.click(screen.getByText('去完成'));
    expect(screen.getByTestId('location').textContent).toBe('/lesson/l3sd-intro');
  });
});

describe('CourseLockedView：免修与锁定态', () => {
  it('L1 被免修时显示已免修且无可点 CTA（completedLevels 不伪造完成数）', () => {
    const { container } = renderView({ creditLevels: ['l1'] });
    expect(screen.getByText('已免修')).toBeTruthy();
    expect(screen.queryByText('去完成')).toBeNull();
    expect(container.textContent).toContain('已完成 0/9 课时');
  });

  it('L4 被免修时显示已免修且无可点 CTA', () => {
    const lesson = makeLesson({ id: 'l5-test', level: 5 });
    renderView({ lesson, prereqLevelIds: ['l4b'], creditLevels: ['l4b'] });
    expect(screen.getByText('已免修')).toBeTruthy();
    expect(screen.queryByText('去完成')).toBeNull();
  });

  it('L5+ 不在免修范围：credit 不生效，前置未完成时不出现已免修与 CTA', () => {
    const lesson = makeLesson({ id: 'l6-test', level: 6 });
    const { container } = renderView({
      lesson,
      prereqLevelIds: ['l5'],
      creditLevels: ['l5'],
    });
    expect(screen.queryByText('已免修')).toBeNull();
    expect(screen.queryByText('去完成')).toBeNull();
    expect(container.textContent).toContain('请先完成该 Level 的所有课程');
  });

  it('前置 Level 自身未解锁时只渲染说明文字，不渲染可点去完成按钮', () => {
    const lesson = makeLesson({ id: 'l3-cbet', level: 3 });
    const { container } = renderView({
      lesson,
      prereqLevelIds: ['l2'],
      completedLessons: [],
    });
    expect(container.textContent).toContain('翻前策略');
    expect(container.textContent).toContain('请先完成该 Level 的所有课程');
    expect(screen.queryByText('去完成')).toBeNull();
  });

  it('基础入门未完成时 L1 自身锁定，不渲染可点去完成按钮', () => {
    const { container } = renderView({ basicsCompleted: false });
    expect(container.textContent).toContain('请先完成该 Level 的所有课程');
    expect(container.textContent).toContain('基础入门');
    expect(screen.queryByText('去完成')).toBeNull();
  });
});

describe('CourseLockedView：课程级前置与返回', () => {
  it('课程级前置缺失展示课时标题而非裸 id，点击直达课程', () => {
    const { container } = renderView({
      levelLocked: false,
      missingPrereqLessonIds: ['l1-basics', 'l1-position'],
      completedLessons: [],
    });
    expect(container.textContent).toContain('请先完成以下前置课程：');
    expect(container.textContent).toContain('德州扑克规则与牌型');
    expect(container.textContent).toContain('位置的力量');
    expect(container.textContent).not.toContain('l1-basics');
    expect(container.textContent).not.toContain('l1-position');
    const button = screen.getByText('位置的力量').closest('button');
    expect(button?.className).toContain('min-h-11');

    fireEvent.click(screen.getByText('位置的力量'));
    expect(screen.getByTestId('location').textContent).toBe('/lesson/l1-position');
  });

  it('返回实战地图按钮跳转 /academy 且触摸目标 ≥44px', () => {
    renderView();
    const back = screen.getByText('返回实战地图').closest('button');
    expect(back?.className).toContain('min-h-11');
    fireEvent.click(screen.getByText('返回实战地图'));
    expect(screen.getByTestId('location').textContent).toBe('/academy');
  });
});
