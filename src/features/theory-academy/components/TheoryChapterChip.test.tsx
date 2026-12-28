import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MotionGlobalConfig } from 'framer-motion';
import type { TheoryChapterSummary, TheoryLevelNumber, TheoryLevelSummary } from '../types';
import { TheoryLadder } from './TheoryLadder';

/**
 * 章节 chip 布局回归锁（jsdom + CSS 源码）：
 * - 章标题完整呈现，不再 truncate / ellipsis，title 属性兜底
 * - chip 结构保持「主按钮 + 兄弟收藏按钮」，收藏按钮维持 44px 触摸目标
 * - .lesson-chip-grid 列宽约 240px 且允许两行高度；.level-you-here 在节点宽度内折行
 */

MotionGlobalConfig.skipAnimations = true;

afterEach(() => cleanup());

function mkChapter(
  id: string,
  title: string,
  extra: Partial<TheoryChapterSummary> = {},
): TheoryChapterSummary {
  return {
    id,
    level: 1,
    order: 1,
    title,
    subtitle: '',
    duration: '12 min',
    variant: 'standard',
    ...extra,
  };
}

function mkLevel(chapters: TheoryChapterSummary[]): TheoryLevelSummary {
  return {
    id: 'tl1',
    level: 1 as TheoryLevelNumber,
    tier: 'basic',
    title: 'T1 标题',
    description: 'T1 描述',
    icon: 'dice',
    chapters,
    unlockRequirement: '无',
    practiceRecommendations: { lessons: [] },
    variant: 'standard',
  };
}

function renderLadder(
  chapter: TheoryChapterSummary,
  extra: Partial<Parameters<typeof TheoryLadder>[0]> = {},
) {
  return render(
    <MemoryRouter initialEntries={['/theory']}>
      <TheoryLadder
        levels={[mkLevel([chapter])]}
        completedChapters={[]}
        quizScores={{}}
        isUnlocked={() => true}
        {...extra}
      />
    </MemoryRouter>,
  );
}

function cssRule(css: string, selector: string): string {
  const start = css.indexOf(`${selector} {`);
  expect(start, `缺少规则 ${selector}`).toBeGreaterThanOrEqual(0);
  return css.slice(start, css.indexOf('}', start) + 1);
}

describe('TheoryChapterChip 完整标题与结构', () => {
  it('长章标题完整渲染，不带 truncate / ellipsis 并以 title 兜底', () => {
    const longTitle = '翻牌圈持续下注底池赔率与阻断牌的完整长标题回归验证';
    const { container } = renderLadder(mkChapter('long-1', longTitle));
    const chip = container.querySelector<HTMLButtonElement>('button.lesson-chip')!;

    expect(chip).toBeTruthy();
    expect(chip.textContent).toContain(longTitle);
    const titleNode = [...chip.querySelectorAll<HTMLElement>('[title]')].find(
      (node) => node.textContent === longTitle,
    );
    expect(titleNode, '缺少完整标题节点').toBeTruthy();
    expect(titleNode!.getAttribute('title')).toBe(longTitle);

    for (let node: HTMLElement | null = titleNode!; node && node !== chip; node = node.parentElement) {
      expect(node.className, '标题链路不应截断').not.toMatch(
        /\b(truncate|text-ellipsis|line-clamp-\d+|overflow-hidden|whitespace-nowrap)\b/,
      );
    }
    expect(chip.querySelector('.truncate, .text-ellipsis, .line-clamp-1, .line-clamp-2')).toBeNull();
    expect(chip.getAttribute('style') ?? '').not.toContain('text-overflow');
    expect(titleNode!.getAttribute('style') ?? '').not.toContain('text-overflow');
    expect(chip.className).not.toMatch(/\bh-\d+\b/);
  });

  it('收藏按钮是 chip 的兄弟节点且保持 44px 触摸目标', () => {
    const chapter = mkChapter('structure-1', '完整标题');
    const onToggleBookmark = vi.fn();
    const { container } = renderLadder(chapter, {
      bookmarkedChapters: [chapter.id],
      onToggleBookmark,
    });
    const chip = container.querySelector<HTMLButtonElement>('button.lesson-chip')!;
    const li = chip.closest('li')!;
    const bookmark = li.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')!;

    expect(li).toBeTruthy();
    expect(chip.querySelector('.lesson-chip-icon')).toBeTruthy();
    expect(bookmark, '缺少收藏切换按钮').toBeTruthy();
    expect(chip.contains(bookmark), '按钮不可嵌套').toBe(false);
    expect(li.contains(bookmark)).toBe(true);
    expect(bookmark.className).toContain('min-h-11');
    expect(bookmark.className).toContain('min-w-11');
    expect(bookmark.getAttribute('aria-label')).toContain('完整标题');
  });
});

describe('TheoryChapterChip 布局样式回归', () => {
  const css = readFileSync('src/styles/components-settings.css', 'utf8');

  it('章节网格列宽约 240px 且窄屏单列兜底', () => {
    const gridRule = cssRule(css, '.lesson-chip-grid');
    expect(gridRule).toMatch(
      /grid-template-columns:\s*repeat\(auto-fill,\s*minmax\(240px,\s*1fr\)\)/,
    );
    expect(css).toMatch(
      /@media\s*\(max-width:\s*480px\)\s*\{[\s\S]*?\.lesson-chip-grid\s*\{\s*grid-template-columns:\s*1fr;\s*\}/,
    );
  });

  it('lesson-chip 最小高度 44px 且不固定高度或 nowrap', () => {
    const chipRule = cssRule(css, '.lesson-chip');
    expect(chipRule).toMatch(/min-height:\s*44px/);
    expect(chipRule).not.toMatch(/(?<!min-)height:\s*\d/);
    expect(chipRule).not.toMatch(/max-height/);
    expect(chipRule).not.toMatch(/white-space:\s*nowrap/);
  });

  it('level-you-here 在节点宽度内折行居中，不 nowrap 溢出', () => {
    const labelRule = cssRule(css, '.level-you-here');
    expect(labelRule).toMatch(/max-width:\s*36px/);
    expect(labelRule).toMatch(/width:\s*100%/);
    expect(labelRule).toMatch(/white-space:\s*normal/);
    expect(labelRule).toMatch(/text-align:\s*center/);
    expect(labelRule).toMatch(/line-height:\s*1\.25/);
    expect(labelRule).toMatch(/letter-spacing:\s*0\.08em/);
    expect(labelRule).not.toMatch(/white-space:\s*nowrap/);
  });
});
