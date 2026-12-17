/**
 * handHistoryBackup.test.ts
 *
 * Node unit 环境无原生 indexedDB，此处用极简 in-memory mock 覆盖 handHistoryBackup
 * 用到的能力（open + openCursor + put），验证：读取回写、按 id 幂等去重、
 * open 被其他标签页阻塞时 reject 且可重试、事务 abort 时 reject（不永久 pending）。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type BackupModule = typeof import('./handHistoryBackup');
type Handler = (() => void) | null;
let backup: BackupModule;

function createFakeIndexedDB(): IDBFactory {
  const hands = new Map<string, unknown>();

  const db = {
    objectStoreNames: { contains: () => true },
    createObjectStore: () => undefined,
    close: () => undefined,
    onclose: null as unknown,
    onversionchange: null as unknown,
    transaction: (_storeName: string, mode: IDBTransactionMode) => {
      const tx: Record<string, unknown> = {
        objectStore: null,
        oncomplete: null,
        onerror: null,
        onabort: null,
        error: null,
      };
      const store = {
        openCursor: () => {
          const values = [...hands.values()];
          let index = 0;
          const req: Record<string, unknown> = {
            onsuccess: null,
            onerror: null,
            result: null,
          };
          const advance = () => {
            const value = values[index++];
            queueMicrotask(() => {
              req.result = index <= values.length
                ? { value, continue: advance }
                : null;
              (req.onsuccess as null | (() => void))?.();
              if (index > values.length) queueMicrotask(() => (tx.oncomplete as Handler)?.());
            });
          };
          advance();
          return req as unknown as IDBRequest<IDBCursorWithValue>;
        },
        put: (val: unknown) => {
          const obj = val as { id?: unknown };
          hands.set(String(obj.id), val);
          const req = { onsuccess: null as null | (() => void), onerror: null as null | (() => void), result: undefined };
          queueMicrotask(() => req.onsuccess?.());
          return req as unknown as IDBRequest;
        },
        clear: () => {
          hands.clear();
        },
      };
      Object.assign(tx, { objectStore: () => store });
      if (mode === 'readwrite') queueMicrotask(() => (tx.oncomplete as Handler)?.());
      return tx as unknown as IDBTransaction;
    },
  } as unknown as IDBDatabase;

  const openReq = {
    result: db,
    onblocked: null as null | (() => void),
    onupgradeneeded: null as null | (() => void),
    onsuccess: null as null | (() => void),
    onerror: null as null | (() => void),
    error: null as unknown,
  };
  // 事件在 open() 调用时调度：openDB 会在同一同步块内先挂 handler 再交出事件循环，
  // 确保 onsuccess/onupgradeneeded 在微任务刷新前已赋值（与 beforeEach 阶段的提前调度区分）。
  return {
    open: () => {
      queueMicrotask(() => {
        openReq.onupgradeneeded?.();
        queueMicrotask(() => openReq.onsuccess?.());
      });
      return openReq;
    },
  } as unknown as IDBFactory;
}



beforeEach(async () => {
  vi.unstubAllGlobals();
  vi.resetModules();
  vi.stubGlobal('indexedDB', createFakeIndexedDB());
  backup = await import('./handHistoryBackup');
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('handHistoryBackup', () => {
  it('空库读取返回空数组', async () => {
    await expect(backup.loadAllHands()).resolves.toEqual([]);
  });

  it('saveAllHands 写入后 loadAllHands 可回读全部', async () => {
    await backup.saveAllHands([
      { id: 'h1', pot: 100, site: 'stars' },
      { id: 'h2', pot: 220, site: 'gg' },
    ]);
    const hands = await backup.loadAllHands();
    expect(hands.map((h) => h.id)).toEqual(['h1', 'h2']);
    expect(hands[0]).toMatchObject({ id: 'h1', pot: 100 });
  });

  it('重复导入同 id 覆盖旧值、不产生重复记录（幂等去重）', async () => {
    await backup.saveAllHands([{ id: 'h1', pot: 100 }]);
    await backup.saveAllHands([
      { id: 'h1', pot: 999 }, // 同 id 覆盖
      { id: 'h2', pot: 50 },
    ]);
    const hands = await backup.loadAllHands();
    expect(hands).toHaveLength(2);
    const h1 = hands.find((h) => h.id === 'h1');
    expect(h1?.pot).toBe(999);
  });

  it('replaceAllHands 整体替换并支持空数组清空', async () => {
    await backup.saveAllHands([
      { id: 'h1', pot: 100 },
      { id: 'h2', pot: 200 },
    ]);
    await backup.replaceAllHands([
      { id: 'h2', pot: 999 },
      { id: 'h3', pot: 300 },
    ]);
    expect((await backup.loadAllHands()).map((h) => h.id).toSorted()).toEqual(['h2', 'h3']);
    expect((await backup.loadAllHands()).find((h) => h.id === 'h2')?.pot).toBe(999);

    await backup.replaceAllHands([]);
    expect(await backup.loadAllHands()).toEqual([]);
  });

  it('空数组写入直接返回，不触碰数据库', async () => {
    vi.resetModules();
    const openSpy = vi.fn();
    vi.stubGlobal('indexedDB', { open: openSpy } as unknown as IDBFactory);
    const mod = await import('./handHistoryBackup');
    await expect(mod.saveAllHands([])).resolves.toBeUndefined();
    expect(openSpy).not.toHaveBeenCalled();
    vi.resetModules();
  });
});

/** 只触发 onblocked 的假 factory：模拟另一标签页持有旧版本连接。 */
function createBlockingIndexedDB(): IDBFactory {
  const openReq = {
    onblocked: null as null | (() => void),
    onupgradeneeded: null as null | (() => void),
    onsuccess: null as null | (() => void),
    onerror: null as null | (() => void),
  };
  return {
    open: () => {
      queueMicrotask(() => openReq.onblocked?.());
      return openReq;
    },
  } as unknown as IDBFactory;
}

