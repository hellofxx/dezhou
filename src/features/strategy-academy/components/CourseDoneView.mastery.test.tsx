import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import CourseDoneView, { type CourseDoneViewProps } from './CourseDoneView';
import type { LearningTrack, QuizQuestion } from '../types';

const NEXT_LESSON = { id: 'l2-mastery-next', title: '掌握后的下一课' };
const NEXT_LABEL = '下一课：掌握后的下一课';

let container: HTMLDivElement;
let root: Root;

const baseProps: CourseDoneViewProps = {
  isDrill: false,
  quizScore: 80,
  drillResult: null,
  nextLesson: NEXT_LESSON,
  relatedTracks: [] as LearningTrack[],
  completedLessons: [],
  backLabel: '返回课程目录',
  onBack: () => {},
  onNext: () => {},
  onRestart: () => {},
  onNavigateToTrack: () => {},
};

function render(overrides: Partial<CourseDoneViewProps> = {}) {
  act(() => {
    root.render(<CourseDoneView {...baseProps} {...overrides} />);
  });
}

function primaryPanel(): HTMLElement | null {
  return container.querySelector<HTMLElement>('[data-mastery-state]');
}

function buttons(): HTMLButtonElement[] {
  return Array.from(container.querySelectorAll<HTMLButtonElement>('button'));
}

