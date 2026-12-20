/** 概念→理论章显式标注：引用完整、有相交关系证据、未映射概念有明确的未覆盖状态。 */
import { describe, expect, it } from 'vitest';
import { getChapterRelations } from '@/shared/utils/courseRelationGraph';
import { CONCEPT_NODES } from './conceptNodes';
import {
  CONCEPT_CHAPTER_LINKS,
  getConceptChapterLink,
  getConceptTheoryCoverage,
  getUncoveredConceptIds,
} from './conceptChapterLinks';

/**
 * 理论目录 id 经源码只读扫描获得：策略学院不能直接 import 理论学院（eslint 模块隔离），
 * 沿用 theoryReferenceIntegrity.test.ts 的 `?raw` 做法，避免维护第二份手工镜像。
 */
const standardManifestSource = Object.values(
  import.meta.glob<string>('../../theory-academy/data/levels/manifest/standard.ts', {
    query: '?raw',
    import: 'default',
    eager: true,
  }),
).join('\n');

const STANDARD_CHAPTER_IDS = new Set(
  [...standardManifestSource.matchAll(/"id":\s*"(t\d-[a-z0-9-]+)"/g)].flatMap((match) =>
    match[1] ? [match[1]] : [],
  ),
);
const CONCEPT_IDS = new Set(CONCEPT_NODES.map((concept) => concept.id));
const LINK_ENTRIES = Object.entries(CONCEPT_CHAPTER_LINKS);

describe('conceptChapterLinks：概念命名空间 → 理论章对应', () => {
  it('理论目录扫描有效，且映射非空并冻结', () => {
    expect(standardManifestSource.length).toBeGreaterThan(0);
    expect(STANDARD_CHAPTER_IDS.size).toBeGreaterThan(25);
    expect(LINK_ENTRIES.length).toBeGreaterThan(0);
    expect(Object.isFrozen(CONCEPT_CHAPTER_LINKS)).toBe(true);
  });

  it('每个 conceptId 都存在于 CONCEPT_NODES', () => {
    const dangling = LINK_ENTRIES.map(([conceptId]) => conceptId).filter(
      (conceptId) => !CONCEPT_IDS.has(conceptId),
    );
    expect(dangling).toEqual([]);
  });

  it('每个 chapterId 都在当前标准理论目录存在', () => {
    const dangling = LINK_ENTRIES.filter(([, chapterId]) => !STANDARD_CHAPTER_IDS.has(chapterId));
    expect(dangling).toEqual([]);
  });

  it('每个映射都有相交证据：概念 relatedLessons ∩ 该章标准关系 lessonId 非空', () => {
    const missing: string[] = [];
    for (const [conceptId, chapterId] of LINK_ENTRIES) {
      const concept = CONCEPT_NODES.find((node) => node.id === conceptId);
      if (!concept) {
        missing.push(`${conceptId} → ${chapterId} (concept 不存在)`);
        continue;
      }
      const relations = getChapterRelations('standard', chapterId);
      const hasIntersection =
        relations.status === 'ok' &&
        relations.items.some((item) => concept.relatedLessons.includes(item.lessonId));
      if (!hasIntersection) missing.push(`${conceptId} → ${chapterId}`);
    }
    expect(missing).toEqual([]);
  });

  it('每个概念都有明确的 linked / uncovered 状态，未映射概念不会被当作已覆盖', () => {
    const uncovered = getUncoveredConceptIds();
    expect(uncovered.length).toBeGreaterThan(0);

    for (const concept of CONCEPT_NODES) {
      const chapterId = getConceptChapterLink(concept.id);
      const coverage = getConceptTheoryCoverage(concept.id);
      if (chapterId === undefined) {
        expect(coverage).toEqual({ status: 'uncovered', conceptId: concept.id });
      } else {
        expect(coverage).toEqual({ status: 'linked', conceptId: concept.id, chapterId });
      }
    }

    for (const conceptId of uncovered) {
      expect(getConceptChapterLink(conceptId)).toBeUndefined();
      expect(getConceptTheoryCoverage(conceptId)).toEqual({ status: 'uncovered', conceptId });
    }

    // linked ∪ uncovered 恰好覆盖全部概念，没有概念在两种状态之外悄悄消失。
    const covered = new Set([...LINK_ENTRIES.map(([conceptId]) => conceptId), ...uncovered]);
    expect(covered.size).toBe(CONCEPT_NODES.length);
  });

  it('未知 conceptId 返回 undefined / uncovered，不伪造对应', () => {
    expect(getConceptChapterLink('concept-not-exists')).toBeUndefined();
    expect(getConceptTheoryCoverage('concept-not-exists')).toEqual({
      status: 'uncovered',
      conceptId: 'concept-not-exists',
    });
  });

  it('无可相交证据的 EV 不链到存在的 t2-ev 章（禁止按名字硬配）', () => {
    expect(STANDARD_CHAPTER_IDS.has('t2-ev')).toBe(true);
    expect(getConceptChapterLink('concept-ev')).toBeUndefined();
    const concept = CONCEPT_NODES.find((node) => node.id === 'concept-ev');
    expect(concept).toBeDefined();
    const relations = getChapterRelations('standard', 't2-ev');
    expect(relations.status).toBe('ok');
    const hasIntersection =
      relations.status === 'ok' &&
      relations.items.some((item) => concept?.relatedLessons.includes(item.lessonId) ?? false);
    expect(hasIntersection).toBe(false);
  });
});
