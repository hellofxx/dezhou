import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import i18n from '@/i18n/config';
import CourseGuidanceCard from './CourseGuidanceCard';
import { resolveCourseBack } from '@/shared/utils/courseBack';
import type { CourseGuidance } from '../../utils/courseGuidance';
import { findLessonSummaryById } from '../../utils/academyMeta';

afterEach(cleanup);

function guidance(patch: Partial<CourseGuidance>): CourseGuidance {
  return {
    kind: 'practice',
    id: 'hub-practice-l1-basics',
    route: '/lesson/l1-basics',
    reason: { kind: 'nextLesson' },
    completionKind: 'lesson',
    stageIndex: 1,
    targetId: 'l1-basics',
    ...patch,
  };
}

function renderCard(item: CourseGuidance, onOpenMap = vi.fn(), relationNotice?: 'unavailable' | 'unlinked') {
  const view = render(
    <MemoryRouter initialEntries={['/lesson']}>
      <CourseGuidanceCard guidance={item} onOpenMap={onOpenMap} relationNotice={relationNotice} />
    </MemoryRouter>,
  );
  return { ...view, onOpenMap };
}

function lessonTitle(lessonId: string): string {
  return i18n.t(`academy.lessonTitle.${lessonId}`, {
    defaultValue: findLessonSummaryById(lessonId)?.title ?? lessonId,
  });
}

function chapterTitle(chapterId: string): string {
  return i18n.t(`theory.chapterTitle.${chapterId}`, { defaultValue: chapterId });
}

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{JSON.stringify({ path: location.pathname, state: location.state })}</div>;
}

