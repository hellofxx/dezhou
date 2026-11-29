import { describe, expect, it } from 'vitest';
import type { TheoryChapter, TheoryQuizQuestion, TheorySection } from '../../types';
import {
  THEORY_CHAPTER_PRACTICE_LESSON_IDS,
  THEORY_LEVEL_CONTENT_REFS,
  THEORY_VARIANT_CONTENT_REFS,
  type TheoryLevelContentRefs,
} from './contentLoaders.generated';
import { composeVariantChapters } from './variants/composeVariantChapters';
import {
  headsUpLevels,
  shortDeckLevels,
  standardLevels,
} from './variants';

async function loadLevel(refs: TheoryLevelContents) {
  const variantRefs = THEORY_VARIANT_CONTENT_REFS[refs.variant];
  const [core, extra, quizBanks, blocks, practice, applyMeta] = await Promise.all([
    Promise.all(refs.core.map((load) => load())),
    Promise.all(refs.extra.map((load) => load())),
    Promise.all(refs.quizBanks.map((load) => load())),
    Promise.all(refs.blocks.map((load) => load())),
    variantRefs.practice(),
    variantRefs.applyMeta ? variantRefs.applyMeta() : Promise.resolve(undefined),
  ]);
  return composeVariantChapters({
    core: core.flat(),
    extra: extra.flat(),
    practice,
    quizBank: Object.assign({}, ...quizBanks),
    blocks: Object.assign({}, ...blocks),
    applyMeta,
  });
}

type TheoryLevelContents = TheoryLevelContentRefs;

function assertUnique(chapters: readonly TheoryChapter[], source: string): void {
  const ids = chapters.map((chapter) => chapter.id);
  expect(new Set(ids).size, `${source} 章节 id 重复`).toBe(ids.length);
}

function assertPayload(
  core: readonly TheoryChapter[],
  extra: readonly TheoryChapter[],
  quizBank: Readonly<Record<string, TheoryQuizQuestion[]>>,
  blocks: Readonly<Record<string, TheorySection[]>>,
  source: string,
): void {
  assertUnique(core, `${source} core`);
  assertUnique(extra, `${source} extra`);
  const coreIds = new Set(core.map((chapter) => chapter.id));
  const chapterIds = new Set([
    ...coreIds,
    ...extra.filter((chapter) => !coreIds.has(chapter.id)).map((chapter) => chapter.id),
  ]);
  expect(Object.keys(quizBank).filter((id) => !chapterIds.has(id)), `${source} 未知题库键`).toEqual(
    [],
  );
  expect(Object.keys(blocks).filter((id) => !chapterIds.has(id)), `${source} 未知块键`).toEqual([]);
  const questionIds = new Set<string>();
  for (const [chapterId, quiz] of Object.entries(quizBank)) {
    for (const question of quiz) {
      expect(question.id, `${source} ${chapterId} 题号格式`).toMatch(
        new RegExp(`^${chapterId}-q\\d+$`),
      );
      expect(questionIds.has(question.id), `${source} 题 id 重复 ${question.id}`).toBe(false);
      questionIds.add(question.id);
    }
  }
}

const CASES = [
  { variant: 'standard' as const, levels: standardLevels },
  { variant: 'short-deck' as const, levels: shortDeckLevels },
  { variant: 'heads-up' as const, levels: headsUpLevels },
];

describe('theory content loader registry parity', () => {
  it('levelId 覆盖三变体全部 Level，且每个 registry 组合结果等同静态聚合', async () => {
    const expectedIds = CASES.flatMap((entry) => entry.levels.map((level) => level.id)).toSorted();
    expect(Object.keys(THEORY_LEVEL_CONTENT_REFS).toSorted()).toEqual(expectedIds);
    for (const entry of CASES) {
      for (const level of entry.levels) {
        const refs = THEORY_LEVEL_CONTENT_REFS[level.id]!;
        expect(refs.variant, level.id).toBe(entry.variant);
        expect(await loadLevel(refs), level.id).toEqual(level.chapters);
      }
    }
  });

  it('核心章/额外章/题库/块键与题号格式由 parity 测试校验', async () => {
    for (const [levelId, refs] of Object.entries(THEORY_LEVEL_CONTENT_REFS)) {
      const [core, extra, quizBanks, blocks] = await Promise.all([
        Promise.all(refs.core.map((load) => load())),
        Promise.all(refs.extra.map((load) => load())),
        Promise.all(refs.quizBanks.map((load) => load())),
        Promise.all(refs.blocks.map((load) => load())),
      ]);
      assertPayload(
        core.flat(),
        extra.flat(),
        Object.assign({}, ...quizBanks),
        Object.assign({}, ...blocks),
        levelId,
      );
    }
  });

  it('章节→实践课 id 投影与静态聚合逐章一致', () => {
    for (const entry of CASES) {
      for (const level of entry.levels) {
        for (const chapter of level.chapters) {
          expect(THEORY_CHAPTER_PRACTICE_LESSON_IDS[chapter.id], chapter.id).toEqual(
            chapter.practiceRecommendations?.lessons.map((lesson) => lesson.id) ?? [],
          );
        }
      }
    }
  });
});
