/** hand-history IndexedDB 唯一适配器：连接生命周期与事务语义在此收敛。 */
export const HAND_HISTORY_DB = {
  name: 'hand-history-db',
  version: 1,
  storeName: 'hands',
  cursorBatchSize: 200,
} as const;

let cachedDb: IDBDatabase | null = null;
let dbPromise: Promise<IDBDatabase> | null = null;

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(HAND_HISTORY_DB.name, HAND_HISTORY_DB.version);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(HAND_HISTORY_DB.storeName)) {
        db.createObjectStore(HAND_HISTORY_DB.storeName, { keyPath: 'id' });
      }
    };
    request.onblocked = () =>
      reject(new Error(`IDB_BLOCKED: ${HAND_HISTORY_DB.name} open blocked by another tab`));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error(`IDB_OPEN_FAILED: ${HAND_HISTORY_DB.name}`));
  });
}

/** 并发调用复用同一 open promise；close/versionchange 后允许重新建连。 */
export function openHandHistoryDatabase(): Promise<IDBDatabase> {
  if (cachedDb) return Promise.resolve(cachedDb);
  if (dbPromise) return dbPromise;

  const pending: Promise<IDBDatabase> = openDatabase().then((db) => {
    cachedDb = db;
    const reset = () => {
      if (cachedDb !== db) return;
      cachedDb = null;
      if (dbPromise === pending) dbPromise = null;
    };
    db.onclose = reset;
    db.onversionchange = () => {
      db.close();
      reset();
    };
    return db;
  }).catch((error: unknown) => {
    if (dbPromise === pending) dbPromise = null;
    throw error;
  });

  dbPromise = pending;
  return pending;
}

function transactionError(context: string, tx: IDBTransaction): Error {
  return tx.error ?? new Error(`IDB_ABORTED: ${context}`);
}

/** 游标分批读取；每 200 条让出一个 microtask，避免一次性大数组阻塞主线程。 */
export async function readAllHandHistoryRecords<T>(): Promise<T[]> {
  const db = await openHandHistoryDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(HAND_HISTORY_DB.storeName, 'readonly');
    const store = tx.objectStore(HAND_HISTORY_DB.storeName);
    const results: T[] = [];
    tx.oncomplete = () => resolve(results);
    // 请求 error 已由 cursor.onerror 接收；真实 IDB 随后会 abort，这里只补 abort 收尾。
    tx.onabort = () => reject(transactionError('hands.read', tx));

    const request = store.openCursor();
    request.onerror = () =>
      reject(request.error ?? new Error('IDB_READ_FAILED: hands'));
    request.onsuccess = async () => {
      try {
        const cursor = request.result;
        if (!cursor) return;
        results.push(cursor.value as T);
        if (results.length % HAND_HISTORY_DB.cursorBatchSize === 0) {
          await Promise.resolve();
        }
        cursor.continue();
      } catch (error) {
        reject(error);
      }
    };
  });
}

function writeTransaction(context: string, write: (store: IDBObjectStore) => void): Promise<void> {
  return openHandHistoryDatabase().then((db) => new Promise<void>((resolve, reject) => {
    const tx = db.transaction(HAND_HISTORY_DB.storeName, 'readwrite');
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(transactionError(context, tx));
    tx.onabort = () => reject(transactionError(context, tx));
    try {
      write(tx.objectStore(HAND_HISTORY_DB.storeName));
    } catch (error) {
      reject(error);
      try {
        tx.abort();
      } catch {
        // 已按原始写错误 reject；abort 失败不得覆盖该原因。
      }
    }
  }));
}

export function putHandHistoryRecords<T>(hands: readonly T[]): Promise<void> {
  return writeTransaction('hands.write', (store) => {
    for (const hand of hands) store.put(hand);
  });
}

export function deleteHandHistoryRecord(id: string): Promise<void> {
  return writeTransaction('hands.delete', (store) => store.delete(id));
}

export function clearHandHistoryRecords(): Promise<void> {
  return writeTransaction('hands.clear', (store) => store.clear());
}

/** 原子替换全部牌局：同一事务内 clear + put；任一写入失败 abort，旧数据保留。 */
export function replaceHandHistoryRecords<T>(hands: readonly T[]): Promise<void> {
  return writeTransaction('hands.replace', (store) => {
    store.clear();
    for (const hand of hands) store.put(hand);
  });
}
