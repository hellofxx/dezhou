/** theory-academy 学习档案适配器：捕获 / 迁移 / 恢复本 store 的持久化数据面。 */
import type { LearningArchiveProvider } from '@/shared/types/learningArchive';
import {
  createLearningArchiveSnapshot,
  prepareLearningArchiveRestore,
} from '@/shared/utils/learningArchiveSnapshot';
import { useTheoryStore } from '../store';

export const theoryLearningArchiveProvider: LearningArchiveProvider = {
  id: 'theory-academy',
  capture() {
    const options = useTheoryStore.persist.getOptions();
    const state = useTheoryStore.getState();
    const persisted = options.partialize ? options.partialize(state) : state;
    return createLearningArchiveSnapshot(persisted, options.version ?? 0);
  },
  prepareRestore(snapshot) {
    const options = useTheoryStore.persist.getOptions();
    const state = useTheoryStore.getState();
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
        useTheoryStore.setState(
          restored as unknown as Partial<ReturnType<typeof useTheoryStore.getState>>,
        );
      },
    });
  },
};

