/** 课程区理论章 ↔ 实战课时的规范学习关系（静态只读事实，不参与持久化与完成判定）。 */
export type CourseRelationType = 'prerequisite' | 'application' | 'extension';
export type CourseRelationTier = 'primary' | 'supplementary';
export type CourseRelationSource = 'both' | 'chapter-map' | 'lesson-meta';

export interface CourseRelation {
  variant: 'standard' | 'short-deck' | 'heads-up';
  chapterId: string;
  lessonId: string;
  /** 唯一主关系类型；补充类型只能进入 secondaryTypes，且不得重复主类型。 */
  type: CourseRelationType;
  secondaryTypes?: readonly CourseRelationType[];
  /** primary：该实战课的主锚点；每门课至多一条。 */
  tier: CourseRelationTier;
  /** 学员可读的「为什么」：academy.relation.rationale.* / theory.relation.rationale.* 的字面量 key。 */
  rationaleKey: string;
  source: CourseRelationSource;
}

/** 实战课视角：isPrimary 与 typeKey 由读取器派生，不写入数据表。 */
export interface LessonRelationView extends CourseRelation {
  isPrimary: boolean;
  typeKey: string;
}

/** 理论章视角：额外标明该实践课是否有主锚点（不改变边）。 */
export interface ChapterRelationView extends CourseRelation {
  isPrimary: boolean;
  typeKey: string;
  lessonHasPrimaryAnchor: boolean;
}

export type RelationRead<T> =
  | { status: 'ok'; variant: CourseRelation['variant']; items: readonly T[]; primaryId?: string }
  | { status: 'empty'; variant: CourseRelation['variant']; items: readonly [] }
  | { status: 'unavailable'; variant: CourseRelation['variant']; items: readonly [] }
  | { status: 'not-found'; variant: CourseRelation['variant']; items: readonly [] };

/** 可选的目录输入：用于区分「存在但未关联(empty)」与「不属于该变体(not-found)」。 */
export interface CourseRelationCatalog {
  chapterIds?: readonly string[];
  lessonIds?: readonly string[];
}

/** 重复 (chapterId, lessonId) 的只读诊断（保留表序首条，重复项不进入视图）。 */
export interface CourseRelationDuplicate {
  variant: CourseRelation['variant'];
  chapterId: string;
  lessonId: string;
  keptIndex: number;
  duplicateIndex: number;
  typeConflict: boolean;
}
