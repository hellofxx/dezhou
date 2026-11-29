import { describe, expect, it } from 'vitest';
import {
  calculateEVFromAction,
  calculateEVLoss,
  compareDecision,
  getOptimalAction,
  isPureStrategy,
  getDominantAction,
  estimateHeroEquity,
} from './strategyCompare';
import { ActionType } from '@/shared/types/action';
import { Suit, Rank } from '@/shared/types/poker';
import type { Card } from '@/shared/types/poker';
import type { HandStrategy } from '../types';

const pureCall: HandStrategy = { fold: 0, call: 1, raise: 0 };
const pureRaise: HandStrategy = { fold: 0, call: 0, raise: 1, raiseAmount: 3 };
const mixed: HandStrategy = { fold: 0.3, call: 0.5, raise: 0.2 };
const t = (key: string) => key;

describe('calculateEVFromAction', () => {
  it('fold EV 始终为 0', () => {
    expect(calculateEVFromAction('fold', 0.5, 10, 2)).toBe(0);
  });

  it('call EV = equity × (pot + call) - (1 - equity) × call', () => {
    // 0.6 × (10 + 2) - 0.4 × 2 = 7.2 - 0.8 = 6.4
    expect(calculateEVFromAction('call', 0.6, 10, 2)).toBeCloseTo(6.4, 10);
  });

  it('raise EV 使用自定义 raiseAmount', () => {
    // 0.6 × (10 + 5) - 0.4 × 5 = 9 - 2 = 7
    expect(calculateEVFromAction('raise', 0.6, 10, 2, 5)).toBeCloseTo(7, 10);
  });

  it('raise EV 默认 raiseAmount = callAmount × 3', () => {
    // 0.5 × (10 + 6) - 0.5 × 6 = 8 - 3 = 5
    expect(calculateEVFromAction('raise', 0.5, 10, 2)).toBeCloseTo(5, 10);
  });
});

describe('calculateEVLoss', () => {
  it('纯 call 策略下用户 call → EV 损失为 0', () => {
    expect(calculateEVLoss('call', undefined, pureCall, 0.5, 10, 2, 0)).toBe(0);
  });

  it('纯 call 策略下用户 fold → 有正 EV 损失', () => {
    expect(calculateEVLoss('fold', undefined, pureCall, 0.5, 10, 2, 0)).toBeGreaterThan(0);
  });

  it('大底池场景：pot=100, call=20', () => {
    const loss = calculateEVLoss('fold', undefined, pureCall, 0.6, 100, 20, 0);
    expect(loss).toBeGreaterThan(0);
    expect(loss).toBeLessThan(100);
  });
});

describe('compareDecision', () => {
  it('用户选择与纯策略一致 → isOptimal=true', () => {
    const result = compareDecision({ action: ActionType.Call }, pureCall, 10, 0.5, 2, 0, t);
    expect(result.isOptimal).toBe(true);
    expect(result.evLoss).toBe(0);
  });

  it('用户选择与纯策略相反 → isOptimal=false', () => {
    const result = compareDecision({ action: ActionType.Fold }, pureCall, 10, 0.5, 2, 0, t);
    expect(result.isOptimal).toBe(false);
    expect(result.evLoss).toBeGreaterThan(0.5);
  });

  it('翻译函数仍在 heroInvested 之后的末位', () => {
    const translate = (key: string) => `translated:${key}`;
    const result = compareDecision({ action: ActionType.Call }, pureCall, 10, 0.5, 2, 0, translate);

    expect(result.explanation).toBe('translated:gto.feedback.explanationOptimal');
  });
});

describe('raise-to 与本次新增投入', () => {
  const strategy: HandStrategy = { fold: 0, call: 0, raise: 1, raiseAmount: 4 };

  it('compareDecision 扣除 heroInvested 后计算 EV，显式 0 表示无既有投入', () => {
    const withBlind = compareDecision({ action: ActionType.Raise, amount: 4 }, strategy, 4, 0.6, 1.5, 1, t);
    const withoutBlind = compareDecision({ action: ActionType.Raise, amount: 4 }, strategy, 4, 0.6, 1.5, 0, t);
    expect(withBlind.userEV).toBeCloseTo(calculateEVFromAction('raise', 0.6, 4, 1.5, 3), 10);
    expect(withBlind.userEV).toBeCloseTo(3, 10);
    expect(withoutBlind.userEV).toBeCloseTo(3.2, 10);
  });

  it('calculateEVLoss 接受 heroInvested，超注惩罚也按新增投入起算', () => {
    expect(calculateEVLoss('raise', 4, strategy, 0.6, 4, 1.5, 1)).toBe(0);
    const result = compareDecision({ action: ActionType.AllIn, amount: 10 }, strategy, 4, 0.6, 1.5, 1, t);
    const evAtGto = calculateEVFromAction('raise', 0.6, 4, 1.5, 3);
    expect(result.userEV).toBeCloseTo(evAtGto - 6 * (1 - 0.6), 10);
  });
});

