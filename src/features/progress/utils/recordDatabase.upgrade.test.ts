/**
 * recordDatabase 的 v1 → v2 DB 升级回归（Node + fake-indexeddb）。
 *
 * - v1 已有 records（只有 records store）经 open(DB_VERSION=2) 升级后记录仍可读；
 * - 升级只新增 records-archive（keyPath id + createdAt 索引），不丢 active 数据；
 * - 升级后即可用 cleanup 将旧记录迁入 archive 并通过 getArchived 读回。
 */
import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import type { TrainingRecord } from '@/shared/types/training';

const DB_NAME = 'poker-training-records';

function buildRecord(id: string, createdAt: number): TrainingRecord {
  return {
    id,
    module: 'range-trainer',
    mode: 'quiz',
    createdAt,
    result: {
      sessionId: id,
      module: 'range-trainer',
      totalQuestions: 10,
      correctAnswers: 7,
      accuracy: 0.7,
      averageTime: 4200,
      timestamp: createdAt,
      details: [],
    },
  };
}

function deleteExistingDatabase(): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase(DB_NAME);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('deleteDatabase blocked'));
  });
}

/** 以 v1 形态建库（只有 records store，带原有索引）并写入记录。 */
function seedVersionOneRecords(records: TrainingRecord[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const store = request.result.createObjectStore('records', { keyPath: 'id' });
      store.createIndex('createdAt', 'createdAt', { unique: false });
      store.createIndex('module', 'module', { unique: false });
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction('records', 'readwrite');
      const store = tx.objectStore('records');
      for (const record of records) store.put(record);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    };
  });
}

describe('recordDatabase v1 → v2 升级', () => {
  it('保留 v1 已有 records 并新增 records-archive，升级后 cleanup 可归档旧记录', async () => {
    await deleteExistingDatabase();
    await seedVersionOneRecords([buildRecord('old', 1000), buildRecord('new', 2000)]);

    // 首次调用触发 open(DB_VERSION=2) → onupgradeneeded 从 v1 升级
    const { recordDatabase } = await import('./recordDatabase');
    const before = await recordDatabase.getAll();
    expect(before.map((record) => record.id).toSorted()).toEqual(['new', 'old']);
    expect(await recordDatabase.getArchived()).toEqual([]);

    const inspected = await new Promise<{
      version: number;
      stores: string[];
      hasCreatedAtIndex: boolean;
    }>((resolve, reject) => {
      const request = indexedDB.open(DB_NAME);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const archive = db
          .transaction('records-archive', 'readonly')
          .objectStore('records-archive');
        const hasCreatedAtIndex = archive.indexNames.contains('createdAt');
        resolve({
          version: db.version,
          stores: Array.from(db.objectStoreNames).toSorted(),
          hasCreatedAtIndex,
        });
        db.close();
      };
    });
    expect(inspected.version).toBe(2);
    expect(inspected.stores).toEqual(['records', 'records-archive']);
    expect(inspected.hasCreatedAtIndex).toBe(true);

    const cleanup = await recordDatabase.cleanup(1);
    expect(cleanup).toEqual({ removed: 1, removedIds: ['old'] });
    expect((await recordDatabase.getAll()).map((record) => record.id)).toEqual(['new']);
    const archived = await recordDatabase.getArchived();
    expect(archived.map((record) => record.id)).toEqual(['old']);
    expect(archived[0]?.archivedAt).toEqual(expect.any(Number));
    expect(archived[0]?.result.totalQuestions).toBe(10);
  });
});
