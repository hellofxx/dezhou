import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { AcademyQuizExplanation } from './AcademyQuizExplanation';

afterEach(cleanup);

describe('AcademyQuizExplanation', () => {
  it('correct 态用 success 语义并渲染 children', () => {
    render(
      <AcademyQuizExplanation tone="correct">
        <p>解析正文</p>
      </AcademyQuizExplanation>,
    );

    const box = screen.getByText('解析正文').parentElement;
    expect(box?.className).toContain('poker-success');
  });

  it('wrong 态用 danger 语义', () => {
    render(
      <AcademyQuizExplanation tone="wrong">
        <p>解析正文</p>
      </AcademyQuizExplanation>,
    );

    const box = screen.getByText('解析正文').parentElement;
    expect(box?.className).toContain('poker-danger');
  });

  it('neutral 态用中性灰盒且不带语义色', () => {
    render(
      <AcademyQuizExplanation tone="neutral">
        <p>解析正文</p>
      </AcademyQuizExplanation>,
    );

    const box = screen.getByText('解析正文').parentElement;
    expect(box?.className).toContain('border-[var(--walnut-border)]');
    expect(box?.className).not.toContain('poker-success');
    expect(box?.className).not.toContain('poker-danger');
  });

  it('透传 className 以保留调用方间距', () => {
    render(
      <AcademyQuizExplanation tone="neutral" className="mt-4">
        <p>解析正文</p>
      </AcademyQuizExplanation>,
    );

    expect(screen.getByText('解析正文').parentElement?.className).toContain('mt-4');
  });
});
