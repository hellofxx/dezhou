import type { TheoryChapter, TheoryLevelInfo } from '../../../../types';
import { applyStandardChapterMeta } from './chapterMeta';
import { CHAPTER_PRACTICE_RECOMMENDATIONS } from './chapterPracticeMap';
import { STANDARD_CONTENT_BLOCKS, applyStandardContentBlocks } from './blocks';
import { STANDARD_QUIZ_BANK, applyStandardQuizBank } from './quizBank';
import { sixMaxTableChapter } from './chapters/t1-sixmax-table';
import { blindBattleChapter } from './chapters/t3-blind-battle';
import { sixMaxRangesChapter } from './chapters/t4-sixmax-ranges';
import { threeBetPotChapter } from './chapters/t6-3bet-pot';
import { srpPostflopChapter } from './chapters/t6-srp-postflop';
import { turnRiverChapter } from './chapters/t6-turn-river';
import { sixMaxCapstoneChapter } from './chapters/t9-sixmax-capstone';
import { STANDARD_LEVEL_1_CHAPTERS } from './standardLevel1';
import { STANDARD_LEVEL_2_CHAPTERS } from './standardLevel2';
import { STANDARD_LEVEL_3_CHAPTERS } from './standardLevel3';
import { STANDARD_LEVEL_4_CHAPTERS } from './standardLevel4';
import { STANDARD_LEVEL_5_CHAPTERS } from './standardLevel5';
import { STANDARD_LEVEL_6_CHAPTERS } from './standardLevel6';
import { STANDARD_LEVEL_7_CHAPTERS } from './standardLevel7';
import { STANDARD_LEVEL_8_CHAPTERS } from './standardLevel8';
import { STANDARD_LEVEL_9_CHAPTERS } from './standardLevel9';

// practiceRecommendations 引用 strategy-academy 课程/轨道 ID 字符串（不产生模块 import）。
// Level 粒度引用的完整性由 strategy-academy/data/curriculumIntegrity.test.ts 的
// CROSS_MODULE_LESSON_IDS 守卫；章节粒度引用见 ./chapterPracticeMap，
// 由 data/theoryIntegrity.test.ts 断言其为 Level 白名单的子集。

/** 把章节级实践推荐附加到章节对象（章节数据文件本身不声明该字段） */
function withChapterPractice(chapters: TheoryChapter[]): TheoryChapter[] {
  return chapters.map((chapter) => {
    const recommendation = CHAPTER_PRACTICE_RECOMMENDATIONS[chapter.id];
    return recommendation ? { ...chapter, practiceRecommendations: recommendation } : chapter;
  });
}

/**
 * 各 Level 的增补章（6-max 现金主线）。
 * 增补章独立成文件，避免继续堆高已顶到行数上限的 standardLevelN.ts；
 * 它们不参与 Level 解锁判定，只追加在核心章之后供选读。
 */
const SUPPLEMENTAL_BY_LEVEL: Readonly<Record<number, TheoryChapter[]>> = {
  1: sixMaxTableChapter,
  3: blindBattleChapter,
  4: sixMaxRangesChapter,
  6: [...srpPostflopChapter, ...threeBetPotChapter, ...turnRiverChapter],
  9: sixMaxCapstoneChapter,
};

/**
 * 核心章 + 增补章按 order 合并，再依次附加章节级实践推荐、增补/主题元数据、
 * 追加式富文本块与题库。顺序不可调换：实践映射先落地，meta 打标才能作用在最终对象上；
 * 块必须在题库前追加（只动 content 尾部），题库最后注入（level/chapter 文件保留 `quiz: []`）。
 */
function composeChapters(core: TheoryChapter[], level: number): TheoryChapter[] {
  const supplemental = SUPPLEMENTAL_BY_LEVEL[level] ?? [];
  const merged = [...core, ...supplemental].toSorted((a, b) => a.order - b.order);
  const withMeta = applyStandardChapterMeta(withChapterPractice(merged));
  const withBlocks = applyStandardContentBlocks(withMeta, STANDARD_CONTENT_BLOCKS);
  return applyStandardQuizBank(withBlocks, STANDARD_QUIZ_BANK);
}

