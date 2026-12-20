/** 课程学习关系只读图：双向读取、变体隔离、主锚点优先与去重（纯函数，不读 store）。 */
import type { PokerVariant } from '@/shared/types/elo';
import type {
  ChapterRelationView,
  CourseRelation,
  CourseRelationCatalog,
  CourseRelationDuplicate,
  LessonRelationView,
  RelationRead,
} from '@/shared/types/courseRelation';
import { COURSE_RELATIONS_BY_VARIANT, getCourseRelationReader } from '@/shared/data/courseRelations';
import { courseRelationTypeKey } from '@/shared/utils/courseRelationI18n';

const ALL_VARIANTS: readonly PokerVariant[] = ['standard', 'short-deck', 'heads-up'];

interface IndexedRelation { relation: CourseRelation; index: number }

export interface CourseRelationGraph {
  variant: PokerVariant;
  covered: boolean;
  getLessonRelations(lessonId: string, catalog?: CourseRelationCatalog): RelationRead<LessonRelationView>;
  getChapterRelations(chapterId: string, catalog?: CourseRelationCatalog): RelationRead<ChapterRelationView>;
  getDuplicates(): readonly CourseRelationDuplicate[];
}

function belongsToOtherVariant(variant: PokerVariant, predicate: (row: CourseRelation) => boolean): boolean {
  return ALL_VARIANTS.some(
    (other) => other !== variant && (COURSE_RELATIONS_BY_VARIANT[other] ?? []).some(predicate),
  );
}

function primaryFirst(rows: readonly IndexedRelation[]): IndexedRelation[] {
  return rows.toSorted(
    (a, b) =>
      Number(b.relation.tier === 'primary') - Number(a.relation.tier === 'primary') ||
      a.index - b.index,
  );
}

export function createCourseRelationGraph(
  variant: PokerVariant,
  rows: readonly CourseRelation[],
): CourseRelationGraph {
  const covered = rows.length > 0;
  const seen = new Map<string, IndexedRelation>();
  const duplicates: CourseRelationDuplicate[] = [];
  const unique: IndexedRelation[] = [];
  rows.forEach((relation, index) => {
    const key = `${relation.chapterId}|${relation.lessonId}`;
    const kept = seen.get(key);
    if (kept) {
      duplicates.push({
        variant,
        chapterId: relation.chapterId,
        lessonId: relation.lessonId,
        keptIndex: kept.index,
        duplicateIndex: index,
        typeConflict: kept.relation.type !== relation.type,
      });
      return;
    }
    const entry = { relation, index };
    seen.set(key, entry);
    unique.push(entry);
  });
  const hasPrimaryInRows = (lessonId: string) =>
    unique.some((entry) => entry.relation.lessonId === lessonId && entry.relation.tier === 'primary');

  function getLessonRelations(lessonId: string, catalog?: CourseRelationCatalog): RelationRead<LessonRelationView> {
    if (!covered) return { status: 'unavailable', variant, items: [] };
    if (catalog?.lessonIds && !catalog.lessonIds.includes(lessonId)) {
      return { status: 'not-found', variant, items: [] };
    }
    const matched = primaryFirst(unique.filter((entry) => entry.relation.lessonId === lessonId));
    if (matched.length === 0) {
      if (!catalog?.lessonIds && belongsToOtherVariant(variant, (row) => row.lessonId === lessonId)) {
        return { status: 'not-found', variant, items: [] };
      }
      return { status: 'empty', variant, items: [] };
    }
    const items: LessonRelationView[] = matched.map(({ relation }) => ({
      ...relation,
      isPrimary: relation.tier === 'primary',
      typeKey: courseRelationTypeKey(relation.type),
    }));
    const primary = selectPrimaryAnchor(items);
    return { status: 'ok', variant, items, primaryId: primary?.chapterId };
  }

  function getChapterRelations(chapterId: string, catalog?: CourseRelationCatalog): RelationRead<ChapterRelationView> {
    if (!covered) return { status: 'unavailable', variant, items: [] };
    if (catalog?.chapterIds && !catalog.chapterIds.includes(chapterId)) {
      return { status: 'not-found', variant, items: [] };
    }
    const matched = primaryFirst(unique.filter((entry) => entry.relation.chapterId === chapterId));
    if (matched.length === 0) {
      if (!catalog?.chapterIds && belongsToOtherVariant(variant, (row) => row.chapterId === chapterId)) {
        return { status: 'not-found', variant, items: [] };
      }
      return { status: 'empty', variant, items: [] };
    }
    const items: ChapterRelationView[] = matched.map(({ relation }) => ({
      ...relation,
      isPrimary: relation.tier === 'primary',
      typeKey: courseRelationTypeKey(relation.type),
      lessonHasPrimaryAnchor: hasPrimaryInRows(relation.lessonId),
    }));
    const primary = selectPrimaryAnchor(items);
    return { status: 'ok', variant, items, primaryId: primary?.lessonId };
  }

  return {
    variant,
    covered,
    getLessonRelations,
    getChapterRelations,
    getDuplicates: () => duplicates,
  };
}

export function selectPrimaryAnchor<
  T extends { isPrimary?: boolean; tier?: CourseRelation['tier'] },
>(items: readonly T[]): T | undefined {
  return items.find((item) => item.isPrimary === true || item.tier === 'primary');
}

const graphs: Record<PokerVariant, CourseRelationGraph> = {
  standard: createCourseRelationGraph('standard', COURSE_RELATIONS_BY_VARIANT.standard),
  'short-deck': createCourseRelationGraph('short-deck', COURSE_RELATIONS_BY_VARIANT['short-deck']),
  'heads-up': createCourseRelationGraph('heads-up', COURSE_RELATIONS_BY_VARIANT['heads-up']),
};

export function getLessonRelations(
  variant: PokerVariant,
  lessonId: string,
  catalog?: CourseRelationCatalog,
): RelationRead<LessonRelationView> {
  return graphs[variant].getLessonRelations(lessonId, catalog);
}

export function getChapterRelations(
  variant: PokerVariant,
  chapterId: string,
  catalog?: CourseRelationCatalog,
): RelationRead<ChapterRelationView> {
  return graphs[variant].getChapterRelations(chapterId, catalog);
}

export function hasPrimaryAnchor(
  variant: PokerVariant,
  lessonId: string,
  catalog?: CourseRelationCatalog,
): boolean {
  const read = getLessonRelations(variant, lessonId, catalog);
  return read.status === 'ok' && selectPrimaryAnchor(read.items) !== undefined;
}

export function isCourseRelationCovered(variant: PokerVariant): boolean {
  return getCourseRelationReader(variant).covered;
}

export function getCourseRelationDuplicates(variant: PokerVariant): readonly CourseRelationDuplicate[] {
  return graphs[variant].getDuplicates();
}

/** 供测试/体检：某变体去重后的原始关系表（保持表序）。 */
export function getCanonicalCourseRelations(variant: PokerVariant): readonly CourseRelation[] {
  return getCourseRelationReader(variant).list();
}
