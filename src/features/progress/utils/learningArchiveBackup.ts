/**
 * 设置页完整学习档案备份的编排层：
 * - 捕获四个 store 的快照（progress 直接适配，其余经注册表）；
 * - 导入时先确保 provider 已加载，再全部 prepare 通过后才统一 apply，避免半写入。
 * 不读写 localStorage / IndexedDB，也不触发完整学习协议（避免重复记账）。
 */
import {
  LEARNING_ARCHIVE_PROVIDER_IDS,
  LEARNING_ARCHIVE_STORE_IDS,
  type LearningArchiveProviderId,
  type LearningArchiveRestoreFailureReason,
  type LearningArchiveRestorePreparation,
  type LearningArchiveStoreId,
  type LearningArchiveStores,
} from '@/shared/types/learningArchive';
import {
  ensureLearningArchiveProviders,
  getLearningArchiveProvider,
} from '@/shared/stores/learningArchiveRegistry';
import {
  captureProgressArchiveSnapshot,
  prepareProgressArchiveRestore,
} from './learningArchive';

export interface CollectedLearningArchive {
  stores: LearningArchiveStores;
  missing: LearningArchiveProviderId[];
}

export async function collectLearningArchive(): Promise<CollectedLearningArchive> {
  const stores: LearningArchiveStores = {
    progress: captureProgressArchiveSnapshot(),
  };
  try {
    await ensureLearningArchiveProviders();
  } catch {
    // 仍捕获已注册的 provider，缺失分区由 missing 标记为部分备份。
  }
  const missing: LearningArchiveProviderId[] = [];
  for (const id of LEARNING_ARCHIVE_PROVIDER_IDS) {
    const provider = getLearningArchiveProvider(id);
    if (!provider) {
      missing.push(id);
      continue;
    }
    stores[id] = provider.capture();
  }
  return { stores, missing };
}

export type LearningArchiveImportPreparation =
  | {
      ok: true;
      storeIds: LearningArchiveStoreId[];
      apply: () => void;
    }
  | {
      ok: false;
      reason:
        | LearningArchiveRestoreFailureReason
        | 'providers-unavailable'
        | 'empty';
    };

/** 全部 store 先 prepare（无副作用）；任一失败即返回，不做部分恢复。 */
export async function prepareLearningArchiveImport(
  stores: LearningArchiveStores,
): Promise<LearningArchiveImportPreparation> {
  const presentIds = LEARNING_ARCHIVE_STORE_IDS.filter((id) => stores[id] !== undefined);
  if (presentIds.length === 0) return { ok: false, reason: 'empty' };

  if (LEARNING_ARCHIVE_PROVIDER_IDS.some((id) => stores[id] !== undefined)) {
    try {
      await ensureLearningArchiveProviders();
    } catch {
      return { ok: false, reason: 'providers-unavailable' };
    }
  }

  const plans: Array<{ id: LearningArchiveStoreId; apply: () => void }> = [];
  for (const id of presentIds) {
    const snapshot = stores[id];
    if (!snapshot) continue;
    let prepared: LearningArchiveRestorePreparation;
    if (id === 'progress') {
      prepared = prepareProgressArchiveRestore(snapshot);
    } else {
      const provider = getLearningArchiveProvider(id);
      if (!provider) return { ok: false, reason: 'providers-unavailable' };
      prepared = provider.prepareRestore(snapshot);
    }
    if (!prepared.ok) return prepared;
    plans.push({ id, apply: prepared.apply });
  }
  return {
    ok: true,
    storeIds: plans.map((plan) => plan.id),
    apply: () => {
      for (const plan of plans) plan.apply();
    },
  };
}
