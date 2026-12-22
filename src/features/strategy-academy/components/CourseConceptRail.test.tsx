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

  function relationButtons() {
    return [...container.querySelectorAll('button')].filter((button) => button.hasAttribute('aria-label'));
  }

  function toggle() {
    return [...container.querySelectorAll('button')].find((button) => button.hasAttribute('aria-expanded'));
  }

  it('默认只给一条可访问主锚点「建议先读」入口与理由，按需展开全部规范锚点', () => {
    const onNavigate = vi.fn();
    act(() => root.render(<CourseConceptRail lessonId="l1-position" onNavigate={onNavigate} />));
    expect(relationButtons()).toHaveLength(1);
    const primary = relationButtons()[0]!;
    expect(primary.textContent).toContain('位置价值的来源');
    expect(primary.textContent).toContain('建议先读');
    expect(primary.textContent).toContain('先读这一章');
    const show = toggle()!;
    expect(show).toBeTruthy();
    expect(show.tagName).toBe('BUTTON');
    expect(show.getAttribute('aria-expanded')).toBe('false');
    expect(show.textContent).toContain('查看全部学习关联');
    act(() => show.click());
    expect(toggle()!.getAttribute('aria-expanded')).toBe('true');
    expect(toggle()!.textContent).toContain('收起全部学习关联');
    const all = relationButtons();
    expect(all.map((b) => b.getAttribute('aria-label'))).toEqual([
      '位置价值的来源', '6-max 座位结构与位置分组', '盲注战：SB 与 BB 的强制博弈',
    ]);
    expect(all[0]!.textContent).toContain('建议先读');
    expect(all[1]!.textContent).toContain('结合实战');
    expect(all[2]!.textContent).toContain('延伸阅读');
    act(() => all[0]!.click());
    expect(onNavigate).toHaveBeenCalledWith('/theory/chapter/t3-position-value');
    expect(container.textContent).not.toContain('必须先读');
  });

  it('关系存在但没有主锚点时展示全部补充项，不误报未关联', async () => {
    const actual = await vi.importActual<typeof import('@/shared/utils/courseRelationGraph')>('@/shared/utils/courseRelationGraph');
    const read = actual.getLessonRelations('standard', 'l1-position');
    if (read.status !== 'ok') throw new Error('fixture relation missing');
    relationMock.getLessonRelations.mockReturnValue({ ...read, primaryId: undefined });
    act(() => root.render(<CourseConceptRail lessonId="l1-position" onNavigate={() => {}} />));
    expect(relationButtons()).toHaveLength(read.items.length);
    expect(container.textContent).toContain('位置价值的来源');
    expect(container.textContent).not.toContain('还没有推荐的学习关联');
    expect(container.textContent).not.toContain('学习关联资料暂不可用');
  });

  it('没有关系时明确显示「还没有推荐的学习关联」，不渲染假入口', () => {
    act(() => root.render(<CourseConceptRail lessonId="l1-unknown-relation" onNavigate={() => {}} />));
    expect(container.textContent).toContain('本课概念');
    expect(container.textContent).toContain('还没有推荐的学习关联');
    expect(container.querySelectorAll('button')).toHaveLength(0);
  });

  it('关系资料不可用时降级显示 unavailable 文案', () => {
    relationMock.getLessonRelations.mockReturnValueOnce({ status: 'unavailable', variant: 'standard', items: [] });
    act(() => root.render(<CourseConceptRail lessonId="l1-position" onNavigate={() => {}} />));
    expect(container.textContent).toContain('学习关联资料暂不可用');
    expect(container.querySelectorAll('button')).toHaveLength(0);
  });

  it('主锚点不可访问时只给真实门禁说明，不出链接；展开后也只有其他可访问锚点可点', () => {
    const previous = getTheoryDataSource();
    registerTheoryDataSource({
      findNextChapter: () => null,
      isChapterAccessible: (chapterId) => chapterId !== 't3-position-value',
    });
    act(() => root.render(<CourseConceptRail lessonId="l1-position" onNavigate={() => {}} />));
    expect(relationButtons()).toHaveLength(0);
    expect(container.querySelector('[role="note"]')).toBeTruthy();
    expect(container.textContent).toContain('位置价值的来源');
    expect(container.textContent).toContain('完成对应前置学习后即可解锁。');
    act(() => toggle()!.click());
    expect(relationButtons().map((b) => b.getAttribute('aria-label'))).toEqual([
      '6-max 座位结构与位置分组', '盲注战：SB 与 BB 的强制博弈',
    ]);
    if (previous) registerTheoryDataSource(previous);
  });
});