/**
 * 学习档案备份 v4 的跨模块契约。
 * 四个 zustand persist store 各产出一份「schemaVersion + 数据 state」快照；
 * 备份格式与导入恢复在 progress 设置页收口，feature 侧只通过注册表提供适配器。
 */

export const LEARNING_ARCHIVE_STORE_IDS = [
  'progress',
  'strategy-academy',
  'theory-academy',
  'puzzle-trainer',
] as const;

export type LearningArchiveStoreId = (typeof LEARNING_ARCHIVE_STORE_IDS)[number];
export type LearningArchiveProviderId = Exclude<LearningArchiveStoreId, 'progress'>;

export const LEARNING_ARCHIVE_PROVIDER_IDS = [
  'strategy-academy',
  'theory-academy',
  'puzzle-trainer',
] as const satisfies readonly LearningArchiveProviderId[];

export interface LearningArchiveStoreSnapshot {
  /** 来源 store 的 persist version；导入时用于决定是否走该 store 的既有 migrate。 */
  schemaVersion: number;
  /** 仅 JSON 数据字段；不含 action 函数与 records 等运行态字段。 */
  state: Record<string, unknown>;
}

export type LearningArchiveStores = Partial<
  Record<LearningArchiveStoreId, LearningArchiveStoreSnapshot>
>;

export type LearningArchiveRestoreFailureReason =
  | 'malformed-snapshot'
  | 'future-version'
  | 'migration-unavailable'
  | 'invalid-state';

export type LearningArchiveRestorePreparation =
  | { ok: true; apply: () => void }
  | { ok: false; reason: LearningArchiveRestoreFailureReason };

export interface LearningArchiveProvider {
  id: LearningArchiveProviderId;
  capture: () => LearningArchiveStoreSnapshot;
  prepareRestore: (snapshot: unknown) => LearningArchiveRestorePreparation;
}
