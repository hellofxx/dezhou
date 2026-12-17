/** progress 学习档案适配器：捕获 partialize 数据面，并按既有 migrate 链校验 / 恢复。 */
import type {
  LearningArchiveRestorePreparation,
  LearningArchiveStoreSnapshot,
} from '@/shared/types/learningArchive';
import {
  createLearningArchiveSnapshot,
  prepareLearningArchiveRestore,
} from '@/shared/utils/learningArchiveSnapshot';
import { useProgressStore } from '../store';

function getPersistedProgressData(): Record<string, unknown> {
  const options = useProgressStore.persist.getOptions();
  const state = useProgressStore.getState();
  const persisted = options.partialize ? options.partialize(state) : state;
  return persisted as Record<string, unknown>;
}

export function captureProgressArchiveSnapshot(): LearningArchiveStoreSnapshot {
  const options = useProgressStore.persist.getOptions();
  return createLearningArchiveSnapshot(getPersistedProgressData(), options.version ?? 0);
}

export function prepareProgressArchiveRestore(
  snapshot: unknown,
): LearningArchiveRestorePreparation {
  const options = useProgressStore.persist.getOptions();
  const migrate = options.migrate as
    | ((persistedState: unknown, fromVersion: number) => unknown)
    | undefined;
  return prepareLearningArchiveRestore({
    snapshot,
    currentState: getPersistedProgressData(),
    currentVersion: options.version ?? 0,
    migrate,
    apply: (restored) => {
      // records / recordsLoaded 属于运行态（已由 partialize 排除），保持现有内存与 IDB 状态。
      useProgressStore.setState(
        restored as unknown as Partial<ReturnType<typeof useProgressStore.getState>>,
      );
    },
  });
}

