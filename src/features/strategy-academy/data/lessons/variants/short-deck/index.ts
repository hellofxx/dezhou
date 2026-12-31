import type { Lesson } from '../../../../types';
import { SHORT_DECK_LEVEL_3_LESSONS } from './shortDeckLevel3';
import { SHORT_DECK_LEVEL_4_LESSONS } from './shortDeckLevel4';
import { SHORT_DECK_LEVEL_5_LESSONS } from './shortDeckLevel5';
import { SHORT_DECK_LEVEL_6_LESSONS } from './shortDeckLevel6';
import { SHORT_DECK_LEVEL_7_LESSONS } from './shortDeckLevel7';
import { SHORT_DECK_LEVEL_8_LESSONS } from './shortDeckLevel8';

/** 按数组顺序重排 order（1..n），避免各 Level 内容文件内 order 缺号/从 0 起。 */
const withSequentialOrder = (lessons: Lesson[]): Lesson[] =>
  lessons.map((lesson, index) => ({ ...lesson, order: index + 1 }));

/**
 * Short Deck（短牌）策略课程聚合。
 * 各 Level 课程分散于 shortDeckLevel3.ts ~ shortDeckLevel8.ts（每 Level 单文件），
 * 本文件仅负责聚合导出 SHORT_DECK_STRATEGY_COURSES，供变体索引消费。
 */
export const SHORT_DECK_STRATEGY_COURSES: Lesson[] = [
  ...withSequentialOrder(SHORT_DECK_LEVEL_3_LESSONS),
  ...withSequentialOrder(SHORT_DECK_LEVEL_4_LESSONS),
  ...withSequentialOrder(SHORT_DECK_LEVEL_5_LESSONS),
  ...withSequentialOrder(SHORT_DECK_LEVEL_6_LESSONS),
  ...withSequentialOrder(SHORT_DECK_LEVEL_7_LESSONS),
  ...withSequentialOrder(SHORT_DECK_LEVEL_8_LESSONS),
];