describe('handHistoryBackup open blocked', () => {
  it('open 被其他标签页阻塞时 reject（不永久 pending），关闭后可重试成功', async () => {
    // resetModules 取一个 _db / _dbPromise 均为空的全新实例
    vi.resetModules();
    vi.stubGlobal('indexedDB', createBlockingIndexedDB());
    const blocked = await import('./handHistoryBackup');
    await expect(blocked.loadAllHands()).rejects.toThrow(/IDB_BLOCKED/);

    // 失败路径必须清掉缓存的 pending promise，否则重试会永远拿到同一个 pending
    vi.stubGlobal('indexedDB', createFakeIndexedDB());
    await expect(blocked.loadAllHands()).resolves.toEqual([]);
    vi.resetModules();
  });
});

/**
 * 只触发事务 abort 的假 factory：请求永不 settle，模拟连接失效 / versionchange /
 * 配额回收导致事务中止。未接住 onabort 时导出的 await 会永久挂起。
 */
function createAbortingIndexedDB(): IDBFactory {
  const db = {
    objectStoreNames: { contains: () => true },
    createObjectStore: () => undefined,
    close: () => undefined,
    onclose: null as unknown,
    onversionchange: null as unknown,
    transaction: () => {
      const store = {
        openCursor: () =>
          ({ onsuccess: null, onerror: null, result: null }) as unknown as IDBRequest<IDBCursorWithValue>,
        put: () =>
          ({ onsuccess: null as null | (() => void), onerror: null as null | (() => void), result: undefined }) as unknown as IDBRequest,
      };
      const tx = {
        objectStore: () => store,
        oncomplete: null as null | (() => void),
        onerror: null as null | (() => void),
        onabort: null as null | (() => void),
        error: new Error('transaction aborted'),
      };
      // 处理器在同步块内赋值完成后再触发 abort（与真实 IDB 事件异步到达一致）
      queueMicrotask(() => {
        queueMicrotask(() => tx.onabort?.());
      });
      return tx as unknown as IDBTransaction;
    },
  } as unknown as IDBDatabase;

  const openReq = {
    result: db,
    onblocked: null as null | (() => void),
    onupgradeneeded: null as null | (() => void),
    onsuccess: null as null | (() => void),
    onerror: null as null | (() => void),
    error: null as unknown,
  };
  return {
    open: () => {
      queueMicrotask(() => openReq.onupgradeneeded?.());
      queueMicrotask(() => openReq.onsuccess?.());
      return openReq;
    },
  } as unknown as IDBFactory;
}

describe('handHistoryBackup 事务 abort', () => {
  it('loadAllHands 事务 abort 时 reject（不永久 pending）', async () => {
    vi.resetModules();
    vi.stubGlobal('indexedDB', createAbortingIndexedDB());
    const mod = await import('./handHistoryBackup');
    await expect(mod.loadAllHands()).rejects.toThrow(/aborted/);
    vi.resetModules();
  });

  it('saveAllHands 事务 abort 时 reject（不假装写入成功）', async () => {
    vi.resetModules();
    vi.stubGlobal('indexedDB', createAbortingIndexedDB());
    const mod = await import('./handHistoryBackup');
    await expect(mod.saveAllHands([{ id: 'h1' }])).rejects.toThrow(/aborted/);
    vi.resetModules();
  });
});
