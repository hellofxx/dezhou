import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import CourseView from './CourseView';
import { useAcademyStore } from '../store';
import { loadAcademyLessonsForLevel } from '../data/lessons/loaders';
import type { LessonQuizResult } from './LessonQuiz';
import type { QuizQuestion } from '../types';

const quizHarness = vi.hoisted(() => ({
  complete: null as ((result: LessonQuizResult) => void) | null,
}));

vi.mock('./LessonQuiz', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./LessonQuiz')>();
  return {
    ...actual,
    LessonQuiz: (props: {
      questions: QuizQuestion[];
      onComplete: (result: LessonQuizResult) => void;
    }) => {
      quizHarness.complete = props.onComplete;
      return <button type="button">模拟交卷</button>;
    },
  };
});

const TRANSFER_LABEL = '5 题速训：换个情境检验';
const scrollIntoView = vi.fn();

function QuickProbe() {
  const location = useLocation();
  return <div data-testid="quick-route">{`${location.pathname}${location.search}`}</div>;
}

beforeAll(async () => {
  Element.prototype.scrollIntoView = scrollIntoView;
  const lessons = await loadAcademyLessonsForLevel(1);
  for (const id of ['l1-bankroll', 'l1-position']) {
    expect(lessons.some((item) => item.id === id)).toBe(true);
  }
});

afterAll(() => {
  delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
});

beforeEach(() => {
  useAcademyStore.getState().resetProgress();
  useAcademyStore.getState().completeBasics();
  quizHarness.complete = null;
});

afterEach(() => {
  cleanup();
  useAcademyStore.getState().resetProgress();
  window.history.replaceState(null, '', '/');
});

async function reachQuiz(lessonId: string): Promise<(result: LessonQuizResult) => void> {
  render(
    <MemoryRouter initialEntries={[`/academy/lesson/${lessonId}`]}>
      <Routes>
        <Route path="/academy/lesson/:lessonId" element={<CourseView />} />
        <Route path="/quick" element={<QuickProbe />} />
      </Routes>
    </MemoryRouter>,
  );
  await screen.findByRole('button', { name: /^(完成学习|进入下一节|进入实战练习)/ });
  if (screen.queryByText('完成学习') !== null) {
    // 理论课：阅读完成直接进入课后测验
    fireEvent.click(screen.getByText('完成学习'));
  } else {
    // 含实战课：逐节推进 → 实战作答 → 课后测验（对齐 CourseView.behavior 的推进方式）
    for (let i = 0; i < 12 && screen.queryByText('返回小节') === null; i += 1) {
      const cta = screen.queryByRole('button', { name: /^(进入下一节|进入实战练习)/ });
      if (!cta) throw new Error('未找到小节推进按钮');
      fireEvent.click(cta);
    }
    await screen.findByText('返回小节');
    for (let i = 0; i < 30 && screen.queryByRole('button', { name: '模拟交卷' }) === null; i += 1) {
      const option = document.querySelector<HTMLButtonElement>('button.action-mini');
      if (!option) throw new Error(`实战第 ${i + 1} 题未渲染选项`);
      fireEvent.click(option);
      const next = screen.queryByRole('button', { name: /^(下一题|查看成绩)/ });
      if (!next) throw new Error(`实战第 ${i + 1} 题缺少推进按钮`);
      fireEvent.click(next);
    }
  }
  await screen.findByRole('button', { name: '模拟交卷' });
  if (!quizHarness.complete) throw new Error('mock LessonQuiz onComplete was not wired');
  return quizHarness.complete;
}

async function closeSlip(): Promise<void> {
  await screen.findByRole('dialog');
  fireEvent.click(screen.getByRole('button', { name: '关闭' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
}

describe('CourseView 完成页 5 题迁移速训入口', () => {
  it.each([
    { lessonId: 'l1-bankroll', mode: 'mixed' },
    { lessonId: 'l1-position', mode: 'range' },
  ])('$lessonId 通过后点击安静入口跳转 QuickDrill（mode=$mode）', async ({ lessonId, mode }) => {
    const complete = await reachQuiz(lessonId);
    act(() => {
      complete({ score: 80, correct: 4, total: 5, wrongQuestionIds: [] });
    });
    await closeSlip();

    const entry = await screen.findByRole('button', { name: TRANSFER_LABEL });
    expect(entry.className).toContain('btn-quiet');
    expect(entry.className).not.toContain('btn-brass');
    expect(entry.className).toContain('min-h-11');
    fireEvent.click(entry);
    const probe = await screen.findByTestId('quick-route');
    expect(probe.textContent).toBe(`/quick?quick=true&mode=${mode}`);
    expect(screen.queryByText('课程完成！')).toBeNull();
  });

  it('待复习（40 分）完成页不显示迁移入口', async () => {
    const complete = await reachQuiz('l1-bankroll');
    act(() => {
      complete({ score: 40, correct: 2, total: 5, wrongQuestionIds: [] });
    });
    await closeSlip();
    await screen.findByRole('button', { name: '重学本课' });
    expect(screen.queryByRole('button', { name: TRANSFER_LABEL })).toBeNull();
  });
});
