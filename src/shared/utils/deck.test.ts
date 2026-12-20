import { describe, expect, it } from 'vitest';
import { cardToString, stringToCard, getAllHandNotations } from './deck';
import { Suit, Rank } from '@/shared/types/poker';

describe('cardToString / stringToCard', () => {
  it('往返一致：Ah', () => {
    const card = { suit: Suit.Hearts, rank: Rank.Ace };
    expect(stringToCard(cardToString(card))).toEqual(card);
  });

  it('stringToCard 无效输入抛错', () => {
    expect(() => stringToCard('X')).toThrow();
  });
});

describe('getAllHandNotations', () => {
  it('返回 169 种规范手牌', () => {
    expect(getAllHandNotations()).toHaveLength(169);
  });

  it('包含 AA、AKs、AKo、32o', () => {
    const notations = getAllHandNotations();
    expect(notations).toContain('AA');
    expect(notations).toContain('AKs');
    expect(notations).toContain('AKo');
    expect(notations).toContain('32o');
  });
});
