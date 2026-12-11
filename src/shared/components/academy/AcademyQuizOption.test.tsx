import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { AcademyQuizOption, type QuizOptionState } from './AcademyQuizOption';

afterEach(cleanup);

const STATES: readonly QuizOptionState[] = ['idle', 'correct', 'wrong', 'dim'];

describe('AcademyQuizOption', () => {
  it('渲染文案与可访问名称', () => {
    render(
      <AcademyQuizOption
        label="20%"
        letter="A"
        state="idle"
        disabled={false}
        onSelect={() => {}}
        ariaLabel="选项 A: 20%"
      />,
    );

    const button = screen.getByRole('button', { name: '选项 A: 20%' });
    expect(button.textContent).toBe('A20%');
    expect(button.getAttribute('aria-label')).toBe('选项 A: 20%');
  });

  it('内置焦点环与 44px 触摸目标', () => {
    render(
      <AcademyQuizOption
        label="20%"
        state="idle"
        disabled={false}
        onSelect={() => {}}
        ariaLabel="选项 20%"
      />,
    );

    const className = screen.getByRole('button').className;
    expect(className).toContain('min-h-11');
    expect(className).toContain('focus-visible:ring-2');
  });

  it('不传 letter 时不渲染字母圈', () => {
    render(
      <AcademyQuizOption
        label="20%"
        state="idle"
        disabled={false}
        onSelect={() => {}}
        ariaLabel="选项 20%"
      />,
    );

    expect(screen.getByRole('button').textContent).toBe('20%');
  });

  it.each(STATES)('%s 态应用对应语义类', (state) => {
    const { container } = render(
      <AcademyQuizOption
        label="20%"
        state={state}
        disabled={state !== 'idle'}
        onSelect={() => {}}
        ariaLabel="选项 20%"
      />,
    );

    const className = container.querySelector('button')?.className ?? '';
    if (state === 'correct') expect(className).toContain('poker-success');
    if (state === 'wrong') expect(className).toContain('poker-danger');
    if (state === 'dim') expect(className).toContain('opacity-60');
    if (state === 'idle') expect(className).toContain('border-[var(--walnut-border)]');
  });

  it('点击触发 onSelect，disabled 时不触发', () => {
    const onSelect = vi.fn();
    const { rerender } = render(
      <AcademyQuizOption
        label="20%"
        state="idle"
        disabled={false}
        onSelect={onSelect}
        ariaLabel="选项 20%"
      />,
    );

    fireEvent.click(screen.getByRole('button'));
    expect(onSelect).toHaveBeenCalledTimes(1);

    rerender(
      <AcademyQuizOption
        label="20%"
        state="correct"
        disabled
        onSelect={onSelect}
        ariaLabel="选项 20%"
      />,
    );

    fireEvent.click(screen.getByRole('button'));
    expect(onSelect).toHaveBeenCalledTimes(1);
  });
});
