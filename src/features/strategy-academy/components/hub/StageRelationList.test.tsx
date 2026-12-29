/** 地图泳道关系出口：默认折叠、可访问性锁定与降级说明回归锁。 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import i18n from '@/i18n/config';
import { preloadI18n } from '@/i18n/preload';
import type { PokerVariant } from '@/shared/types/elo';
import StageRelationList from './StageRelationList';

function LocationProbe() {
  const location = useLocation();
  return <output data-testid="relation-location">{`${location.pathname}|${JSON.stringify(location.state)}`}</output>;
}

interface ListOptions {
  mode: 'theory' | 'practice';
  id: string;
  variant?: PokerVariant;
  stageIndex?: number;
  chapterLabels?: Record<string, string>;
  lessonLabels?: Record<string, string>;
  accessibleChapterIds?: ReadonlySet<string>;
  accessibleLessonIds?: ReadonlySet<string>;
}

function renderList(options: ListOptions) {
  return render(
    <MemoryRouter initialEntries={['/lesson?view=map']}>
      <LocationProbe />
      <StageRelationList
        mode={options.mode}
        variant={options.variant ?? 'standard'}
        id={options.id}
        stageIndex={options.stageIndex ?? 2}
        chapterLabels={options.chapterLabels ?? {}}
        lessonLabels={options.lessonLabels ?? {}}
        accessibleChapterIds={options.accessibleChapterIds}
        accessibleLessonIds={options.accessibleLessonIds}
      />
    </MemoryRouter>,
  );
}

beforeEach(async () => {
  await preloadI18n(['academy', 'theory'], 'zh');
});

afterEach(() => {
  cleanup();
  void i18n.changeLanguage('zh');
});

describe('StageRelationList 默认折叠与降噪', () => {
  it('练习课关系默认折叠为统一 disclosure，链接带阶段来源且不渲染 rationale', () => {
    const { container, getByTestId } = renderList({
      mode: 'practice',
      id: 'l1-basics',
      chapterLabels: { 't1-combinatorics': '组合数学基础' },
      accessibleChapterIds: new Set(['t1-combinatorics']),
    });
    const details = container.querySelector<HTMLDetailsElement>('details[data-stage-relations]')!;
    expect(details).toBeTruthy();
    expect(details.open).toBe(false);
    const items = details.querySelectorAll('li');
    expect(items.length).toBeGreaterThan(0);
    const summary = details.querySelector('summary')!;
    expect(summary.textContent).toContain(
      i18n.t('academy.relation.relationCount', { count: items.length }),
    );
    const link = details.querySelector<HTMLAnchorElement>('a[href="/theory/chapter/t1-combinatorics"]')!;
    expect(link).toBeTruthy();
    expect(link.textContent).toContain('组合数学基础');
    fireEvent.click(link);
    expect(getByTestId('relation-location').textContent).toBe(
      '/theory/chapter/t1-combinatorics|{"courseFrom":{"source":"hub","stageIndex":2}}',
    );
    expect(container.textContent).not.toContain(i18n.t('academy.relation.rationale.application'));
    expect(container.innerHTML).not.toContain('bg-[var(--felt)]/50');
  });

  it('锁定关系项为非链接说明，并以 aria-describedby 关联解锁提示', () => {
    const { container } = renderList({
      mode: 'practice',
      id: 'l1-basics',
      accessibleChapterIds: new Set(),
    });
    const details = container.querySelector('details[data-stage-relations]')!;
    expect(details.querySelectorAll('a[href^="/theory/chapter/"]').length).toBe(0);
    const notes = [...details.querySelectorAll<HTMLElement>('[role="note"][aria-disabled="true"]')];
    expect(notes.length).toBeGreaterThan(0);
    for (const note of notes) {
      expect(note.getAttribute('title')).toBe(i18n.t('academy.relation.unlockHint'));
      const describedBy = note.getAttribute('aria-describedby');
      expect(describedBy).toBeTruthy();
      expect(container.querySelector(`#${describedBy}`)?.textContent).toContain(
        i18n.t('academy.relation.unlockHint'),
      );
    }
  });

  it('理论章出口列出可访问课时链接与锁定说明，缺省标题走 i18n 回退', () => {
    const { container } = renderList({
      mode: 'theory',
      id: 't1-combinatorics',
      accessibleLessonIds: new Set(['l1-basics']),
    });
    const details = container.querySelector('details[data-stage-relations]')!;
    expect(details).toBeTruthy();
    expect(details.querySelector('a[href="/lesson/l1-basics"]')).toBeTruthy();
    expect(details.textContent).toContain(i18n.t('academy.lessonTitle.l1-basics'));
    expect(details.querySelectorAll('[role="note"][aria-disabled="true"]').length).toBeGreaterThan(0);
    expect(container.textContent).not.toContain(i18n.t('academy.relation.rationale.extension'));
  });
});

describe('StageRelationList 降级', () => {
  it('练习课无关联时给出未关联说明且不渲染 disclosure', () => {
    const { container } = renderList({ mode: 'practice', id: 'unknown-lesson' });
    expect(container.textContent).toContain(i18n.t('academy.relation.unlinked'));
    expect(container.querySelector('details')).toBeNull();
  });

  it('理论章无出口时不渲染空壳', () => {
    const { container } = renderList({ mode: 'theory', id: 'unknown-chapter' });
    expect(container.querySelector('details')).toBeNull();
    expect(container.textContent).not.toContain(i18n.t('academy.relation.unlinked'));
  });

  it('未覆盖变体返回空，由泳道级降级统一提示', () => {
    const { container } = renderList({
      mode: 'practice',
      id: 'l1-basics',
      variant: 'not-covered' as PokerVariant,
    });
    expect(container.querySelector('details')).toBeNull();
    expect(container.textContent).not.toContain(i18n.t('academy.relation.unavailable'));
  });
});
