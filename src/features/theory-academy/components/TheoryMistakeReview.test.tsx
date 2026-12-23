import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { act } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import i18n from '@/i18n/config';
import { loadAllTheoryContent, preloadI18n } from '@/i18n/preload';
import { findChapterById } from '../utils/theoryProgress';
import { TheoryMistakeReview } from './TheoryMistakeReview';
import type { TheoryChapter } from '../types';

let chapter: TheoryChapter;

beforeAll(async () => {
  const found = findChapterById('t1-combinatorics');
  if (!found) throw new Error('t1-combinatorics fixture missing');
  chapter = found;
  expect(chapter.quiz.length).toBeGreaterThanOrEqual(3);
  await preloadI18n(['theory'], 'en');
  await loadAllTheoryContent('en');
});

afterEach(async () => {
  cleanup();
  if (i18n.language !== 'zh') {
    await act(async () => {
      await i18n.changeLanguage('zh');
    });
  }
});

describe('TheoryMistakeReview 错题复盘', () => {
  it('按本轮顺序去重展示有效错题，再按需展开正确答案与解析', () => {
    const [q0, q1, q2] = chapter.quiz;
    if (!q0 || !q1 || !q2) throw new Error('quiz fixture too small');

    render(
      <TheoryMistakeReview
        wrongQuestionIds={[q1.id, 'missing-question', q0.id, q1.id]}
        questions={chapter.quiz}
      />,
    );

    const section = document.querySelector<HTMLElement>('[data-mistake-review]');
    if (!section) throw new Error('mistake review section missing');
    const heading = within(section).getByRole('heading', { level: 3 });
    expect(heading.id).toBe(section.getAttribute('aria-labelledby'));
    expect(heading.textContent).toContain('错题复盘');
    expect(within(section).getByText('共 2 道')).toBeTruthy();

    const items = within(section).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]?.textContent).toContain(q1.question);
    expect(items[1]?.textContent).toContain(q0.question);
    expect(section.textContent).not.toContain(q2.question);
    expect(section.textContent).not.toContain(q1.explanation);
    expect(section.textContent).not.toContain(q0.explanation);

    const reveal = within(section).getByRole('button', { name: '查看第 1 题解析' });
    expect(reveal.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(reveal);
    expect(reveal.getAttribute('aria-expanded')).toBe('true');
    const panel = document.getElementById(reveal.getAttribute('aria-controls') ?? '');
    expect(panel?.textContent).toContain(`正确答案：${q1.options[q1.correctIndex]}`);
    expect(panel?.textContent).toContain(q1.explanation);
    expect(panel?.textContent).not.toContain(q0.explanation);
  });

  it('无错题、仅未知 id 或空题库时不渲染', () => {
    const [q0] = chapter.quiz;
    if (!q0) throw new Error('quiz fixture missing');
    const cases = [
      { wrongIds: [] as string[], questions: chapter.quiz },
      { wrongIds: ['missing-question'], questions: chapter.quiz },
      { wrongIds: [q0.id], questions: [] },
    ];
    for (const item of cases) {
      const { container, unmount } = render(
        <TheoryMistakeReview wrongQuestionIds={item.wrongIds} questions={item.questions} />,
      );
      expect(container.querySelector('[data-mistake-review]')).toBeNull();
      expect(container.textContent).toBe('');
      unmount();
    }
  });

  it('英文环境使用英文复盘文案并解析英文题面、正确答案与解析', async () => {
    const wrong = chapter.quiz[0]!;
    await act(async () => {
      await i18n.changeLanguage('en');
    });

    render(<TheoryMistakeReview wrongQuestionIds={[wrong.id]} questions={chapter.quiz} />);
    const section = document.querySelector<HTMLElement>('[data-mistake-review]');
    if (!section) throw new Error('English mistake review section missing');
    expect(screen.getByRole('heading', { name: /Review mistakes/ })).toBeTruthy();
    expect(screen.getByText('1 to review')).toBeTruthy();
    expect(
      screen.getByText('Try each question again first, then reveal the correct option and explanation.'),
    ).toBeTruthy();

    const questionText = i18n.t(`theory.quiz.${wrong.id}.question`, { defaultValue: wrong.question });
    const answerText = i18n.t(`theory.quiz.${wrong.id}.options.${wrong.correctIndex}`, {
      defaultValue: wrong.options[wrong.correctIndex] ?? '',
    });
    const explanationText = i18n.t(`theory.quiz.${wrong.id}.explanation`, {
      defaultValue: wrong.explanation,
    });
    expect(section.textContent).toContain(questionText);
    expect(section.textContent).not.toContain(wrong.explanation);

    fireEvent.click(within(section).getByRole('button', { name: 'Show explanation for question 1' }));
    expect(section.textContent).toContain(`Correct answer: ${answerText}`);
    expect(section.textContent).toContain(explanationText);
  });
});
