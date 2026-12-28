import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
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

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{JSON.stringify({ path: location.pathname, state: location.state })}</div>;
}

describe('CourseGuidanceCard 唯一学习任务', () => {
  it('下一实战显示目标课名、理由与完成标准，只渲染一个主 CTA，没有第二个学习动作', () => {
    const item = guidance({ reason: { kind: 'nextLesson' } });
    const { container } = renderCard(item);
    const lessonTitle = findLessonSummaryById('l1-basics')?.title ?? 'l1-basics';
    expect(container.querySelector('[data-hub-guidance="practice"]')).toBeTruthy();
    expect(container.textContent).toContain(lessonTitle);
    expect(container.textContent).toContain('开始下一节实战课');
    expect(container.textContent).toContain('怎样算完成这一小步');
    expect(container.textContent).toContain('读完本课并完成课后小测。');
    const next = [...container.querySelectorAll('a[data-hub-action="next"]')];
    expect(next).toHaveLength(1);
    expect(next[0]!.getAttribute('href')).toBe('/lesson/l1-basics');
    expect(container.querySelector('[data-hub-action="secondary"]')).toBeNull();
    expect(container.querySelectorAll('a')).toHaveLength(1);
    expect(container.querySelectorAll('button')).toHaveLength(1);
    expect(container.querySelector('button')!.getAttribute('data-hub-action')).toBe('open-map');
    expect([...container.querySelectorAll('a')].map((link) => link.getAttribute('href'))).toEqual(['/lesson/l1-basics']);
    expect(container.textContent).not.toContain('undefined');
  });

  it('任务卡根节点限宽到阅读列（w-full max-w-3xl）并保留内部最小宽度，完整地图 bare 按钮图标与文字同行且 44px', () => {
    const { container } = renderCard(guidance({}));
    const section = container.querySelector('section[data-hub-guidance]')!;
    expect(section.className).toContain('w-full');
    expect(section.className).toContain('max-w-3xl');
    const inner = Array.from(section.children).find((child) => child.tagName === 'DIV') as HTMLElement;
    expect(inner.className).toContain('min-w-0');
    expect(inner.className).toContain('pl-2');

    const openMap = container.querySelector('[data-hub-action="open-map"]')!;
    expect(openMap.tagName).toBe('BUTTON');
    for (const cls of ['inline-flex', 'items-center', 'gap-2', 'min-h-11']) {
      expect(openMap.className).toContain(cls);
    }
    // 图标是按钮的直接子节点，与文案位于同一个行内 flex 容器；不存在把图标单独成行的块级包装
    expect(openMap.children).toHaveLength(1);
    expect(openMap.querySelector(':scope > svg')).not.toBeNull();
    expect(openMap.textContent).toContain('查看完整课程地图');
  });

  it('主 CTA 携带来源任务卡（不带阶段序号，返回回任务视图而非展开地图），完成 / 复习类型使用同一 reason 的数值', () => {
    const review = guidance({
      kind: 'review', id: 'hub-review-theory', route: '/theory/review',
      reason: { kind: 'reviewTheory', count: 7 }, completionKind: 'review', stageIndex: undefined, targetId: undefined,
    });
    const { container } = renderCard(review);
    expect(container.textContent).toContain('7');
    expect(container.textContent).toContain('今天有 7 道理论复习到期');
    expect(container.querySelector('[data-hub-action="next"]')!.textContent).toContain('开始复习');
    expect(container.textContent).toContain('做完本轮到期复习。');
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

  it('弱概念 / 弱实战显示真实首考成绩与阈值；0 分也不能当成没有成绩', () => {
    const weakConcept = guidance({
      kind: 'concept', id: 'hub-concept-weak-t1-combinatorics', route: '/theory/chapter/t1-combinatorics',
      reason: { kind: 'weakConcept', score: 0, threshold: 60 }, completionKind: 'chapter',
      chapterId: 't1-combinatorics', targetId: 't1-combinatorics', stageIndex: 1,
    });
    const view = renderCard(weakConcept);
    expect(view.container.textContent).toContain('组合计数与起手牌概率');
    expect(view.container.textContent).not.toContain('{{chapter}}');
    expect(view.container.textContent).toContain('首次成绩是 0 分');
    expect(view.container.textContent).toContain('60 分');
    expect(view.container.querySelector('[data-hub-action="next"]')!.getAttribute('href')).toBe('/theory/chapter/t1-combinatorics');
    cleanup();

    const weakLesson = guidance({
      id: 'hub-weak-lesson-l1-basics', route: '/lesson/l1-basics',
      reason: { kind: 'weakLesson', score: 35, threshold: 60 }, completionKind: 'lesson',
    });
    const second = renderCard(weakLesson);
    expect(second.container.textContent).not.toContain('{{lesson}}');
    expect(second.container.textContent).toContain(findLessonSummaryById('l1-basics')?.title ?? 'l1-basics');
    expect(second.container.textContent).toContain('首次成绩是 35 分');
    expect(second.container.textContent).toContain('60 分');
    cleanup();

    const noScore = renderCard(guidance({
      id: 'hub-weak-lesson-l1-basics', reason: { kind: 'weakLesson', threshold: 60 },
    }));
    expect(noScore.container.textContent).toContain('还需要再练一次');
    expect(noScore.container.textContent).not.toContain('undefined');
    expect(noScore.container.textContent).not.toContain('NaN');
    expect(noScore.container.textContent).not.toContain('低于 60');
    expect(noScore.container.textContent).not.toContain('{{');
  });

  it('先读建议与未读章理由使用同一主章与目标课，不出现薄弱诊断', () => {
    const lessonTitle = findLessonSummaryById('l1-basics')?.title ?? 'l1-basics';
    const item = guidance({
      kind: 'concept', id: 'hub-prepare-t1-combinatorics', route: '/theory/chapter/t1-combinatorics',
      reason: { kind: 'preparePractice', chapterId: 't1-combinatorics', lessonId: 'l1-basics' },
      completionKind: 'chapter', chapterId: 't1-combinatorics', targetId: 't1-combinatorics',
    });
    const { container } = renderCard(item);
    expect(container.textContent).toContain('先读这一章');
    expect(container.textContent).toContain(lessonTitle);
    expect(container.textContent).toContain('读完本章并完成章末小测。');
    expect(container.textContent).not.toContain('薄弱');
    expect(container.querySelectorAll('[data-hub-action="next"]')).toHaveLength(1);
  });

  it('下一章、通用复习与基础入门各有对应理由与单个 CTA', () => {
    const cases: [CourseGuidance, string][] = [
      [guidance({ kind: 'basics', id: 'hub-basics', route: '/academy/basics', reason: { kind: 'basics' }, completionKind: 'basics', stageIndex: undefined, targetId: undefined }), '开始基础入门'],
      [guidance({ kind: 'review', id: 'hub-review-generic', route: '/', reason: { kind: 'reviewGeneric', count: 3 }, completionKind: 'review', stageIndex: undefined, targetId: undefined }), '开始复习'],
      [guidance({ kind: 'concept', id: 'hub-concept-next-t1-combinatorics', route: '/theory/chapter/t1-combinatorics', reason: { kind: 'nextConcept' }, completionKind: 'chapter', chapterId: 't1-combinatorics', targetId: 't1-combinatorics' }), '学这一章'],
    ];
    for (const [item, cta] of cases) {
      const view = renderCard(item);
      expect(view.container.querySelectorAll('[data-hub-action="next"]')).toHaveLength(1);
      expect(view.container.querySelector('[data-hub-action="next"]')!.textContent).toContain(cta);
      expect(view.container.textContent).not.toContain('undefined');
      cleanup();
    }
  });

  it('全部完成时如实说明，不给假的学习 CTA，仍给学习轨道与完整地图出口', () => {
    const onOpenMap = vi.fn();
    const { container } = renderCard(guidance({
      kind: 'done', id: 'hub-done', route: '/academy/tracks', reason: { kind: 'allDone' },
      completionKind: 'none', stageIndex: undefined, targetId: undefined,
    }), onOpenMap);
    expect(container.querySelector('[data-hub-guidance="done"]')).toBeTruthy();
    expect(container.querySelector('[data-hub-action="next"]')).toBeNull();
    expect(container.textContent).toContain('当前路线的学习任务已经完成');
    const terminal = container.querySelector('[data-hub-action="all-courses"]')!;
    expect(terminal.getAttribute('href')).toBe('/academy/tracks');
    expect(terminal.textContent).toContain('查看学习轨道');
    fireEvent.click(container.querySelector('[data-hub-action="open-map"]')!);
    expect(onOpenMap).toHaveBeenCalledTimes(1);
    expect(container.querySelector('[data-hub-action="open-map"]')!.className).toContain('min-h-11');
  });

  it('阶段数据不可推荐时说明原因并给地图出口，不出现下一 CTA', () => {
    const { container } = renderCard(guidance({
      kind: 'blocked', id: 'hub-blocked', route: '/academy', reason: { kind: 'blocked' },
      completionKind: 'none', stageIndex: undefined, targetId: undefined,
    }));
    expect(container.querySelector('[data-hub-guidance="blocked"]')).toBeTruthy();
    expect(container.querySelector('[data-hub-action="next"]')).toBeNull();
    expect(container.textContent).toContain('暂时没有可推荐的学习任务');
    expect(container.querySelector('[data-hub-action="all-courses"]')!.getAttribute('href')).toBe('/academy');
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
});
