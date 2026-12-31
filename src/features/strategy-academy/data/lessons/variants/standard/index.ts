import type { LevelInfo, Lesson } from '../../../../types';
import { applyQuizBank } from '../../../../utils/applyQuizBank';
import { STANDARD_QUIZ_BANK, LOCAL_QUIZ_BANK } from './quizBank';
import { STANDARD_LEVEL_1_LESSONS } from './standardLevel1';
import { STANDARD_LEVEL_2_LESSONS } from './standardLevel2';
import { STANDARD_LEVEL_3_LESSONS } from './standardLevel3';
import { STANDARD_LEVEL_4_LESSONS } from './standardLevel4';
import { STANDARD_LEVEL_5_LESSONS } from './standardLevel5';
import { STANDARD_LEVEL_6_LESSONS } from './standardLevel6';
import { STANDARD_LEVEL_7_LESSONS } from './standardLevel7';
import { STANDARD_LEVEL_8_LESSONS } from './standardLevel8';
import { LOCAL_LESSONS } from '../../../localLessons';

/** 标准 + 本土题库合并后统一注入（未登记课时沿用内联 quiz）。 */
const ALL_QUIZ_BANK = { ...STANDARD_QUIZ_BANK, ...LOCAL_QUIZ_BANK };
const withBank = (lessons: Lesson[]): Lesson[] => applyQuizBank(lessons, ALL_QUIZ_BANK);

/** 按数组顺序重排 order（1..n），保证每级目录顺序与 order 一致且唯一。 */
const withSequentialOrder = (lessons: Lesson[]): Lesson[] =>
  lessons.map((lesson, index) => ({ ...lesson, order: index + 1 }));

/** 标准德州（standard）全部 Level */
export const standardLevels: LevelInfo[] = [
  {
    id: 'l1',
    level: 1,
    title: '基础入门',
    description: '掌握德州扑克的基本规则和核心概念',
    icon: 'sprout',
    unlockRequirement: '无',
    lessons: withBank(withSequentialOrder(STANDARD_LEVEL_1_LESSONS)),
  },
  {
    id: 'l2',
    level: 2,
    title: '翻前策略',
    description: '掌握翻牌前的关键决策',
    icon: 'trendingUp',
    unlockRequirement: '完成 Level 1 所有课程',
    lessons: withBank(withSequentialOrder(STANDARD_LEVEL_2_LESSONS)),
  },
  {
    id: 'l3',
    level: 3,
    title: '翻后策略',
    description: '学习翻牌后的核心技术',
    icon: 'target',
    unlockRequirement: '完成 Level 2 所有课程',
    lessons: withBank(withSequentialOrder(STANDARD_LEVEL_3_LESSONS)),
  },
  {
    id: 'l4',
    level: 4,
    title: '进阶思维 · 范围、EV 与 GTO',
    description: '范围、EV 与 GTO 博弈的整合',
    icon: 'brain',
    unlockRequirement: '完成 Level 3 所有课程',
    lessons: withBank(withSequentialOrder(STANDARD_LEVEL_4_LESSONS)),
  },
  {
    id: 'l5',
    level: 5,
    title: '职业素养',
    description: '养成职业牌手的核心素质',
    icon: 'trophy',
    unlockRequirement: '完成 Level 4 所有课程',
    lessons: withBank(withSequentialOrder(STANDARD_LEVEL_5_LESSONS)),
  },
  {
    id: 'l6',
    level: 6,
    title: '锦标赛策略',
    description: '掌握 MTT/SNG 的核心策略：ICM、Push/Fold、泡沫期打法',
    icon: 'medal',
    unlockRequirement: '完成 Level 5 所有课程',
    lessons: withBank(withSequentialOrder(STANDARD_LEVEL_6_LESSONS)),
  },
  {
    id: 'l7',
    level: 7,
    title: '现金桌专项',
    description: '掌握现金桌独有的策略要素：深筹码、多人底池、Straddle',
    icon: 'coins',
    unlockRequirement: '完成 Level 3（翻后策略）和 Level 5（职业素养）所有课程',
    prerequisiteLevelIds: ['l3', 'l5'],
    lessons: withBank(withSequentialOrder([...STANDARD_LEVEL_7_LESSONS, ...LOCAL_LESSONS])),
  },
  {
    id: 'l8',
    level: 8,
    title: '高级剥削策略',
    description: '掌握针对特定玩家池和对手类型的剥削调整策略',
    icon: 'microscope',
    unlockRequirement: '完成 Level 4（范围、EV 与 GTO）所有课程',
    prerequisiteLevelIds: ['l4'],
    lessons: withBank(withSequentialOrder(STANDARD_LEVEL_8_LESSONS)),
  },
];