export const standardLevels: TheoryLevelInfo[] = [
  {
    id: 't1',
    level: 1,
    tier: 'basic',
    title: '概率论基础',
    description: '组合计数、Outs 与 2/4 法则、方差与长期视角',
    icon: 'dice',
    variant: 'standard',
    unlockRequirement: '无',
    chapters: composeChapters(STANDARD_LEVEL_1_CHAPTERS, 1),
    practiceRecommendations: {
      lessons: [
        { id: 'l1-basics', title: '德州扑克规则与牌型' },
        { id: 'l1-hand-selection', title: '起手牌选择' },
      ],
      trackId: 'track-beginner',
    },
  },
  {
    id: 't2',
    level: 2,
    tier: 'basic',
    title: '期望值与赔率体系',
    description: 'EV 计算、底池赔率、隐含赔率与反向隐含赔率',
    icon: 'scale',
    variant: 'standard',
    unlockRequirement: '完成 T1 所有章节',
    chapters: composeChapters(STANDARD_LEVEL_2_CHAPTERS, 2),
    practiceRecommendations: {
      lessons: [
        { id: 'l4-ev-thinking', title: 'EV 思维' },
        { id: 'l3-draws', title: '听牌处理' },
      ],
    },
  },
  {
    id: 't3',
    level: 3,
    tier: 'basic',
    title: '位置理论与起手牌理论',
    description: '位置价值、Gap Concept、Sklansky 基本定理与主动权',
    icon: 'compass',
    variant: 'standard',
    unlockRequirement: '完成 T2 所有章节',
    chapters: composeChapters(STANDARD_LEVEL_3_CHAPTERS, 3),
    practiceRecommendations: {
      lessons: [
        { id: 'l1-position', title: '位置的力量' },
        { id: 'l2-raise-sizing', title: '加注大小' },
        { id: 'l2-bb-defense', title: '大盲防守' },
      ],
    },
  },
  {
    id: 't4',
    level: 4,
    tier: 'intermediate',
    title: '范围理论',
    description: '范围思维、组合数学与 Blockers、范围优势与坚果优势、结构经济学（抽水 / 前注 / Straddle）',
    icon: 'map',
    variant: 'standard',
    unlockRequirement: '完成 T3 所有章节',
    chapters: composeChapters(STANDARD_LEVEL_4_CHAPTERS, 4),
    practiceRecommendations: {
      lessons: [
        { id: 'l4-range-thinking', title: '范围思维' },
        { id: 'l4-range-construction', title: '范围建构：极化 vs 合并' },
        { id: 'l4-blockers', title: 'Blocker 效应' },
        { id: 'l2-3bet-basics', title: '3-bet 基础' },
        { id: 'l2-4bet-strategy', title: '4-Bet 策略' },
        { id: 'l7-rake', title: 'Rake 对策略的影响' },
        { id: 'local-ante', title: 'Ante 结构的翻前调整' },
      ],
    },
  },
  {
    id: 't5',
    level: 5,
    tier: 'intermediate',
    title: '博弈论基础',
    description: '纳什均衡、GTO 概念、MDF 与 Alpha、混合策略与节点锁定、多人底池的频率与尺度',
    icon: 'chessKnight',
    variant: 'standard',
    unlockRequirement: '完成 T4 所有章节',
    chapters: composeChapters(STANDARD_LEVEL_5_CHAPTERS, 5),
    practiceRecommendations: {
      lessons: [
        { id: 'l4-gto-basics', title: 'GTO 基础入门' },
        { id: 'l4-mdf', title: '最小防御频率 (MDF)' },
        { id: 'l4-frequency-balance', title: '频率平衡' },
      ],
      trackId: 'track-gto',
    },
  },
  {
    id: 't6',
    level: 6,
    tier: 'intermediate',
    title: '下注理论',
    description: '下注目的、极化与线性尺度、SPR 与几何尺度',
    icon: 'gem',
    variant: 'standard',
    unlockRequirement: '完成 T5 所有章节',
    chapters: composeChapters(STANDARD_LEVEL_6_CHAPTERS, 6),
    practiceRecommendations: {
      lessons: [
        { id: 'l3-bet-sizing', title: '下注尺度理论' },
        { id: 'l3-cbet', title: '持续下注（C-Bet）' },
        { id: 'l4-overbet', title: 'Overbet 策略' },
        { id: 'l3-multistreet', title: '多街计划' },
        { id: 'l3-bluffing', title: '诈唬的艺术' },
      ],
    },
  },
  {
    id: 't7',
    level: 7,
    tier: 'advanced',
    title: '对手分析理论',
    description: 'VPIP/PFR/AF/WTSD 指标、玩家类型学、读牌流程与剥削调整',
    icon: 'search',
    variant: 'standard',
    unlockRequirement: '完成 T6 所有章节',
    chapters: composeChapters(STANDARD_LEVEL_7_CHAPTERS, 7),
    practiceRecommendations: {
      lessons: [
        { id: 'l4-opponent-reading', title: '对手阅读与剥削策略' },
        { id: 'l8-exploitative-adjustments', title: 'Exploitative Adjustments' },
      ],
    },
  },
  {
    id: 't8',
    level: 8,
    tier: 'advanced',
    title: '扑克心理学',
    description: 'Tilt 识别、Session 管理、资金心理与长期心态',
    icon: 'brain',
    variant: 'standard',
    unlockRequirement: '完成 T7 所有章节',
    chapters: composeChapters(STANDARD_LEVEL_8_CHAPTERS, 8),
    practiceRecommendations: {
      lessons: [
        { id: 'l5-tilt', title: '情绪管理（Tilt Control）' },
        { id: 'l5-bankroll', title: '资金管理' },
        { id: 'l5-session-review', title: 'Session Review 方法论' },
      ],
    },
  },
  {
    id: 't9',
    level: 9,
    tier: 'advanced',
    title: '经典理论综合',
    description: 'MOP 要义、ICM 理论、多人底池与 GTO-剥削统一框架、现金与锦标赛的结构对照',
    icon: 'landmark',
    variant: 'standard',
    unlockRequirement: '完成 T8 所有章节',
    chapters: composeChapters(STANDARD_LEVEL_9_CHAPTERS, 9),
    practiceRecommendations: {
      lessons: [
        { id: 'l6-icm', title: 'ICM 基础' },
        { id: 'l6-bounty', title: 'Bounty 锦标赛策略' },
        { id: 'l7-multiway', title: '多人底池策略' },
        { id: 'l8-pool-tendencies', title: 'Pool Tendencies 分析' },
      ],
      trackId: 'track-cash-game',
    },
  },
];
