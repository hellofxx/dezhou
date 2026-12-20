/** 关系类型 i18n key 的唯一构造点（消费方按 academy./theory. 前缀取译文）。 */
import type { CourseRelationType } from '@/shared/types/courseRelation';

export const COURSE_RELATION_TYPE_KEYS: Readonly<Record<CourseRelationType, string>> = {
  prerequisite: 'relation.types.prerequisite',
  application: 'relation.types.application',
  extension: 'relation.types.extension',
};

export function courseRelationTypeKey(type: CourseRelationType): string {
  return COURSE_RELATION_TYPE_KEYS[type];
}

/** 三种主类型的通用解释 key（数据可选更专属的 rationaleKey）。 */
export const COURSE_RELATION_RATIONALE_KEYS: Readonly<Record<CourseRelationType, string>> = {
  prerequisite: 'relation.rationale.prerequisite',
  application: 'relation.rationale.application',
  extension: 'relation.rationale.extension',
};
