/** 学习关系图契约：双向一致、变体隔离、四态读取、主锚点排序与重复诊断。 */
import { describe, expect, it } from 'vitest';
import type { PokerVariant } from '@/shared/types/elo';
import type { CourseRelation } from '@/shared/types/courseRelation';
import { getCourseRelationReader } from '@/shared/data/courseRelations';
import { COURSE_RELATION_RATIONALE_KEYS, COURSE_RELATION_TYPE_KEYS, courseRelationTypeKey } from './courseRelationI18n';
import zhAcademy from '@/i18n/locales/zh/academy.json';
import enAcademy from '@/i18n/locales/en/academy.json';
import zhTheory from '@/i18n/locales/zh/theory.json';
import enTheory from '@/i18n/locales/en/theory.json';
import {
  createCourseRelationGraph,
  getCanonicalCourseRelations,
  getChapterRelations,
  getCourseRelationDuplicates,
  getLessonRelations,
  hasPrimaryAnchor,
  isCourseRelationCovered,
  selectPrimaryAnchor,
} from './courseRelationGraph';

const VARIANTS: readonly PokerVariant[] = ['standard', 'short-deck', 'heads-up'];
const TYPES = new Set(['prerequisite', 'application', 'extension']);
const SOURCES = new Set(['both', 'chapter-map', 'lesson-meta']);

function relation(overrides: Partial<CourseRelation> = {}): CourseRelation {
  return {
    variant: 'standard',
    chapterId: 't1-a',
    lessonId: 'l1-a',
    type: 'application',
    tier: 'supplementary',
    rationaleKey: 'relation.rationale.application',
    source: 'lesson-meta',
    ...overrides,
  };
}

