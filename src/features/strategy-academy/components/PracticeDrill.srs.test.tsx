import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { PracticeDrillComponent } from './PracticeDrill';
import { useProgressStore } from '@/features/progress/store';
import type { PracticeDrill, PracticeQuestion } from '../types';

function makeQuestion(
  id: string,
  actions: Array<{ action: string; isCorrect: boolean; explanation: string }>,
): PracticeQuestion {
  return {
    id,
    scenario: {
      heroHand: ['As', 'Ks'],
      heroPosition: 'BTN',
      previousActions: [{ player: 'CO', action: 'Raise 2.5BB' }],
      street: 'preflop',
      potSize: 5.5,
      effectiveStack: 100,
    },
    options: actions,
  };
}

const drill: PracticeDrill = {
  id: 'fixture-drill',
  questions: [
    makeQuestion('q1', [
      { action: 'Call', isCorrect: true, explanation: '跟注保持范围优势。' },
      { action: 'Fold', isCorrect: false, explanation: '弃牌过于保守。' },
    ]),
  ],
};

function renderDrill() {
  render(
    <MemoryRouter>
      <PracticeDrillComponent
        drill={drill}
        lessonId="l1-basics"
        onComplete={() => undefined}
        adaptive={false}
      />
    </MemoryRouter>,
  );
}

afterEach(() => {
  cleanup();
  useProgressStore.setState({ reviewItems: [] });
});

describe('PracticeDrill：新题错答写入 SRS', () => {
  it('答错新题建立题级复习项，选项用原索引的 i18n key 且带回链', () => {
    renderDrill();

    fireEvent.click(screen.getByText('Fold'));
    const items = useProgressStore.getState().reviewItems;
    expect(items).toHaveLength(1);
    const item = items[0]!;
    expect(item.id).toBe('strategy:q1');
    expect(item.label).toBe('academy.practice.srsLabel');
    expect(item.category).toBe('strategy');
    expect(item.metadata).toMatchObject({
      source: 'strategy',
      route: '/lesson/l1-basics',
      front: 'academy.practice.srsFront',
      params: { position: 'BTN', hand: 'As Ks', pot: 5.5 },
    });
    expect(item.metadata?.back).toBe('academy.lessonPractice.q1.option.0.explanation');
    expect(item.metadata?.options?.map((o) => o.text)).toEqual([
      'academy.lessonPractice.q1.option.0.action',
      'academy.lessonPractice.q1.option.1.action',
    ]);
    expect(item.metadata?.options?.map((o) => o.isCorrect)).toEqual([true, false]);
    // 普通训练错答不算「到期复习作答」，不消耗每日复习额度。
    expect(item.metadata?.lastReviewedOn).toBeUndefined();
  });

  it('答对不新建题级复习项', () => {
    renderDrill();

    fireEvent.click(screen.getByText('Call'));
    expect(useProgressStore.getState().reviewItems).toEqual([]);
  });
});
