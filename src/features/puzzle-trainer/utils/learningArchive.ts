/** puzzle-trainer 学习档案适配器：捕获 / 迁移 / 恢复本 store 的持久化数据面。 */
import type { LearningArchiveProvider } from '@/shared/types/learningArchive';
import {
  createLearningArchiveSnapshot,
  prepareLearningArchiveRestore,
} from '@/shared/utils/learningArchiveSnapshot';
import { usePuzzleStore } from '../store';

export const puzzleLearningArchiveProvider: LearningArchiveProvider = {
  id: 'puzzle-trainer',
  capture() {
    const options = usePuzzleStore.persist.getOptions();
    const state = usePuzzleStore.getState();
    const persisted = options.partialize ? options.partialize(state) : state;
    return createLearningArchiveSnapshot(persisted, options.version ?? 0);
  },
  prepareRestore(snapshot) {
    const options = usePuzzleStore.persist.getOptions();
    const state = usePuzzleStore.getState();
    const persisted = options.partialize ? options.partialize(state) : state;
    const migrate = options.migrate as
      | ((persistedState: unknown, fromVersion: number) => unknown)
      | undefined;
    return prepareLearningArchiveRestore({
      snapshot,
      currentState: persisted,
      currentVersion: options.version ?? 0,
      migrate,
      apply: (restored) => {
        usePuzzleStore.setState(
          restored as unknown as Partial<ReturnType<typeof usePuzzleStore.getState>>,
        );
      },
    });
  },
};

