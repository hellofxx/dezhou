import { describe, expect, it } from 'vitest';
import { getChapterRelations, getLessonRelations, getCanonicalCourseRelations } from './courseRelationGraph';
import { inferLessonVariantFromId } from './courseRelationAccess';
/* eslint-disable no-restricted-imports -- 仅测试：迁移回归锁只读校验 shared 规范表覆盖 feature 旧映射，生产 shared 不依赖 feature */
import {
  getHeadsUpLessonMetaMap,
  getLessonMeta,
  getShortDeckLessonMetaMap,
  getStandardLessonMetaMap,
} from '@/features/strategy-academy/data/lessonMeta';
import { CHAPTER_PRACTICE_RECOMMENDATIONS as STANDARD_RECOMMENDATIONS } from '@/features/theory-academy/data/levels/variants/standard/chapterPracticeMap';
import { CHAPTER_PRACTICE_RECOMMENDATIONS as SHORT_DECK_RECOMMENDATIONS } from '@/features/theory-academy/data/levels/variants/short-deck/chapterPracticeMap';
import { CHAPTER_PRACTICE_RECOMMENDATIONS as HEADS_UP_RECOMMENDATIONS } from '@/features/theory-academy/data/levels/variants/heads-up/chapterPracticeMap';
/* eslint-enable no-restricted-imports */

/**
 * 旧映射 → 规范关系表的迁移回归锁（unit / Node）。
 * - 每门课既有的 theoryAnchors 必须仍能在 getLessonRelations 中读到；
 * - 每章既有 chapterPracticeMap 中属于本变体的合法边必须仍能在 getChapterRelations 中读到；
 * - 旧表保留的 4 条跨变体引用被迁移脚本过滤，不能成为必须覆盖的规范边。
 * 旧表是历史事实源，本文件只读验证，不改映射或课程正文。
 */

const CASES = [
  {
    variant: 'standard' as const,
    metaMap: getStandardLessonMetaMap(),
    recommendations: STANDARD_RECOMMENDATIONS,
  },
  {
    variant: 'short-deck' as const,
    metaMap: getShortDeckLessonMetaMap(),
    recommendations: SHORT_DECK_RECOMMENDATIONS,
  },
  {
    variant: 'heads-up' as const,
    metaMap: getHeadsUpLessonMetaMap(),
    recommendations: HEADS_UP_RECOMMENDATIONS,
  },
] as const;

describe('courseRelationLegacy', () => {
  it('关系表逐变体非空，全部规范边的课时都属于声明变体', () => {
    let total = 0;
    for (const { variant } of CASES) {
      const rows = getCanonicalCourseRelations(variant);
      expect(rows.length).toBeGreaterThan(0);
      for (const row of rows) {
        expect(row.variant).toBe(variant);
        expect(inferLessonVariantFromId(row.lessonId)).toBe(variant);
      }
      total += rows.length;
    }
    expect(total).toBeGreaterThan(0);
  });

  for (const { variant, metaMap, recommendations } of CASES) {
    it(`${variant}：逐课覆盖既有 theoryAnchors`, () => {
      let anchorsChecked = 0;
      for (const lessonId of Object.keys(metaMap)) {
        expect(inferLessonVariantFromId(lessonId)).toBe(variant);
        const anchors = getLessonMeta(lessonId).theoryAnchors;
        expect(anchors.length).toBeGreaterThan(0);
        const read = getLessonRelations(variant, lessonId);
        expect(read.status).toBe('ok');
        const chapterIds = new Set(read.items.map((item) => item.chapterId));
        for (const anchor of anchors) {
          expect(chapterIds.has(anchor), `${variant}/${lessonId} 缺少 ${anchor}`).toBe(true);
          anchorsChecked += 1;
        }
      }
      expect(anchorsChecked).toBeGreaterThan(0);
    });

    it(`${variant}：逐章覆盖既有 chapterPracticeMap 的合法边`, () => {
      let edgesChecked = 0;
      for (const [chapterId, recommendation] of Object.entries(recommendations)) {
        const sameVariantLessons = recommendation.lessons
          .map((entry) => entry.id)
          .filter((lessonId) => inferLessonVariantFromId(lessonId) === variant);
        if (sameVariantLessons.length === 0) continue;
        const read = getChapterRelations(variant, chapterId);
        expect(read.status).toBe('ok');
        const lessonIds = new Set(read.items.map((item) => item.lessonId));
        for (const lessonId of sameVariantLessons) {
          expect(lessonIds.has(lessonId), `${variant}/${chapterId} 缺少 ${lessonId}`).toBe(true);
          edgesChecked += 1;
        }
      }
      expect(edgesChecked).toBeGreaterThan(0);
    });
  }
});
