/**
 * 学习档案快照的纯函数工具：JSON 数据克隆、恢复前迁移与白名单形状校验。
 * 不读写 localStorage / IndexedDB，不依赖任何 feature。
 */
import type {
  LearningArchiveRestorePreparation,
  LearningArchiveStoreSnapshot,
} from '@/shared/types/learningArchive';

export function isArchiveRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** 只保留 JSON 可持久化的数据字段（函数、undefined 按 JSON 语义丢弃）。 */
export function toArchiveRecord(value: unknown): Record<string, unknown> | null {
  if (typeof value !== 'object' || value === null) return null;
  try {
    const serialized = JSON.stringify(value);
    if (serialized === undefined) return null;
    const parsed: unknown = JSON.parse(serialized);
    return isArchiveRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function createLearningArchiveSnapshot(
  state: unknown,
  schemaVersion: number,
): LearningArchiveStoreSnapshot {
  const data = toArchiveRecord(state);
  if (!data) throw new Error('learning archive state must be a JSON object');
  return { schemaVersion, state: data };
}

/** 只校验顶层数据类型，防止明显错位；数组内部元素由各 store 的消费代码与既有守卫兜底。 */
function hasCompatibleTopLevelKind(expected: unknown, actual: unknown): boolean {
  if (expected === null) return true;
  // 快照可能把当前为空的字段恢复为对象 / 数组（如 activeTrackId、rushBest），null 是合法终态。
  if (actual === null) return true;
  if (Array.isArray(expected)) return Array.isArray(actual);
  if (isArchiveRecord(expected)) return isArchiveRecord(actual);
  if (typeof expected === 'number') return typeof actual === 'number' && Number.isFinite(actual);
  return typeof actual === typeof expected;
}

export interface PrepareLearningArchiveRestoreOptions {
  snapshot: unknown;
  /** 当前 store 的持久化数据面；progress 需传 partialize 后的结果。 */
  currentState: unknown;
  currentVersion: number;
  migrate?: (persistedState: unknown, fromVersion: number) => unknown;
  apply: (state: Record<string, unknown>) => void;
}

/**
 * 先完整校验 / 迁移，再返回延迟 apply；调用方可在全部 store prepare 通过后再统一写入。
 * 任一不自洽即返回失败，不产生副作用。
 */
export function prepareLearningArchiveRestore(
  options: PrepareLearningArchiveRestoreOptions,
): LearningArchiveRestorePreparation {
  const { snapshot, currentState, currentVersion, migrate, apply } = options;
  if (!isArchiveRecord(snapshot)) return { ok: false, reason: 'malformed-snapshot' };
  const { schemaVersion, state } = snapshot;
  if (
    typeof schemaVersion !== 'number' ||
    !Number.isInteger(schemaVersion) ||
    schemaVersion < 0 ||
    !isArchiveRecord(state)
  ) {
    return { ok: false, reason: 'malformed-snapshot' };
  }
  if (schemaVersion > currentVersion) return { ok: false, reason: 'future-version' };
  const sourceState = toArchiveRecord(state);
  if (!sourceState) return { ok: false, reason: 'malformed-snapshot' };

  let migrated: unknown = sourceState;
  if (schemaVersion < currentVersion) {
    if (!migrate) return { ok: false, reason: 'migration-unavailable' };
    try {
      migrated = migrate(toArchiveRecord(sourceState), schemaVersion);
    } catch {
      return { ok: false, reason: 'invalid-state' };
    }
  }
  const candidate = toArchiveRecord(migrated);
  const current = toArchiveRecord(currentState);
  if (!candidate || !current) return { ok: false, reason: 'invalid-state' };

  // 顶层白名单：键集合必须完全一致，防止旧字段残留或外部 JSON 注入未知字段。
  const candidateKeys = Object.keys(candidate).toSorted();
  const currentKeys = Object.keys(current).toSorted();
  if (
    candidateKeys.length !== currentKeys.length ||
    candidateKeys.some((key, index) => key !== currentKeys[index])
  ) {
    return { ok: false, reason: 'invalid-state' };
  }
  for (const key of currentKeys) {
    if (!hasCompatibleTopLevelKind(current[key], candidate[key])) {
      return { ok: false, reason: 'invalid-state' };
    }
  }

  return { ok: true, apply: () => apply(candidate) };
}
