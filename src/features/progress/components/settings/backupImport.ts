/**
 * v4 备份的两条导入路径（只在 progress 设置页内部使用）。
 * - 合并：沿用逐条 submitRecord + 牌局 put 语义，不触碰四个学习 store；
 * - 完整恢复：四个 store apply + 训练记录与牌局原子替换；任何校验失败零写入。
 */
import { LEARNING_ARCHIVE_STORE_IDS, type LearningArchiveStoreId } from '@/shared/types/learningArchive';
import { useProgressStore } from '../../store';
import { replacePersistedRecords } from '../../recordPersistence';
import { loadAllHands, replaceAllHands, saveAllHands, type BackupHand } from '../../utils/handHistoryBackup';
import { prepareLearningArchiveImport } from '../../utils/learningArchiveBackup';
import { isValidTrainingRecord, type BackupPayload } from './backupFormat';

export interface ImportSummary {
  added: number;
  duplicate: number;
  invalid: number;
  failed: number;
}

export interface BackupMergeOutcome {
  summary: ImportSummary;
  handsRestored: number;
  handsFailed: boolean;
}

/** 合并导入记录与牌局（不改学习状态）。记录计数按真实落库结果统计。 */
export async function mergeBackupRecordsAndHands(payload: BackupPayload): Promise<BackupMergeOutcome> {
  const summary: ImportSummary = { added: 0, duplicate: 0, invalid: 0, failed: 0 };
  const submitRecord = useProgressStore.getState().submitRecord;
  for (const candidate of payload.records) {
    if (!isValidTrainingRecord(candidate)) {
      summary.invalid += 1;
      continue;
    }
    const result = await submitRecord(candidate);
    if (result.ok) {
      if (result.status === 'inserted') summary.added += 1;
      else summary.duplicate += 1;
    } else if (result.reason === 'invalid') {
      summary.invalid += 1;
    } else {
      summary.failed += 1;
    }
  }
  let handsRestored = 0;
  let handsFailed = false;
  if (payload.hands.length > 0) {
    try {
      await saveAllHands(payload.hands);
      handsRestored = payload.hands.length;
    } catch {
      handsFailed = true;
    }
  }
  return { summary, handsRestored, handsFailed };
}

export type FullRestoreFailureReason =
  | 'archive-invalid'
  | 'incomplete'
  | 'invalid-records'
  | 'records-loading'
  | 'records-busy'
  | 'records-failed'
  | 'hands-read-failed'
  | 'apply-failed';

export type FullRestoreResult =
  | { ok: true; storeIds: LearningArchiveStoreId[]; recordCount: number; handCount: number }
  | { ok: false; reason: FullRestoreFailureReason };

export function canFullRestore(
  payload: BackupPayload,
  preview: { partial: boolean; invalidRecordCount: number; archiveStoreIds: LearningArchiveStoreId[] },
  recordsLoaded: boolean,
): boolean {
  return (
    recordsLoaded &&
    !preview.partial &&
    preview.invalidRecordCount === 0 &&
    preview.archiveStoreIds.length === LEARNING_ARCHIVE_STORE_IDS.length &&
    payload.stores &&
    LEARNING_ARCHIVE_STORE_IDS.every((id) => payload.stores[id] !== undefined)
  );
}

function hasUniqueRecordIds(records: BackupPayload['records']): boolean {
  const ids = new Set<string>();
  for (const record of records) {
    if (!isValidTrainingRecord(record)) continue;
    if (ids.has(record.id)) return false;
    ids.add(record.id);
  }
  return true;
}

/**
 * 完整恢复：学习档案四 store + 训练记录替换 + 牌局替换。
 * 先确认全部可恢复，再执行数据写入；若牌局写入失败会尽量回滚训练记录。
 */
export async function restoreFullBackup(payload: BackupPayload): Promise<FullRestoreResult> {
  let archivePlan;
  try {
    archivePlan = await prepareLearningArchiveImport(payload.stores);
  } catch {
    return { ok: false, reason: 'archive-invalid' };
  }
  if (!archivePlan.ok) return { ok: false, reason: 'archive-invalid' };
  if (
    payload.partial ||
    !LEARNING_ARCHIVE_STORE_IDS.every((id) => payload.stores[id] !== undefined)
  ) {
    return { ok: false, reason: 'incomplete' };
  }
  if (
    payload.records.some((record) => !isValidTrainingRecord(record)) ||
    !hasUniqueRecordIds(payload.records)
  ) {
    return { ok: false, reason: 'invalid-records' };
  }
  if (!useProgressStore.getState().recordsLoaded) return { ok: false, reason: 'records-loading' };

  const validRecords = payload.records.filter(isValidTrainingRecord);
  const previousRecords = useProgressStore.getState().records;
  let previousHands: BackupHand[];
  try {
    previousHands = await loadAllHands();
  } catch {
    return { ok: false, reason: 'hands-read-failed' };
  }

  let recordsReplaced = false;
  let handsReplaced = false;
  try {
    const replaced = await replacePersistedRecords(validRecords);
    if (!replaced.ok) {
      return { ok: false, reason: replaced.reason === 'busy' ? 'records-busy' : 'records-failed' };
    }
    recordsReplaced = true;
    useProgressStore.setState({ records: validRecords });
    await replaceAllHands(payload.hands);
    handsReplaced = true;
    archivePlan.apply();
    return {
      ok: true,
      storeIds: archivePlan.storeIds,
      recordCount: validRecords.length,
      handCount: payload.hands.length,
    };
  } catch {
    // 尽力回滚到导入前的训练记录 / 牌局；失败也不掩盖原始错误。
    if (handsReplaced) {
      try {
        await replaceAllHands(previousHands);
      } catch {
        // 回滚失败无法进一步恢复，保持错误结果。
      }
    }
    if (recordsReplaced) {
      const rollback = await replacePersistedRecords(previousRecords);
      if (rollback.ok) useProgressStore.setState({ records: previousRecords });
    }
    return { ok: false, reason: 'apply-failed' };
  }
}
