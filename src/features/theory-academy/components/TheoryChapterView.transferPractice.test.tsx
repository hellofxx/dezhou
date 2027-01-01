/**
 * TheoryChapterView 完成页 → 5 题迁移速训入口接线回归。
 *
 * 覆盖：① 通过/已掌握完成态渲染安静入口（quiet，非主 CTA）并由 TheoryChapterView 注入
 * navigate → `/quick?quick=true&mode=mixed`；② 待复习完成态不显示入口。
 * 使用真实题库与真实 TheoryQuiz（对齐 TheoryChapterView.srs.test.tsx 模式）。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { MotionGlobalConfig } from 'framer-motion';
import i18n from '@/i18n/config';
import TheoryChapterView from './TheoryChapterView';
import { useProgressStore } from '@/features/progress/store';
import { useTheoryStore } from '../store';
import { findChapterById } from '../utils/theoryProgress';
import { orderTheoryQuizQuestion } from '../utils/quizOrder';
import { drawQuizQuestions, getQuizDrawSize } from '../utils/quizDraw';
import { resolveTheoryQuizQuestion } from '../utils/contentKeys';

MotionGlobalConfig.skipAnimations = true;

const CHAPTER_ID = 't1-combinatorics';
const chapter = findChapterById(CHAPTER_ID)!;
const TRANSFER_LABEL = '5 题速训：换个情境检验';

function QuickProbe() {
  const location = useLocation();
  return <div data-testid="quick-route">{`${location.pathname}${location.search}`}</div>;
}

function displayedQuestions(attemptNumber = 1) {
  const t = i18n.t.bind(i18n);
  const resolved = chapter.quiz.map((q) => resolveTheoryQuizQuestion(t, q));
  const drawn = drawQuizQuestions(resolved, {
    chapterId: CHAPTER_ID,
    attemptNumber,
    size: getQuizDrawSize(chapter.level),
  });
  return drawn.map((q) => orderTheoryQuizQuestion(q));
}

function buttons(container: HTMLElement): HTMLButtonElement[] {
  return Array.from(container.querySelectorAll('button'));
}

async function waitUntil(predicate: () => boolean, hint: string, timeoutMs = 3000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (predicate()) return;
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
  }
  throw new Error(`等待超时：${hint}`);
}

async function clickByText(container: HTMLElement, text: string) {
  let btn: HTMLButtonElement | undefined;
  await waitUntil(
    () => {
      btn = buttons(container).find((b) => (b.textContent ?? '').includes(text));
      return !!btn;
    },
    `按钮「${text}」（现有：${JSON.stringify(buttons(container).map((b) => b.textContent))}）`,
  );
  await act(async () => {
    btn!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
}

async function runQuiz(container: HTMLElement, wrongIds: string[], attemptNumber = 1) {
  const questions = displayedQuestions(attemptNumber);
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i]!;
    const wantWrong = wrongIds.includes(q.id);
    const target = wantWrong ? (q.correctIndex + 1) % q.options.length : q.correctIndex;
    await clickByText(container, q.options[target]!);
    await clickByText(container, i < questions.length - 1 ? '下一题' : '查看结果');
  }
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
}

describe('TheoryChapterView 完成页 5 题迁移速训入口', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    useProgressStore.setState({ reviewItems: [] });
    useTheoryStore.getState().resetProgress();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  async function mountView() {
    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={[`/theory/chapter/${CHAPTER_ID}`]}>
          <Routes>
            <Route path="/theory/chapter/:chapterId" element={<TheoryChapterView />} />
            <Route path="/quick" element={<QuickProbe />} />
          </Routes>
        </MemoryRouter>,
      );
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
  }

  it('已掌握完成态点击安静入口跳转 QuickDrill mixed 模式', async () => {
    await mountView();
    await clickByText(container, '进入章末小测');
    await runQuiz(container, [], 1);
    await waitUntil(
      () => buttons(container).some((b) => (b.textContent ?? '').includes(TRANSFER_LABEL)),
      `完成态按钮「${TRANSFER_LABEL}」`,
    );
    const entry = buttons(container).find((b) => (b.textContent ?? '').includes(TRANSFER_LABEL));
    expect(entry?.className).toContain('btn-quiet');
    expect(entry?.className).not.toContain('btn-brass');
    expect(entry?.className).toContain('min-h-11');
    await clickByText(container, TRANSFER_LABEL);
    await waitUntil(
      () => container.querySelector('[data-testid="quick-route"]') !== null,
      'QuickDrill 路由',
    );
    expect(container.querySelector('[data-testid="quick-route"]')?.textContent).toBe(
      '/quick?quick=true&mode=mixed',
    );
  });

  it('待复习完成态不显示迁移入口', async () => {
    await mountView();
    const wrongIds = displayedQuestions(1).map((q) => q.id).slice(0, 3);
    await clickByText(container, '进入章末小测');
    await runQuiz(container, wrongIds, 1);
    await waitUntil(
      () => container.querySelector('[data-mastery-state]')?.getAttribute('data-mastery-state') === 'needsReview',
      '待复习完成态',
    );
    expect(buttons(container).some((b) => (b.textContent ?? '').includes(TRANSFER_LABEL))).toBe(false);
  });
});

