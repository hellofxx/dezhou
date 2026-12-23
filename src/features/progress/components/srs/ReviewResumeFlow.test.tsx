import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import { useMemo } from 'react';
import ReviewSession from './ReviewSession';
import ReviewResumeBanner from '@/layouts/ReviewResumeBanner';
import { useReviewSessionResume } from '../../hooks/useReviewSessionResume';
import { readReviewResume } from '@/shared/utils/reviewResume';
import { DEFAULT_STREAK_STATE, useProgressStore } from '../../store';
import { progressCommands } from '../../api';
import { getTodayReviewItems, type ReviewItem } from '@/shared/utils/spacedRepetition';

/**
 * 回源续航集成：首页弹层 → 来源页 banner → 续轮首页 → 总结/关闭。
 * 路由探针验证导航类型（首次回源 PUSH，续轮再回源/回首页 REPLACE），
 * 避免把「回到 /」误当成恢复了同一轮，或把旧快照压进 history。
 */
function mcItem(id: string): ReviewItem {
  return {
    id,
    label: '翻前位置的力量',
    category: 'range',
    easeFactor: 2.5,
    interval: 1,
    repetitions: 0,
    nextReviewDate: '2026-01-01',
    metadata: {
      front: '第一题：BTN 面对 UTG 开池，AKs 该如何行动？',
      route: '/lesson/l1-basics',
      options: [
        { text: '加注', isCorrect: true, explanation: 'AKs 有强阻断牌，适合再加注' },
        { text: '弃牌', isCorrect: false, explanation: '面对 UTG 开池弃掉 AKs 会损失大量权益' },
      ],
    },
  };
}

function selfEvalItem(id: string): ReviewItem {
  return {
    id,
    label: '再加注的定义',
    category: 'strategy',
    easeFactor: 2.5,
    interval: 1,
    repetitions: 0,
    nextReviewDate: '2026-01-01',
    metadata: { front: '第二题：什么是 3-bet？', back: '面对开池再加注', route: '/lesson/l1-basics' },
  };
}

function LocationProbe() {
  const location = useLocation();
  const navigationType = useNavigationType();
  return (
    <>
      <span data-testid="flow-path">{location.pathname}</span>
      <span data-testid="flow-nav">{navigationType}</span>
      <span data-testid="flow-state">{location.state == null ? 'none' : 'has'}</span>
    </>
  );
}

/** 复刻 JourneyHome 的接线：store 实时派生今日队列，hook 管弹层与恢复。 */
function HomeRoute() {
  const { reviewSessionProps, openReviewSession } = useReviewSessionResume();
  const reviewItems = useProgressStore((s) => s.reviewItems);
  const todayItems = useMemo(() => getTodayReviewItems(reviewItems), [reviewItems]);
  return (
    <div>
      <button type="button" onClick={openReviewSession}>打开今日复习</button>
      <span data-testid="home-resume">{reviewSessionProps.resume ? 'yes' : 'no'}</span>
      <ReviewSession {...reviewSessionProps} initialItems={todayItems} />
      <LocationProbe />
    </div>
  );
}

function SourceRoute() {
  const location = useLocation();
  const snapshot = readReviewResume(location.state);
  return (
    <main>
      <h1>来源课程页</h1>
      {snapshot ? <ReviewResumeBanner snapshot={snapshot} /> : <p>无续轮提示</p>}
      <LocationProbe />
    </main>
  );
}

function renderFlow() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<HomeRoute />} />
        <Route path="/lesson/l1-basics" element={<SourceRoute />} />
      </Routes>
    </MemoryRouter>,
  );
}

function seedTwoDueItems() {
  useProgressStore.setState({ reviewItems: [mcItem('flow-mc-1'), selfEvalItem('flow-self-2')] });
}

async function fillSecondAsForgot() {
  fireEvent.click(await screen.findByText('显示答案'));
  fireEvent.click(screen.getByText('不记得'));
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  useProgressStore.setState({ reviewItems: [], streak: { ...DEFAULT_STREAK_STATE } });
});

