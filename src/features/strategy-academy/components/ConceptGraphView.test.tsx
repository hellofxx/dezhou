import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import i18n from '@/i18n/config';
import ConceptGraphView from './ConceptGraphView';
import { useAcademyStore } from '../store';
import { getTotalLessonCount } from '../utils/academyMeta';
import { CONCEPT_NODES } from '../data/conceptNodes';
import {
  CONCEPT_CHAPTER_LINKS,
  getUncoveredConceptIds,
} from '../data/conceptChapterLinks';

/**
 * 图谱页组合契约：
 * - 统计三卡（已学习 / 未学习 / 总课程）随进度变化
 * - 跨模块概念卡按数据渲染并跳转 relatedLessons[0]
 * - 概念卡按显式标注进入对应理论章；未标注概念只显示未覆盖提示，不生成链接
 * - 返回实战地图按钮
 */

function LocationProbe() {
  const location = useLocation();
  return (
    <>
      <div data-testid="location">{location.pathname}</div>
      <div data-testid="location-state">{JSON.stringify(location.state)}</div>
    </>
  );
}

function renderView() {
  return render(
    <MemoryRouter>
      <ConceptGraphView />
      <Routes>
        <Route path="*" element={<LocationProbe />} />
      </Routes>
    </MemoryRouter>,
  );
}

afterEach(() => {
  cleanup();
  useAcademyStore.getState().resetProgress();
});

/** 从概念名所在的课程按钮回溯到整张概念卡（课程按钮 + 理论章页脚）。 */
function getConceptCard(conceptId: string): HTMLElement {
  const concept = CONCEPT_NODES.find((node) => node.id === conceptId);
  if (!concept) throw new Error(`未找到概念：${conceptId}`);
  // 同名课程节点也出现在上方图谱里，这里把查找限定在「核心概念关联」分区内。
  const section = screen.getByText('核心概念关联').closest('section');
  if (!section) throw new Error('未找到核心概念关联分区');
  const card = within(section).getByText(concept.name).closest('button')?.parentElement;
  if (!card) throw new Error(`未找到概念卡：${conceptId}`);
  return card;
}

describe('ConceptGraphView', () => {
  it('展示统计卡与跨模块概念节点', () => {
    const total = getTotalLessonCount();
    const { container } = renderView();

    expect(screen.getByText('知识图谱')).toBeTruthy();
    expect(screen.getByText('已学习')).toBeTruthy();
    expect(screen.getByText('未学习')).toBeTruthy();
    expect(screen.getByText('总课程')).toBeTruthy();
    // 未学习数 = 总课程数（默认无完成记录）
    expect(screen.getAllByText(String(total)).length).toBeGreaterThanOrEqual(2);
    expect(container.textContent).toContain('0');

    expect(screen.getByText('核心概念关联')).toBeTruthy();
    expect(screen.getByText(CONCEPT_NODES[0]!.name)).toBeTruthy();
  });

  it('完成课程后已学习计数增加', () => {
    useAcademyStore.getState().completeLesson('l1-basics');
    useAcademyStore.getState().completeLesson('l1-position');
    const total = getTotalLessonCount();
    const { container } = renderView();

    expect(container.textContent).toContain('2');
    expect(container.textContent).toContain(String(total - 2));
  });

  it('点击概念卡跳转首个关联课程', () => {
    renderView();
    const concept = CONCEPT_NODES[0]!;
    fireEvent.click(screen.getByText(concept.name));
    expect(screen.getByTestId('location').textContent).toBe(
      `/lesson/${concept.relatedLessons[0]}`,
    );
  });

  it('返回实战地图按钮跳转 /academy', () => {
    renderView();
    fireEvent.click(screen.getByText('返回实战地图'));
    expect(screen.getByTestId('location').textContent).toBe('/academy');
  });

  it('有标注的概念卡提供对应理论章入口，点击进入该章并携带来源 state', () => {
    renderView();
    const card = getConceptCard('concept-position');
    const chapterId = CONCEPT_CHAPTER_LINKS['concept-position'];
    expect(chapterId).toBe('t3-position-value');

    const chapterTitle = i18n.t(`theory.chapterTitle.${chapterId}`);
    const theoryLink = within(card).getByRole('button', {
      name: `对应理论章：${chapterTitle}`,
    });
    fireEvent.click(theoryLink);

    expect(screen.getByTestId('location').textContent).toBe(`/theory/chapter/${chapterId}`);
    expect(JSON.parse(screen.getByTestId('location-state').textContent ?? 'null')).toEqual({
      courseFrom: { source: 'academy-map' },
    });
  });

  it('概念图谱全部映射都渲染理论入口，当前无未覆盖提示', () => {
    renderView();
    const mappedEntries = Object.entries(CONCEPT_CHAPTER_LINKS);
    const uncovered = getUncoveredConceptIds();
    expect(uncovered).toEqual([]);

    for (const [conceptId, chapterId] of mappedEntries) {
      const chapterTitle = i18n.t(`theory.chapterTitle.${chapterId}`);
      const card = getConceptCard(conceptId);
      expect(chapterTitle).not.toBe(`theory.chapterTitle.${chapterId}`);
      expect(
        within(card).getByRole('button', { name: `对应理论章：${chapterTitle}` }),
        conceptId,
      ).toBeTruthy();
      expect(within(card).queryByText('理论章未覆盖')).toBeNull();
    }
    expect(screen.getAllByRole('button', { name: /^对应理论章：/ })).toHaveLength(mappedEntries.length);

    for (const conceptId of uncovered) {
      const card = getConceptCard(conceptId);
      const uncoveredHint = within(card).getByText('理论章未覆盖');
      expect(uncoveredHint.closest('button, a')).toBeNull();
      expect(within(card).queryByRole('button', { name: /^对应理论章：/ })).toBeNull();
      expect(within(card).queryByRole('link')).toBeNull();
    }
    expect(screen.queryAllByText('理论章未覆盖')).toHaveLength(uncovered.length);
  });
});
