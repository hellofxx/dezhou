/**
 * 理论锁定页（B2-1）：
 * - 前置核心章仅当所在 Level 可访问时渲染为携带来源 state 的链接；
 * - 前置 Level 自身未解锁时降级为非链接说明，不产生死循环；
 * - 返回入口按来源 state / 显式 back 解析，不再硬编码 /theory；
 * - 免修 Level（creditLevels）与存量宽限（legacyUnlockedLevels）纳入前解锁判定。
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import i18n from '@/i18n/config';
import { academyMapFrom, theoryMapFrom } from '@/shared/utils/courseBack';
import { getCoreChaptersOfLevel, getLevelSummariesByVariant } from '../utils/theoryMeta';
import TheoryLockedView from './TheoryLockedView';

function Probe() {
  const location = useLocation();
  return (
    <div data-testid="probe">{`${location.pathname}|${JSON.stringify(location.state ?? null)}`}</div>
  );
}

const standardLevels = getLevelSummariesByVariant('standard');
const levelT1 = standardLevels.find((item) => item.id === 't1')!;
const levelT2 = standardLevels.find((item) => item.id === 't2')!;
const levelT3 = standardLevels.find((item) => item.id === 't3')!;
const t1Core = getCoreChaptersOfLevel(levelT1);
const t2Core = getCoreChaptersOfLevel(levelT2);
const t1CoreIds = t1Core.map((item) => item.id);
const t3Core = getCoreChaptersOfLevel(levelT3);
const chapterT2 = { id: 't2-ev', title: t2Core[0]?.title ?? 'EV' };
const chapterT3 = { id: 't3-position-value', title: t3Core[0]?.title ?? '位置价值' };

function titleOf(chapter: { id: string; title: string } | undefined): string {
  if (!chapter) throw new Error('missing chapter fixture');
  return i18n.t(`theory.chapterTitle.${chapter.id}`, { defaultValue: chapter.title });
}

interface RenderProps {
  chapter?: { id: string; title: string };
  level?: typeof levelT2;
  completedChapters?: readonly string[];
  creditLevels?: readonly string[];
  legacyUnlockedLevels?: readonly string[];
  back?: { to: string; labelKey: string };
  state?: unknown;
  pathname?: string;
}

function renderLocked({
  chapter = chapterT3,
  level = levelT3,
  completedChapters = [],
  creditLevels,
  legacyUnlockedLevels,
  back,
  state,
  pathname = `/theory/chapter/${chapter.id}`,
}: RenderProps = {}) {
  const entry = state === undefined ? pathname : { pathname, state };
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <TheoryLockedView
        chapter={chapter}
        level={level}
        variant="standard"
        completedChapters={completedChapters}
        creditLevels={creditLevels}
        legacyUnlockedLevels={legacyUnlockedLevels}
        back={back}
      />
      <Routes>
        <Route path="/theory/chapter/:chapterId" element={<Probe />} />
        <Route path="/lesson" element={<Probe />} />
        <Route path="/theory" element={<Probe />} />
        <Route path="/academy" element={<Probe />} />
      </Routes>
    </MemoryRouter>,
  );
}

function probeText(): string {
  return screen.getByTestId('probe').textContent ?? '';
}

beforeEach(() => {
  void i18n.changeLanguage('zh');
});

afterEach(() => {
  cleanup();
});

describe('TheoryLockedView：前置核心章可访问性', () => {
  it('前置 Level 自身未解锁：缺失章只渲染非链接说明，无锁定章链接', () => {
    const { container } = renderLocked();
    expect(screen.getByRole('heading', { level: 2, name: /尚未解锁/ })).toBeTruthy();
    const notes = screen.getAllByRole('note');
    expect(notes).toHaveLength(t2Core.length);
    for (const note of notes) {
      expect(note.getAttribute('aria-disabled')).toBe('true');
      expect(note.textContent).toContain(i18n.t('theory.supplemental.lockedHint'));
    }
    expect(container.querySelectorAll('a[href^="/theory/chapter/t2-"]')).toHaveLength(0);
    expect(screen.getByText(new RegExp(titleOf(t2Core[0])))).toBeTruthy();
  });

  it('前置 Level 可访问（T1 核心章已完成）：列出可点链接且直达对应缺失章', () => {
    const { container } = renderLocked({
      chapter: chapterT2,
      level: levelT2,
      completedChapters: ['t1-combinatorics'],
    });
    const missing = t1Core.filter((item) => item.id !== 't1-combinatorics');
    const links = container.querySelectorAll('a[href^="/theory/chapter/t1-"]');
    expect(links).toHaveLength(missing.length);
    expect(screen.queryAllByRole('note')).toHaveLength(0);
    expect(screen.getByRole('link', { name: titleOf(missing[0]) })).toBeTruthy();

    fireEvent.click(screen.getByRole('link', { name: titleOf(missing[0]) }));
    expect(probeText().split('|')[0]).toBe(`/theory/chapter/${missing[0]!.id}`);
  });

  it('深链无来源时：章链接补理论地图 state，仍可回到理论地图', () => {
    renderLocked({
      chapter: chapterT2,
      level: levelT2,
      completedChapters: [],
    });
    fireEvent.click(screen.getByRole('link', { name: titleOf(t1Core[0]) }));
    expect(probeText().split('|')[0]).toBe(`/theory/chapter/${t1Core[0]!.id}`);
    expect(probeText()).toContain('theory-map');
  });

  it('携带来源 state 时：章链接原样透传（academy-map）', () => {
    renderLocked({
      chapter: chapterT2,
      level: levelT2,
      completedChapters: [],
      state: academyMapFrom(),
    });
    fireEvent.click(screen.getByRole('link', { name: titleOf(t1Core[0]) }));
    expect(probeText().split('|')[0]).toBe(`/theory/chapter/${t1Core[0]!.id}`);
    expect(probeText()).toContain('academy-map');
  });

  it('前置 Level 被免修时：缺失核心章同样可点', () => {
    renderLocked({
      chapter: chapterT2,
      level: levelT2,
      completedChapters: [],
      creditLevels: ['t1'],
    });
    expect(screen.getByRole('link', { name: titleOf(t1Core[0]) })).toBeTruthy();
    expect(screen.queryAllByRole('note')).toHaveLength(0);
  });

  it('存量宽限 Level（legacyUnlockedLevels）同样放开缺失章链接', () => {
    renderLocked({
      chapter: chapterT2,
      level: levelT2,
      completedChapters: [],
      legacyUnlockedLevels: ['t1'],
    });
    expect(screen.getAllByRole('link', { name: new RegExp('.+') }).length).toBeGreaterThanOrEqual(
      t1Core.length,
    );
    expect(screen.queryAllByRole('note')).toHaveLength(0);
  });

  it('T1 全部核心章完成时 T3 虽锁定，但缺失的 T2 章仍可点', () => {
    renderLocked({ completedChapters: t1CoreIds });
    expect(screen.queryAllByRole('note')).toHaveLength(0);
    const links = screen.getAllByRole('link', { name: new RegExp('.+') });
    expect(links.some((link) => link.getAttribute('href') === '/theory/chapter/t2-ev')).toBe(true);
  });
});

describe('TheoryLockedView：来源感知返回', () => {
  it('深链无 state 兜底课程目录 /lesson（返回课程目录）', () => {
    renderLocked();
    const back = screen.getByRole('link', { name: i18n.t('nav.backToCourseHub') });
    expect(back.getAttribute('href')).toBe('/lesson');
    fireEvent.click(back);
    expect(probeText().split('|')[0]).toBe('/lesson');
    expect(probeText()).toContain('"courseFrom":{"source":"hub"}');
  });

  it('academy-map 来源返回 /academy', () => {
    renderLocked({ state: academyMapFrom() });
    const back = screen.getByRole('link', { name: i18n.t('nav.backToAcademyMap') });
    expect(back.getAttribute('href')).toBe('/academy');
    fireEvent.click(back);
    expect(probeText().split('|')[0]).toBe('/academy');
    expect(probeText()).toContain('"courseFrom":{"source":"academy-map"}');
  });

  it('theory-map 来源返回 /theory', () => {
    renderLocked({ state: theoryMapFrom() });
    const back = screen.getByRole('link', { name: i18n.t('nav.backToTheoryMap') });
    expect(back.getAttribute('href')).toBe('/theory');
    fireEvent.click(back);
    expect(probeText().split('|')[0]).toBe('/theory');
    expect(probeText()).toContain('"courseFrom":{"source":"theory-map"}');
  });

  it('显式 back 优先于 location.state', () => {
    renderLocked({
      state: academyMapFrom(),
      back: { to: '/theory', labelKey: 'nav.backToTheoryMap' },
    });
    const back = screen.getByRole('link', { name: i18n.t('nav.backToTheoryMap') });
    expect(back.getAttribute('href')).toBe('/theory');
    fireEvent.click(back);
    expect(probeText().split('|')[0]).toBe('/theory');
    // 显式 back 优先于 location.state：返回落点 state 也按显式目标重建（不沿用 academy-map）
    expect(probeText()).toContain('"courseFrom":{"source":"theory-map"}');
  });
});
