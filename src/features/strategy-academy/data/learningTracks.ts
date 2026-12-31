import type { LearningTrack } from '../types';
import { LOCAL_TRACK } from './localTrack';

// 前置判定已迁至摘要层（utils/trackMeta），此处保留 re-export 兼容既有消费方。
export { getPrerequisiteHint, isTrackPrerequisiteMet } from '../utils/trackMeta';

// 轨道按实战 Level 门禁顺序自洽：进入下一 Level 需要上一 Level 全部核心课（含 Drill）完成。
// 以下核心课清单与各 Level 的 lessonIds（原文顺序）保持一致，供主题轨道复用，避免遗漏前置。
const L1_CORE_LESSON_IDS = [
  'l1-basics', 'l1-position', 'l1-hand-selection', 'l1-bankroll', 'l1-leaks',
  'drill-hand-ranking', 'drill-position', 'drill-outs', 'drill-pot-odds',
];

const L2_CORE_LESSON_IDS = [
  'l2-raise-sizing', 'l2-3bet-basics', 'l2-4bet-strategy', 'l2-squeeze', 'l2-bb-defense',
  'l2-blind-war', 'l2-short-stack', 'drill-l2-3bet', 'drill-l2-position-range',
];

const L3_CORE_LESSON_IDS = [
  'l3-cbet', 'l3-draws', 'l3-multistreet', 'l3-checkraise', 'l3-float-probe',
  'l3-bet-sizing', 'l3-bluffing', 'l3-texture', 'l3-check-range', 'l3-3bet-postflop',
  'drill-l3-cbet', 'drill-l3-odds',
];

const L4_CORE_LESSON_IDS = [
  'l4-range-thinking', 'l4-ev-thinking', 'l4-ev-real-cases', 'l4-opponent-reading', 'l4-blockers',
  'drill-l4-range-id', 'drill-l4-ev', 'l4-gto-basics', 'l4-game-tree', 'l4-frequency-balance',
  'l4-mdf', 'l4-mdf-real-cases', 'l4-overbet', 'l4-range-construction', 'l4-bluffcatching',
  'drill-l4-gto', 'drill-l4b-frequency',
];

const L5_CORE_LESSON_IDS = [
  'l5-bankroll', 'l5-tilt', 'l5-game-selection', 'l5-session-review', 'l5-data-driven',
  'drill-l5-tilt', 'l5-tools', 'l5-online-vs-live', 'drill-l5-session',
];

