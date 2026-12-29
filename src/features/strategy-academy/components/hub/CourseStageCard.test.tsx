import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import CourseStageCard from './CourseStageCard';
import type { HubStage } from '../../utils/hubStages';
import type { PokerVariant } from '@/shared/types/elo';

afterEach(() => cleanup());

function makeStage(overrides: Partial<HubStage> = {}): HubStage {
  const lessonIds = overrides.lessonIds ?? ['l1-basics'];
  return {
    id: 'journey-stage-1',
    index: 1,
    level: 1,
    titleKey: 'dashboard.path.stage1',
    subtitleKey: 'dashboard.path.stage1Sub',
    lessonIds,
    nonExemptLessonIds: lessonIds,
    theoryChapterIds: ['t1-combinatorics'],
    basicsChapterIds: [],
    supplementalChapterIds: [],
    doneLessons: 0,
    totalLessons: 1,
    doneChapters: 0,
    totalChapters: 1,
    unlocked: true,
    current: true,
    complete: false,
    exempt: false,
    lockedChapterIds: [],
    theoryKnown: true,
    theoryUnavailable: false,
    ...overrides,
  };
}

const CHAPTER_LABELS = { 't1-combinatorics': '组合数学基础' };
const LESSON_LABELS = { 'l1-basics': '基础导入', 'unknown-lesson': '未登记课' };

function LocationProbe() {
  const location = useLocation();
  return <output data-testid="location">{`${location.pathname}|${JSON.stringify(location.state)}`}</output>;
}

function renderCard(
  stage: HubStage,
  showCheckStep = true,
  chapterLabels: Readonly<Record<string, string>> = CHAPTER_LABELS,
  lessonLabels: Readonly<Record<string, string>> = LESSON_LABELS,
  variant: PokerVariant = 'standard',
) {
  return render(
    <MemoryRouter>
      <CourseStageCard
        stage={stage}
        variant={variant}
        chapterLabels={chapterLabels}
        lessonLabels={lessonLabels}
        completedLessonIds={new Set()}
        completedChapterIds={new Set()}
        drillLessonIds={new Set()}
        showCheckStep={showCheckStep}
      />
    </MemoryRouter>,
  );
}