describe('courseRelationGraph 真实数据完整性', () => {
  it('三变体均覆盖、条数大于零且表内变体一致', () => {
    for (const variant of VARIANTS) {
      expect(isCourseRelationCovered(variant), variant).toBe(true);
      const rows = getCanonicalCourseRelations(variant);
      expect(rows.length, variant).toBeGreaterThan(0);
      expect(getCourseRelationReader(variant).list(), variant).toBe(rows);
      expect(rows.every((row) => row.variant === variant), variant).toBe(true);
    }
  });

  it('所有数据行类型、来源、理由 key 合法，且 secondaryTypes 不含主类型', () => {
    for (const variant of VARIANTS) {
      for (const row of getCanonicalCourseRelations(variant)) {
        expect(TYPES.has(row.type), `${variant}:${row.lessonId}`).toBe(true);
        expect(SOURCES.has(row.source), `${variant}:${row.lessonId}`).toBe(true);
        expect(row.rationaleKey.startsWith('relation.rationale.'), row.rationaleKey).toBe(true);
        expect(row.secondaryTypes ?? []).not.toContain(row.type);
        expect(new Set(row.secondaryTypes ?? []).size, `${variant}:${row.lessonId}`).toBe(
          (row.secondaryTypes ?? []).length,
        );
      }
    }
  });

  it('每门课至多一条 primary；primary 存在时就是读取结果的首项', () => {
    for (const variant of VARIANTS) {
      const rows = getCanonicalCourseRelations(variant);
      const primariesByLesson = new Map<string, number>();
      for (const row of rows) {
        if (row.tier === 'primary') {
          primariesByLesson.set(row.lessonId, (primariesByLesson.get(row.lessonId) ?? 0) + 1);
        }
      }
      for (const [lessonId, count] of primariesByLesson) {
        expect(count, `${variant}:${lessonId} primary 条数`).toBe(1);
        const read = getLessonRelations(variant, lessonId);
        expect(read.status).toBe('ok');
        if (read.status !== 'ok') continue;
        expect(read.items[0]?.tier).toBe('primary');
        expect(read.items[0]?.isPrimary).toBe(true);
        expect(read.primaryId).toBe(read.items[0]?.chapterId);
        expect(hasPrimaryAnchor(variant, lessonId)).toBe(true);
      }
    }
  });

  it('真实数据无重复 pair；双向读到的是同一条 relation', () => {
    for (const variant of VARIANTS) {
      expect(getCourseRelationDuplicates(variant), variant).toEqual([]);
      for (const row of getCanonicalCourseRelations(variant)) {
        const fromLesson = getLessonRelations(variant, row.lessonId);
        const fromChapter = getChapterRelations(variant, row.chapterId);
        expect(fromLesson.status, `${variant}:${row.lessonId}`).toBe('ok');
        expect(fromChapter.status, `${variant}:${row.chapterId}`).toBe('ok');
        if (fromLesson.status !== 'ok' || fromChapter.status !== 'ok') continue;
        const lessonSide = fromLesson.items.find((item) => item.chapterId === row.chapterId);
        const chapterSide = fromChapter.items.find((item) => item.lessonId === row.lessonId);
        expect(lessonSide?.type, `${variant}:${row.chapterId}→${row.lessonId}`).toBe(row.type);
        expect(chapterSide?.type, `${variant}:${row.chapterId}←${row.lessonId}`).toBe(row.type);
        expect(lessonSide?.typeKey).toBe(chapterSide?.typeKey);
        expect(lessonSide?.rationaleKey).toBe(chapterSide?.rationaleKey);
      }
    }
  });

  it('同一课的 primary 始终排在 supplementary 前，补充关系保持表声明顺序', () => {
    for (const variant of VARIANTS) {
      for (const row of getCanonicalCourseRelations(variant)) {
        const read = getLessonRelations(variant, row.lessonId);
        if (read.status !== 'ok') continue;
        const firstSupplementary = read.items.findIndex((item) => !item.isPrimary);
        if (firstSupplementary < 0) continue;
        expect(read.items.slice(firstSupplementary).every((item) => !item.isPrimary)).toBe(true);
        const declarationOrder = getCanonicalCourseRelations(variant)
          .filter((item) => item.lessonId === row.lessonId && item.tier === 'supplementary')
          .map((item) => item.chapterId);
        expect(read.items.slice(firstSupplementary).map((item) => item.chapterId)).toEqual(
          declarationOrder,
        );
      }
    }
  });

  it('跨变体查询 not-found，不泄漏其他变体的关系', () => {
    const standardLesson = getCanonicalCourseRelations('standard')[0]!.lessonId;
    const shortDeckLessons = new Set(getCanonicalCourseRelations('short-deck').map((row) => row.lessonId));
    expect(shortDeckLessons.has(standardLesson)).toBe(false);
    const read = getLessonRelations('short-deck', standardLesson);
    expect(read.status).toBe('not-found');
    expect(read.items).toEqual([]);
    const withCatalog = getLessonRelations('short-deck', standardLesson, {
      lessonIds: [...shortDeckLessons],
    });
    expect(withCatalog.status).toBe('not-found');
  });
});

