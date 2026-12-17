import { describe, expect, it } from 'vitest';
import {
  ACTION_STYLES,
  classifyAction,
  classifyActionKind,
  DIFFICULTY_COLORS,
  DIFFICULTY_ORDER,
  DIFFICULTY_PILL_BG,
  DIFFICULTY_PILL_BORDER,
} from './practiceDrillDisplay';

describe('practiceDrillDisplay：动作语义分类', () => {
  it('按英文 / 中文关键词归类到五种动作 kind', () => {
    expect(classifyActionKind('Fold')).toBe('fold');
    expect(classifyActionKind('Tank then fold')).toBe('fold');
    expect(classifyActionKind('Call')).toBe('call');
    expect(classifyActionKind('Limp')).toBe('call');
    expect(classifyActionKind('Check')).toBe('check');
    expect(classifyActionKind('Raise 2.5BB')).toBe('raise');
    expect(classifyActionKind('Bet 50%')).toBe('raise');
    expect(classifyActionKind('Push')).toBe('allin');
    expect(classifyActionKind('All-in')).toBe('allin');
    expect(classifyActionKind('弃牌')).toBe('fold');
    expect(classifyActionKind('跟注')).toBe('call');
    expect(classifyActionKind('加注 2BB')).toBe('raise');
    expect(classifyActionKind('全下')).toBe('allin');
  });

  it('未知动作回退 raise 样式；已知动作命中对应 ACTION_STYLES', () => {
    expect(classifyActionKind('未知动作')).toBe('raise');
    expect(classifyAction('Fold')).toBe(ACTION_STYLES['Fold']);
    expect(classifyAction('Call')).toBe(ACTION_STYLES['Call']);
    expect(classifyAction('Raise')).toBe(ACTION_STYLES['Raise']);
    expect(classifyAction('All-in')).toBe(ACTION_STYLES['All-in']);
    expect(classifyAction('Check')).toBe(ACTION_STYLES['Check']);
    expect(classifyAction('未知动作')).toBe(ACTION_STYLES['Raise']);
  });
});

describe('practiceDrillDisplay：难度样式常量', () => {
  it('三档难度顺序固定且样式均有定义', () => {
    expect(DIFFICULTY_ORDER).toEqual(['beginner', 'intermediate', 'advanced']);
    for (const difficulty of DIFFICULTY_ORDER) {
      expect(DIFFICULTY_COLORS[difficulty]).toBeTruthy();
      expect(DIFFICULTY_PILL_BG[difficulty]).toBeTruthy();
      expect(DIFFICULTY_PILL_BORDER[difficulty]).toBeTruthy();
    }
  });
});
