import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AcademyStudyRail, type AcademyStudyRailItem } from './AcademyStudyRail';

afterEach(cleanup);

const ITEMS: AcademyStudyRailItem[] = [
  { id: 'a', to: '/lesson/a', orderLabel: '01', title: '第一课', done: false, isCurrent: true },
  { id: 'b', to: '/lesson/b', orderLabel: '02', title: '第二课', done: true, isCurrent: false },
];

function renderRail(items: AcademyStudyRailItem[] = ITEMS, children?: React.ReactNode) {
  return render(
    <MemoryRouter>
      <AcademyStudyRail
        headerLeading={<span>L1</span>}
        headerTitle="级别标题"
        counterText="1 / 2"
        rightText="1/2"
        progressValue={50}
        progressLabel="学习进度"
        sectionLabel="本级课程"
        navAriaLabel="本级课程"
        items={items}
      >
        {children}
      </AcademyStudyRail>
    </MemoryRouter>,
  );
}

describe('AcademyStudyRail', () => {
  it('渲染头部、计数与条目标题', () => {
    renderRail();

    expect(screen.getByText('级别标题')).toBeTruthy();
    expect(screen.getByText('1 / 2')).toBeTruthy();
    expect(screen.getByText('第一课')).toBeTruthy();
    expect(screen.getByText('第二课')).toBeTruthy();
  });

  it('当前条目标记 aria-current，未完成条目显示序号', () => {
    renderRail();

    const current = screen.getByRole('link', { name: /第一课/ });
    expect(current.getAttribute('aria-current')).toBe('page');
    expect(screen.getByText('01')).toBeTruthy();
  });

  it('已完成条目不显示序号', () => {
    renderRail([
      { id: 'b', to: '/lesson/b', orderLabel: '02', title: '第二课', done: true, isCurrent: false },
    ]);

    expect(screen.queryByText('02')).toBeNull();
  });

  it('渲染条目徽章与尾部槽', () => {
    renderRail(
      [{ ...ITEMS[0]!, badge: <span>补充阅读</span> }],
      <a href="/theory/glossary">词汇表</a>,
    );

    expect(screen.getByText('补充阅读')).toBeTruthy();
    expect(screen.getByText('词汇表')).toBeTruthy();
  });

  it('条目链接指向注入的路由', () => {
    renderRail();

    expect(screen.getByRole('link', { name: /第一课/ }).getAttribute('href')).toBe('/lesson/a');
  });
});
