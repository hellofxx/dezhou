import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { TheoryToolPageShell } from './TheoryToolPageShell';

afterEach(cleanup);

describe('TheoryToolPageShell', () => {
  it('渲染返回入口与 children', () => {
    render(
      <TheoryToolPageShell backLabel="返回理论地图" onBack={() => {}}>
        <p>工具页内容</p>
      </TheoryToolPageShell>,
    );

    expect(screen.getByText('返回理论地图')).toBeTruthy();
    expect(screen.getByText('工具页内容')).toBeTruthy();
  });

  it('点击返回入口触发 onBack', () => {
    const onBack = vi.fn();
    render(
      <TheoryToolPageShell backLabel="返回理论地图" onBack={onBack}>
        <p>工具页内容</p>
      </TheoryToolPageShell>,
    );

    screen.getByRole('button', { name: '返回理论地图' }).click();

    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('外层容器保留滚动与纵向间距', () => {
    const { container } = render(
      <TheoryToolPageShell backLabel="返回理论地图" onBack={() => {}}>
        <p>工具页内容</p>
      </TheoryToolPageShell>,
    );

    const outer = container.firstElementChild;
    expect(outer?.className).toContain('h-full');
    expect(outer?.className).toContain('overflow-auto');
    expect(outer?.firstElementChild?.className).toContain('py-6');
  });
});
