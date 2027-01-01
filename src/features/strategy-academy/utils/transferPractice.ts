import { getLessonMeta } from '../data/lessonMeta';

/** 课后迁移速训的 QuickDrill 模式（与 QuickDrill 的 `mode` 查询参数保持一致）。 */
export type TransferPracticeMode = 'range' | 'mixed';

/**
 * 迁移速训模式单一事实源：preflop 维度用 range 换情境检验翻前范围，其余维度统一用 mixed。
 * 完成页入口不自行复制维度映射。
 */
export function transferPracticeMode(lessonId: string): TransferPracticeMode {
  return getLessonMeta(lessonId).eloDimension === 'preflop' ? 'range' : 'mixed';
}

/** 完成页“5 题速训”入口的 QuickDrill 路由。 */
export function transferPracticeRoute(lessonId: string): string {
  return `/quick?quick=true&mode=${transferPracticeMode(lessonId)}`;
}
