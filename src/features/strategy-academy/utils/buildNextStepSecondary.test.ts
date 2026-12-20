import { describe, expect, it } from 'vitest';
import type { PokerVariant } from '@/shared/types/elo';
import { buildNextStepSecondary } from './buildNextStepSecondary';
import type { HubNextAction } from './hubNextAction';

const concept = (chapterId: string): HubNextAction => ({
  kind: 'concept',
  id: `hub-concept-${chapterId}`,
  route: `/theory/chapter/${chapterId}`,
  reasonKey: 'academy.courseHub.reason.nextConcept',
  chapterId,
  targetId: chapterId,
  stageIndex: 1,
});

const practice = (targetId: string): HubNextAction => ({
  kind: 'practice',
  id: `hub-practice-${targetId}`,
  route: `/lesson/${targetId}`,
  reasonKey: 'academy.courseHub.reason.nextPractice',
  targetId,
  stageIndex: 1,
});

interface CaseInput {
  action: HubNextAction;
  variant?: PokerVariant;
  completedLessonIds?: readonly string[];
  accessibleLessonIds?: readonly string[];
  accessibleChapterIds?: readonly string[];
}

function build({
  action,
  variant = 'standard',
  completedLessonIds = [],
  accessibleLessonIds = [],
  accessibleChapterIds = [],
}: CaseInput) {
  return buildNextStepSecondary({
    action,
    variant,
    completedLessonIds,
    accessibleLessonIds: new Set(accessibleLessonIds),
    accessibleChapterIds: new Set(accessibleChapterIds),
  });
}

describe('buildNextStepSecondary', () => {
  it('概念后只给出该章表序第一条主关系实战及类型', () => {
    expect(
      build({
        action: concept('t1-combinatorics'),
        accessibleLessonIds: ['l1-basics', 'l1-hand-selection', 'drill-hand-ranking'],
      }),
    ).toEqual({
      to: '/lesson/l1-basics',
      labelKey: 'academy.courseHub.next.practiceWithType',
      typeKey: 'relation.types.prerequisite',
    });
  });

  it('概念后的主关系实战未解锁时不显示，不拿可访问的补充关系兜底', () => {
    expect(
      build({
        action: concept('t1-combinatorics'),
        accessibleLessonIds: ['l1-hand-selection', 'drill-hand-ranking'],
      }),
    ).toBeNull();
    expect(
      build({
        action: concept('t3-position-value'),
        accessibleLessonIds: ['drill-position'],
      }),
    ).toBeNull();
  });

  it('概念后的主关系实战已完成时不重复引导，也不退化到其他主关系', () => {
    expect(
      build({
        action: concept('t3-position-value'),
        completedLessonIds: ['l1-position'],
        accessibleLessonIds: ['l1-position'],
      }),
    ).toBeNull();
    expect(
      build({
        action: concept('t1-combinatorics'),
        completedLessonIds: ['l1-basics'],
        accessibleLessonIds: ['l1-basics', 'l1-hand-selection', 'drill-hand-ranking'],
      }),
    ).toBeNull();
  });

  it('实战后给出可访问的主锚点章及关系类型，已完成与否不影响回看', () => {
    expect(
      build({
        action: practice('l1-position'),
        completedLessonIds: ['l1-position'],
        accessibleChapterIds: ['t3-position-value'],
      }),
    ).toEqual({
      to: '/theory/chapter/t3-position-value',
      labelKey: 'academy.courseHub.next.reviewConceptWithType',
      typeKey: 'relation.types.prerequisite',
    });
  });

  it('实战后的主锚点章不可访问时不显示；没有主锚点或非概念/实战不返回次要动作', () => {
    expect(
      build({ action: practice('l1-position'), accessibleChapterIds: [] }),
    ).toBeNull();
    expect(
      build({ action: practice('l1-no-relation'), accessibleChapterIds: ['t3-position-value'] }),
    ).toBeNull();
    expect(
      build({
        action: { kind: 'review', id: 'hub-review', route: '/theory/review', reasonKey: 'reason' },
        accessibleChapterIds: ['t3-position-value'],
      }),
    ).toBeNull();
  });
});
