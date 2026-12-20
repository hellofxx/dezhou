import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import CourseConceptRail from './CourseConceptRail';
import { getTheoryDataSource, registerTheoryDataSource } from '@/shared/stores/theoryDataSourceRegistry';

const relationMock = vi.hoisted(() => ({
  getLessonRelations: vi.fn<typeof import('@/shared/utils/courseRelationGraph').getLessonRelations>(),
}));
vi.mock('@/shared/utils/courseRelationGraph', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/shared/utils/courseRelationGraph')>();
  return { ...actual, getLessonRelations: relationMock.getLessonRelations };
});

describe('CourseConceptRail 本课概念回链', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(async () => {
    const actual = await vi.importActual<typeof import('@/shared/utils/courseRelationGraph')>( '@/shared/utils/courseRelationGraph');
    relationMock.getLessonRelations.mockReset();
    relationMock.getLessonRelations.mockImplementation(actual.getLessonRelations);
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it('展示全部概念，主锚点在前，并带类型与理由', () => {
    const onNavigate = vi.fn();
    act(() => root.render(<CourseConceptRail lessonId="l1-position" onNavigate={onNavigate} />));
    const buttons = [...container.querySelectorAll('button')];
    expect(buttons).toHaveLength(3);
    expect(buttons[0]!.textContent).toContain('位置价值的来源');
    expect(buttons[0]!.textContent).toContain('先修概念');
    expect(buttons[0]!.textContent).toContain('先理解这一章');
    expect(buttons[1]!.textContent).toContain('6-max 座位结构与位置分组');
    expect(buttons[1]!.textContent).toContain('实战应用');
    expect(buttons[2]!.textContent).toContain('盲注战：SB 与 BB 的强制博弈');
    expect(buttons[2]!.textContent).toContain('进阶延伸');
    act(() => buttons[0]!.click());
    expect(onNavigate).toHaveBeenCalledWith('/theory/chapter/t3-position-value');
  });

  it('没有关系时明确显示「尚未建立主关联」，不渲染假入口', () => {
    act(() => root.render(<CourseConceptRail lessonId="l1-unknown-relation" onNavigate={() => {}} />));
    expect(container.textContent).toContain('本课概念');
    expect(container.textContent).toContain('尚未建立主关联');
    expect(container.querySelectorAll('button')).toHaveLength(0);
  });

  it('关系资料不可用时降级显示 unavailable 文案', () => {
    relationMock.getLessonRelations.mockReturnValueOnce({ status: 'unavailable', variant: 'standard', items: [] });
    act(() => root.render(<CourseConceptRail lessonId="l1-position" onNavigate={() => {}} />));
    expect(container.textContent).toContain('关系资料暂不可用');
    expect(container.querySelectorAll('button')).toHaveLength(0);
  });

  it('不可访问的理论章渲染锁定说明，不作为可点击按钮', () => {
    const previous = getTheoryDataSource();
    registerTheoryDataSource({
      findNextChapter: () => null,
      isChapterAccessible: (chapterId) => chapterId !== 't3-position-value',
    });
    act(() => root.render(<CourseConceptRail lessonId="l1-position" onNavigate={() => {}} />));
    const buttons = [...container.querySelectorAll('button')];
    expect(buttons).toHaveLength(2);
    expect(buttons.some((button) => button.textContent?.includes('位置价值的来源'))).toBe(false);
    expect(container.textContent).toContain('位置价值的来源');
    expect(container.textContent).toContain('完成对应前置学习后即可解锁。');
    if (previous) registerTheoryDataSource(previous);
  });
});
