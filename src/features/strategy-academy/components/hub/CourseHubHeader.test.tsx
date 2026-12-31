import type { ComponentProps } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import i18n from '@/i18n/config';
import CourseHubHeader from './CourseHubHeader';
import type { HubProgressSummary, HubStage } from '../../utils/hubStages';

afterEach(cleanup);

const stage: HubStage = {
  id: 'journey-stage-1',
  index: 1,
  level: 1,
  titleKey: 'dashboard.path.stage1',
  subtitleKey: 'dashboard.path.stage1Sub',
  lessonIds: ['l1-basics'],
  nonExemptLessonIds: ['l1-basics'],
  theoryChapterIds: ['t1-combinatorics'],
  basicsChapterIds: [],
  supplementalChapterIds: [],
  doneLessons: 2,
  totalLessons: 10,
  doneChapters: 3,
  totalChapters: 5,
  unlocked: true,
  current: true,
  complete: false,
  exempt: false,
  lockedChapterIds: [],
  theoryKnown: true,
  theoryUnavailable: false,
};

const summary: HubProgressSummary = {
  doneLessons: 2,
  totalLessons: 10,
  doneChapters: 3,
  totalChapters: 5,
  exemptCount: 0,
};

function renderHeader(overrides: Partial<ComponentProps<typeof CourseHubHeader>> = {}) {
  return render(
    <CourseHubHeader
      summary={summary}
      currentStage={stage}
      theoryKnown
      basicsCompleted
      activeVariant="standard"
      {...overrides}
    />,
  );
}

const theoryLabel = i18n.t('academy.courseHub.lanes.theory');
const practiceLabel = i18n.t('academy.courseHub.lanes.practice');
const summaryText = i18n.t('academy.courseHub.summary', { done: 2, total: 10 });
const ringAria = i18n.t('academy.courseHub.ringAria', { pct: 20 });
const progressLineAria = i18n.t('academy.courseHub.progressLineAria', { theory: '3/5', practice: '2/10' });

describe('CourseHubHeader 进度去重与行内布局', () => {
  it('compact：进度环旁一行紧凑文本替代两个胶囊，分数与百分比各只出现一次', () => {
    const { container } = renderHeader({ compact: true });
    const headings = [...container.querySelectorAll('h2')];
    expect(headings).toHaveLength(1);
    expect(headings[0]!.textContent).toBe(i18n.t('dashboard.path.stage1'));

    const line = container.querySelector('[data-hub-progress-line]')!;
    expect(line.textContent).toBe(`${theoryLabel} 3/5 · ${practiceLabel} 2/10`);
    expect(line.getAttribute('aria-label')).toBe(progressLineAria);
    expect(progressLineAria).toContain('完成度');

    const text = container.textContent ?? '';
    expect(text.match(/3\/5/g)).toHaveLength(1);
    expect(text.match(/2\/10/g)).toHaveLength(1);
    expect(text.match(/20%/g)).toHaveLength(1);
    expect(text).not.toContain(summaryText);
    // 旧的「理论/实战」胶囊容器（胡桃描边 + raised 底）不再渲染
    expect(container.querySelector('[class*="bg-[var(--walnut-raised)]/50"]')).toBeNull();

    const ring = screen.getByRole('img', { name: ringAria });
    expect(ringAria).toContain('完成度');
    const ringOuter = ring.parentElement!;
    expect(ringOuter.className).toContain('relative');
    expect(ringOuter.className).not.toContain('absolute');
    // 进度环与紧凑文本在同一个 flex 行内，不再叠在标题上
    const row = ringOuter.parentElement!;
    expect(row.className).toContain('flex');
    expect(row.className).toContain('items-center');
    expect(row.contains(line)).toBe(true);
  });

  it('非 compact（地图）：保留摘要一行、不渲染紧凑进度行，分数不重复且无胶囊', () => {
    const { container } = renderHeader({ compact: false });
    const text = container.textContent ?? '';
    expect(text).toContain(summaryText);
    expect(container.querySelector('[data-hub-progress-line]')).toBeNull();
    expect(text.match(/2\/10/g)).toHaveLength(1);
    expect(text).not.toContain('3/5');
    expect(container.querySelector('[class*="bg-[var(--walnut-raised)]/50"]')).toBeNull();
  });

  it('标题容器与进度环为 flex 行内布局：无 pr-20、绝对定位 right-5/top-5、无 max-md:absolute 环', () => {
    for (const compact of [true, false]) {
      const { container, unmount } = renderHeader({ compact });
      for (const cls of ['pr-20', 'right-5', 'top-5', 'max-md:absolute', 'md:relative']) {
        expect(container.querySelector(`[class*="${cls}"]`)).toBeNull();
      }
      // 标题侧容器不加右内边距；进度环本身是 static 流内的 relative 外框
      const headerRow = container.querySelector('section > div')!;
      expect(headerRow.className).toContain('flex');
      expect(headerRow.className).toContain('flex-wrap');
      const ring = screen.getByRole('img', { name: ringAria });
      const ringOuter = ring.parentElement!;
      expect(ringOuter.className).not.toContain('absolute');
      expect(ringOuter.className).not.toContain('right-5');
      expect(ringOuter.className).not.toContain('top-5');
      // 唯一绝对定位是装饰顶线，且 aria-hidden
      const section = container.querySelector('section')!;
      const decorative = section.querySelector(':scope > span[aria-hidden="true"]');
      expect(decorative).not.toBeNull();
      expect(decorative!.className).toContain('absolute');
      unmount();
    }
  });

  it('理论进度未知时紧凑行显示占位符，不清零概念分母', () => {
    const { container } = renderHeader({ compact: true, theoryKnown: false });
    const line = container.querySelector('[data-hub-progress-line]')!;
    expect(line.textContent).toBe(`${theoryLabel} — · ${practiceLabel} 2/10`);
    expect(line.textContent).not.toContain('3/5');
    expect(screen.getByRole('img', { name: ringAria })).toBeTruthy();
  });

  it('variantSlot 与进度环同区保留，非标准变体说明仍展示', () => {
    renderHeader({
      compact: true,
      activeVariant: 'short-deck',
      variantSlot: <span data-testid="variant-slot">变体切换</span>,
    });
    expect(screen.getByTestId('variant-slot')).toBeTruthy();
    expect(screen.getByText(i18n.t('academy.courseHub.variantNote'))).toBeTruthy();
    expect(screen.getByRole('img', { name: ringAria })).toBeTruthy();
    expect(document.querySelector('[data-hub-progress-line]')).toBeTruthy();
  });

  it('基础未完成：标题为基础引导，compact 下也保留基础说明且仍有一行紧凑进度', () => {
    const { container } = renderHeader({ compact: true, basicsCompleted: false });
    expect(container.querySelector('h2')!.textContent).toBe(i18n.t('academy.courseHub.basicsFirstTitle'));
    expect(container.textContent).toContain(i18n.t('academy.courseHub.basicsFirstSub'));
    expect(container.textContent).not.toContain(summaryText);
    const line = container.querySelector('[data-hub-progress-line]')!;
    expect(line.textContent).toBe(`${theoryLabel} 3/5 · ${practiceLabel} 2/10`);
  });

  it('无当前阶段且基础已完成时标题回退到路径标题', () => {
    const { container } = renderHeader({ compact: true, currentStage: undefined });
    expect(container.querySelector('h2')!.textContent).toBe(i18n.t('academy.courseHub.pathTitle'));
    expect(container.querySelector('[data-hub-progress-line]')).toBeTruthy();
  });
});
