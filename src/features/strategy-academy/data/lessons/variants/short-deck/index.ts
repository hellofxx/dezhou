import type { Lesson } from '../../../../types';
import { SHORT_DECK_LEVEL_3_LESSONS } from './shortDeckLevel3';
import { SHORT_DECK_LEVEL_4_LESSONS } from './shortDeckLevel4';
import { SHORT_DECK_LEVEL_5_LESSONS } from './shortDeckLevel5';
import { SHORT_DECK_LEVEL_6_LESSONS } from './shortDeckLevel6';
import { SHORT_DECK_LEVEL_7_LESSONS } from './shortDeckLevel7';
import { SHORT_DECK_LEVEL_8_LESSONS } from './shortDeckLevel8';
import { orderLessons } from '../../orderLessons';

/**
 * Short Deck（短牌）策略课程聚合。
 * 各 Level 课程分散于 shortDeckLevel3.ts ~ shortDeckLevel8.ts（每 Level 单文件），
 * 本文件仅负责聚合导出 SHORT_DECK_STRATEGY_COURSES，供变体索引消费；order 以源数据声明为准，
 * 每级经 orderLessons 校验从 1 连续唯一。
 */
export const SHORT_DECK_STRATEGY_COURSES: Lesson[] = [
  ...orderLessons(SHORT_DECK_LEVEL_3_LESSONS),
  ...orderLessons(SHORT_DECK_LEVEL_4_LESSONS),
  ...orderLessons(SHORT_DECK_LEVEL_5_LESSONS),
  ...orderLessons(SHORT_DECK_LEVEL_6_LESSONS),
  ...orderLessons(SHORT_DECK_LEVEL_7_LESSONS),
  ...orderLessons(SHORT_DECK_LEVEL_8_LESSONS),
];
