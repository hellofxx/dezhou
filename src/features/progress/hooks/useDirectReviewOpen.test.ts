// @vitest-environment jsdom
import { StrictMode, createElement as h, useRef } from 'react';
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom';
import { useDirectReviewOpen } from './useDirectReviewOpen';
import type { ReviewItem } from '@/shared/utils/spacedRepetition';
import type { ReviewResumeLocationState } from '@/shared/utils/reviewResume';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  cleanup();
});

const resumeStudentItem: ReviewItem = {
  id: 'resume-1',
  label: '回源题',
  category: 'range',
  easeFactor: 2.5,
  interval: 1,
  repetitions: 0,
  nextReviewDate: '2020-01-01',
  metadata: { front: '回源题面', back: '回源答案', source: 'range' },
};

const resumeState: ReviewResumeLocationState = {
  reviewResume: {
    items: [resumeStudentItem],
    answers: [],
    currentIndex: 0,
    selectedOption: null,
    showAnswer: false,
    elapsedMs: 1200,
  },
};

interface ProbeProps {
  onOpen?: () => void;
}

function Probe({ onOpen }: ProbeProps) {
  const state = useDirectReviewOpen();
  const location = useLocation();
  const navigate = useNavigate();
  const countedRef = useRef(false);
  if (state.open && !countedRef.current) {
    countedRef.current = true;
    onOpen?.();
  }
  return h(
    'div',
    null,
    h('span', { 'data-testid': 'open' }, String(state.open)),
    h('span', { 'data-testid': 'scope' }, state.scope ?? 'null'),
    h('span', { 'data-testid': 'url' }, location.pathname + location.search),
    h('span', { 'data-testid': 'state' }, location.state ? 'has-state' : 'no-state'),
    h('button', { type: 'button', onClick: state.dismiss }, 'dismiss'),
    h('button', { type: 'button', onClick: () => navigate('/?review=generic') }, 'go-generic'),
    h('button', { type: 'button', onClick: () => navigate('/') }, 'go-home'),
  );
}

type ProbeEntry = string | { pathname: string; search?: string; state?: unknown };

function renderProbe(initialEntries: ProbeEntry[], options: { strict?: boolean; onOpen?: () => void } = {}) {
  const tree = h(
    MemoryRouter,
    { initialEntries },
    h(Probe, { onOpen: options.onOpen }),
  );
  return render(options.strict ? h(StrictMode, null, tree) : tree);
}

describe('useDirectReviewOpen 一次性启动令牌', () => {
  it('/?review=theory 打开并记忆 scope，同时用 replace 清除 review query', () => {
    const view = renderProbe(['/?review=theory']);

    expect(view.getByTestId('open').textContent).toBe('true');
    expect(view.getByTestId('scope').textContent).toBe('theory');
    expect(view.getByTestId('url').textContent).toBe('/');
  });

  it.each(['all', 'generic'] as const)('?review=%s 均被识别为合法 scope 并清除 query', (scope) => {
    const view = renderProbe([`/?review=${scope}`]);

    expect(view.getByTestId('open').textContent).toBe('true');
    expect(view.getByTestId('scope').textContent).toBe(scope);
    expect(view.getByTestId('url').textContent).toBe('/');
  });

  it('关闭后不再打开：重渲染不恢复 open，刷新（重新挂载）也不误弹', () => {
    const view = renderProbe(['/?review=generic']);
    expect(view.getByTestId('open').textContent).toBe('true');

    fireEvent.click(view.getByText('dismiss'));
    expect(view.getByTestId('open').textContent).toBe('false');
    expect(view.getByTestId('scope').textContent).toBe('null');

    fireEvent.click(view.getByText('go-home'));
    expect(view.getByTestId('open').textContent).toBe('false');
    expect(view.getByTestId('url').textContent).toBe('/');

    view.unmount();
    const refreshed = renderProbe(['/']);
    expect(refreshed.getByTestId('open').textContent).toBe('false');
    expect(refreshed.getByTestId('scope').textContent).toBe('null');
  });

  it('StrictMode 下只启动一次且 query 清理一次', () => {
    let opens = 0;
    const view = renderProbe(['/?review=all'], { strict: true, onOpen: () => { opens += 1; } });

    expect(view.getByTestId('open').textContent).toBe('true');
    expect(view.getByTestId('scope').textContent).toBe('all');
    expect(view.getByTestId('url').textContent).toBe('/');
    expect(opens).toBe(1);
  });

  it('携带有效 reviewResume 回源时不抢弹，并保留回源 state 供续航', () => {
    const view = renderProbe([{ pathname: '/', search: '?review=theory', state: resumeState }]);

    expect(view.getByTestId('open').textContent).toBe('false');
    expect(view.getByTestId('scope').textContent).toBe('null');
    expect(view.getByTestId('url').textContent).toBe('/');
    expect(view.getByTestId('state').textContent).toBe('has-state');
  });

  it('同路由内再次导航到 /?review=scope 会重新消费令牌', () => {
    const view = renderProbe(['/']);
    expect(view.getByTestId('open').textContent).toBe('false');

    fireEvent.click(view.getByText('go-generic'));
    expect(view.getByTestId('open').textContent).toBe('true');
    expect(view.getByTestId('scope').textContent).toBe('generic');
    expect(view.getByTestId('url').textContent).toBe('/');
  });

  it('非法 scope 不打开，但 query 同样被清除', () => {
    const view = renderProbe(['/?review=bogus']);

    expect(view.getByTestId('open').textContent).toBe('false');
    expect(view.getByTestId('scope').textContent).toBe('null');
    expect(view.getByTestId('url').textContent).toBe('/');
  });
});
