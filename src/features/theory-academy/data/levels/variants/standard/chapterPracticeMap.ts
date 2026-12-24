import type { PracticeRecommendation } from '../../../../types';

/**
 * 标准变体全部章节的章节级实践推荐（理论→实践桥接的章节粒度层）。
 *
 * 之所以集中在此而非内联进 standardLevelN.ts：章节正文是只增不改的发布内容
 * （id 进 URL 与持久化），而桥接边会随策略学院课程树调整重排；集中一处便于整表复核，
 * 也让 `id 白名单子集` 守卫只需读一个源。由 standard/index.ts 聚合时附加到章节对象。
 *
 * 课时 id 必须落在 data/theoryIntegrity.test.ts 的 EXPECTED_PRACTICE_LESSON_IDS 白名单内
 * （子集断言），且与策略学院权威标题一致（标题仅作 academy.lessonTitle 缺失时的回退）。
 */
const lesson = (id: string, title: string) => ({ id, title });

export const CHAPTER_PRACTICE_RECOMMENDATIONS: Readonly<Record<string, PracticeRecommendation>> = {
  // T1 概率论基础
  't1-combinatorics': { lessons: [lesson('l1-basics', '德州扑克规则与牌型'), lesson('l1-hand-selection', '起手牌选择'), lesson('drill-hand-ranking', '牌力排名闪电战')] },
  't1-outs': { lessons: [lesson('l3-draws', '听牌处理'), lesson('drill-l3-odds', '听牌赔率速算 Drill'), lesson('drill-outs', 'Outs 速算')] },
  't1-variance': {
    lessons: [lesson('l5-bankroll', '资金管理'), lesson('l5-session-review', 'Session Review 方法论'), lesson('l1-bankroll', '资金管理入门')],
  },
  // T1 增补章（6-max 现金主线）
  't1-sixmax-table': {
    lessons: [lesson('l1-position', '位置的力量'), lesson('l2-raise-sizing', '加注大小'), lesson('drill-l2-position-range', '位置 vs 范围 Drill'), lesson('drill-position', '位置认知训练')],
  },

  // T2 期望值与赔率体系
  't2-ev': { lessons: [lesson('l4-ev-thinking', 'EV 思维'), lesson('drill-l4-ev', 'EV 估算 Drill'), lesson('drill-pot-odds', '底池赔率直觉'), lesson('l1-leaks', '常见新手错误 Top 10'), lesson('l4-ev-real-cases', 'EV 思维实战牌例库'), lesson('l6-bounty', 'Bounty 锦标赛策略')] },
  't2-pot-odds': { lessons: [lesson('l3-draws', '听牌处理'), lesson('drill-l3-odds', '听牌赔率速算 Drill'), lesson('drill-outs', 'Outs 速算'), lesson('drill-pot-odds', '底池赔率直觉'), lesson('l2-raise-sizing', '加注大小'), lesson('l4-mdf-real-cases', 'MDF 实战牌例库')] },
  't2-implied-odds': { lessons: [lesson('l4-ev-thinking', 'EV 思维'), lesson('drill-l7-deepstack', '深筹码决策 Drill'), lesson('l3-draws', '听牌处理'), lesson('l4-ev-real-cases', 'EV 思维实战牌例库'), lesson('l7-deepstack', '深筹码策略 (200BB+)'), lesson('local-deep-implied-odds', '深筹码的隐含赔率'), lesson('local-deep-suited-connectors', '同花连牌的深筹策略')] },

  // T3 位置理论与起手牌理论
  't3-position-value': { lessons: [lesson('l1-position', '位置的力量'), lesson('drill-position', '位置认知训练'), lesson('l7-straddle', 'Straddle 游戏调整'), lesson('local-straddle', 'Straddle 局策略')] },
  't3-starting-hands': {
    lessons: [lesson('l1-hand-selection', '起手牌选择'), lesson('l2-raise-sizing', '加注大小'), lesson('local-deep-suited-connectors', '同花连牌的深筹策略'), lesson('local-limp-isolate', '隔离加注（Isolate）策略')],
  },
  't3-fundamental-theorem': {
    lessons: [lesson('l3-cbet', '持续下注（C-Bet）'), lesson('l3-bet-sizing', '下注尺度理论')],
  },
  // T3 增补章（盲注战）
  't3-blind-battle': {
    lessons: [lesson('l2-bb-defense', '大盲防守'), lesson('l1-position', '位置的力量'), lesson('l2-blind-war', '盲注战争（SB vs BB）'), lesson('l6-finaltable', 'Final Table 与偷盲策略')],
  },

  // T4 范围理论
  't4-range-thinking': { lessons: [lesson('l4-range-thinking', '范围思维'), lesson('drill-l4-range-id', '范围识别 Drill'), lesson('l2-4bet-strategy', '4-Bet 策略'), lesson('l4-range-construction', '范围建构：极化 vs 合并')] },
  't4-combinatorics': { lessons: [lesson('l4-blockers', 'Blocker 效应'), lesson('drill-l2-3bet', '3-bet 决策训练'), lesson('l2-3bet-basics', '3-bet 基础')] },
  't4-range-advantage': {
    lessons: [lesson('l4-range-construction', '范围建构：极化 vs 合并'), lesson('l4-overbet', 'Overbet 策略'), lesson('l3-check-range', '过牌范围构建'), lesson('l3-texture', '牌面质地分析')],
  },
  't4-preflop-structure': {
    lessons: [lesson('l2-raise-sizing', '加注大小'), lesson('l4-mdf', '最小防御频率 (MDF)'), lesson('drill-l2-3bet', '3-bet 决策训练'), lesson('drill-l6-pushfold', 'Push/Fold 决策 Drill'), lesson('l2-3bet-basics', '3-bet 基础'), lesson('l2-4bet-strategy', '4-Bet 策略'), lesson('l2-short-stack', '短筹码翻前策略'), lesson('l2-squeeze', 'Squeeze Play'), lesson('l6-pushfold', 'Push/Fold 短筹码策略'), lesson('local-ante', 'Ante 结构的翻前调整'), lesson('local-limp-intro', 'Limp 局的特点与挑战')],
  },
  't4-structure-economics': {
    lessons: [lesson('l7-rake', 'Rake 对策略的影响'), lesson('local-ante', 'Ante 结构的翻前调整'), lesson('l5-online-vs-live', '线上与线下扑克差异'), lesson('l7-straddle', 'Straddle 游戏调整'), lesson('local-straddle', 'Straddle 局策略')],
  },
  // T4 增补章（6-max 翻前范围基准）
  't4-sixmax-ranges': {
    lessons: [
      lesson('l2-raise-sizing', '加注大小'),
      lesson('l2-3bet-basics', '3-bet 基础'),
      lesson('l2-bb-defense', '大盲防守'),
      lesson('drill-l2-position-range', '位置 vs 范围 Drill'),
      lesson('l2-blind-war', '盲注战争（SB vs BB）'),
      lesson('l2-squeeze', 'Squeeze Play'),
    ],
  },

  // T5 博弈论基础
  't5-game-theory': { lessons: [lesson('l4-gto-basics', 'GTO 基础入门'), lesson('l4-game-tree', '博弈树思维')] },
  't5-gto-concept': {
    lessons: [lesson('l4-gto-basics', 'GTO 基础入门'), lesson('l8-exploitative-adjustments', 'Exploitative Adjustments'), lesson('drill-l3-cbet', 'C-Bet 决策训练'), lesson('drill-l4-gto', 'GTO 决策 Drill'), lesson('l3-cbet', '持续下注（C-Bet）'), lesson('l3-float-probe', 'Float 与 Probe Bet'), lesson('l4-frequency-balance', '频率平衡'), lesson('local-gto-vs-exploit', 'GTO 与剥削：抉择框架')],
  },
  't5-mdf-alpha': { lessons: [lesson('l4-mdf', '最小防御频率 (MDF)'), lesson('drill-l4b-frequency', '频率平衡决策训练'), lesson('l3-bet-sizing', '下注尺度理论'), lesson('l3-checkraise', 'Check-Raise'), lesson('l4-bluffcatching', 'Bluff Catching 与 Hero Call'), lesson('l4-mdf-real-cases', 'MDF 实战牌例库')] },
  't5-mixed-strategy': { lessons: [lesson('l4-frequency-balance', '频率平衡'), lesson('drill-l4-gto', 'GTO 决策 Drill'), lesson('drill-l4b-frequency', '频率平衡决策训练'), lesson('l3-check-range', '过牌范围构建'), lesson('l4-game-tree', '博弈树思维')] },
  't5-multiway-frequency': {
    lessons: [lesson('l7-multiway', '多人底池策略'), lesson('l4-mdf', '最小防御频率 (MDF)'), lesson('drill-l7-multiway', '多人底池 Drill'), lesson('local-limp-multiway', '多人 Limp 底池的翻后应对')],
  },

  // T6 下注理论
  't6-bet-purpose': {
    lessons: [lesson('l3-cbet', '持续下注（C-Bet）'), lesson('l3-bet-sizing', '下注尺度理论'), lesson('drill-l3-cbet', 'C-Bet 决策训练'), lesson('l3-bluffing', '诈唬的艺术'), lesson('l3-checkraise', 'Check-Raise')],
  },
  't6-sizing-theory': {
    lessons: [lesson('l3-bet-sizing', '下注尺度理论'), lesson('l4-overbet', 'Overbet 策略')],
  },
  't6-geometric': { lessons: [lesson('l4-overbet', 'Overbet 策略'), lesson('drill-l7-deepstack', '深筹码决策 Drill'), lesson('l2-short-stack', '短筹码翻前策略'), lesson('l3-multistreet', '多街计划'), lesson('l7-deepstack', '深筹码策略 (200BB+)'), lesson('local-deep-implied-odds', '深筹码的隐含赔率')] },
  't6-equity-realization': {
    lessons: [lesson('l3-cbet', '持续下注（C-Bet）'), lesson('l3-draws', '听牌处理'), lesson('l3-3bet-postflop', '3-bet 底池的翻后策略'), lesson('l3-texture', '牌面质地分析')],
  },
  // T6 增补章（6-max 现金主线：三种底池类型）
  't6-srp-postflop': {
    lessons: [
      lesson('l3-cbet', '持续下注（C-Bet）'),
      lesson('l3-bet-sizing', '下注尺度理论'),
      lesson('l3-multistreet', '多街计划'),
      lesson('l3-float-probe', 'Float 与 Probe Bet'),
    ],
  },
  't6-3bet-pot': {
    lessons: [
      lesson('l2-3bet-basics', '3-bet 基础'),
      lesson('l2-4bet-strategy', '4-Bet 策略'),
      lesson('l3-cbet', '持续下注（C-Bet）'),
      lesson('l3-3bet-postflop', '3-bet 底池的翻后策略'),
    ],
  },
  't6-turn-river': {
    lessons: [
      lesson('l3-multistreet', '多街计划'),
      lesson('l3-bluffing', '诈唬的艺术'),
      lesson('l4-overbet', 'Overbet 策略'),
    ],
  },

  // T7 对手分析理论
  't7-stats': { lessons: [lesson('l4-opponent-reading', '对手阅读与剥削策略'), lesson('drill-l8-pool', 'Pool Tendencies 识别 Drill'), lesson('l5-data-driven', '数据驱动的漏洞修补'), lesson('l5-online-vs-live', '线上与线下扑克差异'), lesson('l5-session-review', 'Session Review 方法论'), lesson('l5-tools', '扑克分析工具入门'), lesson('l8-pool-tendencies', 'Pool Tendencies 分析'), lesson('l8-population-analysis', 'Population Analysis'), lesson('opp-drill', '对手画像识别 Drill')] },
  't7-player-types': {
    lessons: [lesson('l4-opponent-reading', '对手阅读与剥削策略'), lesson('l8-pool-tendencies', 'Pool Tendencies 分析'), lesson('drill-l8-pool', 'Pool Tendencies 识别 Drill'), lesson('local-exploit-calling-station', '剥削跟注站（Calling Station）'), lesson('local-exploit-lag', '应对 LAG（松凶玩家）'), lesson('local-exploit-maniac', '应对 Maniac（疯狂玩家）'), lesson('local-exploit-nit', '剥削 Nit（超紧玩家）'), lesson('opp-drill', '对手画像识别 Drill')],
  },
  't7-hand-reading': { lessons: [lesson('l4-range-thinking', '范围思维'), lesson('drill-l4-range-id', '范围识别 Drill'), lesson('l4-blockers', 'Blocker 效应'), lesson('l4-bluffcatching', 'Bluff Catching 与 Hero Call'), lesson('l4-opponent-reading', '对手阅读与剥削策略')] },
  't7-exploit': {
    lessons: [lesson('l8-exploitative-adjustments', 'Exploitative Adjustments'), lesson('l8-pool-tendencies', 'Pool Tendencies 分析'), lesson('drill-l8-exploit', '剥削调整 Drill'), lesson('l5-data-driven', '数据驱动的漏洞修补'), lesson('l8-population-analysis', 'Population Analysis'), lesson('local-exploit-calling-station', '剥削跟注站（Calling Station）'), lesson('local-exploit-lag', '应对 LAG（松凶玩家）'), lesson('local-exploit-maniac', '应对 Maniac（疯狂玩家）'), lesson('local-exploit-nit', '剥削 Nit（超紧玩家）'), lesson('local-limp-intro', 'Limp 局的特点与挑战'), lesson('local-limp-isolate', '隔离加注（Isolate）策略'), lesson('local-when-to-deviate', '何时偏离 GTO')],
  },

  // T8 扑克心理学
  't8-tilt': { lessons: [lesson('l5-tilt', '情绪管理（Tilt Control）'), lesson('drill-l5-session', 'Session 管理 Drill'), lesson('drill-l5-tilt', '情绪识别 Drill'), lesson('local-mental-tilt-recognition', 'Tilt 识别与应对')] },
  't8-session': {
    lessons: [lesson('l5-session-review', 'Session Review 方法论'), lesson('l5-tilt', '情绪管理（Tilt Control）'), lesson('drill-l5-session', 'Session 管理 Drill'), lesson('l5-game-selection', '游戏选择与长期思维'), lesson('l7-table-selection', 'Table Selection'), lesson('local-mental-session-management', 'Session 管理与长期盈利'), lesson('local-mental-stop-loss', '止损纪律')],
  },
  't8-bankroll-psych': { lessons: [lesson('l5-bankroll', '资金管理'), lesson('l1-bankroll', '资金管理入门'), lesson('local-mental-session-management', 'Session 管理与长期盈利'), lesson('local-mental-stop-loss', '止损纪律')] },
  't8-mindset': { lessons: [lesson('l5-session-review', 'Session Review 方法论'), lesson('drill-l5-tilt', '情绪识别 Drill'), lesson('l1-leaks', '常见新手错误 Top 10'), lesson('l5-game-selection', '游戏选择与长期思维'), lesson('l5-tilt', '情绪管理（Tilt Control）'), lesson('l7-table-selection', 'Table Selection'), lesson('local-mental-tilt-recognition', 'Tilt 识别与应对')] },

  // T9 经典理论综合
  't9-mop': {
    lessons: [lesson('l4-ev-thinking', 'EV 思维'), lesson('l4-frequency-balance', '频率平衡'), lesson('l5-tools', '扑克分析工具入门')],
  },
  't9-icm': { lessons: [lesson('l6-icm', 'ICM 基础'), lesson('drill-l6-icm', 'ICM 计算 Drill'), lesson('drill-l6-pushfold', 'Push/Fold 决策 Drill'), lesson('l6-bounty', 'Bounty 锦标赛策略'), lesson('l6-bubble', '泡沫期打法'), lesson('l6-finaltable', 'Final Table 与偷盲策略'), lesson('l6-pushfold', 'Push/Fold 短筹码策略')] },
  't9-multiway': { lessons: [lesson('l7-multiway', '多人底池策略'), lesson('drill-l7-multiway', '多人底池 Drill'), lesson('local-limp-multiway', '多人 Limp 底池的翻后应对')] },
  't9-alpha': {
    lessons: [lesson('l4-mdf', '最小防御频率 (MDF)'), lesson('l8-exploitative-adjustments', 'Exploitative Adjustments'), lesson('drill-l4-ev', 'EV 估算 Drill'), lesson('l3-bluffing', '诈唬的艺术'), lesson('l7-rake', 'Rake 对策略的影响')],
  },
  't9-unified': {
    lessons: [lesson('l8-pool-tendencies', 'Pool Tendencies 分析'), lesson('l4-gto-basics', 'GTO 基础入门'), lesson('drill-l8-exploit', '剥削调整 Drill'), lesson('l8-exploitative-adjustments', 'Exploitative Adjustments'), lesson('local-gto-vs-exploit', 'GTO 与剥削：抉择框架'), lesson('local-when-to-deviate', '何时偏离 GTO')],
  },
  't9-cash-vs-mtt': {
    lessons: [lesson('l6-icm', 'ICM 基础'), lesson('l6-bounty', 'Bounty 锦标赛策略'), lesson('drill-l6-icm', 'ICM 计算 Drill'), lesson('l6-bubble', '泡沫期打法')],
  },
  // T9 增补章（6-max 现金局综合实战）
  't9-sixmax-capstone': {
    lessons: [
      lesson('l3-multistreet', '多街计划'),
      lesson('l8-exploitative-adjustments', 'Exploitative Adjustments'),
      lesson('l4-range-thinking', '范围思维'),
    ],
  },
};
