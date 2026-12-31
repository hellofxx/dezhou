import type { PracticeRecommendation } from '../../../../types';

/**
 * 单挑变体全部章节的章节级实践推荐（理论→实践桥接的章节粒度层）。
 *
 * 与标准变体的两条差异：
 * 1. 目标课时以单挑专属课（`l<n>hu-*`）为主，入门章节复用变体无关的共享地基课
 *    （策略学院的 L1/L2 是三变体共用的通用地基，经 getLessonsByVariantAndLevel 自动回退）；
 * 2. **没有机器白名单可复用**——变体课时不在策略学院 `LEVELS` 内，
 *    既不能进 `CROSS_MODULE_LESSON_IDS` 也不能进 `EXPECTED_PRACTICE_LESSON_IDS`。
 *    引用完整性由 `strategy-academy/data/theoryVariantBridgeIntegrity.test.ts` 保证
 *    （反向扫描本表引用的 id，对 `ALL_VARIANT_LESSONS` 断言存在，并核对回退标题）。
 *
 * 标题字面量只是 i18n 缺 key 时的回退，须与 `academy.lessonTitle.*` 权威值一致
 * （尾部消歧括号可省略，守卫按去后缀比对）。
 *
 * 收录口径：学完本章（理论 Tn）时可进入或已学的实战课——实战 Level ≤ 理论级号
 * （T5 GTO 对齐 L4、T6 下注对齐 L3/L4、T7 对手分析对齐 L4/L5，L8 剥削课留给 T9 整合），
 * 每章 2–6 条，不再跨级推荐 L8 课。
 */
const lesson = (id: string, title: string) => ({ id, title });