describe('createCourseRelationGraph 四态与诊断', () => {
  it('空表 → unavailable（章节与课时两向一致）', () => {
    const graph = createCourseRelationGraph('standard', []);
    expect(graph.covered).toBe(false);
    expect(graph.getLessonRelations('l1-a')).toEqual({ status: 'unavailable', variant: 'standard', items: [] });
    expect(graph.getChapterRelations('t1-a').status).toBe('unavailable');
  });

  it('有表但查不到 → empty；catalog 明确不含该 id → not-found', () => {
    const graph = createCourseRelationGraph('standard', [relation()]);
    expect(graph.getLessonRelations('l1-missing').status).toBe('empty');
    expect(graph.getChapterRelations('t1-missing').status).toBe('empty');
    expect(graph.getLessonRelations('l1-missing', { lessonIds: ['l1-missing'] }).status).toBe('empty');
    expect(graph.getLessonRelations('l1-missing', { lessonIds: ['l1-a'] }).status).toBe('not-found');
    expect(graph.getChapterRelations('t1-missing', { chapterIds: ['t1-a'] }).status).toBe('not-found');
  });

  it('主锚点排最前、补充保持声明序，并暴露派生 typeKey 与 lessonHasPrimaryAnchor', () => {
    const graph = createCourseRelationGraph('standard', [
      relation({ chapterId: 't1-a', tier: 'supplementary', type: 'extension' }),
      relation({ chapterId: 't1-b', tier: 'primary', type: 'prerequisite' }),
      relation({ chapterId: 't1-c', tier: 'supplementary', type: 'application' }),
    ]);
    const fromLesson = graph.getLessonRelations('l1-a');
    expect(fromLesson.status).toBe('ok');
    if (fromLesson.status !== 'ok') return;
    expect(fromLesson.items.map((item) => item.chapterId)).toEqual(['t1-b', 't1-a', 't1-c']);
    expect(fromLesson.items.map((item) => item.isPrimary)).toEqual([true, false, false]);
    expect(fromLesson.items.map((item) => item.typeKey)).toEqual([
      'relation.types.prerequisite',
      'relation.types.extension',
      'relation.types.application',
    ]);
    expect(fromLesson.primaryId).toBe('t1-b');
    const fromChapter = graph.getChapterRelations('t1-b');
    expect(fromChapter.status).toBe('ok');
    if (fromChapter.status !== 'ok') return;
    expect(fromChapter.items[0]?.lessonHasPrimaryAnchor).toBe(true);
    expect(fromChapter.primaryId).toBe('l1-a');
  });

  it('重复 pair 保留表序首条，并记录类型冲突诊断', () => {
    const graph = createCourseRelationGraph('standard', [
      relation({ type: 'application' }),
      relation({ type: 'extension' }),
      relation({ chapterId: 't1-b', tier: 'primary', type: 'prerequisite' }),
    ]);
    expect(graph.getDuplicates()).toEqual([
      { variant: 'standard', chapterId: 't1-a', lessonId: 'l1-a', keptIndex: 0, duplicateIndex: 1, typeConflict: true },
    ]);
    const read = graph.getLessonRelations('l1-a');
    expect(read.status).toBe('ok');
    if (read.status !== 'ok') return;
    expect(read.items.filter((item) => item.chapterId === 't1-a')).toHaveLength(1);
    expect(read.items.find((item) => item.chapterId === 't1-a')?.type).toBe('application');
  });

  it('selectPrimaryAnchor 接受带 isPrimary 的视图，也接受原始 tier', () => {
    expect(selectPrimaryAnchor([{ tier: 'supplementary' as const }, { tier: 'primary' as const }])).toEqual({
      tier: 'primary',
    });
    expect(selectPrimaryAnchor([{ isPrimary: false }, { isPrimary: true }])).toEqual({ isPrimary: true });
    expect(selectPrimaryAnchor([{ tier: 'supplementary' as const }])).toBeUndefined();
  });
});

describe('courseRelation i18n keys', () => {
  const locales = [
    { name: 'zh academy', values: zhAcademy },
    { name: 'en academy', values: enAcademy },
    { name: 'zh theory', values: zhTheory },
    { name: 'en theory', values: enTheory },
  ];

  function lookup(values: unknown, key: string): unknown {
    return key.split('.').reduce<unknown>((current, part) => {
      if (typeof current !== 'object' || current === null) return undefined;
      return (current as Record<string, unknown>)[part];
    }, values);
  }

  it('枚举真实关系的全部 rationaleKey 与类型 key，并在 zh/en 两院都存在非空文案', () => {
    const usedKeys = new Set<string>();
    for (const variant of VARIANTS) {
      for (const row of getCanonicalCourseRelations(variant)) {
        usedKeys.add(row.rationaleKey);
        usedKeys.add(courseRelationTypeKey(row.type));
        for (const secondary of row.secondaryTypes ?? []) usedKeys.add(courseRelationTypeKey(secondary));
      }
    }
    for (const key of [...Object.values(COURSE_RELATION_RATIONALE_KEYS), ...Object.values(COURSE_RELATION_TYPE_KEYS)]) {
      usedKeys.add(key);
    }
    expect(usedKeys.size).toBeGreaterThan(0);
    for (const { name, values } of locales) {
      for (const key of usedKeys) {
        const value = lookup(values, key);
        expect(typeof value === 'string' && value.trim().length > 0, `${name} 缺少 ${key}`).toBe(true);
      }
    }
  });
});
