import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, type ComponentProps } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import CourseDoneSlip from './CourseDoneSlip';
import type { QuizQuestion } from '../types';

const NEXT_LESSON = { id: 'l2-mastery-next', title: '掌握后的下一课' };
const NEXT_LABEL = '下一课：掌握后的下一课';

let container: HTMLDivElement;
let root: Root;

type SlipProps = ComponentProps<typeof CourseDoneSlip>;

const baseProps: SlipProps = {
  open: true,
  isDrill: false,
  quizScore: 80,
  firstScore: 80,
  attemptCount: 1,
  drillResult: null,
  nextLesson: NEXT_LESSON,
  onNext: () => {},
  onBack: () => {},
  backLabel: '返回课程目录',
  onRestart: () => {},
  onClose: () => {},
};

function render(overrides: Partial<SlipProps> = {}): HTMLElement {
  act(() => {
    root.render(<CourseDoneSlip {...baseProps} {...overrides} />);
  });
  const dialog = document.querySelector<HTMLElement>('[role="dialog"]');
  if (!dialog) throw new Error('CourseDoneSlip dialog was not rendered');
  return dialog;
}

function buttons(dialog: HTMLElement): HTMLButtonElement[] {
  return Array.from(dialog.querySelectorAll<HTMLButtonElement>('button'));
}