export const CHAPTER_PRACTICE_RECOMMENDATIONS: Readonly<Record<string, PracticeRecommendation>> = {
  // T1 概率与波动（共享 L1 地基）
  't1hu-probability': { lessons: [lesson('l1-basics', '德州扑克规则与牌型'), lesson('l1-hand-selection', '起手牌选择'), lesson('drill-hand-ranking', '牌力排名闪电战')] },
  't1hu-outs': { lessons: [lesson('drill-outs', 'Outs 速算'), lesson('drill-pot-odds', '底池赔率直觉'), lesson('l1-basics', '德州扑克规则与牌型')] },
  't1hu-variance': { lessons: [lesson('l1-bankroll', '资金管理入门'), lesson('l1-leaks', '常见新手错误 Top 10'), lesson('l1-hand-selection', '起手牌选择')] },

  // T2 赔率与风险（共享 L2 地基）
  't2hu-odds': { lessons: [lesson('l2-raise-sizing', '加注大小'), lesson('drill-pot-odds', '底池赔率直觉'), lesson('drill-outs', 'Outs 速算'), lesson('l1-hand-selection', '起手牌选择')] },
  't2hu-ev': { lessons: [lesson('l1-leaks', '常见新手错误 Top 10'), lesson('drill-pot-odds', '底池赔率直觉'), lesson('l1-bankroll', '资金管理入门'), lesson('l1-hand-selection', '起手牌选择')] },
  't2hu-risk': { lessons: [lesson('l1-bankroll', '资金管理入门'), lesson('l1-leaks', '常见新手错误 Top 10'), lesson('l2-short-stack', '短筹码翻前策略'), lesson('l2-bb-defense', '大盲防守')] },

  // T3 位置动态（共享 L1/L2 + 单挑 L3）
  't3hu-sb-strategy': {
    lessons: [lesson('l3hu-bn-aggression', '按钮位激进度'), lesson('l3hu-sb-continuation', 'SB 持续下注'), lesson('l1-position', '位置的力量'), lesson('l2-blind-war', '盲注战争（SB vs BB）')],
  },
  't3hu-bb-defense': { lessons: [lesson('l3hu-bb-defense', 'BB 防守'), lesson('l2-bb-defense', '大盲防守'), lesson('l1-position', '位置的力量'), lesson('l2-blind-war', '盲注战争（SB vs BB）')] },
  't3hu-position-reversal': {
    lessons: [lesson('l3hu-bn-aggression', '按钮位激进度'), lesson('l3hu-sb-continuation', 'SB 持续下注'), lesson('l3hu-bb-defense', 'BB 防守'), lesson('l1-position', '位置的力量'), lesson('l2-blind-war', '盲注战争（SB vs BB）')],
  },

  // T4 范围与挡牌（单挑 L3/L4）
  't4hu-range-width': { lessons: [lesson('l4hu-bn-opening', '按钮位开局加注'), lesson('l3hu-bn-aggression', '按钮位激进度'), lesson('l3hu-sb-continuation', 'SB 持续下注'), lesson('l2-raise-sizing', '加注大小')] },
  't4hu-polarization': { lessons: [lesson('l4hu-gto-basics', '单挑 GTO 基础'), lesson('l4hu-bn-opening', '按钮位开局加注'), lesson('l3hu-sb-continuation', 'SB 持续下注'), lesson('l3hu-bn-aggression', '按钮位激进度')] },
  't4hu-blocking': { lessons: [lesson('l4hu-counter-strategies', '反制策略'), lesson('l4hu-gto-basics', '单挑 GTO 基础'), lesson('l3hu-bb-defense', 'BB 防守'), lesson('l3hu-sb-continuation', 'SB 持续下注')] },
  't4hu-range-advantage': { lessons: [lesson('l4hu-gto-basics', '单挑 GTO 基础'), lesson('l4hu-bn-opening', '按钮位开局加注'), lesson('l3hu-bn-aggression', '按钮位激进度'), lesson('l3hu-sb-continuation', 'SB 持续下注')] },
  't4hu-preflop-structure': { lessons: [lesson('l3hu-bb-defense', 'BB 防守'), lesson('l4hu-bn-opening', '按钮位开局加注'), lesson('l2-raise-sizing', '加注大小'), lesson('l2-3bet-basics', '3-bet 基础'), lesson('l3hu-sb-continuation', 'SB 持续下注')] },

  // T5 博弈论（对齐单挑 L4 GTO）
  't5hu-gto-he': { lessons: [lesson('l4hu-gto-basics', '单挑 GTO 基础'), lesson('l4hu-bn-opening', '按钮位开局加注'), lesson('l4hu-ev-adjustments', 'EV 调整'), lesson('l4hu-counter-strategies', '反制策略')] },
  't5hu-frequency': {
    lessons: [lesson('l4hu-gto-basics', '单挑 GTO 基础'), lesson('l3hu-sb-continuation', 'SB 持续下注'), lesson('l4hu-counter-strategies', '反制策略'), lesson('l3hu-bn-aggression', '按钮位激进度')],
  },
  't5hu-node-locking': { lessons: [lesson('l4hu-counter-strategies', '反制策略'), lesson('l4hu-gto-basics', '单挑 GTO 基础'), lesson('l4hu-ev-adjustments', 'EV 调整'), lesson('l3hu-bb-defense', 'BB 防守')] },
  't5hu-preflop-equilibrium': { lessons: [lesson('l4hu-bn-opening', '按钮位开局加注'), lesson('l4hu-gto-basics', '单挑 GTO 基础'), lesson('l2-raise-sizing', '加注大小'), lesson('l3hu-sb-continuation', 'SB 持续下注')] },
  't5hu-postflop-equilibrium': { lessons: [lesson('l3hu-sb-continuation', 'SB 持续下注'), lesson('l3hu-bn-aggression', '按钮位激进度'), lesson('l4hu-gto-basics', '单挑 GTO 基础'), lesson('l3hu-bb-defense', 'BB 防守')] },

  // T6 下注工程（单挑 L3/L4）
  't6hu-sizing-optimal': { lessons: [lesson('l3hu-sb-continuation', 'SB 持续下注'), lesson('l3hu-bn-aggression', '按钮位激进度'), lesson('l4hu-ev-adjustments', 'EV 调整'), lesson('l4hu-gto-basics', '单挑 GTO 基础')] },
  't6hu-barrel': { lessons: [lesson('l3hu-sb-continuation', 'SB 持续下注'), lesson('l3hu-bn-aggression', '按钮位激进度'), lesson('l4hu-ev-adjustments', 'EV 调整'), lesson('l3hu-bb-defense', 'BB 防守')] },
  't6hu-bet-purpose': { lessons: [lesson('l3hu-sb-continuation', 'SB 持续下注'), lesson('l3hu-bn-aggression', '按钮位激进度'), lesson('l4hu-ev-adjustments', 'EV 调整'), lesson('l4hu-counter-strategies', '反制策略')] },
  't6hu-equity-realization': { lessons: [lesson('l3hu-sb-continuation', 'SB 持续下注'), lesson('l3hu-bb-defense', 'BB 防守'), lesson('l3hu-bn-aggression', '按钮位激进度'), lesson('l4hu-ev-adjustments', 'EV 调整')] },

  // T7 对手剥削（单挑 L4/L5，L8 留给 T9）
  't7hu-patterns': { lessons: [lesson('l5hu-opponent-psychology', '对手心理'), lesson('l4hu-counter-strategies', '反制策略'), lesson('l3hu-bb-defense', 'BB 防守'), lesson('l4hu-ev-adjustments', 'EV 调整')] },
  't7hu-exploit': { lessons: [lesson('l4hu-counter-strategies', '反制策略'), lesson('l5hu-opponent-psychology', '对手心理'), lesson('l3hu-bn-aggression', '按钮位激进度'), lesson('l3hu-sb-continuation', 'SB 持续下注')] },
  't7hu-stats': { lessons: [lesson('l4hu-counter-strategies', '反制策略'), lesson('l5hu-opponent-psychology', '对手心理'), lesson('l4hu-bn-opening', '按钮位开局加注'), lesson('l3hu-bb-defense', 'BB 防守')] },
  't7hu-hand-reading': { lessons: [lesson('l5hu-opponent-psychology', '对手心理'), lesson('l4hu-counter-strategies', '反制策略'), lesson('l3hu-bb-defense', 'BB 防守'), lesson('l3hu-sb-continuation', 'SB 持续下注')] },

  // T8 心理战（单挑 L5）
  't8hu-pressure': { lessons: [lesson('l5hu-focus', '单挑专注力'), lesson('l5hu-opponent-psychology', '对手心理'), lesson('l4hu-counter-strategies', '反制策略')] },
  't8hu-reads': { lessons: [lesson('l5hu-opponent-psychology', '对手心理'), lesson('l5hu-focus', '单挑专注力'), lesson('l3hu-bb-defense', 'BB 防守'), lesson('l4hu-counter-strategies', '反制策略')] },
  't8hu-tilt-types': { lessons: [lesson('l5hu-focus', '单挑专注力'), lesson('l5hu-opponent-psychology', '对手心理'), lesson('l1-leaks', '常见新手错误 Top 10')] },
  't8hu-session': { lessons: [lesson('l5hu-focus', '单挑专注力'), lesson('l5hu-opponent-psychology', '对手心理'), lesson('l1-bankroll', '资金管理入门')] },

  // T9 整合（可进入单挑 L6/L7/L8）
  't9hu-mastery': { lessons: [lesson('l7hu-stakes', '单挑策略基础'), lesson('l8hu-exploitative', '单挑剥削打法'), lesson('l4hu-gto-basics', '单挑 GTO 基础'), lesson('l5hu-focus', '单挑专注力')] },
  't9hu-pro-study': { lessons: [lesson('l8hu-exploitative', '单挑剥削打法'), lesson('l7hu-stakes', '单挑策略基础'), lesson('l5hu-focus', '单挑专注力'), lesson('l5hu-opponent-psychology', '对手心理')] },
  't9hu-mop': { lessons: [lesson('l7hu-stakes', '单挑策略基础'), lesson('l4hu-gto-basics', '单挑 GTO 基础'), lesson('l5hu-focus', '单挑专注力')] },
  't9hu-icm': { lessons: [lesson('l6hu-tourney', '单挑锦标赛'), lesson('l7hu-stakes', '单挑策略基础'), lesson('l4hu-gto-basics', '单挑 GTO 基础')] },
  't9hu-unified': { lessons: [lesson('l8hu-exploitative', '单挑剥削打法'), lesson('l7hu-stakes', '单挑策略基础'), lesson('l4hu-gto-basics', '单挑 GTO 基础'), lesson('l5hu-focus', '单挑专注力')] },
  't9hu-cash-vs-mtt': { lessons: [lesson('l6hu-tourney', '单挑锦标赛'), lesson('l7hu-stakes', '单挑策略基础'), lesson('l8hu-exploitative', '单挑剥削打法')] },
};
