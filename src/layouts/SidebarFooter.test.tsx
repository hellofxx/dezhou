import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import i18n from '@/i18n/config';
import SidebarFooter from './SidebarFooter';

describe('SidebarFooter', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('zh');
  });

  afterEach(() => {
    cleanup();
  });

  const renderFooter = (collapsed = false, switching = false, onToggleLanguage = vi.fn()) =>
    render(
      <SidebarFooter
        collapsed={collapsed}
        switching={switching}
        onToggleLanguage={onToggleLanguage}
      />,
    );

  it('展开态语言切换为纯图标按钮（44px），aria-label 与 title 标注目标语言，用户名带 title 兜底', () => {
    const onToggleLanguage = vi.fn();
    const { container } = renderFooter(false, false, onToggleLanguage);

    const button = screen.getByRole('button', { name: '切换语言 EN' });
    expect(button.getAttribute('title')).toBe('切换语言 EN');
    expect(button.className).toContain('min-h-11');
    expect(button.className).toContain('min-w-11');
    expect(button.textContent).toBe('');
    expect(button.querySelectorAll('span')).toHaveLength(0);
    expect(button.querySelector('svg')).not.toBeNull();

    // 用户名完整渲染，truncate 时由 title 兜底显示全名
    const name = screen.getByText('玩家');
    expect(name.getAttribute('title')).toBe('玩家');
    expect(name.className).toContain('truncate');
    // 同行布局：用户名容器可收缩让宽，语言按钮不收缩
    expect(name.parentElement?.className).toContain('min-w-0');
    expect(button.className).toContain('shrink-0');
    // 版本/构建时间行在浅色木纹侧栏上需达到 AA，使用更深的次级文字 token
    const version = screen.getByText(/^v\d/);
    expect(version.parentElement?.className).toContain('text-[var(--ivory-dim)]');
    expect(version.parentElement?.className).not.toContain('text-[var(--ivory-muted)]');

    fireEvent.click(button);
    expect(onToggleLanguage).toHaveBeenCalledTimes(1);
    expect(container.querySelectorAll('button')).toHaveLength(1);
  });

  it('折叠态保持纯图标按钮且不渲染用户名', () => {
    renderFooter(true);
    const button = screen.getByRole('button', { name: '切换语言' });
    expect(button.textContent).toBe('');
    expect(button.className).toContain('min-h-11');
    expect(button.className).toContain('min-w-11');
    expect(button.querySelector('svg')).not.toBeNull();
    expect(screen.queryByText('玩家')).toBeNull();
  });

  it('切换中禁用按钮并旋转图标', () => {
    renderFooter(false, true);
    const button = screen.getByRole('button', { name: '切换语言 EN' }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(button.querySelector('svg')?.getAttribute('class')).toContain('animate-spin');
  });

  it('英文界面下目标语言标注为中文', async () => {
    await i18n.changeLanguage('en');
    renderFooter(false);
    const button = screen.getByRole('button', { name: 'Toggle language 中' });
    expect(button.getAttribute('title')).toBe('Toggle language 中');
  });
});
