import { describe, expect, it } from 'vitest';
import { parseHands } from './parseHands';

/**
 * parseHands 纯函数测试（L1）：Worker 与主线程同步降级共用同一实现，
 * 锁住 ImportResult 的 success / errors key / warnings params / format 契约。
 */

const PS_HAND = `PokerStars Hand #111: Hold'em No Limit ($1/$2 USD) - 2024/01/15 20:30:00 ET
Table 'T' 2-max Seat #1 is the button
Seat 1: Hero ($100 in chips)
Seat 2: Villain ($100 in chips)
*** HOLE CARDS ***
Dealt to Hero [Ah Kd]
Hero: raises $4 to $6
Villain: folds
*** SUMMARY ***
Total pot $8
Hero collected $8
`;

const GG_HAND = `GGPoker Hand #HD-900: Hold'em No Limit ($1/$2) - 2024/01/15 20:30:00
Table 'G' 2-max Seat #1 is the button
Seat 1: Hero ($100)
Seat 2: Villain ($100)
*** HOLE CARDS ***
Dealt to Hero [Ah Kd]
Hero: raises $4 to $6
Villain: folds
*** SUMMARY ***
Total pot $8
Hero collected $8
`;

const GG_BROKEN = `GGPoker Hand #HD-999: Hold'em No Limit ($1/$2) - 2024/01/15 20:30:00
Table 'B' 2-max Seat #1 is the button
Seat 1: X ($100)
*** HOLE CARDS ***
Dealt to X [Zz Zz]
`;

describe('parseHands', () => {
  it('PokerStars 单手成功：返回牌局、format 且无 errors/warnings', () => {
    const result = parseHands(PS_HAND);
    expect(result.success).toBe(true);
    expect(result.format).toBe('pokerstars');
    expect(result.hands).toHaveLength(1);
    expect(result.hands[0]!.handNumber).toBe('111');
    expect(result.errors).toEqual([]);
    expect(result.warnings).toBeUndefined();
  });

  it('GGPoker 多手含坏手牌：保留 skipped warning 的 key 与插值参数', () => {
    const result = parseHands(`${GG_HAND}\n${GG_BROKEN}`);
    expect(result.success).toBe(true);
    expect(result.hands.map(h => h.handNumber)).toEqual(['900']);
    expect(result.warnings).toEqual([
      { key: 'handHistory.importer.skipped', params: { skipped: 1, total: 2 } },
    ]);
  });

  it('无法识别文本：返回 unrecognized 错误，format 为 undefined', () => {
    expect(parseHands('nothing to parse here')).toEqual({
      success: false,
      hands: [],
      errors: [{ key: 'handHistory.importer.unrecognized' }],
      warnings: undefined,
      format: undefined,
    });
  });

  it('解析异常收敛为 parseError（含原始 message），不向外抛', () => {
    const result = parseHands(GG_BROKEN);
    expect(result.success).toBe(false);
    expect(result.hands).toEqual([]);
    expect(result.errors).toEqual([
      { key: 'handHistory.importer.parseError', params: { message: 'Invalid rank: "Z"' } },
    ]);
    expect(result.format).toBe('ggpoker');
  });
});
