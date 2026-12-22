/**
 * 理论章完成页桥接：完成课过滤、空态精确性与单跳返回 state 的回归锁。
 * 独立于全变体渲染遍历，用显式可访问性投影覆盖完成/未完成/未知路径。
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { MotionGlobalConfig } from 'framer-motion';
import i18n from '@/i18n/config';
import { preloadI18n } from '@/i18n/preload';
import { getChapterRelations } from '@/shared/utils/courseRelationGraph';
import type { PracticeRecommendation } from '../types';
import { useAcademyLessonAccess } from '../hooks/useAcademyLessonAccess';
import { PracticeBridgeCard } from './PracticeBridgeCard';

vi.mock('../hooks/useAcademyLessonAccess', () => ({ useAcademyLessonAccess: vi.fn() }));

MotionGlobalConfig.skipAnimations = true;

const accessMock = vi.mocked(useAcademyLessonAccess);
const CHAPTER_ID = 't1-combinatorics';
const relationItems = getChapterRelations('standard', CHAPTER_ID).items;
let container: HTMLDivElement | undefined;
let root: Root | undefined;

function setAccess(completed: string[] = [], accessible?: string[]) {
  const all = relationItems.map((item) => item.lessonId);
  accessMock.mockReturnValue({
    known: true,
    accessibleLessonIds: new Set(accessible ?? all),
    completedLessonIds: new Set(completed),
  });
}

function mountBridge(rec: PracticeRecommendation, chapterId?: string) {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root!.render(
      <MemoryRouter initialEntries={['/theory']}>
        <LocationProbe />
        <PracticeBridgeCard
          recommendations={rec}
          chapterId={chapterId}
          subtitleKey="theory.bridge.chapterSubtitle"
        />
      </MemoryRouter>,
    );
  });
}

function LocationProbe() {
  const location = useLocation();
  return (
    <div>
      <div data-testid="path">{`${location.pathname}${location.search}`}</div>
      <div data-testid="state">{JSON.stringify(location.state)}</div>
    </div>
  );
}

function lessonButtons(): HTMLButtonElement[] {
  const prefix = i18n.t('theory.bridge.gotoLesson', { title: '' }).split(/[：:]/)[0] ?? '';
  return Array.from(container!.querySelectorAll('button')).filter((b) =>
    (b.getAttribute('aria-label') ?? '').startsWith(prefix),
  ) as HTMLButtonElement[];
}

function stateText(): string {
  return container!.querySelector('[data-testid="state"]')?.textContent ?? '';
}

afterEach(() => {
  if (root) act(() => root!.unmount());
  container?.remove();
  root = undefined;
  container = undefined;
});

describe('PracticeBridgeCard 完成过滤与空态', () => {
  it('已完成课不再出现在章节桥接条目中，剩余未完成课仍可去实践', async () => {
    await preloadI18n(['theory', 'academy'], 'zh');
    expect(relationItems.length).toBeGreaterThan(1);
    setAccess([relationItems[0]!.lessonId]);
    mountBridge({ lessons: [] }, CHAPTER_ID);
    expect(lessonButtons()).toHaveLength(relationItems.length - 1);
    expect(container!.textContent).not.toContain(i18n.t('theory.bridge.allPracticeCompleted'));
  });

  it('有关联但全部完成时提示已全部完成，而不是无关联', async () => {
    await preloadI18n(['theory', 'academy'], 'zh');
    setAccess(relationItems.map((item) => item.lessonId));
    mountBridge({ lessons: [] }, CHAPTER_ID);
    expect(lessonButtons()).toHaveLength(0);
    expect(container!.textContent).toContain(i18n.t('theory.bridge.allPracticeCompleted'));
    expect(container!.textContent).not.toContain(i18n.t('theory.bridge.noPracticeRelations'));
  });

  it('原本没有关系时不误报已全部完成', async () => {
    await preloadI18n(['theory', 'academy'], 'zh');
    setAccess([]);
    mountBridge({ lessons: [] }, 'chapter-without-relations');
    expect(lessonButtons()).toHaveLength(0);
    expect(container!.textContent).toContain(i18n.t('theory.bridge.noPracticeRelations'));
    expect(container!.textContent).not.toContain(i18n.t('theory.bridge.allPracticeCompleted'));
  });

  it('Level 粒度同样过滤已完成推荐', async () => {
    await preloadI18n(['theory', 'academy'], 'zh');
    const lessons = relationItems.map((item) => ({ id: item.lessonId, title: item.lessonId }));
    const allIds = lessons.map((item) => item.id);
    accessMock.mockReturnValue({
      known: true,
      accessibleLessonIds: new Set(allIds),
      completedLessonIds: new Set([allIds[0]!]),
    });
    mountBridge({ lessons });
    expect(lessonButtons()).toHaveLength(lessons.length - 1);
    expect(container!.textContent).not.toContain(i18n.t('theory.bridge.allPracticeCompleted'));
  });
});

describe('PracticeBridgeCard 返回 state', () => {
  it('章节粒度点实战带 returnTo 原理论章；轨道 CTA 不携带 returnTo', async () => {
    await preloadI18n(['theory', 'academy'], 'zh');
    setAccess([]);
    mountBridge({ lessons: [], trackId: 'track-test' }, CHAPTER_ID);
    const target = relationItems[0]!.lessonId;
    act(() => lessonButtons()[0]!.dispatchEvent(new MouseEvent('click', { bubbles: true })));
    expect(container!.querySelector('[data-testid="path"]')!.textContent).toBe(`/lesson/${target}`);
    expect(JSON.parse(stateText())).toEqual({
      courseFrom: { source: 'hub', returnTo: `/theory/chapter/${CHAPTER_ID}` },
    });

    const cta = Array.from(container!.querySelectorAll('button')).find(
      (button) => button.getAttribute('aria-label') === i18n.t('theory.bridge.enterTrack'),
    )!;
    act(() => cta.dispatchEvent(new MouseEvent('click', { bubbles: true })));
    expect(container!.querySelector('[data-testid="path"]')!.textContent).toBe(
      '/academy/tracks?track=track-test',
    );
    expect(JSON.parse(stateText())).toEqual({ courseFrom: { source: 'hub' } });
  });

  it('Level 粒度无章节信息时只带 hub 主线来源，不伪造原理论章', async () => {
    await preloadI18n(['theory', 'academy'], 'zh');
    const lessons = [{ id: relationItems[0]!.lessonId, title: '占位课时' }];
    accessMock.mockReturnValue({
      known: true,
      accessibleLessonIds: new Set([lessons[0]!.id]),
      completedLessonIds: new Set(),
    });
    mountBridge({ lessons });
    act(() => lessonButtons()[0]!.dispatchEvent(new MouseEvent('click', { bubbles: true })));
    expect(JSON.parse(stateText())).toEqual({ courseFrom: { source: 'hub' } });
  });
});
