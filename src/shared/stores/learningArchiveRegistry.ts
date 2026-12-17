/**
 * 学习档案 provider 注册表（依赖倒置）。
 * strategy / theory / puzzle 在各自 store.bootstrap 注册；progress 的备份编排只消费本注册表，
 * 不直接 import 其它 feature。应用入口通过 loader 确保按需 bootstrap 已完成。
 */
import {
  LEARNING_ARCHIVE_PROVIDER_IDS,
  type LearningArchiveProvider,
  type LearningArchiveProviderId,
} from '@/shared/types/learningArchive';

const registry = new Map<LearningArchiveProviderId, LearningArchiveProvider>();
let providerLoader: (() => Promise<unknown>) | undefined;
let loading: Promise<void> | undefined;

export function registerLearningArchiveProvider(provider: LearningArchiveProvider): void {
  registry.set(provider.id, provider);
}

/** 由应用入口注入三个 feature bootstrap 的动态 import；注册表不直接依赖 feature。 */
export function setLearningArchiveProviderLoader(loader: () => Promise<unknown>): void {
  providerLoader = loader;
  loading = undefined;
}

export function getLearningArchiveProvider(
  id: LearningArchiveProviderId,
): LearningArchiveProvider | undefined {
  return registry.get(id);
}

export function getMissingLearningArchiveProviderIds(): LearningArchiveProviderId[] {
  return LEARNING_ARCHIVE_PROVIDER_IDS.filter((id) => !registry.has(id));
}

/** 若 provider 尚未随启动引导注册，触发 loader 并等待其完成；仍缺失时抛错，由调用方转成用户提示。 */
export async function ensureLearningArchiveProviders(): Promise<
  readonly LearningArchiveProvider[]
> {
  if (getMissingLearningArchiveProviderIds().length > 0 && providerLoader) {
    loading ??= providerLoader()
      .then(() => undefined)
      .catch((error: unknown) => {
        loading = undefined;
        throw error;
      });
    await loading;
  }
  const missing = getMissingLearningArchiveProviderIds();
  if (missing.length > 0) {
    throw new Error(`learning archive providers unavailable: ${missing.join(', ')}`);
  }
  return LEARNING_ARCHIVE_PROVIDER_IDS.map((id) => registry.get(id)!);
}
