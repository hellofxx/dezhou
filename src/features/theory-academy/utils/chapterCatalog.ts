import type { PokerVariant } from '@/shared/types/elo';
import type { TheoryChapterIndexEntry } from '@/shared/types/theoryDataSource';
import { THEORY_CHAPTER_PRACTICE_LESSON_IDS } from '../data/levels/contentLoaders.generated';
import { getLevelSummariesByVariant } from './theoryMeta';

const cache = new Map<PokerVariant, readonly TheoryChapterIndexEntry[]>();

/**
 * 理论章节目录投影（静态数据，按变体缓存稳定引用）。
 * 只投影 id/levelId/实践课 id；章节标题仍由 theory.chapterTitle.* 解析。
 * 实践课 id 来自生成 registry，运行时不再静态 import 三份 chapterPracticeMap。
 */
export function getChapterCatalog(variant: PokerVariant): readonly TheoryChapterIndexEntry[] {
  const cached = cache.get(variant);
  if (cached) return cached;

  const entries: TheoryChapterIndexEntry[] = getLevelSummariesByVariant(variant).flatMap((level) =>
    level.chapters.map((chapter) => ({
      chapterId: chapter.id,
      levelId: level.id,
      tier: level.tier,
      practiceLessonIds: THEORY_CHAPTER_PRACTICE_LESSON_IDS[chapter.id] ?? [],
    })),
  );

  cache.set(variant, entries);
  return entries;
}
