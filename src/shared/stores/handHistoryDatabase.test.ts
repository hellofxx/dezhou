import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HAND_HISTORY_DB } from './handHistoryDatabase';

type DatabaseModule = typeof import('./handHistoryDatabase');
type Handler = (() => void) | null;

let database: DatabaseModule;

beforeEach(async () => {
  vi.restoreAllMocks();
  vi.resetModules();
  database = await import('./handHistoryDatabase');
  await database.clearHandHistoryRecords();
  await closeCachedConnection();
});

afterEach(() => {
  vi.restoreAllMocks();
});

async function closeCachedConnection(): Promise<void> {
  const db = await database.openHandHistoryDatabase();
  // fake-indexeddb 不派发 close 事件；手动触发浏览器 onclose 契约以验证缓存复位。
  db.onclose?.(new Event('close') as CloseEvent);
  db.close();
}

function openRequest(handler: 'onblocked' | 'onerror', error?: unknown): IDBOpenDBRequest {
  const request: Record<string, unknown> = {
    error,
    result: null,
    onupgradeneeded: null,
    onsuccess: null,
    onerror: null,
    onblocked: null,
  };
  queueMicrotask(() => (request[handler] as Handler)?.());
  return request as unknown as IDBOpenDBRequest;
}

function mockTransactionDatabase(
  outcome: 'complete' | 'error' | 'abort' | 'cursor-error',
  failure?: { put?: unknown; abort?: unknown },
): void {
  vi.spyOn(indexedDB, 'open').mockImplementation(() => {
    let putCalls = 0;
    const objectStore = {
      put: () => {
        putCalls += 1;
        if (putCalls === 2 && failure?.put !== undefined) throw failure.put;
        return {};
      },
      delete: () => ({}),
      clear: () => ({}),
      openCursor: () => {
        const request: Record<string, unknown> = {
          error: new DOMException('cursor failed', 'UnknownError'),
          result: null,
          onsuccess: null,
          onerror: null,
        };
        queueMicrotask(() => (request.onerror as Handler)?.());
        return request as unknown as IDBRequest<IDBCursorWithValue>;
      },
    };
    const db = {
      objectStoreNames: { contains: () => true },
      close: () => undefined,
      transaction: () => {
        const tx: Record<string, unknown> = {
          error: outcome === 'complete' || outcome === 'cursor-error'
            ? null
            : new DOMException('transaction aborted', 'AbortError'),
          oncomplete: null,
          onerror: null,
          onabort: null,
          abort: () => {
            if (failure?.abort !== undefined) throw failure.abort;
          },
          objectStore: () => objectStore,
        };
        if (outcome !== 'cursor-error') {
          queueMicrotask(() => {
            const handler = outcome === 'complete' ? tx.oncomplete : outcome === 'error' ? tx.onerror : tx.onabort;
            (handler as Handler)?.();
          });
        }
        return tx as unknown as IDBTransaction;
      },
    };
    const request: Record<string, unknown> = {
      error: null,
      result: db,
      onupgradeneeded: null,
      onsuccess: null,
      onerror: null,
      onblocked: null,
    };
    queueMicrotask(() => (request.onsuccess as Handler)?.());
    return request as unknown as IDBOpenDBRequest;
  });
}

describe('hand-history IndexedDB 连接生命周期', () => {
  it('常量锁定库名、版本、objectStore 与 200 条游标批次', () => {
    expect(HAND_HISTORY_DB).toEqual({
      name: 'hand-history-db',
      version: 1,
      storeName: 'hands',
      cursorBatchSize: 200,
    });
  });

  it('并发 open 复用同一连接与 pending promise', async () => {
    await closeCachedConnection();
    const open = vi.spyOn(indexedDB, 'open');

    const [first, second] = await Promise.all([
      database.openHandHistoryDatabase(),
      database.openHandHistoryDatabase(),
    ]);

    expect(second).toBe(first);
    expect(open).toHaveBeenCalledTimes(1);
    expect(open).toHaveBeenCalledWith(HAND_HISTORY_DB.name, HAND_HISTORY_DB.version);
  });

  it('open blocked 立即 reject，缓存复位后可重试', async () => {
    await closeCachedConnection();
    vi.spyOn(indexedDB, 'open').mockImplementation(() => openRequest('onblocked'));

    await expect(database.openHandHistoryDatabase()).rejects.toThrow(/IDB_BLOCKED/);

    vi.restoreAllMocks();
    await expect(database.readAllHandHistoryRecords<{ id: string }>()).resolves.toEqual([]);
  });

  it('open error 立即 reject，缓存复位后可重试', async () => {
    await closeCachedConnection();
    const error = new DOMException('denied', 'SecurityError');
    vi.spyOn(indexedDB, 'open').mockImplementation(() => openRequest('onerror', error));

    await expect(database.openHandHistoryDatabase()).rejects.toBe(error);

    vi.restoreAllMocks();
    await expect(database.readAllHandHistoryRecords<{ id: string }>()).resolves.toEqual([]);
  });

  it('连接 close 后清缓存，下次调用重新 open', async () => {
    await closeCachedConnection();
    const open = vi.spyOn(indexedDB, 'open');

    await database.openHandHistoryDatabase();

    expect(open).toHaveBeenCalledTimes(1);
  });

  it('versionchange 关闭旧连接并清缓存，后续读取重建空库', async () => {
    await database.putHandHistoryRecords([{ id: 'h1' }]);
    const db = await database.openHandHistoryDatabase();
    const close = vi.spyOn(db, 'close');

    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.deleteDatabase(HAND_HISTORY_DB.name);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
      request.onblocked = () => reject(new Error('versionchange 未关闭连接'));
    });

    expect(close).toHaveBeenCalledTimes(1);
    await expect(database.readAllHandHistoryRecords<{ id: string }>()).resolves.toEqual([]);
  });
});

