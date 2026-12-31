import type { PracticeRecommendation } from '../../../../types';

/**
 * 短牌变体全部章节的章节级实践推荐（理论→实践桥接的章节粒度层）。
 *
 * 与标准变体的两条差异同 `heads-up/chapterPracticeMap.ts`：目标以短牌专属课
 * （`l<n>sd-*`）为主、入门章节复用变体无关的共享地基课；且变体课时 id 没有
 * 白名单可进，引用完整性由 `strategy-academy/data/theoryVariantBridgeIntegrity.test.ts`
 * 反向断言（存在性 + 回退标题与权威一致）。
 *
 * 收录口径：学完本章（理论 Tn）时可进入或已学的实战课——实战 Level ≤ 理论级号
 * （T5 对齐 L4 GTO、T6 下注对齐 L3/L4 翻后、T8 心理对齐 L5 资金/情绪），每章 2–6 条，
 * 不再跨级推荐 L8 剥削课（留给 T9 综合）。
 */
const lesson = (id: string, title: string) => ({ id, title });

export const CHAPTER_PRACTICE_RECOMMENDATIONS: Readonly<Record<string, PracticeRecommendation>> = {
  // T1 组合计数与波动（共享 L1 地基）
  't1sd-combinatorics': {
    lessons: [lesson('l1-basics', '德州扑克规则与牌型'), lesson('l1-hand-selection', '起手牌选择'), lesson('drill-hand-ranking', '牌力排名闪电战')],
  },
  't1sd-outs': { lessons: [lesson('drill-outs', 'Outs 速算'), lesson('drill-pot-odds', '底池赔率直觉'), lesson('l1-basics', '德州扑克规则与牌型')] },
  't1sd-variance': { lessons: [lesson('l1-bankroll', '资金管理入门'), lesson('l1-leaks', '常见新手错误 Top 10'), lesson('l1-hand-selection', '起手牌选择')] },

  // T2 赔率体系（共享 L2 地基）
  't2sd-potodds': { lessons: [lesson('l2-raise-sizing', '加注大小'), lesson('drill-pot-odds', '底池赔率直觉'), lesson('drill-outs', 'Outs 速算'), lesson('l1-hand-selection', '起手牌选择')] },
  't2sd-implied': { lessons: [lesson('l1-hand-selection', '起手牌选择'), lesson('l2-raise-sizing', '加注大小'), lesson('drill-pot-odds', '底池赔率直觉'), lesson('l1-basics', '德州扑克规则与牌型')] },
  't2sd-reverse': { lessons: [lesson('l1-hand-selection', '起手牌选择'), lesson('l2-bb-defense', '大盲防守'), lesson('l2-short-stack', '短筹码翻前策略'), lesson('drill-l2-position-range', '位置 vs 范围 Drill')] },

  // T3 牌力重排与位置（共享 L1/L2 + 短牌 L3）
  't3sd-rankings': {
    lessons: [lesson('l3sd-intro', '短牌德州入门'), lesson('l1-hand-selection', '起手牌选择'), lesson('drill-hand-ranking', '牌力排名闪电战'), lesson('l1-basics', '德州扑克规则与牌型')],
  },
  't3sd-suitedness': { lessons: [lesson('l3sd-intro', '短牌德州入门'), lesson('l1-hand-selection', '起手牌选择'), lesson('l1-basics', '德州扑克规则与牌型')] },
  't3sd-position': { lessons: [lesson('l3sd-intro', '短牌德州入门'), lesson('l1-position', '位置的力量'), lesson('l3sd-cbet', '短牌持续下注'), lesson('l2-raise-sizing', '加注大小')] },

  // T4 范围与权益（短牌 L3/L4）
  't4sd-range-construction': { lessons: [lesson('l3sd-intro', '短牌德州入门'), lesson('l4sd-preflop-ranges', '短牌翻前范围'), lesson('l2-raise-sizing', '加注大小'), lesson('l2-3bet-basics', '3-bet 基础')] },
  't4sd-equity': { lessons: [lesson('l4sd-nuts-equity', '坚果与权益计算'), lesson('l3sd-intro', '短牌德州入门'), lesson('l3sd-cbet', '短牌持续下注')] },
  't4sd-blockers': { lessons: [lesson('l4sd-blocker-bluff', '阻断牌诈唬'), lesson('l3sd-intro', '短牌德州入门'), lesson('l4sd-nuts-equity', '坚果与权益计算')] },

  // T5 博弈平衡（对齐短牌 L4 GTO）
  't5sd-gto-short': { lessons: [lesson('l4sd-gto-fundamentals', '短牌 GTO 基础'), lesson('l3sd-intro', '短牌德州入门'), lesson('l4sd-blocker-bluff', '阻断牌诈唬')] },
  't5sd-bluff': {
    lessons: [lesson('l4sd-blocker-bluff', '阻断牌诈唬'), lesson('l4sd-gto-fundamentals', '短牌 GTO 基础'), lesson('l3sd-cbet', '短牌持续下注')],
  },
  't5sd-mixed-strategy': {
    lessons: [lesson('l4sd-solver-readout', 'Solver 结果解读'), lesson('l4sd-gto-fundamentals', '短牌 GTO 基础'), lesson('l3sd-intro', '短牌德州入门')],
  },

  // T6 下注策略（对齐短牌 L3/L4 翻后）
  't6sd-sizing': { lessons: [lesson('l3sd-cbet', '短牌持续下注'), lesson('l3sd-donk', '短牌 Donk 下注'), lesson('l3sd-check-raise', '短牌过牌加注'), lesson('l4sd-solver-readout', 'Solver 结果解读')] },
  't6sd-barrel': {
    lessons: [
      lesson('l3sd-cbet', '短牌持续下注'),
      lesson('l3sd-donk', '短牌 Donk 下注'),
      lesson('l3sd-check-raise', '短牌过牌加注'),
      lesson('l3sd-intro', '短牌德州入门'),
      lesson('l4sd-solver-readout', 'Solver 结果解读'),
    ],
  },
  't6sd-equity-realization': {
    lessons: [lesson('l4sd-nuts-equity', '坚果与权益计算'), lesson('l3sd-cbet', '短牌持续下注'), lesson('l3sd-intro', '短牌德州入门'), lesson('l4sd-solver-readout', 'Solver 结果解读')],
  },

  // T7 对手阅读（短牌 L8 剥削课尚未可达：先复用 L4 范围/阻断/求解解读，L8 留给 T9）
  't7sd-mistakes': { lessons: [lesson('l4sd-solver-readout', 'Solver 结果解读'), lesson('l4sd-gto-fundamentals', '短牌 GTO 基础'), lesson('l3sd-intro', '短牌德州入门')] },
  't7sd-adjustment': {
    lessons: [lesson('l4sd-gto-fundamentals', '短牌 GTO 基础'), lesson('l4sd-blocker-bluff', '阻断牌诈唬'), lesson('l4sd-solver-readout', 'Solver 结果解读'), lesson('l3sd-intro', '短牌德州入门')],
  },
  't7sd-hud': {
    lessons: [lesson('l4sd-solver-readout', 'Solver 结果解读'), lesson('l4sd-preflop-ranges', '短牌翻前范围'), lesson('l3sd-intro', '短牌德州入门')],
  },

  // T8 心理管理（短牌 L5 资金/情绪）
  't8sd-variance': { lessons: [lesson('l5sd-bankroll', '短牌资金管理'), lesson('l1-bankroll', '资金管理入门')] },
  't8sd-tilt': { lessons: [lesson('l5sd-tilt-control', '短牌情绪控制'), lesson('l5sd-bankroll', '短牌资金管理')] },
  't8sd-bankroll': {
    lessons: [lesson('l5sd-bankroll', '短牌资金管理'), lesson('l5sd-tilt-control', '短牌情绪控制'), lesson('l1-bankroll', '资金管理入门')],
  },

  // T9 理论整合（可进入短牌 L6/L7/L8）
  't9sd-integration': {
    lessons: [lesson('l4sd-solver-readout', 'Solver 结果解读'), lesson('l7sd-deep-stack', '短牌深筹码'), lesson('l7sd-shallow-stack', '短牌浅筹码'), lesson('l8sd-exploit-i', '短牌剥削（一）')],
  },
  't9sd-case-study': {
    lessons: [lesson('l8sd-exploit-ii', '短牌剥削（二）'), lesson('l6sd-tourney-i', '短牌锦标赛（一）'), lesson('l8sd-exploit-i', '短牌剥削（一）'), lesson('l7sd-deep-stack', '短牌深筹码')],
  },
  't9sd-tournament-structure': {
    lessons: [lesson('l6sd-tourney-i', '短牌锦标赛（一）'), lesson('l6sd-tourney-ii', '短牌锦标赛（二）')],
  },
};