describe('getOptimalAction / isPureStrategy / getDominantAction', () => {
  it('getOptimalAction 返回最高频率动作', () => {
    expect(getOptimalAction(pureCall).action).toBe(ActionType.Call);
    expect(getOptimalAction(pureRaise).action).toBe(ActionType.Raise);
  });

  it('isPureStrategy: ≥0.95 判定为纯策略', () => {
    expect(isPureStrategy(pureCall)).toBe(true);
    expect(isPureStrategy(mixed)).toBe(false);
  });

  it('getDominantAction: 纯策略返回动作，混合返回 null', () => {
    expect(getDominantAction(pureRaise)).toBe(ActionType.Raise);
    expect(getDominantAction(mixed)).toBeNull();
  });
});

describe('P1C-02: All-In EV 剥削漏洞 - evLoss 恒 >= 0', () => {
  it('BTN AA all-in 不为 best（evLoss > 0 或不为最优）', () => {
    // AA 的 equity ~ 0.85，当 GTO 建议 raise 2.5BB 时 all-in 100BB 应产生 EV 损失
    const gtoStrategy: HandStrategy = { fold: 0, call: 0, raise: 1, raiseAmount: 2.5 };
    const result = compareDecision(
      { action: ActionType.AllIn, amount: 100 },
      gtoStrategy,
      1.5,    // pot
      0.85,   // hero equity
      1,      // callAmount
      0,      // heroInvested
      t
    );
    // evLoss 必须 >= 0（clamp）
    expect(result.evLoss).toBeGreaterThanOrEqual(0);
    // All-in 应产生非零损失（超注惩罚）
    expect(result.evLoss).toBeGreaterThan(0);
    // 因此不为 best（isOptimal 仅在 evLoss < 0.5 时为 true）
    expect(result.isOptimal).toBe(false);
  });

  it('evLoss 永远不为负值（各种动作）', () => {
    const strats: HandStrategy[] = [
      { fold: 0.3, call: 0.5, raise: 0.2, raiseAmount: 3 },
      { fold: 0, call: 0.1, raise: 0.9, raiseAmount: 6 },
    ];
    const actions = [
      { action: ActionType.Fold },
      { action: ActionType.Call },
      { action: ActionType.Raise, amount: 10 },
      { action: ActionType.AllIn, amount: 100 },
    ];
    for (const strat of strats) {
      for (const act of actions) {
        const r = compareDecision(act, strat, 10, 0.6, 3, 0, t);
        expect(r.evLoss).toBeGreaterThanOrEqual(0);
      }
    }
  });
});

describe('混合策略：支持频率内动作不罚，频率外动作不为最优', () => {
  it('fold/call/raise 任一正频率动作均视为最优（EV 损失 0）', () => {
    for (const action of [ActionType.Fold, ActionType.Call, ActionType.Raise]) {
      const result = compareDecision({ action, amount: 3 }, mixed, 10, 0.55, 2, 0, t);
      expect(result.evLoss).toBe(0);
      expect(result.isOptimal).toBe(true);
    }
  });

  it('支持频率内动作的 optimalEV 与 userEV 一致，避免 Loss 0 但 EV 不同的矛盾', () => {
    const result = compareDecision({ action: ActionType.Raise, amount: 3 }, mixed, 10, 0.55, 2, 0, t);
    expect(result.evLoss).toBe(0);
    expect(result.optimalEV).toBe(result.userEV);
  });

  it('零频率 call 不再因 EV 更高而被判最优', () => {
    const result = compareDecision({ action: ActionType.Call }, { fold: 0.7, call: 0, raise: 0.3, raiseAmount: 2.5 }, 1.5, 0.503, 1, 0, t);
    expect(result.evLoss).toBeGreaterThanOrEqual(0.5);
    expect(result.isOptimal).toBe(false);
  });
});

describe('P1C-10: isOptimal 边界对齐 GRADE_THRESHOLDS', () => {
  it('evLoss = 0 → isOptimal = true', () => {
    const result = compareDecision({ action: ActionType.Call }, pureCall, 10, 0.5, 2, 0, t);
    expect(result.evLoss).toBe(0);
    expect(result.isOptimal).toBe(true);
  });

  it('evLoss 略大于 0.5 → isOptimal = false', () => {
    // fold 对 pure-call 场景，应产生 >0.5 损失
    const result = compareDecision({ action: ActionType.Fold }, pureCall, 10, 0.5, 2, 0, t);
    expect(result.evLoss).toBeGreaterThan(0.5);
    expect(result.isOptimal).toBe(false);
  });
});

describe('estimateHeroEquity wheel 顺子（回归：旧窗口检测漏 A-2-3-4-5）', () => {
  it('hero A2 + board 3-4-5 → 按成顺强度估算（>= 0.72）', () => {
    const hero: [Card, Card] = [
      { suit: Suit.Hearts, rank: Rank.Ace },
      { suit: Suit.Diamonds, rank: Rank.Two },
    ];
    const board: Card[] = [
      { suit: Suit.Clubs, rank: Rank.Three },
      { suit: Suit.Spades, rank: Rank.Four },
      { suit: Suit.Hearts, rank: Rank.Five },
    ];
    expect(estimateHeroEquity(hero, board, 'flop')).toBeGreaterThanOrEqual(0.72);
  });
});
