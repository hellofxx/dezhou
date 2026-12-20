/**
 * 训练记录持久化协调器（内存优先 + 可等待结果 + 待重试队列 + 删除/清空防复活）。
 *
 * 分工：
 * - 内存 records 由 progress store 维护（同步、可供 UI 立即读取）；
 * - 本模块只负责「内存 → IndexedDB」这一段：结果可等待、失败可重试、删除/清空不被
 *   在途写入或延迟加载复活、加载屏障可观测。
 *
 * 关键不变量：
 * - `persistRecord` 永不 reject（失败以 `{ ok: false, reason: 'failed' }` 返回并在内存保留），
 *   调用方无需 try/catch；
 * - 失败记录进入 pending 队列（运行态，不持久化），`retryPendingRecords()` 只重写 IDB，
 *   不重新 emit 训练事件、不重新评分 / 不重复计数；
 * - 每个 id 的写入按代次分配 token：删除 / 清空 / 裁剪只让旧代次失效，同一 id 的新写入
 *   不复用旧 Promise；旧在途写迟到落库时，仅当没有更新代次时才补偿删除（防复活且不误删新行）；
 * - `epoch` 供 store.bootstrap 在延迟加载返回时判定「期间是否发生过清空」，旧快照作废；
 *   `removedIds` / `loadPrunedIds` 只供延迟加载过滤「期间被删除 / 裁剪」的单条记录。
 */
import type { TrainingRecord } from '@/shared/types/training';
import { recordDatabase } from './utils/recordDatabase';
import {
  classifyPersistenceReason,
  getPersistenceGeneration,
  reportPersistenceFailure,
  reportPersistenceSuccess,
} from './persistenceStatus';

/** 单条记录的持久化结果（跨模块稳定契约，供后续 UI 消费）。 */
export type RecordPersistResult =
  | { ok: true; status: 'inserted' | 'exists' }
  | {
      ok: false;
      reason: 'invalid' | 'cancelled' | 'failed';
      error?: unknown;
      /** true = 记录仍保留在内存（等待重试）；false = 未入账 / 已被删除 */
      retainedInMemory: boolean;
    };

export interface PendingRetrySummary {
  retried: number;
  saved: number;
  failed: number;
}

/** records 自动裁剪阈值（保留最近 N 条） */
const RECORD_LIMIT = 1000;
/** 已删除 id 的墓碑上限，防止长会话无界增长 */
const REMOVED_IDS_LIMIT = 1000;

/** 失败待重试队列（运行态，不持久化） */
const pending = new Map<string, TrainingRecord>();
interface InFlightWrite {
  token: number;
  promise: Promise<RecordPersistResult>;
}
/** 同 id 在途写入（避免重复落库；仅当 token 仍是最新写入代次时才复用） */
const inFlight = new Map<string, InFlightWrite>();
/** 每个 id 最新写入代次；删除 / 清空 / 裁剪移除或替换后旧代次自动失效 */
const writeTokens = new Map<string, number>();
let nextWriteToken = 0;
/** 真实尚未结算的写入数（含取消后仍迟到返回的旧代次），完整恢复忙判定必须看到它们。 */
let activeWrites = 0;
/** 本次会话被删除的 id（只用于延迟加载过滤，不参与写入取消判定） */
const removedIds = new Set<string>();
/** 仅加载期保留完整裁剪批次，结束后释放，避免长期墓碑上限漏过滤。 */
const loadPrunedIds = new Set<string>();

let epoch = 0;
let loading = true;
/** store 注入的裁剪回调，避免协调器反向 import store 成环。 */
let recordCleanupHandler: ((removedIds: string[]) => void) | null = null;

/** 训练结果是否可入账（纵深防御：空会话 / 缺 result 一律拒收）。 */
export function isPersistableRecord(record: TrainingRecord | null | undefined): boolean {
  return Boolean(record && record.result && record.result.totalQuestions > 0);
}

export function getPendingRecordCount(): number {
  return pending.size;
}

/** 清空 / 删除代次：变化即代表「期间发生过清空」，延迟加载的旧快照必须作废。 */
export function getRecordsEpoch(): number {
  return epoch;
}

/** 记录是否在本次会话被删除（延迟加载据此过滤单条记录）。 */
export function isRecordRemoved(id: string): boolean {
  return removedIds.has(id) || loadPrunedIds.has(id);
}

