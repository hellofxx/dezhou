import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { act, createRef, type ComponentProps } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { CardTitle } from './card';

describe('CardTitle', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  function renderTitle(props: ComponentProps<typeof CardTitle>): HTMLElement {
    act(() => root.render(<CardTitle {...props} />));
    return container.firstElementChild as HTMLElement;
  }

  it('默认渲染 div，不引入标题语义', () => {
    const title = renderTitle({ children: '卡片标题' });

    expect(title.tagName).toBe('DIV');
    expect(title.textContent).toBe('卡片标题');
  });

  it.each(['h2', 'h3'] as const)('as="%s" 渲染对应标题并保留 className/ref', (as) => {
    const ref = createRef<HTMLElement>();
    const title = renderTitle({ as, ref, className: 'custom-title', children: '卡片标题' });

    expect(title.tagName.toLowerCase()).toBe(as);
    expect(title.classList.contains('custom-title')).toBe(true);
    expect(ref.current).toBe(title);
  });
});
