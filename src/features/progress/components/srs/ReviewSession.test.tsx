import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import ReviewSession from './ReviewSession';
import { DEFAULT_STREAK_STATE, useProgressStore } from '../../store';
import { progressCommands } from '../../api';
import { getTodayReviewItems, getTodayString, type ReviewItem } from '@/shared/utils/spacedRepetition';
import { trainingEvents } from '@/features/progress/utils/completeLearning';
import type { TrainingRecord } from '@/shared/types/training';
import type { ReviewResumeSnapshot } from '@/shared/utils/reviewResume';

/**
 * ReviewSession 复习会话（jsdom）。
 *
 * 契约：
 * - 今日无到期项 → 空态弹窗；
 * - 三种渲染模式由 metadata 决定：options → 多选题、front/back → 自评、缺失 → 退化自评；
 * - 作答即经 processReview 写入 SRS（答对 repetitions+1，答错 repetitions 归零且 easeFactor 下降）；
 * - 队列推进到末题给出「完成复习」，总结页展示总题数 / 答对 / 正确率；
 * - 关闭走 onOpenChange(false)。
 *
 * 复习项 label / front / back / options 存的是 i18n key（语言中立载荷）；测试直接用
 * 中文原文充当 key，t() 未命中时原样回显，断言与渲染路径一致。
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
      front: 'BTN 面对 UTG 开池，AKs 该如何行动？',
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
    metadata: { front: '什么是 3-bet？', back: '面对开池再加注' },
  };
}

function minimalItem(id: string): ReviewItem {
  return {
    id,
    label: '底池赔率基本功',
    category: 'odds',
    easeFactor: 2.5,
    interval: 1,
    repetitions: 0,
    nextReviewDate: '2026-01-01',
  };
}

function LocationProbe() {
  return <span data-testid="location">{useLocation().pathname}</span>;
}

function storedItem(id: string): ReviewItem | undefined {
  return useProgressStore.getState().reviewItems.find((item) => item.id === id);
}

function renderSession(items: ReviewItem[]) {
  const onOpenChange = vi.fn();
  useProgressStore.setState({ reviewItems: items });
  const view = render(
    <MemoryRouter initialEntries={['/review']}>
      <ReviewSession open onOpenChange={onOpenChange} initialItems={items} />
      <LocationProbe />
    </MemoryRouter>,
  );
  return { ...view, onOpenChange };
}

/** 复刻 JourneyHome：父组件随 store 实时派生 initialItems。 */
function LiveReviewHarness({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const reviewItems = useProgressStore((s) => s.reviewItems);
  return (
    <MemoryRouter initialEntries={['/review']}>
      <ReviewSession
        open={open}
        onOpenChange={onOpenChange}
        initialItems={getTodayReviewItems(reviewItems)}
      />
    </MemoryRouter>
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  useProgressStore.setState({
    reviewItems: [],
    streak: { ...DEFAULT_STREAK_STATE },
  });
});

describe('ReviewSession 空态', () => {
  it('今日无待复习项时展示空态并可通过确认关闭', () => {
    const { baseElement, getByText, onOpenChange } = renderSession([]);

    expect(baseElement.textContent).toContain('今日复习已完成 ✓');
    expect(baseElement.textContent).toContain('今天没有待复习的内容，下次训练后再来吧！');

    fireEvent.click(getByText('确认'));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('显式空 initialItems 不回退 store 全量队列，仍展示空态', () => {
    const storeItem = mcItem('store-fallback');
    useProgressStore.setState({ reviewItems: [storeItem] });
    const onOpenChange = vi.fn();

    const { baseElement } = render(
      <MemoryRouter initialEntries={['/review']}>
        <ReviewSession open onOpenChange={onOpenChange} initialItems={[]} />
      </MemoryRouter>,
    );

    // 前提：store 里确有今日到期题（旧逻辑 initialItems.length > 0 会回退到这里）
    expect(getTodayReviewItems([storeItem])).toHaveLength(1);
    expect(baseElement.textContent).toContain('今日复习已完成 ✓');
    expect(baseElement.textContent).not.toContain('BTN 面对 UTG 开池，AKs 该如何行动？');
  });
});

describe('ReviewSession 多选题模式', () => {
  it('答对后展示选项解析，并把 SRS 推进一次', () => {
    const recordLearningAnswer = vi.spyOn(progressCommands, 'recordLearningAnswer');
    const item = mcItem('mc-1');
    const { baseElement, getByText } = renderSession([item]);

    expect(baseElement.textContent).toContain('1 / 1');
    expect(baseElement.textContent).toContain('BTN 面对 UTG 开池，AKs 该如何行动？');

    fireEvent.click(getByText('加注'));

    // 作答后给出解析与推进按钮
    expect(baseElement.textContent).toContain('AKs 有强阻断牌，适合再加注');
    expect(baseElement.textContent).toContain('完成复习');

    const updated = storedItem('mc-1');
    expect(updated?.repetitions).toBe(1);
    expect(updated?.nextReviewDate).not.toBe('2026-01-01');
    expect(updated?.metadata?.lastReviewedOn).toBe(getTodayString());
    expect(recordLearningAnswer).toHaveBeenCalledWith(expect.objectContaining({
      action: 'review',
      isCorrect: true,
      reviewItem: updated,
    }));
  });

  it('答错后 SRS 重置连续正确次数并下调难度因子', () => {
    const { getByText, baseElement } = renderSession([mcItem('mc-wrong')]);

    fireEvent.click(getByText('弃牌'));

    const updated = storedItem('mc-wrong');
    expect(updated?.repetitions).toBe(0);
    expect(updated?.easeFactor).toBeLessThan(2.5);
    // 作答后展示「所选项」的解析
    expect(baseElement.textContent).toContain('面对 UTG 开池弃掉 AKs 会损失大量权益');
  });
});

describe('ReviewSession 自评模式', () => {
  it('先显示答案再自评，「记得」写入 SRS', () => {
    const { baseElement, getByText } = renderSession([selfEvalItem('self-1')]);

    // 未显示答案：只有「显示答案」，没有自评按钮
    expect(baseElement.textContent).not.toContain('面对开池再加注');
    expect(baseElement.textContent).not.toContain('记得');

    fireEvent.click(getByText('显示答案'));

    expect(baseElement.textContent).toContain('面对开池再加注');
    expect(baseElement.textContent).toContain('答案');

    fireEvent.click(getByText('记得'));

    expect(storedItem('self-1')?.repetitions).toBe(1);
    expect(baseElement.textContent).toContain('完成复习');
  });

  it('「不记得」同样写入 SRS 并保留 easeFactor 下降', () => {
    const { getByText } = renderSession([selfEvalItem('self-2')]);

    fireEvent.click(getByText('显示答案'));
    fireEvent.click(getByText('不记得'));

    const updated = storedItem('self-2');
    expect(updated?.repetitions).toBe(0);
    expect(updated?.easeFactor).toBeLessThan(2.5);
  });
});

describe('ReviewSession 退化自评与队列推进', () => {
  it('metadata 缺失时退化为自评模式，仍可完成复习', () => {
    const { baseElement, getByText } = renderSession([minimalItem('min-1')]);

    expect(baseElement.textContent).toContain('请回忆该知识点的关键内容，自评是否记得。');

    fireEvent.click(getByText('显示答案'));
    fireEvent.click(getByText('记得'));

    expect(storedItem('min-1')?.repetitions).toBe(1);
    expect(baseElement.textContent).toContain('完成复习');
  });

  it('两题队列答完一题出现「下一题」，末题完成只计 Streak、不写训练记录/ELO/Emotion', () => {
    const recordTrainingDay = vi.spyOn(useProgressStore.getState(), 'recordTrainingDay');
    const completeLearning = vi.spyOn(progressCommands, 'completeLearning');
    const emitted: TrainingRecord[] = [];
    const unsubscribe = trainingEvents.subscribe((record) => emitted.push(record));
    const eloBefore = structuredClone(useProgressStore.getState().eloByVariant);
    const emotionBefore = structuredClone(useProgressStore.getState().emotion);
    // 两题同为自评模式：AnimatePresence mode="wait" 的退出动画在 jsdom 无帧推进，
    // 跨模式切换会留下空窗，故队列推进用同模式题目
    const items = [selfEvalItem('q1'), { ...selfEvalItem('q2'), metadata: { front: '什么是冷跟注？', back: '不开池直接跟注' } }];
    const { baseElement, getByText, onOpenChange } = renderSession(items);

    fireEvent.click(getByText('显示答案'));
    fireEvent.click(getByText('记得'));
    fireEvent.click(getByText('下一题'));

    expect(baseElement.textContent).toContain('2 / 2');
    expect(baseElement.textContent).toContain('什么是冷跟注？');

    fireEvent.click(getByText('显示答案'));
    fireEvent.click(getByText('不记得')); // 第二题答错 → 总结页正确率 50%
    fireEvent.click(getByText('完成复习'));

    // 总结页：2 题、答对 1 题、正确率 50%
    expect(baseElement.textContent).toContain('总题数2');
    expect(baseElement.textContent).toContain('答对1');
    expect(baseElement.textContent).toContain('正确率50%');

    expect(completeLearning).toHaveBeenCalledWith({ action: 'review' });
    expect(recordTrainingDay).toHaveBeenCalledTimes(1);
    expect(emitted).toEqual([]);
    expect(useProgressStore.getState().eloByVariant).toEqual(eloBefore);
    expect(useProgressStore.getState().emotion).toEqual(emotionBefore);
    unsubscribe();

    fireEvent.click(getByText('确认'));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

describe('ReviewSession 会话快照', () => {
  it('缺省 initialItems 时冻结 store 队列，单题答后仍可完成并记训练日', () => {
    const completeLearning = vi.spyOn(progressCommands, 'completeLearning');
    useProgressStore.setState({
      reviewItems: [mcItem('live-single')],
      streak: { ...DEFAULT_STREAK_STATE },
    });
    const { baseElement, getByText, queryByText } = render(
      <MemoryRouter initialEntries={['/review']}>
        <ReviewSession open onOpenChange={vi.fn()} />
      </MemoryRouter>,
    );

    fireEvent.click(getByText('加注'));

    expect(storedItem('live-single')?.nextReviewDate).not.toBe('2026-01-01');
    expect(queryByText('今天没有待复习的内容，下次训练后再来吧！')).toBeNull();
    expect(queryByText('完成复习')).not.toBeNull();
    expect(completeLearning).not.toHaveBeenCalled();

    fireEvent.click(getByText('完成复习'));

    expect(completeLearning).toHaveBeenCalledTimes(1);
    expect(completeLearning).toHaveBeenCalledWith({ action: 'review' });
    expect(useProgressStore.getState().streak).toMatchObject({
      currentStreak: 1,
      lastTrainingDate: getTodayString(),
    });
    expect(baseElement.textContent).toContain('总题数1');
  });

  it('生产式实时 initialItems 不收缩，多题必须答完快照全部题才可完成', () => {
    const completeLearning = vi.spyOn(progressCommands, 'completeLearning');
    const items = [
      selfEvalItem('live-q1'),
      { ...selfEvalItem('live-q2'), metadata: { front: '什么是冷跟注？', back: '不开池直接跟注' } },
    ];
    useProgressStore.setState({ reviewItems: items });
    const { baseElement, getByText, queryByText } = render(
      <LiveReviewHarness open onOpenChange={vi.fn()} />,
    );

    fireEvent.click(getByText('显示答案'));
    fireEvent.click(getByText('记得'));

    expect(queryByText('完成复习')).toBeNull();
    expect(queryByText('下一题')).not.toBeNull();
    expect(completeLearning).not.toHaveBeenCalled();

    fireEvent.click(getByText('下一题'));
    expect(baseElement.textContent).toContain('2 / 2');
    expect(baseElement.textContent).toContain('什么是冷跟注？');
    expect(queryByText('完成复习')).toBeNull();

    fireEvent.click(getByText('显示答案'));
    fireEvent.click(getByText('不记得'));
    expect(queryByText('完成复习')).not.toBeNull();
    expect(completeLearning).not.toHaveBeenCalled();

    fireEvent.click(getByText('完成复习'));
    expect(completeLearning).toHaveBeenCalledTimes(1);
    expect(baseElement.textContent).toContain('总题数2');
  });

  it('关闭重开时重新冻结最新队列并重置作答状态', () => {
    const onOpenChange = vi.fn();
    useProgressStore.setState({ reviewItems: [mcItem('before-close')] });
    const view = render(<LiveReviewHarness open onOpenChange={onOpenChange} />);

    fireEvent.click(view.getByText('加注'));
    expect(view.queryByText('完成复习')).not.toBeNull();

    view.rerender(<LiveReviewHarness open={false} onOpenChange={onOpenChange} />);
    act(() => {
      useProgressStore.setState({
        reviewItems: [{
          ...mcItem('after-reopen'),
          metadata: {
            ...mcItem('after-reopen').metadata,
            front: '重开后的新题',
          },
        }],
      });
    });
    view.rerender(<LiveReviewHarness open onOpenChange={onOpenChange} />);

    expect(view.baseElement.textContent).toContain('重开后的新题');
    expect(view.baseElement.textContent).toContain('1 / 1');
    expect(view.queryByText('完成复习')).toBeNull();
  });
});


describe('ReviewSession 答错回源', () => {
  it('多选题答错后提示会再出现，并可回看所属课时', () => {
    const base = mcItem('source-mc');
    const item: ReviewItem = { ...base, metadata: { ...base.metadata, route: '/lesson/l1-basics' } };
    const { getByText, queryByText, getByTestId, onOpenChange } = renderSession([item]);

    expect(queryByText('回看来源')).toBeNull();
    fireEvent.click(getByText('弃牌'));

    expect(getByText('没关系，这题会再次出现。先回看来源，把思路理顺。')).toBeTruthy();
    fireEvent.click(getByText('回看来源'));

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(getByTestId('location').textContent).toBe('/lesson/l1-basics');
    expect(storedItem('source-mc')?.repetitions).toBe(0);
  });

  it('自评不记得后回看理论所属章节', () => {
    const base = selfEvalItem('theory:source-q1');
    const item: ReviewItem = {
      ...base,
      category: 'theory',
      metadata: { ...base.metadata, route: '/theory/chapter/t1-combinatorics' },
    };
    const { getByText, queryByText, getByTestId } = renderSession([item]);

    fireEvent.click(getByText('显示答案'));
    expect(queryByText('回看来源')).toBeNull();
    fireEvent.click(getByText('不记得'));
    fireEvent.click(getByText('回看来源'));

    expect(getByTestId('location').textContent).toBe('/theory/chapter/t1-combinatorics');
  });

  it('答对后不显示错题回源引导', () => {
    const { getByText, queryByText } = renderSession([mcItem('source-correct')]);

    fireEvent.click(getByText('加注'));

    expect(queryByText('回看来源')).toBeNull();
    expect(queryByText('没关系，这题会再次出现。先回看来源，把思路理顺。')).toBeNull();
  });
});

describe('ReviewSession 回源后恢复本轮', () => {
  it('恢复当前错题的已答与反馈，不能重复作答', () => {
    const base = mcItem('resume-mc');
    const items: ReviewItem[] = [{ ...base, metadata: { ...base.metadata, route: '/lesson/l1-basics' } }];
    const resume: ReviewResumeSnapshot = {
      items, answers: [{ itemId: 'resume-mc', isCorrect: false, timeTakenMs: 1200 }],
      currentIndex: 0, selectedOption: 1, showAnswer: false, elapsedMs: 4200,
    };
    const record = vi.spyOn(progressCommands, 'recordLearningAnswer');
    const { getByText, queryByText } = render(
      <MemoryRouter initialEntries={['/review']}>
        <ReviewSession open onOpenChange={vi.fn()} initialItems={items} resume={resume} />
      </MemoryRouter>,
    );

    expect(getByText('没关系，这题会再次出现。先回看来源，把思路理顺。')).toBeTruthy();
    expect(getByText('回看来源')).toBeTruthy();
    expect(queryByText('完成复习')).not.toBeNull();
    expect((getByText('弃牌').closest('button') as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(getByText('弃牌'));
    expect(record).not.toHaveBeenCalled();
  });

  it('从已显示答案的自评题继续，下一题清空答案显示态', () => {
    const first = selfEvalItem('resume-self-1');
    const second = selfEvalItem('resume-self-2');
    const items: ReviewItem[] = [first, { ...second, metadata: { front: '第二题题干', back: '第二题答案' } }];
    const resume: ReviewResumeSnapshot = {
      items, answers: [{ itemId: first.id, isCorrect: false, timeTakenMs: 1000 }],
      currentIndex: 0, selectedOption: null, showAnswer: true, elapsedMs: 3000,
    };
    const { getByText, queryByText } = render(
      <MemoryRouter initialEntries={['/review']}>
        <ReviewSession open onOpenChange={vi.fn()} initialItems={items} resume={resume} />
      </MemoryRouter>,
    );

    expect(getByText('面对开池再加注')).toBeTruthy();
    expect(getByText('回看来源')).toBeTruthy();
    fireEvent.click(getByText('下一题'));
    expect(getByText('第二题题干')).toBeTruthy();
    expect(getByText('显示答案')).toBeTruthy();
    expect(queryByText('记得')).toBeNull();
  });

  it('回看来源时回传当前反馈态与本轮用时', () => {
    const base = mcItem('resume-source');
    const items: ReviewItem[] = [{ ...base, metadata: { ...base.metadata, route: '/lesson/l1-basics' } }];
    const resume: ReviewResumeSnapshot = {
      items, answers: [{ itemId: 'resume-source', isCorrect: false, timeTakenMs: 900 }],
      currentIndex: 0, selectedOption: 1, showAnswer: false, elapsedMs: 5000,
    };
    const now = vi.spyOn(Date, 'now').mockReturnValue(100_000);
    const onReviewSource = vi.fn();
    const { getByText, getByTestId } = render(
      <MemoryRouter initialEntries={['/review']}>
        <ReviewSession open onOpenChange={vi.fn()} initialItems={items} resume={resume} onReviewSource={onReviewSource} />
        <LocationProbe />
      </MemoryRouter>,
    );

    now.mockReturnValue(107_000);
    fireEvent.click(getByText('回看来源'));
    expect(onReviewSource).toHaveBeenCalledWith('/lesson/l1-basics', expect.objectContaining({
      items, answers: resume.answers, currentIndex: 0, selectedOption: 1, showAnswer: false, elapsedMs: 12000,
    }));
    expect(getByTestId('location').textContent).toBe('/review');
  });

  it('完成时通知首页清快照，快照属性消失也不重置总结页', () => {
    const completeLearning = vi.spyOn(progressCommands, 'completeLearning');
    const onReviewComplete = vi.fn();
    const items: ReviewItem[] = [mcItem('resume-finish')];
    const resume: ReviewResumeSnapshot = {
      items, answers: [{ itemId: 'resume-finish', isCorrect: true, timeTakenMs: 100 }],
      currentIndex: 0, selectedOption: 0, showAnswer: false, elapsedMs: 1000,
    };
    const view = render(
      <MemoryRouter initialEntries={['/review']}>
        <ReviewSession open onOpenChange={vi.fn()} initialItems={items} resume={resume} onReviewComplete={onReviewComplete} />
      </MemoryRouter>,
    );

    fireEvent.click(view.getByText('完成复习'));
    expect(completeLearning).toHaveBeenCalledTimes(1);
    expect(onReviewComplete).toHaveBeenCalledTimes(1);
    expect(view.getByText('今日复习已完成 ✓')).toBeTruthy();
    view.rerender(
      <MemoryRouter initialEntries={['/review']}>
        <ReviewSession open onOpenChange={vi.fn()} initialItems={items} resume={null} onReviewComplete={onReviewComplete} />
      </MemoryRouter>,
    );
    expect(view.getByText('今日复习已完成 ✓')).toBeTruthy();
  });
});