/** 初始化屏障：records 恢复（或降级）结束时调用；幂等。 */
export function markRecordsLoadingDone(): void {
  loading = false;
  loadPrunedIds.clear();
}

/** 初始化屏障：每次重新加载 records 前重置，避免重试沿用已关闭状态。 */
export function markRecordsLoadingStart(): void {
  loading = true;
  loadPrunedIds.clear();
}

/** 初始化屏障：records 是否仍在从 IndexedDB 恢复。 */
export function isRecordsLoading(): boolean {
  return loading;
}

/** 注册 IDB 裁剪结果回调（由 progress store 注入，同步移除内存镜像）。 */
export function setRecordCleanupHandler(handler: ((removedIds: string[]) => void) | null): void {
  recordCleanupHandler = handler;
}

function rememberRemovedId(id: string): void {
  removedIds.add(id);
  if (removedIds.size > REMOVED_IDS_LIMIT) {
    const oldest = removedIds.values().next();
    if (!oldest.done) removedIds.delete(oldest.value);
  }
}

/** 取消某条记录的待写 / 在途写入（删除记录时调用）：移除该 id 的写入代次。 */
export function cancelPendingRecord(id: string): void {
  rememberRemovedId(id);
  pending.delete(id);
  writeTokens.delete(id);
}

/** 取消全部待写 / 在途写入（清空记录时调用）：推进代次，旧 in-flight 不可被新写入复用。 */
export function cancelAllPendingRecords(): void {
  epoch += 1;
  pending.clear();
  writeTokens.clear();
  inFlight.clear();
}

/**
 * 持久化单条记录（内存已由 store 写入，这里只落库）。
 * 结果永不 reject：失败保留在内存并进入 pending 队列等待重试。
 */
export async function persistRecord(record: TrainingRecord): Promise<RecordPersistResult> {
  if (!isPersistableRecord(record)) {
    return { ok: false, reason: 'invalid', retainedInMemory: false };
  }
  const running = inFlight.get(record.id);
  if (running && running.token === writeTokens.get(record.id)) return running.promise;
  const token = ++nextWriteToken;
  writeTokens.set(record.id, token);
  activeWrites += 1;
  const promise = runPersist(record, token).finally(() => {
    activeWrites -= 1;
    if (inFlight.get(record.id)?.token === token) inFlight.delete(record.id);
  });
  inFlight.set(record.id, { token, promise });
  return promise;
}

async function runPersist(record: TrainingRecord, token: number): Promise<RecordPersistResult> {
  const startEpoch = epoch;
  const generation = getPersistenceGeneration('records');
  try {
    const status = await recordDatabase.addIfAbsent(record);
    if (isCancelled(record.id, token, startEpoch)) {
      const latest = writeTokens.get(record.id);
      // 仅当取消后没有更新代次的写入时才补偿；不得误删新代次已落库的新行。
      if (status === 'inserted' && (latest === undefined || latest === token)) compensateDelete(record.id);
      return { ok: false, reason: 'cancelled', retainedInMemory: false };
    }
    pending.delete(record.id);
    // 新写入成功即代表该 id 的最新状态：撤回只用于延迟加载过滤的旧墓碑。
    removedIds.delete(record.id);
    loadPrunedIds.delete(record.id);
    reportPersistenceSuccess('records', { generation, pending: pending.size });
    if (status === 'inserted') void runCleanup();
    return { ok: true, status };
  } catch (error) {
    if (isCancelled(record.id, token, startEpoch)) {
      return { ok: false, reason: 'cancelled', retainedInMemory: false };
    }
    pending.set(record.id, record);
    reportPersistenceFailure('records', {
      reason: classifyPersistenceReason(error),
      operation: 'add',
      pending: pending.size,
    });
    return { ok: false, reason: 'failed', error, retainedInMemory: true };
  }
}

function isCancelled(id: string, token: number, startEpoch: number): boolean {
  return startEpoch !== epoch || writeTokens.get(id) !== token;
}

/** 写入在取消之后才落库：补偿删除，避免删除 / 清空被复活。 */
function compensateDelete(id: string): void {
  void recordDatabase.delete(id).catch((error: unknown) => {
    console.warn('[progress] 补偿删除训练记录失败', error);
  });
}