describe('CourseStageCard 学习闭环呈现', () => {
  it('锁定的概念章渲染为不可点击提示且不生成链接', () => {
    const { container } = renderCard(
      makeStage({ theoryChapterIds: ['t2-locked'], lockedChapterIds: ['t2-locked'] }),
    );
    expect(container.querySelector('a[href="/theory/chapter/t2-locked"]')).toBeNull();
    expect(screen.getByText('需先完成前置理论章')).toBeTruthy();
  });

  it('标准变体显示 01 概念 / 02 实战 / 03 自查，自查链接评估区锚点', () => {
    const { container } = renderCard(makeStage());

    expect(container.textContent).toContain('01');
    expect(container.textContent).toContain('02');
    expect(container.textContent).toContain('03');
    expect(container.textContent).toContain('自查与认证');
    expect(container.querySelector('a[href="/academy#assessment"]')).toBeTruthy();
  });

  it('非标准变体隐藏自查步骤（两步闭环）', () => {
    const { container } = renderCard(makeStage(), false);

    expect(container.textContent).toContain('01');
    expect(container.textContent).toContain('02');
    expect(container.textContent).not.toContain('03');
    expect(container.querySelector('a[href="/academy#assessment"]')).toBeNull();
  });

  it('双环分别播报理论与实战完成度', () => {
    renderCard(makeStage({ doneLessons: 1 }));

    expect(screen.getByRole('img', { name: '概念 0/1' })).toBeTruthy();
    expect(screen.getByRole('img', { name: '实战 1/1' })).toBeTruthy();
  });

  it('理论不可用时双环占位，不伪造数据', () => {
    renderCard(makeStage({ theoryChapterIds: [], totalChapters: 0, theoryUnavailable: true }));

    expect(screen.getByRole('img', { name: '概念暂无数据' })).toBeTruthy();
    expect(screen.getByRole('img', { name: '实战 0/1' })).toBeTruthy();
  });

  it('实战课时从关系表展示主要对应与类型，无关系课时显示还没有推荐的学习关联', () => {
    const { container } = renderCard(
      makeStage({ lessonIds: ['l1-basics', 'unknown-lesson'], totalLessons: 2 }),
    );
    const practice = container.querySelector<HTMLElement>('[data-hub-lane="practice"]')!;
    const lessonLinks = practice.querySelectorAll('a[href^="/lesson/"]');
    expect([...lessonLinks].map((link) => link.getAttribute('href'))).toEqual([
      '/lesson/l1-basics',
      '/lesson/unknown-lesson',
    ]);
    expect(practice.textContent).toContain('组合数学基础');
    expect(practice.textContent).toContain('结合实战');
    expect(practice.textContent).not.toContain('把这一章的原理放进具体牌局');
    expect(practice.textContent).toContain('还没有推荐的学习关联');
    expect(practice.textContent).not.toContain('undefined');
  });

  it('多锚点实战课时全部展示，主要对应排最前并标出各类型', () => {
    const labels = {
      't3-position-value': '位置价值',
      't1-sixmax-table': '六人桌结构',
      't3-blind-battle': '盲注对抗',
    };
    const { container } = renderCard(
      makeStage({ lessonIds: ['l1-position'], theoryChapterIds: ['t3-position-value'] }),
      true,
      labels,
      { 'l1-position': '位置入门' },
    );
    const practice = container.querySelector<HTMLElement>('[data-hub-lane="practice"]')!;
    const anchors = [...practice.querySelectorAll<HTMLAnchorElement>('a[href^="/theory/chapter/"]')];
    expect(anchors.map((link) => link.textContent)).toEqual(['位置价值', '六人桌结构', '盲注对抗']);
    expect(anchors.map((link) => link.getAttribute('href'))).toEqual([
      '/theory/chapter/t3-position-value',
      '/theory/chapter/t1-sixmax-table',
      '/theory/chapter/t3-blind-battle',
    ]);
    expect(practice.textContent).toContain('主要对应');
    expect(practice.textContent).toContain('建议先读');
    expect(practice.textContent).toContain('结合实战');
    expect(practice.textContent).toContain('延伸阅读');
    expect(practice.textContent).not.toContain('主关联');
    expect(practice.textContent).not.toContain('先修概念');
    expect(practice.textContent).not.toContain('把这一章的原理放进具体牌局');
    expect(practice.textContent).not.toContain('用这一章延伸理解更复杂的实战场景');
    expect(practice.textContent).toBeTruthy();
  });

  it('理论章没有实践出口时保留普通章链接，不伪造实践出口', () => {
    // 正确资料已无零出口章；用覆盖范围内不存在的合成章验证组件的空关系降级。
    const chapterId = 't1sd-no-exit';
    const { container } = renderCard(
      makeStage({ theoryChapterIds: [chapterId], lessonIds: ['l1sd-basics'] }),
      true,
      { [chapterId]: '合成无出口章' },
      { 'l1sd-basics': '短牌入门' },
      'short-deck',
    );
    const theory = container.querySelector<HTMLElement>('[data-hub-lane="theory"]')!;
    expect([...theory.querySelectorAll<HTMLAnchorElement>('a[href^="/theory/chapter/"]')].map((link) => link.getAttribute('href'))).toEqual([
      `/theory/chapter/${chapterId}`,
    ]);
    expect(theory.querySelector('a[href^="/lesson/"]')).toBeNull();
    expect(theory.textContent).toContain('合成无出口章');
  });

  it('原短牌无出口章现在展示可访问的实践课链接', () => {
    const { container } = renderCard(
      makeStage({ theoryChapterIds: ['t1sd-outs'], lessonIds: ['l4sd-nuts-equity'] }),
      true,
      { 't1sd-outs': '短牌 Outs 与赔率' },
      { 'l4sd-nuts-equity': '坚果与权益计算' },
      'short-deck',
    );
    const theory = container.querySelector<HTMLElement>('[data-hub-lane="theory"]')!;
    expect([...theory.querySelectorAll<HTMLAnchorElement>('a[href^="/lesson/"]')].map((link) => link.getAttribute('href'))).toEqual([
      '/lesson/l4sd-nuts-equity',
    ]);
  });

  it('关系资料未覆盖时显示统一不可用降级，不显示关系链接', () => {
    // 当前三变体都有资料；从未知变体读取器的空表路径验证「未覆盖」降级合同。
    const { container } = renderCard(makeStage(), true, CHAPTER_LABELS, LESSON_LABELS, 'not-covered' as PokerVariant);
    const theory = container.querySelector<HTMLElement>('[data-hub-lane="theory"]')!;
    const practice = container.querySelector<HTMLElement>('[data-hub-lane="practice"]')!;
    expect(theory.textContent).toContain('学习关联资料暂不可用');
    expect(practice.textContent).toContain('学习关联资料暂不可用');
    expect(theory.querySelectorAll('a[href^="/lesson/"]').length).toBe(0);
    expect(practice.querySelectorAll('a[href^="/theory/chapter/"]').length).toBe(0);
    expect(theory.querySelector('a[href="/theory/chapter/t1-combinatorics"]')).not.toBeNull();
  });

  it('概念章展示全部实践出口的课名与类型，并携带枢纽阶段回位 state', () => {
    const { container } = renderCard(makeStage(), true, CHAPTER_LABELS, {
      'l1-basics': '基础导入',
      'l1-hand-selection': '起手牌选择',
      'drill-hand-ranking': '手牌排名练习',
    });
    const theory = container.querySelector<HTMLElement>('[data-hub-lane="theory"]')!;
    const exits = [...theory.querySelectorAll<HTMLAnchorElement>('a[href^="/lesson/"]')];
    expect(exits.map((link) => link.getAttribute('href'))).toEqual([
      '/lesson/l1-basics',
      '/lesson/l1-hand-selection',
      '/lesson/drill-hand-ranking',
    ]);
    const rows = exits.map((link) => link.closest('li')!.textContent ?? '');
    expect(rows[0]).toContain('主要对应');
    expect(rows[0]).toContain('基础导入');
    expect(rows[0]).toContain('结合实战');
    expect(rows[1]).toContain('起手牌选择');
    expect(rows[1]).toContain('建议先读');
    expect(exits.every((link) => !link.textContent?.includes('读完后可练'))).toBe(true);
  });

  it('从概念章进入实践课的链接保留 hubFrom 阶段来源', () => {
    render(
      <MemoryRouter initialEntries={['/academy']}>
        <Routes>
          <Route path="/academy" element={<CourseStageCard
            stage={makeStage()}
            chapterLabels={CHAPTER_LABELS}
            lessonLabels={LESSON_LABELS}
            completedLessonIds={new Set()}
            completedChapterIds={new Set()}
            drillLessonIds={new Set()}
          />} />
          <Route path="*" element={<LocationProbe />} />
        </Routes>
      </MemoryRouter>,
    );
    const theory = document.querySelector<HTMLElement>('[data-hub-lane="theory"]')!;
    fireEvent.click(theory.querySelector('a[href="/lesson/l1-basics"]')!);
    expect(screen.getByTestId('location').textContent).toBe(
      '/lesson/l1-basics|{"courseFrom":{"source":"hub","stageIndex":1}}',
    );
  });

  it('同名展开按钮带泳道上下文，展开后切换为收起', () => {
    renderCard(
      makeStage({
        theoryChapterIds: ['t1-combinatorics', 't2', 't3'],
        lessonIds: ['l1-basics', 'l2', 'l3'],
      }),
    );

    const theoryToggle = screen.getByRole('button', { name: '概念: 查看全部' });
    expect(screen.getByRole('button', { name: '实战: 查看全部' })).toBeTruthy();
    expect(theoryToggle.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(theoryToggle);

    expect(theoryToggle.getAttribute('aria-expanded')).toBe('true');
    expect(theoryToggle.getAttribute('aria-label')).toBe('概念: 收起');
    expect(theoryToggle.tagName).toBe('BUTTON');
    expect(theoryToggle.hasAttribute('disabled')).toBe(false);
    theoryToggle.focus();
    expect(document.activeElement).toBe(theoryToggle);
  });

  it('阶段状态区分免修、已完成、当前、已解锁未开始与锁定五态', () => {
    const cases: Array<[Partial<HubStage>, string]> = [
      [{ exempt: true }, '已免修'],
      [{ complete: true }, '已完成'],
      [{ current: true }, '进行中'],
      [{ current: false }, '已解锁未开始'],
      [{ unlocked: false, current: false }, '锁定'],
    ];
    for (const [overrides, expected] of cases) {
      const { unmount } = renderCard(makeStage(overrides));
      expect(screen.getByText(expected)).toBeTruthy();
      unmount();
    }
  });

  it('锁定概念章使用 saturate-50 而不是 opacity-60，并以 aria-describedby 关联说明', () => {
    const { container } = renderCard(
      makeStage({ theoryChapterIds: ['t2-locked'], lockedChapterIds: ['t2-locked'] }),
    );
    expect(container.innerHTML).not.toContain('opacity-60');
    const locked = container.querySelector<HTMLElement>('[role="note"][aria-disabled="true"]')!;
    expect(locked.className).toContain('saturate-50');
    const describedBy = locked.getAttribute('aria-describedby');
    expect(describedBy).toBeTruthy();
    expect(container.querySelector(`#${describedBy}`)?.textContent).toContain('需先完成前置理论章');
  });

  it('关系出口默认折叠，不渲染重复 rationale', () => {
    const { container } = renderCard(makeStage());
    const practice = container.querySelector<HTMLElement>('[data-hub-lane="practice"]')!;
    const details = [...practice.querySelectorAll<HTMLDetailsElement>('details[data-stage-relations]')];
    expect(details.length).toBeGreaterThan(0);
    expect(details.every((item) => !item.open)).toBe(true);
    expect(practice.textContent).not.toContain('把这一章的原理放进具体牌局');
  });
});
