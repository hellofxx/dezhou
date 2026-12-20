/** 课程枢纽「下一步」的次要动作：只从规范关系表的主关系派生，不取代原来的下一步判定。 */
import type { PokerVariant } from '@/shared/types/elo';
import {
  getChapterRelations,
  getLessonRelations,
  selectPrimaryAnchor,
} from '@/shared/utils/courseRelationGraph';
import type { HubNextAction } from './hubNextAction';

export type NextStepSecondaryLabelKey =
  | 'academy.courseHub.next.practiceWithType'
  | 'academy.courseHub.next.reviewConceptWithType'
  | 'academy.courseHub.next.reviewConcept'
  | 'academy.courseHub.next.practiceCta';

/** `typeKey` 是 academy 命名空间下的关系类型 key（如 relation.types.prerequisite）。 */
export interface NextStepSecondary {
  to: string;
  labelKey: NextStepSecondaryLabelKey;
  typeKey?: string;
}

export interface BuildNextStepSecondaryInput {
  action: HubNextAction;
  variant: PokerVariant;
  completedLessonIds: readonly string[];
  accessibleLessonIds: ReadonlySet<string>;
  accessibleChapterIds: ReadonlySet<string>;
}

/**
 * 概念 → 该章「表序第一条主关系」的实战：必须可访问且未完成；不拿补充关系兜底。
 * 实战 → 该课的主锚点理论章：只看章是否可访问，是否已读/已完成不影响回看。
 */
export function buildNextStepSecondary({
  action,
  variant,
  completedLessonIds,
  accessibleLessonIds,
  accessibleChapterIds,
}: BuildNextStepSecondaryInput): NextStepSecondary | null {
  if (action.kind === 'concept' && action.chapterId) {
    const read = getChapterRelations(variant, action.chapterId);
    if (read.status !== 'ok') return null;
    const primary = selectPrimaryAnchor(read.items);
    if (!primary) return null;
    if (!accessibleLessonIds.has(primary.lessonId)) return null;
    if (completedLessonIds.includes(primary.lessonId)) return null;
    return {
      to: `/lesson/${primary.lessonId}`,
      labelKey: 'academy.courseHub.next.practiceWithType',
      typeKey: primary.typeKey,
    };
  }
  if (action.kind === 'practice' && action.targetId) {
    const read = getLessonRelations(variant, action.targetId);
    if (read.status !== 'ok') return null;
    const primary = selectPrimaryAnchor(read.items);
    if (!primary || !accessibleChapterIds.has(primary.chapterId)) return null;
    return {
      to: `/theory/chapter/${primary.chapterId}`,
      labelKey: 'academy.courseHub.next.reviewConceptWithType',
      typeKey: primary.typeKey,
    };
  }
  return null;
}
