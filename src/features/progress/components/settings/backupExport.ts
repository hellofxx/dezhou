/** 设置页完整备份 v4 的纯数据装配：读取归档与当前 records、hands、捕获四 store 档案并标记缺失分区。 */
import { APP_VERSION, BUILD_INFO } from '@/shared/constants/app';
import type { GameVariant } from '@/shared/types/poker';
import type { MentorStyle } from '@/shared/types/mentor';
import type { TrainingRecord, UserSettings } from '../../types';
import type { BackupHand } from '../../utils/handHistoryBackup';
import { loadAllHands } from '../../utils/handHistoryBackup';
import { collectLearningArchive } from '../../utils/learningArchiveBackup';
import { recordDatabase, type ArchivedTrainingRecord } from '../../utils/recordDatabase';
import { useProgressStore } from '../../store';
import { EXPORT_DATA_VERSION } from './backupFormat';

export type MissingExportSection = 'records' | 'hands' | 'learning-archive';

export interface BackupExportSource {
  records: TrainingRecord[];
  settings: UserSettings;
  preferences: {
    mentorStyle: MentorStyle;
    currentGameVariant: GameVariant;
    dailyQuestionLimit: number;
  };
}

export interface BackupExportResult {
  payload: Record<string, unknown>;
  missing: MissingExportSection[];
  /** 本次实际导出的 records 条数（archive + 当前 active，按 id 去重后）。 */
  recordCount: number;
}

/** 导出 records = 归档 + 当前 active：按 id 去重（active 优先），统一 createdAt 升序。 */
function mergeExportRecords(
  archived: ArchivedTrainingRecord[],
  active: TrainingRecord[],
): TrainingRecord[] {
  const byId = new Map<string, TrainingRecord>();
  for (const record of archived) byId.set(record.id, record);
  for (const record of active) byId.set(record.id, record);
  return [...byId.values()].toSorted(
    (a, b) =>
      (a.createdAt ?? 0) - (b.createdAt ?? 0) ||
      (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );
}

export function readBackupFileText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(reader.error ?? new Error('file read failed'));
    reader.readAsText(file);
  });
}

/** 触发浏览器下载（不依赖 IDB / 网络）。 */
export function triggerJsonDownload(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export async function buildBackupExport(source: BackupExportSource): Promise<BackupExportResult> {
  let archived: ArchivedTrainingRecord[] | null = null;
  try {
    archived = await recordDatabase.getArchived();
  } catch {
    // 归档读取失败 → 标记 records 分区缺失（partial），仍保底导出当前 records
    archived = null;
  }
  let hands: BackupHand[] | null = null;
  try {
    hands = await loadAllHands();
  } catch {
    // 读取失败 → 走部分导出；绝不写 hands: [] 冒充完整备份
    hands = null;
  }
  const recordsLoaded = useProgressStore.getState().recordsLoaded;
  let stores: Awaited<ReturnType<typeof collectLearningArchive>>['stores'] = {};
  let archiveMissing = true;
  try {
    const archive = await collectLearningArchive();
    stores = archive.stores;
    archiveMissing = archive.missing.length > 0;
  } catch {
    // 进度快照都未能捕获时仍导出可用数据，并明确标记为部分备份
  }

  const missing: MissingExportSection[] = [];
  if (!recordsLoaded || archived === null) missing.push('records');
  if (hands === null) missing.push('hands');
  if (archiveMissing) missing.push('learning-archive');
  const records = mergeExportRecords(archived ?? [], source.records);
  return {
    missing,
    recordCount: records.length,
    payload: {
      version: APP_VERSION,
      buildInfo: BUILD_INFO,
      dataVersion: EXPORT_DATA_VERSION,
      exportedAt: new Date().toISOString(),
      partial: missing.length > 0,
      ...(missing.length > 0 ? { missingSections: missing } : {}),
      records,
      settings: source.settings,
      preferences: source.preferences,
      ...(hands === null ? {} : { hands }),
      stores,
    },
  };
}
