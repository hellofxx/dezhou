/**
 * 课程节点显示状态（theory / strategy 共用，纯函数，仅展示层，不参与门禁）。
 *
 * 单一事实源：可访问性决定是否 locked，免修单独成态，首考分经 academyMasteryScale
 * 的三态阈值派生掌握度。历史最佳分（bestScore）不参与本状态，也不得用于展示徽章。
 * isCurrentStep 与节点状态正交：仅透传当前步骤标记，不改变 status 或可访问性。
 */
import { getMasteryState } from './academyMasteryScale';

export type CourseNodeStatus =
  | 'exempt'
  | 'completed'
  | 'mastered'
  | 'passing'
  | 'needs-review'
  | 'unread'
  | 'locked';

export interface CourseNodeStatusInput {
  /** 是否已有完成证据（已读 / 已完成） */
  completed: boolean;
  /** 是否定位测评免修（只放宽自身 / 向前路径，不补完成、不改检查点门禁） */
  exempt: boolean;
  /** 首次正式成绩（首考分，0-100）；不是历史最佳分 */
  firstScore?: number;
  /** 是否可进入；由共享访问函数或调用方门禁判定 */
  accessible: boolean;
}

export interface CourseNodeStatusResult {
  status: CourseNodeStatus;
  /** 徽章分数：仅在已完成且可访问时返回首考分；免修 / 未读 / 锁定不显示分数 */
  badgeScore?: number;
  /** 当前学习步骤（正交标记，不影响 status） */
  isCurrentStep: boolean;
}

export function getCourseNodeStatus(
  input: CourseNodeStatusInput,
  isCurrentStep = false,
): CourseNodeStatusResult {
  const { completed, exempt, firstScore, accessible } = input;

  if (exempt) {
    return { status: 'exempt', isCurrentStep };
  }
  if (!accessible) {
    return { status: 'locked', isCurrentStep };
  }
  if (!completed) {
    return { status: 'unread', isCurrentStep };
  }

  const mastery = getMasteryState(firstScore);
  const status: CourseNodeStatus =
    mastery === 'mastered'
      ? 'mastered'
      : mastery === 'passing'
        ? 'passing'
        : mastery === 'needsReview'
          ? 'needs-review'
          : 'completed';

  return {
    status,
    ...(typeof firstScore === 'number' ? { badgeScore: firstScore } : {}),
    isCurrentStep,
  };
}