export const LEARNING_TRACKS: LearningTrack[] = [
  {
    id: 'track-beginner',
    name: '零基础快速入门',
    description: '从未接触过德州扑克？从这里开始，用最短时间掌握核心规则与基本打法',
    icon: 'sprout',
    targetAudience: '完全零基础的新玩家',
    estimatedDuration: '2-3 小时',
    lessonIds: [
      // P0-3.8: 在合适位置插入 4 个 Drill（保留已有 lessonIds 不动）
      'drill-hand-ranking',      // 新增：牌力排名闪电战（先做摸底训练）
      'l1-basics',               // 规则基础
      'drill-position',          // 新增：位置认知训练
      'l1-position',             // 位置详解
      'drill-outs',              // 新增：Outs 速算
      'drill-pot-odds',          // 新增：底池赔率直觉
      'l1-hand-selection',       // 起手牌选择
      'l1-bankroll',             // 资金管理
      'l1-leaks',                // 常见错误
      'l2-raise-sizing',         // 进阶：加注尺度
    ],
    color: 'var(--poker-success)',
    relatedTrackIds: ['track-cash-game', 'track-gto', 'track-theory-bridge'],
  },
  {
    id: 'track-cash-game',
    name: '现金桌稳定盈利',
    description: '系统学习现金桌从翻前到翻后的完整策略，掌握在微额和低额级别持续盈利的技能',
    icon: 'coins',
    targetAudience: '想在线上/线下现金桌盈利的玩家',
    estimatedDuration: '15-20 小时',
    // L2→L3→L4→L5 全部核心课（满足各 Level 解锁），再进入 L7 现金桌专项（L7 需 L3+L5 完成）。
    lessonIds: [
      ...L2_CORE_LESSON_IDS,
      ...L3_CORE_LESSON_IDS,
      ...L4_CORE_LESSON_IDS,
      ...L5_CORE_LESSON_IDS,
      'l7-deepstack',
      'l7-multiway',
      'l7-straddle',
      'l7-rake',
      'l7-table-selection',
    ],
    color: 'var(--brass-text)',
    relatedTrackIds: ['track-gto', 'track-local-cn'],
  },
  {
    id: 'track-tournament',
    name: '锦标赛速成',
    description: '掌握 MTT/SNG 的核心策略，学习 ICM、Push/Fold 和泡沫期打法',
    icon: 'trophy',
    targetAudience: '想参加线上/线下锦标赛的玩家',
    estimatedDuration: '10-12 小时',
    // L2→L3→L4→L5 全部核心课（L6 需 L5 完成），再进入 L6 锦标赛核心课。
    lessonIds: [
      ...L2_CORE_LESSON_IDS,
      ...L3_CORE_LESSON_IDS,
      ...L4_CORE_LESSON_IDS,
      ...L5_CORE_LESSON_IDS,
      'l6-icm',
      'l6-pushfold',
      'l6-bubble',
      'l6-finaltable',
      'l6-bounty',
    ],
    color: 'var(--poker-indigo-bright)',
    relatedTrackIds: ['track-cash-game'],
  },
  {
    id: 'track-gto',
    name: 'GTO 思维训练',
    description: '深入理解博弈论最优策略，学习频率控制、节点锁定和范围构建',
    icon: 'brain',
    targetAudience: '有基础但想提升理论深度的进阶玩家',
    estimatedDuration: '12-15 小时',
    // 先 L3 核心全链（保持既有入口 l3-bet-sizing 在前，补全缺失核心课），再 L4 全链（L4 GTO 全链 + 解锁 L5/L8 的前置）。
    lessonIds: [
      'l3-bet-sizing', 'l3-bluffing', 'l3-texture', 'l3-check-range',
      'l3-cbet', 'l3-draws', 'l3-multistreet', 'l3-checkraise', 'l3-float-probe', 'l3-3bet-postflop',
      'drill-l3-cbet', 'drill-l3-odds',
      ...L4_CORE_LESSON_IDS,
      'l5-tilt',
      'l5-tools',
      'l8-pool-tendencies',
      'l8-population-analysis',
      'l8-exploitative-adjustments',
    ],
    color: 'var(--poker-frost)',
    relatedTrackIds: ['track-cash-game', 'track-tournament', 'track-theory-bridge'],
  },
  {
    id: 'track-leak-fix',
    name: '实战弱点修补',
    description: '从基础漏洞排查到对手剥削，按 Level 门禁系统补齐核心课，集中修补最影响盈利的打法弱点',
    icon: 'wrench',
    targetAudience: '有基础但打法存在系统性漏洞的玩家',
    estimatedDuration: '20-25 小时',
    // 完整前置链（L1→L5 全部核心课，满足 L8 需 L4 完成的解锁），最终落到 L8 高级剥削策略。
    lessonIds: [
      ...L1_CORE_LESSON_IDS,
      ...L2_CORE_LESSON_IDS,
      ...L3_CORE_LESSON_IDS,
      ...L4_CORE_LESSON_IDS,
      ...L5_CORE_LESSON_IDS,
      'l8-pool-tendencies',
      'l8-population-analysis',
      'l8-exploitative-adjustments',
      'drill-l8-exploit',
      'drill-l8-pool',
    ],
    color: 'var(--danger-text)',
    relatedTrackIds: ['track-beginner', 'track-cash-game'],
  },
  // 理论学院（2026-07）：通用「理论→实践」入口轨道。
  // P1F-05 定性（专批 A，2026-07-31）：theory-academy 各 Level 的 practiceRecommendations
  // 定向推荐均指向 track-beginner / track-gto / track-cash-game，不引用本轨道；
  // 本轨道不是各 Level 的定向推荐目标，而是经 /academy/tracks 泛浏览发现的通用衔接路径
  // （按理论支柱顺序串联对应实战课程，lessonIds 行内注释标注 T1-T9 对应关系）。
  {
    id: 'track-theory-bridge',
    name: '理论到实践',
    description: '完成理论学院对应 Level 后，按理论支柱顺序将知识转化为实战决策能力',
    icon: 'book',
    targetAudience: '在理论学院完成了系统学习、需要落地实践的玩家',
    estimatedDuration: '10-15 小时',
    lessonIds: [
      'l1-basics',            // T1 概率论 → 规则与牌型
      'l1-position',          // T3 位置理论 → 位置的力量
      'l2-raise-sizing',      // T3 起手牌理论 → 加注尺度
      'l3-draws',             // T2 赔率体系 → 听牌处理
      'l4-ev-thinking',       // T2 期望值 → EV 思维
      'l4-range-thinking',    // T4 范围理论 → 范围思维
      'l4-gto-basics',        // T5 博弈论 → GTO 基础
      'l4-mdf',               // T5 MDF → 最小防御频率
      'l3-bet-sizing',        // T6 下注理论 → 下注尺度
      'l4-opponent-reading',  // T7 对手分析 → 对手阅读
      'l5-tilt',              // T8 心理学 → 情绪管理
      'l6-icm',               // T9 经典综合 → ICM 基础
    ],
    color: 'var(--poker-info)',
    relatedTrackIds: ['track-gto', 'track-beginner'],
  },
  // P2-1.9: 本土低级别盈利路径
  LOCAL_TRACK,
];
