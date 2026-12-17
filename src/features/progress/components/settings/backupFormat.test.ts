import { describe, expect, it } from 'vitest';
import {
  EXPORT_DATA_VERSION,
  parseBackupPayload,
  readBackupPayload,
  summarizeBackupPayload,
} from './backupFormat';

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

describe('parseBackupPayload v4 版本与 stores 预检', () => {
  it('接受含 progress 快照的 v4 备份', () => {
    const parsed = parseBackupPayload({
      dataVersion: 4,
      stores: { progress: { schemaVersion: 18, state: { reviewItems: [] } } },
    });

    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.payload.stores.progress).toEqual({
        schemaVersion: 18,
        state: { reviewItems: [] },
      });
    }
  });

  it('未来版本返回 future-version，而不是静默按旧格式解析', () => {
    expect(parseBackupPayload({ dataVersion: EXPORT_DATA_VERSION + 1, records: [] })).toEqual({
      ok: false,
      reason: 'future-version',
    });
  });

  it('未知 store id / 畸形 schemaVersion / 非对象 state 均判无效', () => {
    expect(parseBackupPayload({
      dataVersion: 4,
      stores: { unknown: { schemaVersion: 1, state: {} } },
    })).toEqual({ ok: false, reason: 'invalid' });
    expect(parseBackupPayload({
      dataVersion: 4,
      stores: { progress: { schemaVersion: -1, state: {} } },
    })).toEqual({ ok: false, reason: 'invalid' });
    expect(parseBackupPayload({
      dataVersion: 4,
      stores: { progress: { schemaVersion: 18, state: [] } },
    })).toEqual({ ok: false, reason: 'invalid' });
  });

  it('旧 dataVersion 携带 stores 视作格式错误（避免把未声明版本当 v4 读取）', () => {
    expect(parseBackupPayload({
      dataVersion: 3,
      stores: { progress: { schemaVersion: 18, state: {} } },
    })).toEqual({ ok: false, reason: 'invalid' });
  });

  it('标记 partial/missingSections，缺任一分区仍判为部分备份', () => {
    const complete = parseBackupPayload({
      dataVersion: 4,
      stores: {
        progress: { schemaVersion: 18, state: {} },
        'strategy-academy': { schemaVersion: 8, state: {} },
        'theory-academy': { schemaVersion: 5, state: {} },
        'puzzle-trainer': { schemaVersion: 1, state: {} },
      },
    });
    expect(complete.ok && complete.payload.partial).toBe(false);

    const partial = parseBackupPayload({
      dataVersion: 4,
      partial: true,
      missingSections: ['hands'],
      stores: { progress: { schemaVersion: 18, state: {} } },
    });
    expect(partial.ok && partial.payload.partial).toBe(true);
    expect(partial.ok && partial.payload.missingSections).toEqual(['hands']);
    const missingOnly = parseBackupPayload({
      dataVersion: 4,
      stores: { progress: { schemaVersion: 18, state: {} } },
    });
    expect(missingOnly.ok && missingOnly.payload.partial).toBe(true);
  });

  it('summarizeBackupPayload 统计有效 / 无效记录、牌局与档案分区', () => {
    const validRecord = {
      id: 'valid',
      module: 'range-trainer',
      mode: 'quiz',
      createdAt: 1000,
      result: {
        sessionId: 'valid',
        module: 'range-trainer',
        totalQuestions: 10,
        correctAnswers: 7,
        accuracy: 0.7,
        averageTime: 4000,
        timestamp: 1000,
        details: [],
      },
    };
    const preview = summarizeBackupPayload({
      dataVersion: 4,
      records: [validRecord, { id: 'invalid' }],
      hands: [{ id: 'h1' }],
      settings: {},
      preferences: {},
      stores: { progress: { schemaVersion: 18, state: {} } },
      partial: true,
      missingSections: ['learning-archive'],
    });
    expect(preview.recordCount).toBe(2);
    expect(preview.validRecordCount).toBe(1);
    expect(preview.invalidRecordCount).toBe(1);
    expect(preview.handCount).toBe(1);
    expect(preview.archiveStoreIds).toEqual(['progress']);
    expect(preview.partial).toBe(true);
  });
});
