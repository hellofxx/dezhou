import type {
  PracticeRecommendation,
  TheoryChapter,
  TheoryQuizQuestion,
  TheorySection,
} from '../../../types';
import { applyTheoryContentBlocks } from './applyContentBlocks';
import { applyTheoryQuizBank } from './applyQuizBank';

/**
 * 变体章节组合（静态聚合与运行时 loader 共用的唯一顺序源）。
 *
 * 运行时只负责组合：
 * 1. 核心章 + 额外章按 order 升序（同 order 保持「核心在前、文件路径序在后」的稳定次序）；
 * 2. 附加章节级实践推荐与变体元数据；
 * 3. 追加富文本块（只动 content 尾部，保证下标型 i18n key 不错位）；
 * 4. 替换 quiz（level/chapter 文件以 `quiz: []` 占位）。
 *
 * ID 唯一性、未知题库/块键与题号格式由生成器和完整性测试校验，不在运行时重复抛错。
 */

export interface ComposeVariantChaptersOptions {
  /** Level 文件里的核心章（顺序即文件内声明顺序，仍需按 order 归一） */
  core: readonly TheoryChapter[];
  /** 独立成文件的额外章（standard 增补章 / heads-up 新章），可缺省 */
  extra?: readonly TheoryChapter[];
  /** 章节级实践推荐表（chapterPracticeMap），可缺省 */
  practice?: Readonly<Record<string, PracticeRecommendation>>;
  /** 富文本块表（章节 id → 追加到 content 尾部的块），可缺省 */
  blocks?: Readonly<Record<string, TheorySection[]>>;
  /** 独立题库（章节 id → 题目数组），可缺省 */
  quizBank?: Readonly<Record<string, TheoryQuizQuestion[]>>;
  /** 变体元数据打标（standard 传 applyStandardChapterMeta；heads-up 无） */
  applyMeta?: (chapters: TheoryChapter[]) => TheoryChapter[];
}

function applyChapterPractice(
  chapters: readonly TheoryChapter[],
  map: Readonly<Record<string, PracticeRecommendation>>,
): TheoryChapter[] {
  return chapters.map((chapter) => {
    const recommendation = map[chapter.id];
    return recommendation ? { ...chapter, practiceRecommendations: recommendation } : chapter;
  });
}

/**
 * 额外章与核心章撞名时以核心章为准（按 id 去重后丢弃额外章）：
 * 内容轨既可以把新章只放进 `chapters/`，也可以在 Level 文件里显式 import 同一章文件，
 * 两种写法都合法；核心章内部或额外章之间的重复由生成器/测试判为数据缺陷。
 */
function dropCoreDuplicates(
  core: readonly TheoryChapter[],
  extra: readonly TheoryChapter[],
): TheoryChapter[] {
  const coreIds = new Set(core.map((chapter) => chapter.id));
  return extra.filter((chapter) => !coreIds.has(chapter.id));
}

export function composeVariantChapters(options: ComposeVariantChaptersOptions): TheoryChapter[] {
  const {
    core,
    extra = [],
    practice,
    blocks = {},
    quizBank = {},
    applyMeta,
  } = options;

  const merged = [...core, ...dropCoreDuplicates(core, extra)].toSorted(
    (left, right) => left.order - right.order,
  );
  const withPractice = practice ? applyChapterPractice(merged, practice) : merged;
  const withMeta = applyMeta ? applyMeta(withPractice) : withPractice;
  const withBlocks = applyTheoryContentBlocks(withMeta, blocks);
  return applyTheoryQuizBank(withBlocks, quizBank);
}
