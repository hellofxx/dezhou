/**
 * 课程区来源感知返回（单源纯函数）。
 *
 * 前进链接经 hubFrom / theoryMapFrom / academyMapFrom 携带来源 state；
 * 课程/章节执行页经 resolveCourseBack 解析返回目标与文案键（nav.*，core 恒可用）。
 * 深链 / 刷新 / 非法 state 一律兜底课程主线 /lesson。
 *
 * 消费方：strategy-academy（CourseView 等）与 theory-academy（TheoryChapterView 等）。
 */

export type CourseBackSource = 'hub' | 'theory-map' | 'academy-map';

export interface CourseFromState {
  source: CourseBackSource;
  /** 主线阶段序号（1 起），用于 /lesson#hub-stage-N 锚点回位 */
  stageIndex?: number;
  /** 单跳来源：理论章完成页桥接实战后，返回时精确回到原理论章（仅允许 /theory/chapter/<id>） */
  returnTo?: string;
}

export const COURSE_FROM_KEY = 'courseFrom';

export interface CourseBackTarget {
  to: string;
  labelKey: string;
}

const HUB_BACK: CourseBackTarget = { to: '/lesson', labelKey: 'nav.backToCourseHub' };
const HUB_STAGE_PATH = /^\/lesson#hub-stage-(\d+)$/;

export function hubFrom(stageIndex?: number): { courseFrom: CourseFromState } {
  return {
    courseFrom: stageIndex === undefined ? { source: 'hub' } : { source: 'hub', stageIndex },
  };
}

export function theoryMapFrom(): { courseFrom: CourseFromState } {
  return { courseFrom: { source: 'theory-map' } };
}

export function academyMapFrom(): { courseFrom: CourseFromState } {
  return { courseFrom: { source: 'academy-map' } };
}

/** 仅允许回到理论章执行页的内部路径，避免把任意外部地址或执行页带进返回链。 */
const THEORY_CHAPTER_PATH = /^\/theory\/chapter\/[A-Za-z0-9_-]+$/;

/** 理论章完成页桥接实战：单跳返回原章（不堆叠返回栈）。 */
export function practiceBridgeFrom(chapterId: string): { courseFrom: CourseFromState } {
  return { courseFrom: { source: 'hub', returnTo: `/theory/chapter/${chapterId}` } };
}

function isCourseFromState(value: unknown): value is CourseFromState {
  if (typeof value !== 'object' || value === null) return false;
  const source = (value as { source?: unknown }).source;
  if (source !== 'hub' && source !== 'theory-map' && source !== 'academy-map') return false;
  const stageIndex = (value as { stageIndex?: unknown }).stageIndex;
  if (
    stageIndex !== undefined &&
    (typeof stageIndex !== 'number' || !Number.isInteger(stageIndex) || stageIndex < 1)
  ) {
    return false;
  }
  const returnTo = (value as { returnTo?: unknown }).returnTo;
  return (
    returnTo === undefined ||
    (typeof returnTo === 'string' && THEORY_CHAPTER_PATH.test(returnTo))
  );
}

export function resolveCourseBack(state: unknown): CourseBackTarget {
  const from =
    typeof state === 'object' && state !== null
      ? (state as Record<string, unknown>)[COURSE_FROM_KEY]
      : undefined;
  if (!isCourseFromState(from)) return HUB_BACK;
  if (from.source === 'theory-map') return { to: '/theory', labelKey: 'nav.backToTheoryMap' };
  if (from.source === 'academy-map') return { to: '/academy', labelKey: 'nav.backToAcademyMap' };
  if (from.returnTo !== undefined) return { to: from.returnTo, labelKey: 'nav.backToOriginChapter' };
  return from.stageIndex === undefined
    ? HUB_BACK
    : { to: `/lesson#hub-stage-${from.stageIndex}`, labelKey: 'nav.backToStageInCourseHub' };
}

/** 返回落点自带的合法来源 state：主线/阶段回 hub（保留阶段号）、理论及理论章回理论地图、实战地图回实战地图。 */
export function stateForBackTarget(target: CourseBackTarget): { courseFrom: CourseFromState } {
  const stage = HUB_STAGE_PATH.exec(target.to);
  if (stage) return hubFrom(Number(stage[1]));
  if (target.to === '/theory' || THEORY_CHAPTER_PATH.test(target.to)) return theoryMapFrom();
  if (target.to === '/academy') return academyMapFrom();
  return hubFrom();
}
