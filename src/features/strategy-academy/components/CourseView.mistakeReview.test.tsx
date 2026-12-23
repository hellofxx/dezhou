import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import CourseView from './CourseView';
import { useAcademyStore } from '../store';
import { loadAcademyLessonsForLevel } from '../data/lessons/loaders';
import i18n from '@/i18n/config';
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

function localized(question: QuizQuestion, field: 'question' | 'explanation'): string {
  return i18n.t(`academy.lessonQuiz.${question.id}.${field}`, { defaultValue: question[field] });
}

describe('CourseView 错题复盘链路', () => {
  it('本轮错题进入结果纸条与完成页，关闭纸条后仍可展开正确选项和解析', async () => {
    const complete = await reachQuiz();
    const [secondId, firstId] = quizHarness.questionIds;
    if (!firstId || !secondId) throw new Error('quiz fixture too small');
    const first = bankrollLesson.quiz.find((question) => question.id === firstId);
    const second = bankrollLesson.quiz.find((question) => question.id === secondId);
    if (!first || !second) throw new Error('drawn questions missing from lesson');

    act(() => {
      complete({ score: 60, correct: 3, total: 5, wrongQuestionIds: [secondId, firstId] });
    });

    const dialog = await screen.findByRole('dialog');
    const dialogReview = dialog.querySelector<HTMLElement>('[data-mistake-review]');
    if (!dialogReview) throw new Error('result slip did not render mistake review');
    expect(within(dialogReview).getByRole('heading', { level: 3 }).textContent).toContain('错题复盘');
    expect(within(dialogReview).getByText('共 2 道')).toBeTruthy();
    const items = within(dialogReview).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]?.textContent).toContain(localized(second, 'question'));
    expect(items[1]?.textContent).toContain(localized(first, 'question'));
    expect(dialogReview.textContent).not.toContain(localized(first, 'explanation'));

    fireEvent.click(within(dialogReview).getByRole('button', { name: '查看第 1 题解析' }));
    expect(dialogReview.textContent).toContain(
      `正确答案：${second.options[second.correctIndex] ?? ''}`,
    );
    expect(dialogReview.textContent).toContain(localized(second, 'explanation'));

    fireEvent.click(screen.getByRole('button', { name: '关闭' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    const pageReview = document.querySelector<HTMLElement>('[data-mistake-review]');
    expect(pageReview).not.toBeNull();
    expect(pageReview?.textContent).toContain(localized(second, 'question'));
    expect(pageReview?.textContent).toContain('共 2 道');
  });

  it('全对不显示复盘；重学后再完成一轮也不残留上一轮错题', async () => {
    const complete = await reachQuiz();
    const [firstId] = quizHarness.questionIds;
    if (!firstId) throw new Error('quiz fixture missing');
    act(() => {
      complete({ score: 60, correct: 3, total: 5, wrongQuestionIds: [firstId] });
    });
    const firstDialog = await screen.findByRole('dialog');
    expect(firstDialog.querySelector('[data-mistake-review]')).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '关闭' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    fireEvent.click(screen.getByRole('button', { name: '重学本课' }));
    await waitFor(() => expect(screen.queryByText('课后测验')).toBeNull());

    fireEvent.click(await screen.findByText('完成学习'));
    await screen.findByRole('button', { name: '模拟交卷' });
    if (!quizHarness.complete) throw new Error('mock LessonQuiz onComplete was not rewired');
    act(() => {
      quizHarness.complete?.({ score: 100, correct: 5, total: 5, wrongQuestionIds: [] });
    });

    const secondDialog = await screen.findByRole('dialog');
    expect(secondDialog.querySelector('[data-mistake-review]')).toBeNull();
    expect(secondDialog.textContent).not.toContain('错题复盘');
    fireEvent.click(screen.getByRole('button', { name: '关闭' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(document.querySelector('[data-mistake-review]')).toBeNull();
  });
});
