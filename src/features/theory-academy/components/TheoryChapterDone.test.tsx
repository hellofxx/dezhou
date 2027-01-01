/**
 * 章末完成态返回收敛回归（B1-1 来源感知返回）。
 *
 * 覆盖：① 双返回（「回到课程枢纽」直链 + 「返回目录」）收敛为单一来源感知返回按钮；
 * ② backLabel 覆盖文案、缺省回退章节目录文案；③ 重考 / 检查点入口仍保留。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { MotionGlobalConfig } from 'framer-motion';
import i18n from '@/i18n/config';
import { findChapterById, findLevelByChapterId } from '../utils/theoryProgress';
import { getNextChapterSummary } from '../utils/theoryMeta';
import type { TheoryChapterSummary } from '../types';
import { TheoryChapterDone } from './TheoryChapterDone';

MotionGlobalConfig.skipAnimations = true;

const CHAPTER_ID = 't1-combinatorics';
const chapter = findChapterById(CHAPTER_ID)!;
const level = findLevelByChapterId(CHAPTER_ID)!;
const NEXT_CHAPTER = getNextChapterSummary(CHAPTER_ID) as TheoryChapterSummary;

let container: HTMLDivElement;
let root: Root;

type MountOverrides = {
  backLabel?: string;
  onRetry?: () => void;
  onTransferPractice?: () => void;
  result?: { score: number; correct: number; total: number } | null;
  firstScore?: number;
  attemptCount?: number;
  wrongQuestionIds?: readonly string[];
  nextChapter?: TheoryChapterSummary;
  nextChapterUnlocked?: boolean;
};

async function mount(overrides: MountOverrides = {}) {
  await act(async () => {
    root.render(
      <MemoryRouter>
        <TheoryChapterDone
          result={overrides.result === undefined ? { score: 80, correct: 4, total: 5 } : overrides.result}
          chapter={chapter}
          level={level}
          levelCompleted
          nextChapter={overrides.nextChapter}
          nextChapterUnlocked={overrides.nextChapterUnlocked ?? false}
          onRetry={overrides.onRetry ?? (() => {})}
          onBackToChapters={() => {}}
          {...(overrides.onTransferPractice === undefined ? {} : { onTransferPractice: overrides.onTransferPractice })}
          {...(overrides.backLabel === undefined ? {} : { backLabel: overrides.backLabel })}
          {...(overrides.firstScore === undefined ? {} : { firstScore: overrides.firstScore })}
          {...(overrides.attemptCount === undefined ? {} : { attemptCount: overrides.attemptCount })}
          {...(overrides.wrongQuestionIds === undefined ? {} : { wrongQuestionIds: overrides.wrongQuestionIds })}
        />
      </MemoryRouter>,
    );
  });
}

function buttons(): HTMLButtonElement[] {
  return Array.from(container.querySelectorAll('button'));
}

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  void i18n.changeLanguage('zh');
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  void i18n.changeLanguage('zh');
});

describe('TheoryChapterDone 返回收敛', () => {
  it('只保留单一来源感知返回按钮，不再有 /lesson 直链', async () => {
    await mount({ backLabel: '返回课程目录' });
    // 原「回到课程枢纽」直链已删除（返回目标由来源 state 解析）
    const lessonLinks = Array.from(container.querySelectorAll('a')).filter(
      (a) => a.getAttribute('href') === '/lesson',
    );
    expect(lessonLinks).toHaveLength(0);
    const back = buttons().filter((b) => (b.textContent ?? '').includes('返回课程目录'));
    expect(back).toHaveLength(1);
  });

  it('缺省 backLabel 回退章节目录文案', async () => {
    await mount();
    expect(
      buttons().some((b) =>
        (b.textContent ?? '').includes(i18n.t('theory.chapterView.backToChapters')),
      ),
    ).toBe(true);
  });

  it('重考与检查点入口保留', async () => {
    let retried = 0;
    await mount({ backLabel: '返回课程目录', onRetry: () => { retried += 1; } });
    const retry = buttons().find((b) =>
      (b.textContent ?? '').includes(i18n.t('theory.retryQuiz')),
    );
    expect(retry).toBeDefined();
    await act(async () => {
      (retry as HTMLButtonElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(retried).toBe(1);
    const checkpoint = Array.from(container.querySelectorAll('a')).find((a) =>
      (a.getAttribute('href') ?? '').includes('/theory/checkpoint/'),
    );
    expect(checkpoint).toBeDefined();
  });
});
describe('TheoryChapterDone 掌握度反馈', () => {
  it.each([
    { score: 80, state: 'mastered', title: '本章已掌握', badge: '掌握度：已掌握', tone: 'text-[var(--poker-success)]' },
    { score: 79, state: 'passing', title: '通过，继续巩固', badge: '掌握度：通过', tone: 'text-[var(--brass-bright)]' },
    { score: 60, state: 'passing', title: '通过，继续巩固', badge: '掌握度：通过', tone: 'text-[var(--brass-bright)]' },
    { score: 59, state: 'needsReview', title: '待复习，先补薄弱点', badge: '掌握度：待复习', tone: 'text-[var(--poker-terra-bright)]' },
  ])('首次 $score 分 → $state', async ({ score, state, title, badge, tone }) => {
    await mount({ result: { score, correct: 4, total: 5 }, firstScore: score });
    const panel = container.querySelector<HTMLElement>('[data-mastery-state]');
    expect(panel?.getAttribute('data-mastery-state')).toBe(state);
    expect(panel?.querySelector('h2')?.textContent).toBe(title);
    expect(panel?.textContent).toContain(badge);
    expect(panel?.querySelector('svg')?.getAttribute('class')).toContain(tone);
    if (score < 80) expect(panel?.textContent).not.toContain('本章已掌握');
  });

  it('重考 100 分不刷新首考 60 分的通过结论，并并列展示首考与本次成绩', async () => {
    await mount({ result: { score: 100, correct: 5, total: 5 }, firstScore: 60, attemptCount: 2 });
    const panel = container.querySelector<HTMLElement>('[data-mastery-state]');
    const text = panel?.textContent ?? '';
    expect(panel?.getAttribute('data-mastery-state')).toBe('passing');
    expect(panel?.querySelector('h2')?.textContent).toBe('通过，继续巩固');
    expect(text).toContain('本次得分 100 分');
    expect(text).toContain('首考 60 分');
    expect(text).toContain('重考只作练习；掌握度仍按首次正式小测成绩判定。');
    expect(text).not.toContain('本章已掌握');
  });

  it.each([60, 79])('通过（首考 %i 分）时下一章为主 CTA，重考金属次级并保持可点击', async (score) => {
    await mount({
      result: { score, correct: 4, total: 5 },
      firstScore: score,
      nextChapter: NEXT_CHAPTER,
      nextChapterUnlocked: true,
    });
    const retry = buttons().find((b) => (b.textContent ?? '').includes(i18n.t('theory.retryQuiz')));
    const next = buttons().find((b) => (b.textContent ?? '').includes('下一章'));
    expect(next).toBeDefined();
    expect(next?.disabled).toBe(false);
    expect(next?.className).toContain('btn-brass');
    expect(retry).toBeDefined();
    expect(retry?.disabled).toBe(false);
    expect(retry?.className).toContain('btn-metal');
    expect(retry?.className).not.toContain('btn-brass');
    const labels = buttons().map((item) => item.textContent ?? '');
    expect(labels.findIndex((text) => text.includes('下一章'))).toBeLessThan(
      labels.findIndex((text) => text.includes(i18n.t('theory.retryQuiz'))),
    );
  });

  it('通过但下一章未解锁时，重考升为主 CTA 且不伪造下一章按钮', async () => {
    await mount({
      result: { score: 70, correct: 4, total: 5 },
      firstScore: 70,
      nextChapter: NEXT_CHAPTER,
      nextChapterUnlocked: false,
    });
    const retry = buttons().find((b) => (b.textContent ?? '').includes(i18n.t('theory.retryQuiz')));
    expect(retry?.className).toContain('btn-brass');
    expect(buttons().some((b) => (b.textContent ?? '').includes('下一章'))).toBe(false);
    expect(container.textContent).toContain(NEXT_CHAPTER.title);
  });

  it('待复习（首考 59 分）时重考为主 CTA，下一章 outline 降级但仍可点击', async () => {
    await mount({
      result: { score: 59, correct: 3, total: 5 },
      firstScore: 59,
      nextChapter: NEXT_CHAPTER,
      nextChapterUnlocked: true,
    });
    const retry = buttons().find((b) => (b.textContent ?? '').includes(i18n.t('theory.retryQuiz')));
    const next = buttons().find((b) => (b.textContent ?? '').includes('下一章'));
    expect(retry?.className).toContain('btn-brass');
    expect(next).toBeDefined();
    expect(next?.disabled).toBe(false);
    expect(next?.className).not.toContain('btn-brass');
    expect(next?.className).toContain('border');
    const labels = buttons().map((item) => item.textContent ?? '');
    expect(labels.findIndex((text) => text.includes(i18n.t('theory.retryQuiz')))).toBeLessThan(
      labels.findIndex((text) => text.includes('下一章')),
    );
  });

  it('已掌握时下一章为主 CTA，重考降级', async () => {
    await mount({
      result: { score: 80, correct: 4, total: 5 },
      firstScore: 80,
      nextChapter: NEXT_CHAPTER,
      nextChapterUnlocked: true,
    });
    const retry = buttons().find((b) => (b.textContent ?? '').includes(i18n.t('theory.retryQuiz')));
    const next = buttons().find((b) => (b.textContent ?? '').includes('下一章'));
    expect(next?.className).toContain('btn-brass');
    expect(retry?.className).not.toContain('btn-brass');
    expect(retry?.className).not.toContain('btn-metal');
    expect(retry?.disabled).toBe(false);
  });

  it('下一章未解锁时仍只显示锁定入口，不伪造可点击下一章', async () => {
    await mount({
      result: { score: 59, correct: 3, total: 5 },
      firstScore: 59,
      nextChapter: NEXT_CHAPTER,
      nextChapterUnlocked: false,
    });
    expect(buttons().some((b) => (b.textContent ?? '').includes('下一章'))).toBe(false);
    expect(container.textContent).toContain(NEXT_CHAPTER.title);
  });
});

describe('TheoryChapterDone 本轮错题复盘', () => {
  it('显示本轮错题，默认折叠，展开后给出正确答案与解析', async () => {
    const wrong = chapter.quiz[0]!;
    const correct = wrong.options[wrong.correctIndex];
    if (!correct) throw new Error('correct option missing');
    await mount({
      result: { score: 60, correct: 3, total: 5 },
      firstScore: 60,
      wrongQuestionIds: [wrong.id],
    });

    const review = container.querySelector<HTMLElement>('[data-mistake-review]');
    if (!review) throw new Error('mistake review missing');
    expect(review.textContent).toContain('错题复盘');
    expect(review.textContent).toContain(wrong.question);
    expect(review.textContent).not.toContain('正确答案：');

    const reveal = Array.from(review.querySelectorAll('button')).find((button) =>
      (button.textContent ?? '').includes('查看第 1 题解析'),
    );
    expect(reveal?.getAttribute('aria-expanded')).toBe('false');
    if (!reveal) throw new Error('review reveal button missing');
    act(() => {
      reveal.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(reveal.getAttribute('aria-expanded')).toBe('true');
    expect(review.textContent).toContain(`正确答案：${correct}`);
    expect(review.textContent).toContain(wrong.explanation);
  });

  it('全对或本轮错题不在章节题库中时不渲染复盘', async () => {
    await mount({ wrongQuestionIds: [] });
    expect(container.querySelector('[data-mistake-review]')).toBeNull();

    await mount({ wrongQuestionIds: ['missing-question'] });
    expect(container.querySelector('[data-mistake-review]')).toBeNull();
  });
});

describe('TheoryChapterDone 5 题迁移速训入口', () => {
  const TRANSFER_LABEL = '5 题速训：换个情境检验';

  it.each([
    { score: 60, state: 'passing' },
    { score: 80, state: 'mastered' },
  ])('$state（$score 分）显示安静入口并触发回调，不抢主 CTA', async ({ score, state }) => {
    let called = 0;
    await mount({
      result: { score, correct: 4, total: 5 },
      firstScore: score,
      nextChapter: NEXT_CHAPTER,
      nextChapterUnlocked: true,
      onTransferPractice: () => { called += 1; },
    });
    expect(container.querySelector('[data-mastery-state]')?.getAttribute('data-mastery-state')).toBe(state);
    const entry = buttons().find((b) => (b.textContent ?? '').includes(TRANSFER_LABEL));
    expect(entry).toBeDefined();
    expect(entry?.className).toContain('btn-quiet');
    expect(entry?.className).not.toContain('btn-brass');
    expect(entry?.className).toContain('min-h-11');
    expect(entry?.className).toContain('whitespace-normal');
    // 下一章仍是唯一主 CTA；安静入口排在主按钮组（重考）之后
    expect(buttons().find((b) => (b.textContent ?? '').includes('下一章'))?.className).toContain('btn-brass');
    const labels = buttons().map((b) => b.textContent ?? '');
    expect(labels.findIndex((text) => text.includes(i18n.t('theory.retryQuiz'))))
      .toBeLessThan(labels.findIndex((text) => text.includes(TRANSFER_LABEL)));
    await act(async () => {
      entry?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(called).toBe(1);
  });

  it('待复习（59 分）不显示迁移入口', async () => {
    await mount({
      result: { score: 59, correct: 3, total: 5 },
      firstScore: 59,
      onTransferPractice: () => {},
    });
    expect(buttons().some((b) => (b.textContent ?? '').includes(TRANSFER_LABEL))).toBe(false);
  });

  it('未注入回调时不显示迁移入口', async () => {
    await mount({ result: { score: 80, correct: 4, total: 5 }, firstScore: 80 });
    expect(buttons().some((b) => (b.textContent ?? '').includes(TRANSFER_LABEL))).toBe(false);
  });

  it('没有成绩（未测）时不显示迁移入口', async () => {
    await mount({ result: null, onTransferPractice: () => {} });
    expect(buttons().some((b) => (b.textContent ?? '').includes(TRANSFER_LABEL))).toBe(false);
  });
});
