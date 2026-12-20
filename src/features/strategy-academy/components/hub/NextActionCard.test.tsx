import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import NextActionCard from './NextActionCard';
import type { HubNextAction } from '../../utils/hubNextAction';

afterEach(() => cleanup());

const PRACTICE: HubNextAction = {
  kind: 'practice',
  id: 'hub-practice-l1-basics',
  route: '/lesson/l1-basics',
  reasonKey: 'academy.courseHub.reason.nextPractice',
  stageTitleKey: 'dashboard.path.stage1',
  targetId: 'l1-basics',
  stageIndex: 1,
};

const REVIEW: HubNextAction = {
  kind: 'review',
  id: 'hub-review-theory',
  route: '/theory/review',
  reasonKey: 'academy.courseHub.reason.reviewTheory',
  dueCount: 3,
};

function renderAction(action: HubNextAction) {
  return render(
    <MemoryRouter>
      <NextActionCard action={action} />
    </MemoryRouter>,
  );
}

describe('NextActionCard', () => {
  it('下一实战明确给出具体课时名并指向该课时', () => {
    const { container } = renderAction(PRACTICE);

    expect(screen.getByText(/下一节实战课：德州扑克规则与牌型/)).toBeTruthy();
    const link = container.querySelector<HTMLAnchorElement>('[data-hub-action="next"]');
    expect(link?.getAttribute('href')).toBe('/lesson/l1-basics');
    // 没有规范主关系提供的 secondary 时，只保留主按钮。
    expect(container.querySelector('[data-hub-action="secondary"]')).toBeNull();
  });

  it('复习到期时主 CTA 明确为开始复习，不沿用通用继续学习文案', () => {
    renderAction(REVIEW);

    const link = screen.getByRole('link', { name: /开始复习/ });
    expect(link.getAttribute('href')).toBe('/theory/review');
    expect(screen.queryByRole('link', { name: /继续学习/ })).toBeNull();
    expect(screen.getByText(/3 道理论复习到期/)).toBeTruthy();
  });

  it('有可访问的主锚点概念时渲染带关系类型的次要 CTA', () => {
    const { container } = render(
      <MemoryRouter>
        <NextActionCard
          action={PRACTICE}
          secondary={{
            to: '/theory/chapter/t3-position-value',
            labelKey: 'academy.courseHub.next.reviewConceptWithType',
            typeKey: 'relation.types.prerequisite',
          }}
        />
      </MemoryRouter>,
    );

    const link = screen.getByRole('link', { name: '回看概念 · 先修概念' });
    expect(link.getAttribute('href')).toBe('/theory/chapter/t3-position-value');
    expect(link.getAttribute('data-hub-action')).toBe('secondary');
    expect(container.querySelector('[data-hub-action="next"]')?.textContent).toContain('继续学习');
  });
});
