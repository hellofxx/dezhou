/** 地图泳道关系出口与课时芯片的可访问性、文案和回位 state 回归锁。 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { fireEvent } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import i18n from '@/i18n/config';
import { preloadI18n } from '@/i18n/preload';
import type { PokerVariant } from '@/shared/types/elo';
import StageLane from './StageLane';

const relationMock = vi.hoisted(() => ({
  getLessonRelations: vi.fn<typeof import('@/shared/utils/courseRelationGraph').getLessonRelations>(),
}));
vi.mock('@/shared/utils/courseRelationGraph', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/shared/utils/courseRelationGraph')>();
  return { ...actual, getLessonRelations: relationMock.getLessonRelations };
});

const HAN = /[㐀-鿿]/;
let container: HTMLDivElement | undefined;
let root: Root | undefined;

function LaneLocationProbe() {
  const location = useLocation();
  return <div data-testid="lane-location">{`${location.pathname}|${JSON.stringify(location.state)}`}</div>;
}

interface LaneOptions {
  mode: 'theory' | 'practice';
  ids: string[];
  doneIds?: ReadonlySet<string>;
  variant?: PokerVariant;
  chapterLabels?: Record<string, string>;
  lessonLabels?: Record<string, string>;
  accessibleChapterIds?: ReadonlySet<string>;
  accessibleLessonIds?: ReadonlySet<string>;
  lockedIds?: ReadonlySet<string>;
  nextLessonId?: string;
}

function mountLane(options: LaneOptions) {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root!.render(
      <MemoryRouter initialEntries={['/lesson?view=map']}>
        <LaneLocationProbe />
        <StageLane
          mode={options.mode}
          variant={options.variant ?? 'standard'}
          title={options.mode === 'theory' ? 'Concepts' : 'Practice'}
          step="01"
          icon={<span aria-hidden="true" />}
          ids={options.ids}
          doneIds={options.doneIds ?? new Set()}
          chapterLabels={options.chapterLabels ?? {}}
          lessonLabels={options.lessonLabels ?? {}}
          emptyText="暂无可学内容"
          unavailable={false}
          known
          stageIndex={2}
          lockedIds={options.lockedIds}
          accessibleChapterIds={options.accessibleChapterIds}
          accessibleLessonIds={options.accessibleLessonIds}
          nextLessonId={options.nextLessonId}
        />
      </MemoryRouter>,
    );
  });
}

afterEach(() => {
  if (root) act(() => root!.unmount());
  container?.remove();
  root = undefined;
  container = undefined;
  void i18n.changeLanguage('zh');
});

beforeEach(async () => {
  const actual = await vi.importActual<typeof import('@/shared/utils/courseRelationGraph')>('@/shared/utils/courseRelationGraph');
  relationMock.getLessonRelations.mockReset();
  relationMock.getLessonRelations.mockImplementation(actual.getLessonRelations);
});

describe('StageLane 关系出口遵守可访问性', () => {
  it('理论章出口只有可访问课时是链接，其余锁定说明仍显示标题和类型', async () => {
    await preloadI18n(['academy', 'theory'], 'zh');
    mountLane({
      mode: 'theory',
      ids: ['t1-combinatorics'],
      accessibleLessonIds: new Set(['l1-hand-selection']),
    });
    const lane = container!.querySelector('[data-hub-lane]')!;
    expect([...lane.querySelectorAll('a[href^="/lesson/"]')].map((a) => a.getAttribute('href'))).toEqual([
      '/lesson/l1-hand-selection',
    ]);
    const notes = [...lane.querySelectorAll('[role="note"][aria-disabled="true"]')];
    expect(notes.length).toBe(2);
    expect(notes.every((note) => note.getAttribute('title') === i18n.t('academy.relation.unlockHint'))).toBe(true);
    expect(notes.every((note) => {
      const describedBy = note.getAttribute('aria-describedby');
      return Boolean(describedBy) && (container!.querySelector(`#${describedBy}`)?.textContent ?? '').includes(i18n.t('academy.relation.unlockHint'));
    })).toBe(true);
    expect(lane.textContent).toContain('德州扑克规则与牌型');
    expect(lane.textContent).not.toContain('读完后可练');
  });

  it('实战课的概念出口按章可访问性锁定，不渲染不可访问链接', async () => {
    await preloadI18n(['academy', 'theory'], 'zh');
    mountLane({
      mode: 'practice',
      ids: ['l1-basics'],
      lessonLabels: { 'l1-basics': '规则与牌型' },
      accessibleChapterIds: new Set(),
    });
    const lane = container!.querySelector('[data-hub-lane]')!;
    expect(lane.querySelectorAll('a[href^="/theory/chapter/"]').length).toBe(0);
    const note = lane.querySelector('[aria-disabled="true"][role="note"]');
    expect(note?.getAttribute('title')).toBe(i18n.t('academy.relation.unlockHint'));
    expect(lane.textContent).toContain('组合计数与起手牌概率');
  });

  it('关系存在但只有补充关系时展示关系，不误报未关联', async () => {
    await preloadI18n(['academy', 'theory'], 'zh');
    relationMock.getLessonRelations.mockReturnValue({
      status: 'ok',
      variant: 'standard',
      items: [{
        variant: 'standard', chapterId: 't1-combinatorics', lessonId: 'l1-basics',
        type: 'extension', tier: 'supplementary', rationaleKey: 'relation.rationale.extension',
        source: 'both', isPrimary: false, typeKey: 'relation.types.extension',
      }],
    });
    mountLane({
      mode: 'practice',
      ids: ['l1-basics'],
      lessonLabels: { 'l1-basics': '规则与牌型' },
      accessibleChapterIds: new Set(['t1-combinatorics']),
    });
    const lane = container!.querySelector('[data-hub-lane]')!;
    expect(lane.querySelector('a[href="/theory/chapter/t1-combinatorics"]')).toBeTruthy();
    expect(lane.textContent).not.toContain(i18n.t('academy.relation.unlinked'));
  });

  it('可访问的关系出口保留阶段 hubFrom state', async () => {
    await preloadI18n(['academy', 'theory'], 'zh');
    mountLane({
      mode: 'practice',
      ids: ['l1-basics'],
      lessonLabels: { 'l1-basics': '规则与牌型' },
      accessibleChapterIds: new Set(['t1-combinatorics']),
    });
    const lane = container!.querySelector('[data-hub-lane]')!;
    const link = lane.querySelector('a[href="/theory/chapter/t1-combinatorics"]')!;
    fireEvent.click(link);
    expect(container!.querySelector('[data-testid="lane-location"]')!.textContent).toBe(
      '/theory/chapter/t1-combinatorics|{"courseFrom":{"source":"hub","stageIndex":2}}',
    );
  });

  it('实战泳道不可访问课时的锁定 chip 使用课时锁文案而不是理论章文案', async () => {
    await preloadI18n(['academy', 'theory'], 'zh');
    mountLane({
      mode: 'practice',
      ids: ['l1-basics'],
      lessonLabels: { 'l1-basics': '规则与牌型' },
      lockedIds: new Set(['l1-basics']),
    });
    const lane = container!.querySelector('[data-hub-lane]')!;
    expect(lane.querySelector('a[href="/lesson/l1-basics"]')).toBeNull();
    expect(lane.textContent).toContain(i18n.t('academy.courseHub.lanes.lockedPractice'));
    expect(lane.textContent).not.toContain(i18n.t('academy.courseHub.lanes.lockedConcept'));
  });

  it('en 下缺省的章/课标题走 i18n 回退，不泄漏中文与 key', async () => {
    await preloadI18n(['academy', 'theory'], 'en');
    await i18n.changeLanguage('en');
    mountLane({
      mode: 'theory',
      ids: ['t1-combinatorics'],
      accessibleLessonIds: new Set(['l1-basics']),
    });
    const lane = container!.querySelector('[data-hub-lane]')!;
    const text = lane.textContent ?? '';
    expect(HAN.test(text), text).toBe(false);
    expect(text).not.toContain('academy.lessonTitle.');
    expect(text).not.toContain('theory.chapterTitle.');
    expect(text).toContain(i18n.t('academy.lessonTitle.l1-basics'));
  });

  it('en 下实战课的概念出口缺省标题也走 i18n 回退', async () => {
    await preloadI18n(['academy', 'theory'], 'en');
    await i18n.changeLanguage('en');
    mountLane({
      mode: 'practice',
      ids: ['l1-basics'],
      lessonLabels: { 'l1-basics': 'Rules' },
      accessibleChapterIds: new Set(['t1-combinatorics']),
    });
    const text = container!.querySelector('[data-hub-lane]')!.textContent ?? '';
    expect(HAN.test(text), text).toBe(false);
    expect(text).toContain(i18n.t('theory.chapterTitle.t1-combinatorics'));
  });

  it('可访问未读章 chip 不误标锁定：渲染链接、状态 unread 且 isCurrentStep 时 aria-current=step', async () => {
    await preloadI18n(['academy', 'theory'], 'zh');
    mountLane({
      mode: 'theory',
      ids: ['t1-combinatorics'],
      accessibleLessonIds: new Set(['l1-basics']),
      nextLessonId: 't1-combinatorics',
    });
    const lane = container!.querySelector('[data-hub-lane]')!;
    const chip = lane.querySelector<HTMLElement>('[data-node-status]');
    expect(chip).not.toBeNull();
    expect(chip!.getAttribute('data-node-status')).toBe('unread');
    expect(lane.querySelector('[data-node-status="locked"]')).toBeNull();
    const link = chip!.querySelector<HTMLAnchorElement>('a[href="/theory/chapter/t1-combinatorics"]');
    expect(link, '可访问未读章必须是链接而不是 role=note 锁定文本').not.toBeNull();
    expect(link!.getAttribute('aria-current')).toBe('step');
    // 章节入口自身不携带假锁定说明（role=note 仅可能来自关系出口）
    expect(link!.closest('[role="note"][aria-disabled="true"]')).toBeNull();
  });
});

describe('StageLane 泳道降噪与顺序稳定', () => {
  it('保持目录顺序，不把未完成项重排到前面', async () => {
    await preloadI18n(['academy', 'theory'], 'zh');
    mountLane({
      mode: 'practice',
      ids: ['l1-basics', 'unknown-lesson', 'l1-hand-selection'],
      lessonLabels: { 'l1-basics': '规则与牌型', 'unknown-lesson': '未登记课', 'l1-hand-selection': '起手牌选择' },
      doneIds: new Set(['l1-basics']),
    });
    const lane = container!.querySelector('[data-hub-lane]')!;
    expect([...lane.querySelectorAll('a[href^="/lesson/"]')].map((link) => link.getAttribute('href'))).toEqual([
      '/lesson/l1-basics',
      '/lesson/unknown-lesson',
    ]);
    fireEvent.click(lane.querySelector('button[aria-expanded="false"]')!);
    expect([...lane.querySelectorAll('a[href^="/lesson/"]')].map((link) => link.getAttribute('href'))).toEqual([
      '/lesson/l1-basics',
      '/lesson/unknown-lesson',
      '/lesson/l1-hand-selection',
    ]);
  });

  it('chip 视觉样式落在链接本身，外层仅定位容器，未读不降透明度', async () => {
    await preloadI18n(['academy', 'theory'], 'zh');
    mountLane({
      mode: 'theory',
      ids: ['t1-combinatorics'],
      accessibleLessonIds: new Set(['l1-basics']),
      nextLessonId: 't1-combinatorics',
    });
    const lane = container!.querySelector('[data-hub-lane]')!;
    const wrapper = lane.querySelector<HTMLElement>('[data-node-status="unread"]')!;
    expect(wrapper.tagName).toBe('DIV');
    expect(wrapper.className).not.toMatch(/\b(border|rounded-md)\b/);
    expect(lane.innerHTML).not.toContain('opacity-60');
    const link = wrapper.querySelector<HTMLAnchorElement>('a[href="/theory/chapter/t1-combinatorics"]')!;
    expect(link.className).toContain('border');
    expect(link.className).toContain('min-h-11');
    expect(link.className).not.toContain('opacity');
    expect(link.innerHTML).not.toContain('truncate');
    expect(link.className + link.innerHTML).toContain('line-clamp-2');
  });

  it('锁定 chip 非链接，使用 saturate-50 并以 aria-describedby 关联可读锁定原因', async () => {
    await preloadI18n(['academy', 'theory'], 'zh');
    mountLane({
      mode: 'practice',
      ids: ['l1-basics'],
      lessonLabels: { 'l1-basics': '规则与牌型' },
      lockedIds: new Set(['l1-basics']),
    });
    const lane = container!.querySelector('[data-hub-lane]')!;
    expect(lane.querySelector('a[href="/lesson/l1-basics"]')).toBeNull();
    const locked = lane.querySelector<HTMLElement>('[data-node-status="locked"]')!;
    expect(locked.tagName).toBe('SPAN');
    expect(locked.getAttribute('role')).toBe('note');
    expect(locked.getAttribute('aria-disabled')).toBe('true');
    expect(locked.className).toContain('saturate-50');
    expect(locked.className).not.toContain('opacity-60');
    const describedBy = locked.getAttribute('aria-describedby');
    expect(describedBy).toBeTruthy();
    expect(container!.querySelector(`#${describedBy}`)?.textContent).toContain(
      i18n.t('academy.courseHub.lanes.lockedPractice'),
    );
  });

  it('关系出口默认折叠为统一 disclosure，不平铺 rationale 与双层内衬', async () => {
    await preloadI18n(['academy', 'theory'], 'zh');
    mountLane({
      mode: 'practice',
      ids: ['l1-basics'],
      lessonLabels: { 'l1-basics': '规则与牌型' },
      accessibleChapterIds: new Set(['t1-combinatorics']),
    });
    const lane = container!.querySelector('[data-hub-lane]')!;
    const details = lane.querySelector<HTMLDetailsElement>('details[data-stage-relations]')!;
    expect(lane.querySelectorAll('details[data-stage-relations]').length).toBe(1);
    expect(details.open).toBe(false);
    const summary = details.querySelector('summary')!;
    const relationLinks = details.querySelectorAll('a[href^="/theory/chapter/"]');
    expect(summary.textContent).toContain(
      i18n.t('academy.relation.relationCount', { count: relationLinks.length }),
    );
    expect(lane.textContent).not.toContain(i18n.t('academy.relation.rationale.application'));
    expect(lane.innerHTML).not.toContain('bg-[var(--felt)]/50');
  });

  it('复习或先读任务下主线下一课仍标 aria-current=step', async () => {
    await preloadI18n(['academy', 'theory'], 'zh');
    mountLane({
      mode: 'practice',
      ids: ['l1-basics', 'l1-hand-selection'],
      lessonLabels: { 'l1-basics': '规则与牌型', 'l1-hand-selection': '起手牌选择' },
      nextLessonId: 'l1-hand-selection',
    });
    const lane = container!.querySelector('[data-hub-lane]')!;
    const active = lane.querySelector<HTMLAnchorElement>('a[aria-current="step"]');
    expect(active?.getAttribute('href')).toBe('/lesson/l1-hand-selection');
  });
});
