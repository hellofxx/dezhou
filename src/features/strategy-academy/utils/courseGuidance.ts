/** 课程枢纽任务卡解析适配器：唯一实现位于 shared/utils/courseNext（纯函数，跨模块共用）。 */
import { resolveCourseNext } from '@/shared/utils/courseNext';
import type {
  CourseNextAction,
  CourseNextCompletionKind,
  CourseNextKind,
  CourseNextReason,
  ResolveCourseNextInput,
} from '@/shared/types/courseNext';

export type CourseGuidance = CourseNextAction;
export type CourseGuidanceReason = CourseNextReason;
export type CourseGuidanceKind = CourseNextKind;
export type CourseGuidanceCompletionKind = CourseNextCompletionKind;
export type BuildCourseGuidanceInput = ResolveCourseNextInput;

export function buildCourseGuidance(input: BuildCourseGuidanceInput): CourseGuidance {
  return resolveCourseNext(input);
}
