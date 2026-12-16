import type { AcademyLearningStage } from '@/shared/types/academyDataSource';

/**
 * 旅程展示分组（对照基准图「四段进阶」）：
 * Level 序号按 1 / 2–3 / 4 / 5+ 归并为四段，先修按段顺序串行。
 * 仅影响首页展示；解锁与进度仍由课程完成态推导，不改学院门禁。
 */
const GROUP_COUNT = 4;

export function journeyGroupIndex(level: number): number {
  if (level <= 1) return 0;
  if (level <= 3) return 1;
  if (level <= 4) return 2;
  return 3;
}

export function groupLearningStages(
  stages: readonly AcademyLearningStage[],
): AcademyLearningStage[] {
  const buckets: AcademyLearningStage[][] = Array.from({ length: GROUP_COUNT }, () => []);
  for (const stage of stages) {
    const index = journeyGroupIndex(stage.level);
    buckets[index]?.push(stage);
  }

  const groups: AcademyLearningStage[] = [];
  let previousId: string | null = null;
  buckets.forEach((members, index) => {
    const first = members[0];
    if (!first) return;
    const id = `journey-stage-${index + 1}`;
    groups.push({
      id,
      level: first.level,
      title: first.title,
      description: first.description,
      icon: first.icon,
      unlockRequirement: first.unlockRequirement,
      prerequisiteStageIds: previousId === null ? [] : [previousId],
      lessonIds: members.flatMap((member) => member.lessonIds),
      theoryChapterIds: [
        ...new Set(members.flatMap((member) => member.theoryChapterIds)),
      ],
    });
    previousId = id;
  });
  return groups;
}


/**
 * 学习旅程图推导（纯函数，无 store / 无路由）。
 *
 * 输入是 registry 提供的学习段快照（AcademyLearningStage，只含 lessonIds，不含课时标题），
 * 输出是渲染直接消费的阶段状态与「下一课」。规则与原型 STAGES 一致：
 * - 解锁：prerequisiteStageIds 全部完成即解锁；无前置视作已解锁；
 *   前置阶段不在当前变体快照里时按「未完成」处理（宁锁不放行，避免跨变体误解锁）。
 * - current：首个「已解锁且未完成」的阶段，全图至多一个。
 * - 完成：课时全部完成；0 课时的阶段不算完成（空阶段不应凭空解锁后继阶段）。
 */

export interface JourneyStageState {
  stage: AcademyLearningStage;
  /** 已完成课时数 */
  done: number;
  /** 课时总数 */
  total: number;
  /** done / total，0–1；total 为 0 时按 0 */
  ratio: number;
  unlocked: boolean;
  current: boolean;
  /** 整段课时均被定位免修（视为满足前置；进度仍按真实完成态展示） */
  exempt: boolean;
}

export interface StageStateOptions {
  /** 定位免修覆盖的课时 id 集合（只放宽推进，不写完成态） */
  creditedLessonIds?: ReadonlySet<string>;
  /** 基础入门未完成时解锁前提不成立（缺省视为已完成，兼容无该字段的旧快照） */
  basicsCompleted?: boolean;
}

/** 阶段是否满足推进条件（全部完成 或 完成 + 免修覆盖；空阶段不算满足） */
function isStageSatisfied(
  stage: AcademyLearningStage,
  completed: ReadonlySet<string>,
  credited: ReadonlySet<string>,
): boolean {
  return (
    stage.lessonIds.length > 0 &&
    stage.lessonIds.every((id) => completed.has(id) || credited.has(id))
  );
}

/** 阶段状态列表：顺序与入参一致 */
export function computeStageStates(
  stages: readonly AcademyLearningStage[],
  completed: readonly string[],
  options: StageStateOptions = {},
): JourneyStageState[] {
  const completedSet = new Set(completed);
  const credited = options.creditedLessonIds ?? new Set<string>();
  const basicsAllowed = options.basicsCompleted !== false;
  const satisfiedStageIds = new Set(
    stages
      .filter((stage) => isStageSatisfied(stage, completedSet, credited))
      .map((stage) => stage.id),
  );

  let currentAssigned = false;

  return stages.map((stage) => {
    const total = stage.lessonIds.length;
    const done = stage.lessonIds.filter((id) => completedSet.has(id)).length;
    const exempt = total > 0 && stage.lessonIds.every((id) => credited.has(id));
    const unlocked =
      basicsAllowed && stage.prerequisiteStageIds.every((id) => satisfiedStageIds.has(id));
    const current = !currentAssigned && unlocked && !satisfiedStageIds.has(stage.id);
    if (current) currentAssigned = true;

    return {
      stage,
      done,
      total,
      ratio: total === 0 ? 0 : done / total,
      unlocked,
      current,
      exempt,
    };
  });
}

/**
 * 下一课：按阶段顺序取第一个「已解锁且未完成」的课时。
 * 锁定阶段的课时不可进入，故整段跳过；全部完成返回 null。
 */
export function findNextLesson(
  stages: readonly AcademyLearningStage[],
  completed: readonly string[],
): { stage: AcademyLearningStage; lessonId: string } | null {
  const completedSet = new Set(completed);

  for (const state of computeStageStates(stages, completed)) {
    if (!state.unlocked) continue;
    const lessonId = state.stage.lessonIds.find((id) => !completedSet.has(id));
    if (lessonId !== undefined) return { stage: state.stage, lessonId };
  }

  return null;
}
