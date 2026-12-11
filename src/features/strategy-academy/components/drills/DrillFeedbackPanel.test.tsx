import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { DrillFeedbackPanel } from './DrillFeedbackPanel';

afterEach(cleanup);

describe('DrillFeedbackPanel', () => {
  it('答对时用 success 底色与正确标题，不渲染正确答案行', () => {
    const { container } = render(
      <DrillFeedbackPanel
        isCorrect
        correctLabel="正确"
        wrongLabel="错误"
        correctAnswerText="正确答案：20%"
        explanation="解析正文"
        nextLabel="下一题"
        onNext={() => {}}
      />,
    );

    expect(screen.getByText('正确')).toBeTruthy();
    expect(screen.queryByText('正确答案：20%')).toBeNull();
    expect(container.firstElementChild?.className).toContain('border-[var(--success)]/40');
  });

  it('答错时用 danger 底色并追加正确答案行', () => {
    const { container } = render(
      <DrillFeedbackPanel
        isCorrect={false}
        correctLabel="正确"
        wrongLabel="错误"
        correctAnswerText="正确答案：20%"
        explanation="解析正文"
        nextLabel="下一题"
        onNext={() => {}}
      />,
    );

    expect(screen.getByText('错误')).toBeTruthy();
    expect(screen.getByText('正确答案：20%')).toBeTruthy();
    expect(container.firstElementChild?.className).toContain('border-[var(--danger)]/40');
  });

  it('不传正确答案时不渲染该行', () => {
    render(
      <DrillFeedbackPanel
        isCorrect={false}
        wrongLabel="错误"
        explanation="解析正文"
        nextLabel="下一题"
        onNext={() => {}}
      />,
    );

    expect(screen.queryByText(/正确答案/)).toBeNull();
  });

  it('headerExtra 追加在头部行尾', () => {
    render(
      <DrillFeedbackPanel
        isCorrect
        correctLabel="正确"
        explanation="解析正文"
        nextLabel="下一题"
        onNext={() => {}}
        headerExtra={<span>正 EV</span>}
      />,
    );

    expect(screen.getByText('正 EV')).toBeTruthy();
    expect(screen.getByText('正确')).toBeTruthy();
  });

  it('header 整体替换默认头部', () => {
    render(
      <DrillFeedbackPanel
        isCorrect={false}
        correctLabel="正确"
        wrongLabel="错误"
        explanation="解析正文"
        nextLabel="下一题"
        onNext={() => {}}
        header={<span>双徽章头部</span>}
      />,
    );

    expect(screen.getByText('双徽章头部')).toBeTruthy();
    expect(screen.queryByText('正确')).toBeNull();
    expect(screen.queryByText('错误')).toBeNull();
  });

  it('点击下一题触发 onNext', () => {
    const onNext = vi.fn();
    render(
      <DrillFeedbackPanel
        isCorrect
        correctLabel="正确"
        explanation="解析正文"
        nextLabel="查看结果"
        onNext={onNext}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /查看结果/ }));
    expect(onNext).toHaveBeenCalledTimes(1);
  });
});