function button(label: string): HTMLButtonElement | undefined {
  return buttons().find((item) => (item.textContent ?? '').includes(label));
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

describe('CourseDoneView 掌握度反馈', () => {
  it.each([
    { score: 80, state: 'mastered', title: '本课已掌握', tone: 'text-[var(--poker-success)]' },
    { score: 79, state: 'passing', title: '通过，继续巩固', tone: 'text-[var(--brass-bright)]' },
    { score: 60, state: 'passing', title: '通过，继续巩固', tone: 'text-[var(--brass-bright)]' },
    { score: 59, state: 'needsReview', title: '待复习，先补薄弱点', tone: 'text-[var(--poker-terra-bright)]' },
  ])('首次 $score 分 → $state', ({ score, state, title, tone }) => {
    render({ quizScore: score, firstScore: score, attemptCount: 1 });
    const panel = primaryPanel();
    expect(panel?.getAttribute('data-mastery-state')).toBe(state);
    expect(panel?.querySelector('h2')?.textContent).toBe(title);
    expect(panel?.querySelector('svg')?.getAttribute('class')).toContain(tone);
    if (state !== 'mastered') {
      expect(panel?.textContent).not.toContain('本课已掌握');
    }
  });

  it('重考 100 分不刷新首考 60 分的通过结论，并列显示两次成绩', () => {
    render({ quizScore: 100, firstScore: 60, attemptCount: 2 });
    const panel = primaryPanel();
    const text = panel?.textContent ?? '';
    expect(panel?.getAttribute('data-mastery-state')).toBe('passing');
    expect(panel?.querySelector('h2')?.textContent).toBe('通过，继续巩固');
    expect(text).toContain('本次得分');
    expect(text).toContain('100分');
    expect(text).toContain('首考成绩 60分');
    expect(text).toContain('重考只作练习；掌握度仍按首次测验成绩判定。');
    expect(text).not.toContain('本课已掌握');
  });

  it.each([60, 79])('首考 %i 分通过：下一课为主 CTA，重练次级、重学 outline，下一课仍可点', (score) => {
    const onNext = vi.fn();
    const onRetryQuiz = vi.fn();
    render({ quizScore: score, firstScore: score, onNext, onRetryQuiz });
    const next = button(NEXT_LABEL);
    const retry = button('重练小测');
    const restart = button('重学本课');
    expect(next?.className).toContain('btn-brass');
    expect(next?.className).toContain('whitespace-normal');
    expect(next?.className).not.toContain('truncate');
    expect(next?.className).not.toContain('max-w-[10rem]');
    expect(next?.className).toContain('max-w-full');
    expect(next?.textContent).toBe(NEXT_LABEL);
    expect(retry?.className).toContain('btn-metal');
    expect(retry?.className).not.toContain('btn-brass');
    expect(restart?.className).not.toContain('btn-brass');
    expect(restart?.className).toContain('border');
    const labels = buttons().map((item) => item.textContent ?? '');
    expect(labels.findIndex((text) => text.includes('下一课'))).toBeLessThan(labels.findIndex((text) => text.includes('重练小测')));
    expect(labels.findIndex((text) => text.includes('重练小测'))).toBeLessThan(labels.findIndex((text) => text.includes('重学本课')));
    act(() => next?.click());
    act(() => retry?.click());
    expect(onNext).toHaveBeenCalledTimes(1);
    expect(onRetryQuiz).toHaveBeenCalledTimes(1);
  });

  it('首考 59 分待复习：重练为主 CTA，重学金属次级、下一课 outline 仍可点', () => {
    const onNext = vi.fn();
    const onRestart = vi.fn();
    const onRetryQuiz = vi.fn();
    render({ quizScore: 59, firstScore: 59, onNext, onRestart, onRetryQuiz });
    const retry = button('重练小测');
    const restart = button('重学本课');
    const next = button(NEXT_LABEL);
    expect(retry?.className).toContain('btn-brass');
    expect(restart?.className).toContain('btn-metal');
    expect(restart?.className).not.toContain('btn-brass');
    expect(next?.className).not.toContain('btn-brass');
    expect(next?.className).toContain('border');
    expect(next?.disabled).toBe(false);
    const labels = buttons().map((item) => item.textContent ?? '');
    expect(labels.findIndex((text) => text.includes('重练小测'))).toBeLessThan(labels.findIndex((text) => text.includes('重学本课')));
    expect(labels.findIndex((text) => text.includes('重学本课'))).toBeLessThan(labels.findIndex((text) => text.includes('下一课')));
    act(() => retry?.click());
    act(() => next?.click());
    expect(onRetryQuiz).toHaveBeenCalledTimes(1);
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it('首考 59 分未接重练接线时回退：重学为主 CTA，不渲染重练，下一课 outline 仍可点', () => {
    const onNext = vi.fn();
    render({ quizScore: 59, firstScore: 59, onNext });
    expect(button('重练小测')).toBeUndefined();
    expect(button('重学本课')?.className).toContain('btn-brass');
    const next = button(NEXT_LABEL);
    expect(next?.className).not.toContain('btn-brass');
    expect(next?.className).toContain('border');
    act(() => next?.click());
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it('通过但无下一课时重练升为主 CTA，重学为 outline', () => {
    render({ quizScore: 60, firstScore: 60, nextLesson: undefined, onRetryQuiz: () => {} });
    expect(button('下一课')).toBeUndefined();
    expect(button('重练小测')?.className).toContain('btn-brass');
    expect(button('重学本课')?.className).not.toContain('btn-brass');
    expect(button('重学本课')?.className).toContain('border');
  });

  it('已掌握时下一课为主 CTA，重考描边次级、重学金属次级且均可点', () => {
    const onNext = vi.fn();
    const onRestart = vi.fn();
    const onRetryQuiz = vi.fn();
    render({ quizScore: 80, firstScore: 80, onNext, onRestart, onRetryQuiz });
    const next = button(NEXT_LABEL);
    const restart = button('重学本课');
    const retry = button('重练小测');
    expect(next?.className).toContain('btn-brass');
    expect(restart?.className).toContain('btn-metal');
    expect(restart?.className).not.toContain('btn-brass');
    expect(restart?.disabled).toBe(false);
    expect(retry).toBeDefined();
    expect(retry?.className).toContain('border');
    expect(retry?.className).not.toContain('btn-metal');
    expect(retry?.className).not.toContain('btn-brass');
    const labels = buttons().map((item) => item.textContent ?? '');
    expect(labels.findIndex((text) => text.includes('下一课'))).toBeLessThan(labels.findIndex((text) => text.includes('重学本课')));
    expect(labels.findIndex((text) => text.includes('重学本课'))).toBeLessThan(labels.findIndex((text) => text.includes('重练小测')));
    act(() => next?.click());
    act(() => restart?.click());
    act(() => retry?.click());
    expect(onNext).toHaveBeenCalledTimes(1);
    expect(onRestart).toHaveBeenCalledWith('units');
    expect(onRetryQuiz).toHaveBeenCalledTimes(1);
  });

  it.each([59, 80])('没有下一课（首考 %i 分）时不伪造下一课入口', (score) => {
    render({ quizScore: score, firstScore: score, nextLesson: undefined });
    expect(button('下一课')).toBeUndefined();
    expect(button('重学本课')).toBeDefined();
  });

  it('Drill 低分没有掌握度判定，仍显示训练完成级联状态', () => {
    render({
      isDrill: true,
      quizScore: 20,
      firstScore: 20,
      drillResult: { correct: 1, total: 5, timeTaken: 1000 },
    });
    expect(container.querySelector('h2')?.textContent).toBe('训练完成！');
    expect(container.textContent).not.toContain('掌握度');
    expect(container.textContent).not.toContain('待复习');
    expect(primaryPanel()).toBeNull();
    const icon = container.querySelector('.panel svg');
    expect(icon?.getAttribute('class')).toContain('text-[var(--success)]');
    expect(icon?.getAttribute('class')).not.toContain('poker-terra-bright');
  });

  it('有本轮错题时，完成页显示可折叠的错题复盘', () => {
    const question: QuizQuestion = {
      id: 'q-review',
      question: '本轮错题的题干',
      options: ['正确选项', '干扰项'],
      correctIndex: 0,
      explanation: '这道题的解析。',
    };
    render({ quizScore: 80, wrongQuestionIds: [question.id], quizQuestions: [question] });
    const review = container.querySelector<HTMLElement>('[data-mistake-review]');
    expect(review).not.toBeNull();
    expect(review?.textContent).toContain('错题复盘');
    expect(review?.textContent).toContain(question.question);
    expect(button('查看第 1 题解析')).toBeDefined();
  });

  it('Drill 即使收到错题列表也不显示掌握度式错题复盘', () => {
    const question: QuizQuestion = {
      id: 'q-drill',
      question: 'Drill 训练题',
      options: ['对', '错'],
      correctIndex: 0,
      explanation: '训练解析。',
    };
    render({
      isDrill: true,
      quizScore: 20,
      firstScore: 20,
      drillResult: { correct: 1, total: 5, timeTaken: 1000 },
      wrongQuestionIds: [question.id],
      quizQuestions: [question],
    });
    expect(container.querySelector('[data-mistake-review]')).toBeNull();
    expect(container.textContent).not.toContain('错题复盘');
  });
});

describe('CourseDoneView 5 题迁移速训入口', () => {
  const TRANSFER_LABEL = '5 题速训：换个情境检验';

  it.each([
    { score: 60, state: 'passing' },
    { score: 80, state: 'mastered' },
  ])('$state（$score 分）显示安静入口并触发回调，不抢主 CTA', ({ score, state }) => {
    const onTransferPractice = vi.fn();
    render({ quizScore: score, firstScore: score, lessonId: 'l1-bankroll', onTransferPractice, onRetryQuiz: () => {} });
    expect(primaryPanel()?.getAttribute('data-mastery-state')).toBe(state);
    const entry = button(TRANSFER_LABEL);
    expect(entry).toBeDefined();
    expect(entry?.className).toContain('btn-quiet');
    expect(entry?.className).not.toContain('btn-brass');
    expect(entry?.className).toContain('min-h-11');
    expect(entry?.className).toContain('whitespace-normal');
    // 主 CTA 层级不变：下一课仍是唯一主按钮，安静入口排在主按钮组（重学本课）之后
    expect(button(NEXT_LABEL)?.className).toContain('btn-brass');
    const labels = buttons().map((item) => item.textContent ?? '');
    expect(labels.findIndex((text) => text.includes('重学本课'))).toBeLessThan(labels.findIndex((text) => text.includes(TRANSFER_LABEL)));
    act(() => entry?.click());
    expect(onTransferPractice).toHaveBeenCalledTimes(1);
  });

  it('待复习（59 分）不显示迁移入口', () => {
    render({ quizScore: 59, firstScore: 59, lessonId: 'l1-bankroll', onTransferPractice: () => {} });
    expect(button(TRANSFER_LABEL)).toBeUndefined();
  });

  it('Drill 训练课即使传入回调也不显示迁移入口', () => {
    render({
      isDrill: true,
      quizScore: 80,
      firstScore: 80,
      drillResult: { correct: 4, total: 5, timeTaken: 1000 },
      lessonId: 'drill-position',
      onTransferPractice: () => {},
    });
    expect(button(TRANSFER_LABEL)).toBeUndefined();
  });

  it('未注入回调时不显示迁移入口', () => {
    render({ quizScore: 80, firstScore: 80, lessonId: 'l1-bankroll' });
    expect(button(TRANSFER_LABEL)).toBeUndefined();
  });

  it('缺少 lessonId 时不显示迁移入口', () => {
    render({ quizScore: 80, firstScore: 80, onTransferPractice: () => {} });
    expect(button(TRANSFER_LABEL)).toBeUndefined();
  });
});