describe('ReviewSession 回源续航集成', () => {
  it('作答一半回来源，继续本轮恢复同题反馈，完成结算后清掉导航快照', async () => {
    seedTwoDueItems();
    const recordLearningAnswer = vi.spyOn(progressCommands, 'recordLearningAnswer');
    const completeLearning = vi.spyOn(progressCommands, 'completeLearning');
    renderFlow();

    fireEvent.click(screen.getByRole('button', { name: '打开今日复习' }));
    expect(screen.getByText('1 / 2')).toBeTruthy();
    fireEvent.click(screen.getByText('弃牌'));
    expect(screen.getByText('没关系，这题会再次出现。先回看来源，把思路理顺。')).toBeTruthy();
    expect(recordLearningAnswer).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText('回看来源'));
    expect(screen.getByTestId('flow-path').textContent).toBe('/lesson/l1-basics');
    expect(screen.getByTestId('flow-nav').textContent).toBe('PUSH');
    expect(screen.getByTestId('flow-state').textContent).toBe('has');
    expect(screen.getByText('本轮复习尚未结束')).toBeTruthy();
    expect(screen.getByText('已作答 1 / 2 题。看过来源后，回到原题继续。')).toBeTruthy();
    expect(screen.getByRole('button', { name: '继续本轮复习' })).toBeTruthy();
    expect(recordLearningAnswer).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: '继续本轮复习' }));
    expect(screen.getByTestId('flow-path').textContent).toBe('/');
    expect(screen.getByTestId('flow-nav').textContent).toBe('REPLACE');
    expect(screen.getByTestId('home-resume').textContent).toBe('yes');
    expect(screen.getByText('1 / 2')).toBeTruthy();
    expect(screen.getByText('没关系，这题会再次出现。先回看来源，把思路理顺。')).toBeTruthy();
    expect(screen.getByText('弃牌').closest('button')?.hasAttribute('disabled')).toBe(true);
    expect(recordLearningAnswer).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText('下一题'));
    expect(screen.getByText('2 / 2')).toBeTruthy();
    expect(await screen.findByText('第二题：什么是 3-bet？')).toBeTruthy();
    await fillSecondAsForgot();
    expect(recordLearningAnswer).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByText('完成复习'));

    expect(completeLearning).toHaveBeenCalledTimes(1);
    expect(screen.getByText('今日复习已完成 ✓')).toBeTruthy();
    expect(screen.getByText('保持节奏，记忆会更牢固')).toBeTruthy();
    expect(screen.getByTestId('home-resume').textContent).toBe('no');
    expect(screen.getByTestId('flow-state').textContent).toBe('none');
    expect(screen.getByTestId('flow-path').textContent).toBe('/');

    fireEvent.click(screen.getByRole('button', { name: '确认' }));
    expect(screen.queryByText('今日复习已完成 ✓')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '打开今日复习' }));
    expect(screen.getByText('今天没有待复习的内容，下次训练后再来吧！')).toBeTruthy();
  });

  it('续轮中再次回看来源走 REPLACE，并保存更新后的第二题快照', async () => {
    seedTwoDueItems();
    renderFlow();
    fireEvent.click(screen.getByRole('button', { name: '打开今日复习' }));
    fireEvent.click(screen.getByText('弃牌'));
    fireEvent.click(screen.getByText('回看来源'));
    fireEvent.click(screen.getByRole('button', { name: '继续本轮复习' }));
    fireEvent.click(screen.getByText('下一题'));
    await fillSecondAsForgot();
    fireEvent.click(screen.getByText('回看来源'));

    expect(screen.getByTestId('flow-path').textContent).toBe('/lesson/l1-basics');
    expect(screen.getByTestId('flow-nav').textContent).toBe('REPLACE');
    expect(screen.getByText('已作答 2 / 2 题。看过来源后，回到原题继续。')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '继续本轮复习' }));
    expect(screen.getByTestId('flow-nav').textContent).toBe('REPLACE');
    expect(screen.getByText('2 / 2')).toBeTruthy();
    expect(screen.getByText('没关系，这题会再次出现。先回看来源，把思路理顺。')).toBeTruthy();
    expect(screen.getByText('完成复习')).toBeTruthy();
  });

  it('续轮弹层中途关闭即清导航快照，再次打开是新会话而非恢复旧反馈', () => {
    seedTwoDueItems();
    renderFlow();
    fireEvent.click(screen.getByRole('button', { name: '打开今日复习' }));
    fireEvent.click(screen.getByText('弃牌'));
    fireEvent.click(screen.getByText('回看来源'));
    fireEvent.click(screen.getByRole('button', { name: '继续本轮复习' }));
    expect(screen.getByTestId('home-resume').textContent).toBe('yes');

    fireEvent.click(screen.getByRole('button', { name: '关闭' }));
    expect(screen.queryByText('今日复习')).toBeNull();
    expect(screen.getByTestId('home-resume').textContent).toBe('no');
    expect(screen.getByTestId('flow-state').textContent).toBe('none');
    expect(screen.getByTestId('flow-nav').textContent).toBe('REPLACE');

    fireEvent.click(screen.getByRole('button', { name: '打开今日复习' }));
    expect(screen.getByText('1 / 1')).toBeTruthy();
    expect(screen.getByText('第二题：什么是 3-bet？')).toBeTruthy();
    expect(screen.queryByText('没关系，这题会再次出现。先回看来源，把思路理顺。')).toBeNull();
  });
});
