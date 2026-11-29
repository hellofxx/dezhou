import type { PokerVariant } from '@/shared/types/elo';
import type { TheoryLevelInfo, TheoryLevelSummary } from '../../types';
import {
  HEADS_UP_LEVEL_SUMMARIES,
  SHORT_DECK_LEVEL_SUMMARIES,
  STANDARD_LEVEL_SUMMARIES,
} from './manifest';
import {
  THEORY_LEVEL_CONTENT_REFS,
  THEORY_VARIANT_CONTENT_REFS,
} from './contentLoaders.generated';
import { composeVariantChapters } from './variants/composeVariantChapters';

/**
 * 理论完整数据按 Level 懒加载：首页与 store 只读 manifest，章节页只加载当前 Level。
 * 核心章、额外章、题库、富文本块、实践映射与 standard 元数据均从生成 registry 动态取得。
 * 缓存语义：成功才入缓存、失败可重试、并发共享 in-flight。
 */

const SUMMARIES_BY_VARIANT: Record<PokerVariant, TheoryLevelSummary[]> = {
  standard: STANDARD_LEVEL_SUMMARIES,
  'short-deck': SHORT_DECK_LEVEL_SUMMARIES,
  'heads-up': HEADS_UP_LEVEL_SUMMARIES,
};

const SUMMARY_BY_ID = new Map(
  Object.values(SUMMARIES_BY_VARIANT)
    .flat()
    .map((level) => [level.id, level]),
);

async function loadTheoryLevelUncached(levelId: string): Promise<TheoryLevelInfo | undefined> {
  const summary = SUMMARY_BY_ID.get(levelId);
  const refs = THEORY_LEVEL_CONTENT_REFS[levelId];
  if (!summary || !refs) return undefined;
  const variantRefs = THEORY_VARIANT_CONTENT_REFS[refs.variant];
  const [coreGroups, extraGroups, quizBanks, blocks, practice, applyMeta] = await Promise.all([
    Promise.all(refs.core.map((load) => load())),
    Promise.all(refs.extra.map((load) => load())),
    Promise.all(refs.quizBanks.map((load) => load())),
    Promise.all(refs.blocks.map((load) => load())),
    variantRefs.practice(),
    variantRefs.applyMeta ? variantRefs.applyMeta() : Promise.resolve(undefined),
  ]);
  const chapters = composeVariantChapters({
    core: coreGroups.flat(),
    extra: extraGroups.flat(),
    practice,
    blocks: Object.assign({}, ...blocks),
    quizBank: Object.assign({}, ...quizBanks),
    applyMeta,
  });
  return { ...summary, chapters };
}

const cache = new Map<PokerVariant, TheoryLevelInfo[]>();
const inflight = new Map<PokerVariant, Promise<TheoryLevelInfo[]>>();
const levelCache = new Map<string, TheoryLevelInfo>();
const levelInflight = new Map<string, Promise<TheoryLevelInfo | undefined>>();

/** 同步读取已加载的 Level；全变体缓存命中时回填到 Level 缓存 */
export function getLoadedTheoryLevel(levelId: string): TheoryLevelInfo | undefined {
  const cached = levelCache.get(levelId);
  if (cached) return cached;
  for (const levels of cache.values()) {
    const found = levels.find((level) => level.id === levelId);
    if (found) {
      levelCache.set(levelId, found);
      return found;
    }
  }
  return undefined;
}

/** 加载单个 Level（章节页唯一入口；缓存 + in-flight 去重） */
export function loadTheoryLevelById(levelId: string): Promise<TheoryLevelInfo | undefined> {
  const cached = getLoadedTheoryLevel(levelId);
  if (cached) return Promise.resolve(cached);
  const existing = levelInflight.get(levelId);
  if (existing) return existing;
  const task = loadTheoryLevelUncached(levelId)
    .then((level) => {
      if (level) levelCache.set(levelId, level);
      return level;
    })
    .finally(() => levelInflight.delete(levelId));
  levelInflight.set(levelId, task);
  return task;
}

export function loadTheoryLevelsForVariant(variant: PokerVariant): Promise<TheoryLevelInfo[]> {
  const cached = cache.get(variant);
  if (cached) return Promise.resolve(cached);
  const existing = inflight.get(variant);
  if (existing) return existing;
  const task = Promise.all(
    SUMMARIES_BY_VARIANT[variant].map((summary) => loadTheoryLevelById(summary.id)),
  )
    .then((levels) => {
      if (levels.some((level) => level === undefined)) {
        throw new Error(`[theory] 变体 ${variant} 存在未映射的 Level`);
      }
      const resolved = levels as TheoryLevelInfo[];
      cache.set(variant, resolved);
      return resolved;
    })
    .finally(() => inflight.delete(variant));
  inflight.set(variant, task);
  return task;
}

/** 同步读取已加载的变体数据；任一缺失返回 null（渲染期判断，避免已缓存时闪骨架） */
export function getLoadedTheoryLevels(
  variants: readonly PokerVariant[],
): TheoryLevelInfo[] | null {
  const unique = [...new Set(variants)];
  const levels: TheoryLevelInfo[] = [];
  for (const variant of unique) {
    const data = cache.get(variant);
    if (!data) return null;
    levels.push(...data);
  }
  return levels;
}

export function loadTheoryLevelsForVariants(
  variants: readonly PokerVariant[],
): Promise<TheoryLevelInfo[]> {
  const unique = [...new Set(variants)];
  return Promise.all(unique.map(loadTheoryLevelsForVariant)).then((results) => results.flat());
}
