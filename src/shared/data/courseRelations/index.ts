import type { PokerVariant } from '@/shared/types/elo';
import type { CourseRelation } from '@/shared/types/courseRelation';
import { STANDARD_COURSE_RELATIONS } from './standard';
import { SHORT_DECK_COURSE_RELATIONS } from './short-deck';
import { HEADS_UP_COURSE_RELATIONS } from './heads-up';

/** 每个变体一张显式表；缺表即空表，读取器绝不回退其他变体。 */
export const COURSE_RELATIONS_BY_VARIANT: Readonly<Record<PokerVariant, readonly CourseRelation[]>> = {
  standard: STANDARD_COURSE_RELATIONS,
  'short-deck': SHORT_DECK_COURSE_RELATIONS,
  'heads-up': HEADS_UP_COURSE_RELATIONS,
};

export interface CourseRelationReader {
  variant: PokerVariant;
  covered: boolean;
  list(): readonly CourseRelation[];
}

export function getCourseRelationReader(variant: PokerVariant): CourseRelationReader {
  const rows = COURSE_RELATIONS_BY_VARIANT[variant] ?? [];
  return { variant, covered: rows.length > 0, list: () => rows };
}