async function runCleanup(): Promise<void> {
  const generation = getPersistenceGeneration('cleanup');
  const startingWriteToken = nextWriteToken;
  try {
    const { removedIds: prunedIds } = await recordDatabase.cleanup(RECORD_LIMIT);
    for (const id of prunedIds) {
      rememberRemovedId(id);
      if (loading) loadPrunedIds.add(id);
      // 只作废清理开始前就已存在的写入代次；清理期间开启的新写入已排在本事务之后。
      const latest = writeTokens.get(id);
      if (latest !== undefined && latest <= startingWriteToken) writeTokens.delete(id);
    }
    // 裁剪事务已提交：先上报成功，再同步内存；handler 失败不得反转 cleanup 状态。
    reportPersistenceSuccess('cleanup', { generation });
    try {
      recordCleanupHandler?.(prunedIds);
    } catch (error) {
      console.warn('[progress] 同步裁剪后的内存记录失败', error);
    }
  } catch (error) {
    // cleanup 失败只标记 cleanup 来源，绝不清除 records 来源的失败态
    reportPersistenceFailure('cleanup', {
      reason: classifyPersistenceReason(error),
      operation: 'cleanup',
    });
  }
}

/**
 * 重试全部待写记录（只重写 IDB，不重新 emit 训练事件 / 不重新评分）。
 * @returns 尝试条数 / 成功条数 / 失败条数
 */
export async function retryPendingRecords(): Promise<PendingRetrySummary> {
  const queued = [...pending.values()];
  let saved = 0;
  let failed = 0;
  for (const record of queued) {
    const result = await persistRecord(record);
    if (result.ok) saved += 1;
    else if (result.reason !== 'cancelled') failed += 1;
  }
  return { retried: queued.length, saved, failed };
}

/** 删除单条记录时的持久化侧处理：取消在途 / 待写任务（防复活）后再删库。 */
export function removePersistedRecord(id: string): void {
  cancelPendingRecord(id);
  void recordDatabase.delete(id).catch((error: unknown) => {
    console.warn('[progress] 删除训练记录失败', error);
    reportPersistenceFailure('records', {
      reason: classifyPersistenceReason(error),
      operation: 'delete',
      pending: pending.size,
    });
  });
}

/**
 * 清空记录时的持久化侧处理：推进代次 + 取消待写任务（延迟加载不复活），再清库。
 * 清库失败不假装成功：先回调 onFailure 让调用方回滚内存，再上报 records 来源失败。
 */
export function clearPersistedRecords(onFailure: () => void): void {
  cancelAllPendingRecords();
  const generation = getPersistenceGeneration('records');
  void recordDatabase.clear().then(
    () => {
      // 清库成功：旧 epoch 已作废延迟加载，过滤墓碑一并退休。
      removedIds.clear();
      loadPrunedIds.clear();
      reportPersistenceSuccess('records', { generation, pending: pending.size });
    },
    (error: unknown) => {
      console.warn('[progress] 清空训练记录失败', error);
      onFailure();
      reportPersistenceFailure('records', {
        reason: classifyPersistenceReason(error),
        operation: 'clear',
        pending: pending.size,
      });
    },
  );
}

export type ReplacePersistedRecordsResult =
  | { ok: true }
  | { ok: false; reason: 'busy' | 'failed' };

/**
 * 学习档案『完整恢复』用：在同一次 IDB 事务里清空并重新写入给定记录。
 * 仍有待写 / 在途写入时拒绝执行，避免旧写入完成后的补偿删除误删新档案记录。
 */
export async function replacePersistedRecords(
  records: TrainingRecord[],
): Promise<ReplacePersistedRecordsResult> {
  if (pending.size > 0 || activeWrites > 0) return { ok: false, reason: 'busy' };
  cancelAllPendingRecords();
  const generation = getPersistenceGeneration('records');
  try {
    await recordDatabase.replaceAll(records);
    removedIds.clear();
    loadPrunedIds.clear();
    reportPersistenceSuccess('records', { generation, pending: pending.size });
    return { ok: true };
  } catch (error) {
    reportPersistenceFailure('records', {
      reason: classifyPersistenceReason(error),
      operation: 'replace',
      pending: pending.size,
    });
    return { ok: false, reason: 'failed' };
  }
}