function button(dialog: HTMLElement, label: string): HTMLButtonElement | undefined {
  return buttons(dialog).find((item) => (item.textContent ?? '').includes(label));
}

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe('CourseDoneSlip 掌握度反馈', () => {
  it.each([
    { score: 80, title: '本课已掌握', badge: '掌握度：已掌握', tone: 'success' },
    { score: 79, title: '通过，继续巩固', badge: '掌握度：通过', tone: 'neutral' },
    { score: 60, title: '通过，继续巩固', badge: '掌握度：通过', tone: 'neutral' },
    { score: 59, title: '待复习，先补薄弱点', badge: '掌握度：待复习', tone: 'warning' },
  ])('首次 $score 分 → 标题/徽章/前导图标 $tone', ({ score, title, badge, tone }) => {
    const dialog = render({ quizScore: score, firstScore: score });
    expect(dialog.querySelector('h2')?.textContent).toBe(title);
    expect(dialog.textContent).toContain(badge);
    const leading = dialog.querySelector('h2')?.parentElement?.querySelector('svg');
    if (tone === 'neutral') {
      expect(leading).toBeNull();
    } else {
      expect(leading).not.toBeNull();
      expect(leading?.getAttribute('class')).toContain(
        tone === 'success' ? 'text-[var(--brass-bright)]' : 'text-[var(--brass-text)]',
      );
    }
    if (score < 80) expect(dialog.textContent).not.toContain('本课已掌握');
  });

  it('重考 100 分不刷新首考 60 分的通过结论，并列显示本次与首考', () => {
    const dialog = render({ quizScore: 100, firstScore: 60, attemptCount: 2 });
    expect(dialog.querySelector('h2')?.textContent).toBe('通过，继续巩固');
    const metrics = dialog.querySelector('[role="group"]')?.textContent ?? '';
    expect(metrics).toContain('本次得分');
    expect(metrics).toContain('100');
    expect(metrics).toContain('首考成绩');
    expect(metrics).toContain('60');
    expect(dialog.textContent).toContain('重考只作练习；掌握度仍按首次测验成绩判定。');
    expect(dialog.textContent).not.toContain('本课已掌握');
  });

  it('通过（未接重练接线）时下一课为主 CTA，重学为 outline 且仍可点', () => {
    const onNext = vi.fn();
    const onRestart = vi.fn();
    const dialog = render({ quizScore: 70, firstScore: 70, onNext, onRestart });
    const restarts = buttons(dialog).filter((item) => (item.textContent ?? '').includes('重学本课'));
    const next = button(dialog, NEXT_LABEL);
    expect(restarts).toHaveLength(1);
    const restart = restarts[0]!;
    expect(button(dialog, '重练小测')).toBeUndefined();
    expect(next?.className).toContain('btn-brass');
    expect(next?.className).toContain('whitespace-normal');
    expect(next?.className).not.toContain('truncate');
    expect(restart.className).not.toContain('btn-brass');
    expect(restart.className).toContain('border');
    expect(next).toBeDefined();
    expect(next?.disabled).toBe(false);
    act(() => next?.click());
    act(() => restart.click());
    expect(onNext).toHaveBeenCalledTimes(1);
    expect(onRestart).toHaveBeenCalledTimes(1);
  });

  it.each([60, 79])('通过（首考 %i 分，已接重练）时下一课为主 CTA，重练为金属次 CTA', (score) => {
    const onNext = vi.fn();
    const onRetryQuiz = vi.fn();
    const dialog = render({ quizScore: score, firstScore: score, onNext, onRetryQuiz });
    const next = button(dialog, NEXT_LABEL);
    const retry = button(dialog, '重练小测');
    const restart = button(dialog, '重学本课');
    expect(next?.className).toContain('btn-brass');
    expect(retry?.className).toContain('btn-metal');
    expect(retry?.className).not.toContain('btn-brass');
    expect(restart?.className).not.toContain('btn-brass');
    expect(restart?.className).toContain('border');
    expect(next?.className).toContain('whitespace-normal');
    expect(dialog.querySelector('[role="group"]')?.textContent ?? '').not.toContain('下一课：');
    expect(buttons(dialog).filter((item) => (item.textContent ?? '').includes('下一课')).length).toBe(1);
    const actionOrder = buttons(dialog)
      .map((item) => item.textContent ?? '')
      .filter((text) => text.includes('下一课') || text.includes('重练小测') || text.includes('重学本课'));
    expect(actionOrder[0]).toContain('下一课');
    expect(actionOrder[1]).toContain('重练小测');
    act(() => next?.click());
    act(() => retry?.click());
    expect(onNext).toHaveBeenCalledTimes(1);
    expect(onRetryQuiz).toHaveBeenCalledTimes(1);
  });

  it('待复习（首考 59 分，已接重练）时重练为主 CTA，重学次级、下一课 outline 仍可点', () => {
    const onNext = vi.fn();
    const onRestart = vi.fn();
    const onRetryQuiz = vi.fn();
    const dialog = render({ quizScore: 59, firstScore: 59, onNext, onRestart, onRetryQuiz });
    const retry = button(dialog, '重练小测');
    const restart = button(dialog, '重学本课');
    const next = button(dialog, NEXT_LABEL);
    expect(retry?.className).toContain('btn-brass');
    expect(restart?.className).toContain('btn-metal');
    expect(restart?.className).not.toContain('btn-brass');
    expect(next?.className).not.toContain('btn-brass');
    expect(next?.className).toContain('border');
    expect(next?.disabled).toBe(false);
    const actionOrder = buttons(dialog)
      .map((item) => item.textContent ?? '')
      .filter((text) => text.includes('下一课') || text.includes('重练小测') || text.includes('重学本课'));
    expect(actionOrder[0]).toContain('重练小测');
    expect(actionOrder[1]).toContain('重学本课');
    expect(actionOrder[2]).toContain('下一课');
    act(() => retry?.click());
    act(() => next?.click());
    expect(onRetryQuiz).toHaveBeenCalledTimes(1);
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it('待复习未接重练接线时回退为重学为主 CTA，下一课 outline 仍可点', () => {
    const dialog = render({ quizScore: 59, firstScore: 59 });
    expect(button(dialog, '重练小测')).toBeUndefined();
    expect(button(dialog, '重学本课')?.className).toContain('btn-brass');
    const next = button(dialog, NEXT_LABEL);
    expect(next?.className).not.toContain('btn-brass');
    expect(next?.className).toContain('border');
  });

  it('通过但无下一课且已接重练时，重练为主 CTA', () => {
    const dialog = render({ quizScore: 60, firstScore: 60, nextLesson: undefined, onRetryQuiz: () => {} });
    expect(button(dialog, '下一课')).toBeUndefined();
    expect(button(dialog, '重练小测')?.className).toContain('btn-brass');
    expect(button(dialog, '重学本课')?.className).not.toContain('btn-brass');
    expect(button(dialog, '返回课程目录')?.className).not.toContain('btn-brass');
  });

  it('已掌握时下一课为主 CTA，重学为金属次 CTA、重考为描边次级', () => {
    const onRetryQuiz = vi.fn();
    const dialog = render({ quizScore: 80, firstScore: 80, onRetryQuiz });
    const next = button(dialog, NEXT_LABEL);
    const restart = button(dialog, '重学本课');
    const retry = button(dialog, '重练小测');
    expect(next?.className).toContain('btn-brass');
    expect(restart?.className).toContain('btn-metal');
    expect(restart?.className).not.toContain('btn-brass');
    expect(retry).toBeDefined();
    expect(retry?.className).toContain('border');
    expect(retry?.className).not.toContain('btn-metal');
    expect(retry?.className).not.toContain('btn-brass');
    const labels = buttons(dialog).map((item) => item.textContent ?? '');
    expect(labels.findIndex((text) => text.includes('下一课'))).toBeLessThan(labels.findIndex((text) => text.includes('重学本课')));
    expect(labels.findIndex((text) => text.includes('重学本课'))).toBeLessThan(labels.findIndex((text) => text.includes('重练小测')));
    act(() => retry?.click());
    expect(onRetryQuiz).toHaveBeenCalledTimes(1);
  });

  it('没有下一课时不渲染下一课入口，待复习仍以重学为主', () => {
    const dialog = render({ quizScore: 59, firstScore: 59, nextLesson: undefined });
    expect(button(dialog, '下一课')).toBeUndefined();
    const restart = button(dialog, '重学本课');
    expect(restart?.className).toContain('btn-brass');
    const back = button(dialog, '返回课程目录');
    expect(back?.className).not.toContain('btn-brass');
  });

  it('Drill 低分没有掌握度判定或徽章，显示训练完成后进入下一课', () => {
    const dialog = render({
      isDrill: true,
      quizScore: 20,
      firstScore: 20,
      drillResult: { correct: 1, total: 5, timeTaken: 1000 },
    });
    expect(dialog.querySelector('h2')?.textContent).toBe('训练完成！');
    expect(dialog.textContent).toContain('训练成绩');
    expect(dialog.textContent).toContain('1/5');
    expect(dialog.textContent).not.toContain('掌握度');
    expect(dialog.textContent).not.toContain('待复习');
    expect(button(dialog, NEXT_LABEL)?.className).toContain('btn-brass');
  });

  it('有本轮错题时，结果纸条的详情槽显示可折叠的错题复盘', () => {
    const question: QuizQuestion = {
      id: 'q-review',
      question: '本轮错题的题干',
      options: ['正确选项', '干扰项'],
      correctIndex: 0,
      explanation: '这道题的解析。',
    };
    const dialog = render({ quizScore: 80, wrongQuestionIds: [question.id], quizQuestions: [question] });
    const review = dialog.querySelector<HTMLElement>('[data-mistake-review]');
    expect(review).not.toBeNull();
    expect(review?.textContent).toContain('错题复盘');
    expect(review?.textContent).toContain(question.question);
    expect(button(dialog, '查看第 1 题解析')).toBeDefined();
  });

  it('Drill 即使收到错题列表也不显示掌握度式错题复盘', () => {
    const question: QuizQuestion = {
      id: 'q-drill',
      question: 'Drill 训练题',
      options: ['对', '错'],
      correctIndex: 0,
      explanation: '训练解析。',
    };
    const dialog = render({
      isDrill: true,
      quizScore: 20,
      firstScore: 20,
      drillResult: { correct: 1, total: 5, timeTaken: 1000 },
      wrongQuestionIds: [question.id],
      quizQuestions: [question],
    });
    expect(dialog.querySelector('[data-mistake-review]')).toBeNull();
    expect(dialog.textContent).not.toContain('错题复盘');
  });
});