describe('CourseGuidanceCard 唯一学习任务', () => {
  it('h2 直接是含目标课名的标题，不再用普通 text-lg p 重复目标名；只渲染一个主 CTA', () => {
    const item = guidance({ reason: { kind: 'nextLesson' } });
    const { container } = renderCard(item);
    const expectedLesson = lessonTitle('l1-basics');
    expect(container.querySelector('[data-hub-guidance="practice"]')).toBeTruthy();
    const headings = [...container.querySelectorAll('h2')];
    expect(headings).toHaveLength(1);
    expect(headings[0]!.textContent).toContain('课时：');
    expect(headings[0]!.textContent).toContain(expectedLesson);
    expect(headings[0]!.textContent).not.toBe('下一步');
    expect(container.querySelectorAll('p.text-lg')).toHaveLength(0);
    expect(container.textContent).toContain(expectedLesson);
    expect(container.textContent).toContain('开始下一节实战课');
    expect(container.textContent).toContain('先读讲解理解原理');
    expect(container.textContent).toContain('怎样算完成这一小步');
    expect(container.textContent).toContain(`读完《${expectedLesson}》并完成课后小测。`);
    const mastery = container.querySelector('[data-hub-mastery-goal]')!;
    expect(mastery.textContent).toContain('掌握目标（按首次小测）');
    expect(mastery.textContent).toContain('≥80 分算已掌握，60 分及以上为通过，低于 60 分待复习。');
    const next = [...container.querySelectorAll('a[data-hub-action="next"]')];
    expect(next).toHaveLength(1);
    expect(next[0]!.getAttribute('href')).toBe('/lesson/l1-basics');
    expect(next[0]!.className).toContain('btn-brass');
    expect(container.querySelector('[data-hub-action="secondary"]')).toBeNull();
    expect(container.querySelectorAll('a')).toHaveLength(1);
    expect(container.querySelectorAll('button')).toHaveLength(1);
    const openMap = container.querySelector('button[data-hub-action="open-map"]')!;
    expect(openMap.className).toContain('btn-quiet');
    expect(openMap.className).toContain('min-h-11');
    expect([...container.querySelectorAll('a')].map((link) => link.getAttribute('href'))).toEqual(['/lesson/l1-basics']);
    expect(container.textContent).not.toContain('undefined');
  });

  it('任务卡根节点全宽响应式（不再限宽到阅读列）并保留内部最小宽度，完整地图为共享 Button（44px、图标与文字同行）', () => {
    const onOpenMap = vi.fn();
    const { container } = renderCard(guidance({}), onOpenMap);
    const section = container.querySelector('section[data-hub-guidance]')!;
    expect(section.className).toContain('w-full');
    expect(section.className).not.toContain('max-w-');
    const inner = Array.from(section.children).find((child) => child.tagName === 'DIV') as HTMLElement;
    expect(inner.className).toContain('min-w-0');
    expect(inner.className).toContain('pl-3');
    expect(inner.className).toContain('xl:grid-cols-[minmax(0,1fr)_220px]');

    const openMap = container.querySelector('[data-hub-action="open-map"]')!;
    expect(openMap.tagName).toBe('BUTTON');
    for (const cls of ['inline-flex', 'items-center', 'gap-2', 'min-h-11', 'btn-quiet']) {
      expect(openMap.className).toContain(cls);
    }
    // 图标是按钮的直接子节点，与文案位于同一个行内 flex 容器；不存在把图标单独成行的块级包装
    expect(openMap.children).toHaveLength(1);
    expect(openMap.querySelector(':scope > svg')).not.toBeNull();
    expect(openMap.textContent).toContain('查看完整课程地图');
    // 不再自带 bare 文字的局部皮肤：外观全部来自共享 Button 的 quiet 变体
    expect(openMap.className).not.toContain('hover:text-[var(--brass-bright)]');
    expect(openMap.className).not.toContain('text-[var(--ivory-dim)]');
    fireEvent.click(openMap);
    expect(onOpenMap).toHaveBeenCalledTimes(1);
  });

  it('主 CTA 携带来源任务卡（不带阶段序号，返回回任务视图而非展开地图），合并复习使用同一 reason 的两个数值', () => {
    const review = guidance({
      kind: 'review', id: 'hub-review-all', route: '/?review=all',
      reason: { kind: 'review', theoryCount: 7, genericCount: 2 }, completionKind: 'review', stageIndex: undefined, targetId: undefined,
    });
    const { container } = renderCard(review);
    expect(container.querySelector('h2')!.textContent).toContain('复习今日到期题');
    expect(container.textContent).toContain('今天有 7 道理论复习、2 道通用复习到期。');
    expect(container.textContent).toContain('先复习这些内容，巩固快要遗忘的知识，再继续新内容。');
    expect(container.querySelector('[data-hub-mastery-goal]')).toBeNull();
    expect(container.querySelector('[data-hub-action="next"]')!.getAttribute('href')).toBe('/?review=all');
    expect(container.querySelector('[data-hub-action="next"]')!.textContent).toContain('开始复习');
    expect(container.textContent).toMatch(/做完本轮.*到期复习/);
    cleanup();

    const stateView = render(
      <MemoryRouter initialEntries={['/lesson']}>
        <CourseGuidanceCard guidance={guidance({})} onOpenMap={() => {}} />
        <LocationProbe />
      </MemoryRouter>,
    );
    fireEvent.click(stateView.container.querySelector('[data-hub-action="next"]')!);
    expect(JSON.parse(stateView.getByTestId('location').textContent ?? '{}')).toEqual({
      path: '/lesson/l1-basics', state: { courseFrom: { source: 'hub' } },
    });
  });

  it('先读建议等带 stageIndex 的任务从默认任务卡进入后，返回解析仍回 /lesson 默认任务视图', () => {
    const item = guidance({
      kind: 'concept', id: 'hub-prepare-t1-combinatorics', route: '/theory/chapter/t1-combinatorics',
      reason: { kind: 'preparePractice', chapterId: 't1-combinatorics', lessonId: 'l1-basics' },
      completionKind: 'chapter', chapterId: 't1-combinatorics', targetId: 't1-combinatorics', stageIndex: 2,
    });
    render(
      <MemoryRouter initialEntries={['/lesson']}>
        <CourseGuidanceCard guidance={item} onOpenMap={() => {}} />
        <LocationProbe />
      </MemoryRouter>,
    );
    fireEvent.click(document.querySelector('[data-hub-action="next"]')!);
    const raw = document.querySelector('[data-testid="location"]')?.textContent ?? '{}';
    const parsed = JSON.parse(raw);
    expect(parsed.state).toEqual({ courseFrom: { source: 'hub' } });
    expect(resolveCourseBack(parsed.state)).toEqual({ to: '/lesson', labelKey: 'nav.backToCourseHub' });
  });

  it('先读建议 h2 含先读动作与章节名，完成标准含目标章名，不出现薄弱诊断', () => {
    const expectedLesson = lessonTitle('l1-basics');
    const expectedChapter = chapterTitle('t1-combinatorics');
    const item = guidance({
      kind: 'concept', id: 'hub-prepare-t1-combinatorics', route: '/theory/chapter/t1-combinatorics',
      reason: { kind: 'preparePractice', chapterId: 't1-combinatorics', lessonId: 'l1-basics' },
      completionKind: 'chapter', chapterId: 't1-combinatorics', targetId: 't1-combinatorics',
    });
    const { container } = renderCard(item);
    const heading = container.querySelector('h2')!.textContent ?? '';
    expect(heading).toContain('先读这一章');
    expect(heading).toContain(expectedChapter);
    expect(container.textContent).toContain(expectedLesson);
    expect(container.textContent).toContain(`读完《${expectedChapter}》并完成章末小测。`);
    expect(container.querySelector('[data-hub-mastery-goal]')!.textContent).toContain('掌握目标（按首次小测）');
    expect(container.textContent).not.toContain('薄弱');
    expect(container.querySelectorAll('p.text-lg')).toHaveLength(0);
    expect(container.querySelectorAll('[data-hub-action="next"]')).toHaveLength(1);
  });

  it('下一章、通用复习与基础入门各有对应目标标题与单个 CTA', () => {
    const expectedChapter = chapterTitle('t1-combinatorics');
    const cases: [CourseGuidance, string, string][] = [
      [guidance({ kind: 'basics', id: 'hub-basics', route: '/academy/basics', reason: { kind: 'basics' }, completionKind: 'basics', stageIndex: undefined, targetId: undefined }), '基础入门', '开始基础入门'],
      [guidance({ kind: 'review', id: 'hub-review-all', route: '/?review=all', reason: { kind: 'review', theoryCount: 0, genericCount: 3 }, completionKind: 'review', stageIndex: undefined, targetId: undefined }), '复习今日到期题', '开始复习'],
      [guidance({ kind: 'concept', id: 'hub-concept-next-t1-combinatorics', route: '/theory/chapter/t1-combinatorics', reason: { kind: 'nextConcept' }, completionKind: 'chapter', chapterId: 't1-combinatorics', targetId: 't1-combinatorics' }), expectedChapter, '学这一章'],
    ];
    for (const [item, heading, cta] of cases) {
      const view = renderCard(item);
      const title = view.container.querySelector('h2')!.textContent ?? '';
      expect(title).not.toBe('下一步');
      expect(title).toContain(heading);
      expect(view.container.querySelectorAll('p.text-lg')).toHaveLength(0);
      expect(view.container.querySelectorAll('[data-hub-action="next"]')).toHaveLength(1);
      expect(view.container.querySelector('[data-hub-action="next"]')!.textContent).toContain(cta);
      expect(Boolean(view.container.querySelector('[data-hub-mastery-goal]'))).toBe(item.completionKind === 'chapter');
      expect(view.container.textContent).not.toContain('undefined');
      cleanup();
    }
  });

  it('全部完成时如实说明，一枚主按钮（学习轨道）加一枚次级地图按钮', () => {
    const onOpenMap = vi.fn();
    const { container } = renderCard(guidance({
      kind: 'done', id: 'hub-done', route: '/academy/tracks', reason: { kind: 'allDone' },
      completionKind: 'none', stageIndex: undefined, targetId: undefined,
    }), onOpenMap);
    expect(container.querySelector('[data-hub-guidance="done"]')).toBeTruthy();
    expect(container.querySelector('h2')!.textContent).toContain('路线学习任务已完成');
    expect(container.querySelector('[data-hub-action="next"]')).toBeNull();
    expect(container.textContent).toContain('当前路线的学习任务已经完成');
    const terminal = container.querySelector('[data-hub-action="all-courses"]')!;
    expect(terminal.tagName).toBe('A');
    expect(terminal.getAttribute('href')).toBe('/academy/tracks');
    expect(terminal.textContent).toContain('查看学习轨道');
    expect(terminal.className).toContain('btn-brass');
    const openMap = container.querySelector('[data-hub-action="open-map"]')!;
    expect(openMap.tagName).toBe('BUTTON');
    expect(openMap.className).toContain('btn-metal');
    expect(openMap.className).toContain('min-h-11');
    expect(container.querySelectorAll('a')).toHaveLength(1);
    expect(container.querySelectorAll('button')).toHaveLength(1);
    fireEvent.click(openMap);
    expect(onOpenMap).toHaveBeenCalledTimes(1);
  });

  it('阶段数据不可推荐时说明原因并给主行动（实战地图）与次级地图按钮，不出现下一 CTA', () => {
    const { container } = renderCard(guidance({
      kind: 'blocked', id: 'hub-blocked', route: '/academy', reason: { kind: 'blocked' },
      completionKind: 'none', stageIndex: undefined, targetId: undefined,
    }));
    expect(container.querySelector('[data-hub-guidance="blocked"]')).toBeTruthy();
    expect(container.querySelector('h2')!.textContent).toContain('暂无可推荐任务');
    expect(container.querySelector('[data-hub-action="next"]')).toBeNull();
    expect(container.textContent).toContain('暂时没有可推荐的学习任务');
    const allCourses = container.querySelector('[data-hub-action="all-courses"]')!;
    expect(allCourses.getAttribute('href')).toBe('/academy');
    expect(allCourses.className).toContain('btn-brass');
    const openMap = container.querySelector('[data-hub-action="open-map"]')!;
    expect(openMap.className).toContain('btn-metal');
    expect(container.querySelectorAll('a')).toHaveLength(1);
    expect(container.querySelectorAll('button')).toHaveLength(1);
  });

  it('关系资料缺失时只在同一张卡上提示，不产生第二个学习动作', () => {
    const unlinked = renderCard(guidance({}), undefined, 'unlinked');
    expect(unlinked.container.querySelector('[data-hub-relation-notice]')!.textContent).toContain('还没有推荐的学习关联');
    expect(unlinked.container.querySelectorAll('[data-hub-action="next"]')).toHaveLength(1);
    cleanup();
    const unavailable = renderCard(guidance({}), undefined, 'unavailable');
    expect(unavailable.container.querySelector('[data-hub-relation-notice]')!.textContent).toContain('学习关联资料暂不可用');
    expect(unavailable.container.querySelectorAll('[data-hub-action="next"]')).toHaveLength(1);
  });

  it('「所处环节」侧栏只对基础入门 / 概念 / 实战展示并高亮当前项', () => {
    const cases: [Partial<CourseGuidance>, string][] = [
      [{ kind: 'basics', id: 'hub-basics', route: '/academy/basics', reason: { kind: 'basics' }, completionKind: 'basics', stageIndex: undefined, targetId: undefined }, i18n.t('academy.courseHub.guidance.heading.basics')],
      [{ kind: 'concept', id: 'hub-concept-next-t1-combinatorics', route: '/theory/chapter/t1-combinatorics', reason: { kind: 'nextConcept' }, completionKind: 'chapter', chapterId: 't1-combinatorics', targetId: 't1-combinatorics' }, i18n.t('academy.courseHub.lanes.theory')],
      [{ reason: { kind: 'nextLesson' } }, i18n.t('academy.courseHub.lanes.practice')],
    ];
    for (const [patch, expected] of cases) {
      const { container } = renderCard(guidance(patch));
      const aside = container.querySelector('aside[aria-label="所处环节"]')!;
      expect(aside).not.toBeNull();
      expect(aside.className).toContain('xl:flex');
      expect(aside.textContent).toContain('仅表示当前所在环节，不是学习进度条。');
      const items = [...aside.querySelectorAll('li')];
      expect(items.map((item) => item.textContent)).toEqual([
        i18n.t('academy.courseHub.guidance.heading.basics'),
        i18n.t('academy.courseHub.lanes.theory'),
        i18n.t('academy.courseHub.lanes.practice'),
      ]);
      expect(items.filter((item) => item.className.includes('border-[var(--brass)]/40')).map((item) => item.textContent)).toEqual([expected]);
      const inner = Array.from(container.querySelector('section')!.children).find((child) => child.tagName === 'DIV') as HTMLElement;
      expect(inner.className).toContain('xl:grid-cols-[minmax(0,1fr)_220px]');
      cleanup();
    }
  });

  it('到期复习与终态不展示「所处环节」侧栏，也不保留 220px 空列', () => {
    const cases: Partial<CourseGuidance>[] = [
      { kind: 'review', id: 'hub-review-all', route: '/?review=all', reason: { kind: 'review', theoryCount: 4, genericCount: 2 }, completionKind: 'review', stageIndex: undefined, targetId: undefined },
      { kind: 'done', id: 'hub-done', route: '/academy/tracks', reason: { kind: 'allDone' }, completionKind: 'none', stageIndex: undefined, targetId: undefined },
      { kind: 'blocked', id: 'hub-blocked', route: '/academy', reason: { kind: 'blocked' }, completionKind: 'none', stageIndex: undefined, targetId: undefined },
    ];
    for (const patch of cases) {
      const { container } = renderCard(guidance(patch));
      expect(container.querySelector('aside')).toBeNull();
      const inner = Array.from(container.querySelector('section')!.children).find((child) => child.tagName === 'DIV') as HTMLElement;
      expect(inner.className).not.toContain('xl:grid-cols-[minmax(0,1fr)_220px]');
      expect(inner.className).not.toContain('xl:grid');
      cleanup();
    }
  });
});
