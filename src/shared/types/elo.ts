// ELO 能力分级体系（P1-2）
// 五维 ELO 评分 + 六段位定义

/** ELO 评分维度：preflop/postflop/math/handReading/mental */
export type EloDimension = 'preflop' | 'postflop' | 'math' | 'handReading' | 'mental';

/** ELO 完整评分状态 */
export interface EloRating {
  overall: number;       // 综合分（五维平均）
  preflop: number;       // 翻前
  postflop: number;      // 翻后
  math: number;          // 数学（赔率/EV）
  handReading: number;   // 牌局阅读
  mental: number;        // 心态/一致性
  kFactor: number;       // K 因子（动态：新手 48 / 默认 32 / 高分 24）
  gamesPlayed: number;   // 累计答题数
  lastUpdated: number;   // 最后更新时间戳
  variant?: PokerVariant; // P2 新增：所属变体标识（可选，用于多变体 ELO 分离）
}

/** 段位定义 */
export interface Rank {
  /** 语义 key（不是展示文本），渲染端通过 `progress.rank.<key>.name` i18n 解析 */
  name: string;
  minScore: number;
  maxScore: number;
  color: string;        // CSS 颜色令牌（var(--…)，随主题翻转）
  /** 语义 key（不是展示文本），渲染端通过 `progress.rank.<key>.description` i18n 解析 */
  description: string;
  icon: string;         // 牌室化 emoji（仅 RankUpCelebration 庆祝插画消费；徽章 UI 用 RankIcon）
}

/** 六段位常量（按 minScore 升序） */
export const RANKS: Rank[] = [
  { name: 'rookie',       minScore: 0,    maxScore: 500,  color: 'var(--ivory-muted)', icon: '🌱', description: 'rookie' },
  { name: 'entry',        minScore: 500,  maxScore: 800,  color: 'var(--poker-info)', icon: '🎯', description: 'entry' },
  { name: 'intermediate', minScore: 800,  maxScore: 1200, color: 'var(--poker-success)', icon: '♠️', description: 'intermediate' },
  { name: 'mid',          minScore: 1200, maxScore: 1600, color: 'var(--brass-text)', icon: '♥️', description: 'mid' },
  { name: 'advanced',     minScore: 1600, maxScore: 2000, color: 'var(--brass-text)', icon: '♦️', description: 'advanced' },
  { name: 'expert',       minScore: 2000, maxScore: 3000, color: 'var(--danger-text)', icon: '♣️', description: 'expert' },
];

/** 默认 ELO 评分（新用户起始 500 分） */
export const DEFAULT_ELO: EloRating = {
  overall: 500,
  preflop: 500,
  postflop: 500,
  math: 500,
  handReading: 500,
  mental: 500,
  kFactor: 32,
  gamesPlayed: 0,
  lastUpdated: 0,
};

/** 段位升级事件 */
export interface RankUpEvent {
  from: Rank;
  to: Rank;
}

// ===== 游戏变体支持（P2 新增） =====

/** 游戏变体类型 */
export type PokerVariant = 'standard' | 'short-deck' | 'heads-up';

/** 默认变体 */
export const DEFAULT_VARIANT: PokerVariant = 'standard';

/** 所有变体列表 */
export const ALL_VARIANTS: PokerVariant[] = ['standard', 'short-deck', 'heads-up'];

/** 变体配置元信息 */
export interface VariantConfig {
  id: PokerVariant;
  name: string;
  shortName: string;
  description: string;
  color: string;        // CSS 颜色令牌（var(--…)，随主题翻转）
  deckSize: number;
  maxPlayers: number;
  /** 是否启用位置解锁机制 */
  supportsPositionUnlock: boolean;
}

/** 变体常量配置 */
export const VARIANT_CONFIG: Record<PokerVariant, VariantConfig> = {
  'standard': {
    id: 'standard',
    name: "Texas Hold'em",
    shortName: 'Hold\'em',
    description: '标准德州扑克，52 张牌，最多 9 人桌',
    color: 'var(--brass-text)',
    deckSize: 52,
    maxPlayers: 9,
    supportsPositionUnlock: true,
  },
  'short-deck': {
    id: 'short-deck',
    name: 'Short Deck Hold\'em',
    shortName: 'Short Deck',
    description: '短牌德州，36 张牌（移除 2-5），同花>顺子，AA>KQ',
    color: 'var(--danger-text)',
    deckSize: 36,
    maxPlayers: 6,
    supportsPositionUnlock: true,
  },
  'heads-up': {
    id: 'heads-up',
    name: 'Heads-Up Hold\'em',
    shortName: 'Heads-Up',
    description: '单挑德州，2 人对战，SB 兼按钮位（0.5BB 小盲，不另收 Ante），翻后 BB 先行动',
    color: 'var(--poker-frost)',
    deckSize: 52,
    maxPlayers: 2,
    supportsPositionUnlock: false,
  },
};
