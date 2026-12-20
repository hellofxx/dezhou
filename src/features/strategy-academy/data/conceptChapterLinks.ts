/**
 * 概念命名空间（ConceptNode.id）→ 理论章命名空间（chapterId）的显式只读对应。
 *
 * 概念节点与理论章是两套命名空间，没有权威来源，因此这里只人工登记「同主题且
 * 有学习关系证据」的明确对应：该概念的 relatedLessons 必须与
 * getChapterRelations('standard', chapterId).items 的 lessonId 有交集。
 * 证据由 conceptChapterLinks.test.ts 逐条守住；没有证据的宁可不登记，
 * 由调用方显示「理论章未覆盖」，不得回退到不相关的章节。
 */
import { CONCEPT_NODES } from './conceptNodes';

export type ConceptChapterLinkMap = Readonly<Record<string, string>>;

export const CONCEPT_CHAPTER_LINKS = Object.freeze({
  'concept-position': 't3-position-value',
  'concept-hand-selection': 't3-starting-hands',
  'concept-pot-odds': 't2-pot-odds',
  'concept-implied-odds': 't2-implied-odds',
  'concept-range': 't4-range-thinking',
  'concept-bet-sizing': 't6-sizing-theory',
  'concept-opponent-reading': 't7-hand-reading',
  'concept-tilt-control': 't8-tilt',
  'concept-bankroll': 't8-bankroll-psych',
  'concept-icm': 't9-icm',
  'concept-multiway': 't9-multiway',
  'concept-spr': 't6-geometric',
} as const satisfies ConceptChapterLinkMap);

/**
 * 有意保持未覆盖的概念（不入表）；不要为凑覆盖数把它们连到主题不符的章：
 * - concept-ev：理论章 t2-ev 存在，但其关系锚点是 l1-leaks / l4-ev-thinking 等，
 *   与 concept.relatedLessons（l1-basics / l3-bet-sizing）无交集（旧 theoryAnchors 也无），
 *   缺相交证据，保留未覆盖并交给关系体检暴露。
 * - concept-cbet：理论目录没有「持续下注」主题章；t5-gto-concept / t6-bet-purpose /
 *   t6-srp-postflop 只在补充关系里带到 l3-cbet，不是该概念的对应章。
 * - concept-bluff：理论目录没有「诈唬」主题章；t9-alpha 等仅经补充关系带到
 *   l3-bluffing / l3-checkraise，主题对应不明确。
 */

export type ConceptTheoryCoverage =
  | { readonly status: 'linked'; readonly conceptId: string; readonly chapterId: string }
  | { readonly status: 'uncovered'; readonly conceptId: string };

export function getConceptChapterLink(conceptId: string): string | undefined {
  return Object.prototype.hasOwnProperty.call(CONCEPT_CHAPTER_LINKS, conceptId)
    ? CONCEPT_CHAPTER_LINKS[conceptId as keyof typeof CONCEPT_CHAPTER_LINKS]
    : undefined;
}

export function getConceptTheoryCoverage(conceptId: string): ConceptTheoryCoverage {
  const chapterId = getConceptChapterLink(conceptId);
  return chapterId === undefined
    ? { status: 'uncovered', conceptId }
    : { status: 'linked', conceptId, chapterId };
}

/** 所有未覆盖概念（按 CONCEPT_NODES 顺序），供概念图与关系体检共用同一事实源。 */
export function getUncoveredConceptIds(): readonly string[] {
  return CONCEPT_NODES.filter((concept) => !getConceptChapterLink(concept.id)).map(
    (concept) => concept.id,
  );
}
