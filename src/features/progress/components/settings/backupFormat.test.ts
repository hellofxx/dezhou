import { describe, expect, it } from 'vitest';
import { readBackupPayload } from './backupFormat';

describe('readBackupPayload hands 校验', () => {
  it('只保留带非空字符串 id 的牌局对象', () => {
    const payload = readBackupPayload({
      hands: [
        { id: 'hand-1', site: 'PokerStars' },
        {},
        { id: '' },
        { id: '   ' },
        { id: 42 },
        null,
        [],
      ],
    });

    expect(payload?.hands).toEqual([{ id: 'hand-1', site: 'PokerStars' }]);
  });

  it('仅含非法牌局且无其他备份内容时视为空备份', () => {
    expect(readBackupPayload({ hands: [{}, { id: '' }] })).toBeNull();
  });
});
