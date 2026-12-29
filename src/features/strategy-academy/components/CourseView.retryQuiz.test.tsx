import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import CourseView from './CourseView';
import { useAcademyStore } from '../store';
import { loadAcademyLessonsForLevel } from '../data/lessons/loaders';
import type { LessonQuizResult } from './LessonQuiz';
import type { Lesson, QuizQuestion } from '../types';

const quizHarness = vi.hoisted(() => ({
  questionIds: [] as string[],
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
      quizHarness.questionIds = props.questions.map((question) => question.id);
      quizHarness.complete = props.onComplete;
      return <button type="button">模拟交卷</button>;
    },
  };
});

let bankrollLesson: Lesson;
const scrollIntoView = vi.fn();

beforeAll(async () => {
  Element.prototype.scrollIntoView = scrollIntoView;
  const lessons = await loadAcademyLessonsForLevel(1);
  const found = lessons.find((item) => item.id === 'l1-bankroll');
  if (!found) throw new Error('l1-bankroll fixture missing');
  bankrollLesson = found;
  expect(bankrollLesson.quiz.length).toBeGreaterThanOrEqual(2);
});

afterAll(() => {
  delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
});

beforeEach(() => {
  useAcademyStore.getState().resetProgress();
  useAcademyStore.getState().completeBasics();
  quizHarness.questionIds = [];
  quizHarness.complete = null;
});

afterEach(() => {
  cleanup();
  useAcademyStore.getState().resetProgress();
  window.history.replaceState(null, '', '/');
});

function renderCourse() {
  return render(
    <MemoryRouter initialEntries={['/academy/lesson/l1-bankroll']}>
      <Routes>
        <Route path="/academy/lesson/:lessonId" element={<CourseView />} />
      </Routes>
    </MemoryRouter>,
  );
}

async function reachQuiz(): Promise<(result: LessonQuizResult) => void> {
  renderCourse();
  fireEvent.click(await screen.findByText('完成学习'));
  await screen.findByRole('button', { name: '模拟交卷' });
  if (!quizHarness.complete) throw new Error('mock LessonQuiz onComplete was not wired');
  return quizHarness.complete;
}

describe('CourseView 未达标结果页重练小测', () => {
  it('结果纸条与完成页的『重练小测』都直达课后测验，且新一轮不残留上一轮错题', async () => {
    const complete = await reachQuiz();
    const [firstId] = quizHarness.questionIds;
    if (!firstId) throw new Error('quiz fixture missing');
    act(() => {
      complete({ score: 40, correct: 2, total: 5, wrongQuestionIds: [firstId] });
    });

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).queryByRole('button', { name: '重练小测' })).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '重练小测' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByText('课后测验')).toBeTruthy();
    fireEvent.click(await screen.findByRole('button', { name: '模拟交卷' }));
    if (!quizHarness.complete) throw new Error('retry did not rewire LessonQuiz');
    act(() => {
      quizHarness.complete?.({ score: 100, correct: 5, total: 5, wrongQuestionIds: [] });
    });
    const retakeDialog = await screen.findByRole('dialog');
    expect(retakeDialog.querySelector('[data-mistake-review]')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '关闭' }));
    await screen.findByRole('button', { name: '重学本课' });
    // 重考不改首考掌握度：首考 40 仍为待复习，完成页主 CTA 仍是重练小测，下一课保持可点
    expect(screen.getByRole('button', { name: '重练小测' }).className).toContain('btn-brass');
    expect(screen.getByRole('button', { name: /下一课/ }).hasAttribute('disabled')).toBe(false);
  });

  it('关闭纸条后在完成页点击『重练小测』同样直达测验', async () => {
    const complete = await reachQuiz();
    act(() => {
      complete({ score: 40, correct: 2, total: 5, wrongQuestionIds: [] });
    });
    await screen.findByRole('dialog');
    fireEvent.click(screen.getByRole('button', { name: '关闭' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    fireEvent.click(screen.getByRole('button', { name: '重练小测' }));
    expect(await screen.findByRole('button', { name: '模拟交卷' })).toBeTruthy();
    expect(screen.getByText('课后测验')).toBeTruthy();
  });
});
