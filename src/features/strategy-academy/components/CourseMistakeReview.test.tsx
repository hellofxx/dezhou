import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { act } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import i18n from '@/i18n/config';
import { preloadI18n } from '@/i18n/preload';
import { loadAcademyCoursesForLesson } from '@/i18n/academyCourse';
import CourseMistakeReview from './CourseMistakeReview';
import { loadAcademyLessonsForLevel } from '../data/lessons/loaders';
import type { Lesson } from '../types';

let lesson: Lesson;

beforeAll(async () => {
  const lessons = await loadAcademyLessonsForLevel(1);
  const found = lessons.find((item) => item.id === 'l1-bankroll');
  if (!found) throw new Error('l1-bankroll fixture missing');
  lesson = found;
  expect(lesson.quiz.length).toBeGreaterThanOrEqual(3);
  await preloadI18n(['academy'], 'en');
  await loadAcademyCoursesForLesson(lesson.id, 'en');
});

afterEach(async () => {
  cleanup();
  if (i18n.language !== 'zh') {
    await act(async () => {
      await i18n.changeLanguage('zh');
    });
  }
});

describe('CourseMistakeReview 错题复盘', () => {
  it('按本轮错题顺序去重展示有效错题，再按需展开对应答案与解析', () => {
    const [q0, q1, q2] = lesson.quiz;
    if (!q0 || !q1 || !q2) throw new Error('quiz fixture too small');

    render(
      <CourseMistakeReview
        wrongQuestionIds={[q1.id, 'missing-question', q0.id, q1.id]}
        questions={lesson.quiz}
      />,
    );

    const section = document.querySelector<HTMLElement>('[data-mistake-review]');
    if (!section) throw new Error('mistake review section missing');
    const heading = within(section).getByRole('heading', { level: 3 });
    expect(heading.id).toBe(section.getAttribute('aria-labelledby'));
    expect(heading.textContent).toContain('错题复盘');
    expect(within(section).getByText('共 2 道')).toBeTruthy();
    expect(within(section).getByText('先独立重做，再展开核对正确选项与解析。')).toBeTruthy();

    const items = within(section).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]?.textContent).toContain(q1.question);
    expect(items[1]?.textContent).toContain(q0.question);
    expect(section.textContent).not.toContain(q2.question);
    expect(section.textContent).not.toContain(q1.explanation);
    expect(section.textContent).not.toContain(q0.explanation);

    const first = within(section).getByRole('button', { name: '查看第 1 题解析' });
    expect(first.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(first);
    expect(first.getAttribute('aria-expanded')).toBe('true');
    const firstPanel = document.getElementById(first.getAttribute('aria-controls') ?? '');
    expect(firstPanel?.textContent).toContain(
      `正确答案：${q1.options[q1.correctIndex]}`,
    );
    expect(firstPanel?.textContent).toContain(q1.explanation);
    expect(firstPanel?.textContent).not.toContain(q0.explanation);

    const second = within(section).getByRole('button', { name: '查看第 2 题解析' });
    fireEvent.click(second);
    const secondPanel = document.getElementById(second.getAttribute('aria-controls') ?? '');
    expect(secondPanel?.textContent).toContain(
      `正确答案：${q0.options[q0.correctIndex]}`,
    );
    expect(secondPanel?.textContent).toContain(q0.explanation);
    expect(first.getAttribute('aria-expanded')).toBe('true');
  });

  it('无错题、仅未知 id 或空题库时不渲染', () => {
    const [q0] = lesson.quiz;
    if (!q0) throw new Error('quiz fixture missing');
    const cases = [
      { wrongIds: [] as string[], questions: lesson.quiz },
      { wrongIds: ['missing-question'], questions: lesson.quiz },
      { wrongIds: [q0.id], questions: [] },
    ];
    for (const item of cases) {
      const { container, unmount } = render(
        <CourseMistakeReview wrongQuestionIds={item.wrongIds} questions={item.questions} />,
      );
      expect(container.querySelector('[data-mistake-review]')).toBeNull();
      expect(container.textContent).toBe('');
      unmount();
    }
  });

  it('英文环境使用英文复盘文案并解析同一条题的英文题面、正确选项与解析', async () => {
    const [q0] = lesson.quiz;
    if (!q0) throw new Error('quiz fixture missing');
    await act(async () => {
      await i18n.changeLanguage('en');
    });

    render(<CourseMistakeReview wrongQuestionIds={[q0.id]} questions={lesson.quiz} />);
    const section = document.querySelector<HTMLElement>('[data-mistake-review]');
    if (!section) throw new Error('English mistake review section missing');
    const heading = screen.getByRole('heading', { name: /Review mistakes/ });
    expect(heading.textContent).toContain('1 to review');
    expect(screen.getByText('Try each question again first, then reveal the correct option and explanation.')).toBeTruthy();

    const questionText = i18n.t(`academy.lessonQuiz.${q0.id}.question`, { defaultValue: q0.question });
    const answerText = i18n.t(`academy.lessonQuiz.${q0.id}.options.${q0.correctIndex}`, {
      defaultValue: q0.options[q0.correctIndex] ?? '',
    });
    const explanationText = i18n.t(`academy.lessonQuiz.${q0.id}.explanation`, {
      defaultValue: q0.explanation,
    });
    expect(section.textContent).toContain(questionText);

    fireEvent.click(within(section).getByRole('button', { name: 'Show explanation for question 1' }));
    expect(section.textContent).toContain(`Correct answer: ${answerText}`);
    expect(section.textContent).toContain(explanationText);
  });
});