describe('hand-history IndexedDB 游标与事务', () => {
  it('超过 200 条记录经游标全量返回', async () => {
    const hands = Array.from({ length: 250 }, (_, index) => ({ id: `h${index}` }));

    await database.putHandHistoryRecords(hands);
    const loaded = await database.readAllHandHistoryRecords<{ id: string }>();

    expect(loaded).toHaveLength(250);
    expect(new Set(loaded.map((hand) => hand.id)).size).toBe(250);
  });

  it('put / delete / clear 均在事务 complete 后生效', async () => {
    await database.putHandHistoryRecords([{ id: 'h1' }, { id: 'h2' }]);
    expect(await database.readAllHandHistoryRecords()).toHaveLength(2);

    await database.deleteHandHistoryRecord('h1');
    expect(await database.readAllHandHistoryRecords()).toEqual([{ id: 'h2' }]);

    await database.clearHandHistoryRecords();
    expect(await database.readAllHandHistoryRecords()).toEqual([]);
  });

  it('replaceHandHistoryRecords 清空旧牌局并整体写入新牌局', async () => {
    await database.putHandHistoryRecords([{ id: 'old-1' }, { id: 'old-2' }]);
    await database.replaceHandHistoryRecords([{ id: 'new-1' }, { id: 'new-2' }]);
    const restored = await database.readAllHandHistoryRecords<{ id: string }>();
    expect(restored.map((h) => h.id).toSorted()).toEqual(['new-1', 'new-2']);
    await database.replaceHandHistoryRecords([]);
    expect(await database.readAllHandHistoryRecords()).toEqual([]);
  });

  it('批量 put 同步抛错时 abort 已排队写入，原错误 reject 且读取为空', async () => {
    const abort = vi.spyOn(IDBTransaction.prototype, 'abort');

    await expect(database.putHandHistoryRecords([{ id: 'valid' }, {}])).rejects.toMatchObject({
      name: 'DataError',
    });

    expect(abort).toHaveBeenCalledTimes(1);
    await expect(database.readAllHandHistoryRecords()).resolves.toEqual([]);
  });

  it('abort 自身抛错不覆盖原始 put 错误', async () => {
    const writeError = new DOMException('invalid hand', 'DataError');
    const abortError = new DOMException('abort failed', 'AbortError');
    mockTransactionDatabase('complete', { put: writeError, abort: abortError });

    await expect(database.putHandHistoryRecords([{ id: 'h1' }, {}])).rejects.toBe(writeError);
  });

  it('游标请求 error 时 reject', async () => {
    mockTransactionDatabase('cursor-error');

    await expect(database.readAllHandHistoryRecords()).rejects.toThrow('cursor failed');
  });

  const operations: Array<[string, (module: DatabaseModule) => Promise<void>]> = [
    ['put', (module) => module.putHandHistoryRecords([{ id: 'h1' }])],
    ['delete', (module) => module.deleteHandHistoryRecord('h1')],
    ['clear', (module) => module.clearHandHistoryRecords()],
    ['replace', (module) => module.replaceHandHistoryRecords([{ id: 'h1' }])],
  ];

  for (const outcome of ['error', 'abort'] as const) {
    it.each(operations)(`${outcome} 事件使 %s 事务 reject`, async (_name, operation) => {
      mockTransactionDatabase(outcome);

      await expect(operation(database)).rejects.toThrow('transaction aborted');
    });
  }
});
