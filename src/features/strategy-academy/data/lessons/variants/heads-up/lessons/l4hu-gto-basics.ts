import type { Lesson, LessonSection } from '../../../../../types';

// ===== l4hu-gto-basics 分段常量（引用相等契约：content 与手写 units.sections 共享同一批对象） =====
const L4HU_GTO_U1_SECTIONS: LessonSection[] = [
  { type: 'heading', content: '练习一：把均衡概念落到单挑牌桌上' },
  {
    type: 'text',
    content:
      '先回看理论章 T5《GTO 核心思想》的结论：单挑（忽略抽水）是二人零和博弈，均衡保证你的长期期望不低于博弈值，但均衡不等于赚最多。本课把它变成桌面练习：找一局 100BB 单挑，记录 SB 开池率与 BB 防守率各 30 手——例如你观察到对手 SB 开池 55%（低于均衡约 80%）、BB 防守 40%（低于 60% 以上）。写下两个可执行结论：① 作为 BB 面对他的开池可以多弃一些边缘牌，因为他的范围偏强；② 作为 SB 偷盲时可以小幅提高开池频率，因为他的 BB 防守不足。',
  },
  {
    type: 'key-point',
    content: '练习产出：一条均衡基线 + 一条对手偏差 + 一条偏离方向。基线回理论 T5《GTO 核心思想》，偏离的幅度用本课练习三的牌例与频率公式校验。',
  },
];

const L4HU_GTO_U2_SECTIONS: LessonSection[] = [
  { type: 'heading', content: '练习二：用单挑牌面复算频率' },
  {
    type: 'formula',
    content:
      '复算模板（公式与推导见理论章 T5《频率平衡》的 MDF / Alpha 公式块，这里只做练习代入）：\n\n① 记下牌面：翻牌底池 2BB，BB 先行动过牌，SB 下注 1BB（半池，b = 0.5）\n② 算 BB 的 MDF = 1/(1+b) = 1/1.5 ≈ 67%\n③ 反推 SB 的纯诈唬盈亏平衡弃牌率 Alpha = 1 − MDF ≈ 33%\n④ 河牌复算：底池 10BB，SB 下注 10BB（满池）→ BB 需防 50%，SB 的诈唬占比 f = b/(1+2b) = 1/3，价值:诈唬 = 2:1\n\n练习：把你最近 10 手 BB 面对 SB C-Bet 的记录按「弃牌/跟注/加注」各记一笔，算实际继续频率，对照上面两行 MDF。',
  },
  {
    type: 'text',
    content:
      '练习步骤：① 打开理论章 T5《GTO 核心思想》的「最小必要偏离」实例二，记下 25% 弃牌率这个观察值；② 对照当前的 67% / 50% MDF，判断对手是否过度弃牌；③ 写出你下一节要用的动作——例如河牌用哪些组合超池诈唬、哪些组合改为过牌；④ 在下一局只执行这一个调整，记录 30 手结果再决定是否保留。',
  },
  {
    type: 'example',
    content:
      '牌例：翻牌底池 4BB，你在 BB 持 Q♣T♣，牌面 Q♥7♠3♦，SB 下注 2BB（半池）。MDF = 67%，你需要用约 67% 的当前范围继续：顶对与好踢脚跟注，带后门同花的 Qx 混合加注，纯空气弃牌（约 33%）。若你实际只继续 45%，对手任意两张诈唬的 EV = 0.55×4 − 0.45×2 = +1.3BB。练习：把这手牌归入「跟注 / 加注 / 弃牌」三档之一，并注明加注同样算作继续。',
  },
  {
    type: 'example',
    content:
      '牌例二（位置对称练习）：单挑每手互换 SB/BB，同一个「BB 面对 SB min-raise」节点每两手持到一次。练习：把记录里 SB 开池率与 BB 面对 3-bet 弃牌率并排写（例如 SB 开池 75%、面对 3-bet 弃牌 55%），分别写下你在 SB 与 BB 的偏离方向；位置不是固定身份，而是每一手轮换的角色。',
  },
];

const L4HU_GTO_U3_SECTIONS: LessonSection[] = [
  {
    type: 'highlight',
    content: '练习三：把频率数字翻译成桌上动作。不要每手都重新算；为反复出现的固定节点（BB 面对 SB 2BB 开池、SB 在 K 高面持续下注）各写一张「尺度—MDF—继续范围」小卡，偏离只在节点层面发生，不在单次结果上发生。',
  },
  {
    type: 'theory-reference',
    content:
      '理论学院 T5《GTO 核心思想》：本课练习一的「均衡基线 / 对手偏差 / 偏离方向」三步，理论依据——博弈值、不可剥削与「GTO 是防弹背心不是武器」——都在该章；先读该章再用本课的牌例练手。',
    data: { theoryLevelId: 't5hu', theoryChapterId: 't5hu-gto-he' },
  },
  {
    type: 'theory-reference',
    content:
      '理论学院 T5《频率平衡》：本课练习二用到的 MDF、Alpha 与河牌诈唬占比公式及推导都在该章；本课只负责把数字代进单挑牌面并做复盘。',
    data: { theoryLevelId: 't5hu', theoryChapterId: 't5hu-frequency' },
  },
  {
    type: 'pro-tip',
    content: '单挑 GTO 练习清单：① 每天挑 5 手 SB 开池，记录 BB 的防守 / 弃牌频率；② 挑 5 手 BB 面对 SB 2BB 开池，记录自己继续范围里跟注与 3-bet 的拆分；③ 用理论章 T5《频率平衡》的公式核对，不凭记忆；④ 每周回看 t5hu-gto-he 的偏离纪律，把过度的偏离收回来。',
  },
  {
    type: 'takeaway',
    content: '本课练习收束：先回理论 t5hu-gto-he 建立基线动作，再用 t5hu-frequency 的频率公式复算，最后用三张牌例（MDF 缺口、位置对称、诈唬比例）验证。会复算数字，更要会在牌桌上把继续范围拆成跟注与加注。',
  },
];

export const HEADS_UP_LESSON: Lesson = {
  id: 'l4hu-gto-basics',
  level: 4,
  order: 3,
  title: '单挑 GTO 基础',
  subtitle: '单挑均衡策略的结构差异、频率基准与位置对称性',
  duration: '9 min',
  objectives: [
    '结合理论章 T5《GTO 核心思想》说明单挑（忽略抽水）是纯二人零和博弈、GTO 是「不被剥削」的下限而非「最赚钱」',
    '复算单挑牌面的 MDF 与河牌诈唬占比（半池 MDF≈67%、满池 MDF 50%、满池价值:诈唬 2:1），并列出对应数值',
    '区分单挑与满员桌的频率差异（范围更宽、下注频率更高、诈唬更密），并判断「GTO 就是打得紧」是误读',
    '在 SB/BB 互换的节点上判断位置对称性，说出你既要会打 SB 也要会打 BB 的练习原因',
  ],
  variant: 'heads-up',
  variantContext: { anteStructure: 'no_ante', stackDepth: 100 },
  content: [...L4HU_GTO_U1_SECTIONS, ...L4HU_GTO_U2_SECTIONS, ...L4HU_GTO_U3_SECTIONS],
  quiz: [],
  examples: [
    {
      id: 'l4hu-gto-basics-ex1',
      title: '单挑 BB 面对 SB 开池的均衡防守',
      heroHand: ['6s', '5s'],
      heroPosition: 'BB',
      previousActions: [
        { player: 'SB', action: 'raise 2BB' },
      ],
      street: 'preflop',
      effectiveStack: 100,
      potSize: 3,
      correctDecision: {
        action: 'Call',
        amount: '1BB',
        reasoning: [
          '65s 面对 SB 约 80% 开池范围胜率约 42%',
          '跟注 1BB 进入 4BB 总底池（SB 2 + BB 1 + 跟注 1），所需胜率 = 1÷4 = 25%，富余约 17 个百分点',
          'BB 翻前最后做决定、跟注便宜，同花连张可玩性好，是均衡防守范围成员',
        ],
      },
      commonMistake: {
        action: 'Fold（"65s 太弱"）',
        reasoning: '单挑 BB 面对 SB 宽范围应宽防守，65s 是标准跟注牌。满员桌标准会丢掉翻前信息与底池赔率优势。',
        evLoss: '-1.0 BB/100',
      },
    },
    {
      id: 'l4hu-gto-basics-ex2',
      title: '均衡下 OOP 在翻牌的高频过牌',
      heroHand: ['Qd', '9d'],
      heroPosition: 'BB',
      previousActions: [
        { player: 'SB', action: 'raise 2BB' },
        { player: 'BB', action: 'call' },
      ],
      board: ['Kh', '8c', '3s'],
      street: 'flop',
      effectiveStack: 98,
      potSize: 4,
      correctDecision: {
        action: 'Check',
        reasoning: [
          'BB 翻后先行动，Q9 在 K-8-3 面只有第二对子加后门同花，属于中等强度，均衡下以过牌为主',
          '翻前 SB 是 aggressor 且持有位置，K 高面的范围优势在它那边，硬碰硬只会把中等牌打成半诈唬',
          '过牌保留跟注一次 C-Bet 的选项，比主动下注把底池做大更符合均衡：这条路线上你既不放弃权益，也不暴露范围',
        ],
      },
      commonMistake: {
        action: 'Donk bet 2BB（"先下手为强"）',
        reasoning:
          '在 K 高面用第二对子抢先下注，等于把中等强度牌当半诈唬打：撞上对手范围里的 Kx 与更强的牌时，剩下只有被加注的损失。',
        evLoss: '-0.7 BB/100',
      },
    },
    {
      id: 'l4hu-gto-basics-ex3',
      title: '河牌半池：价值 3 : 诈唬 1 的比例',
      heroHand: ['Ac', 'Kc'],
      heroPosition: 'SB',
      previousActions: [
        { player: 'SB', action: 'raise 2BB' },
        { player: 'BB', action: 'call' },
        { player: 'BB', action: 'check' },
        { player: 'SB', action: 'bet 1.3BB' },
        { player: 'BB', action: 'call' },
        { player: 'BB', action: 'check' },
        { player: 'SB', action: 'bet 2.2BB' },
        { player: 'BB', action: 'call' },
        { player: 'BB', action: 'check' },
      ],
      board: ['Kh', '9d', '4c', '2s', '7h'],
      street: 'river',
      effectiveStack: 94.5,
      potSize: 11,
      correctDecision: {
        action: 'Bet',
        amount: '5.5BB（1/2 pot）',
        reasoning: [
          'AK 在 K-9-4-2-7 面是顶对顶踢脚，河牌下注半池是标准价值线',
          '半池的价值:诈唬比是 3:1：每 3 手价值牌配 1 手诈唬，让对手在 25% 的跟注线上恰好无差别',
          '尺度与范围配套：半池把对手的跟注线压到 5.5 ÷ (11 + 5.5 + 5.5) = 25%，它范围里所有中等对子都在这条线上',
        ],
      },
      commonMistake: {
        action: 'Bet 11BB（满池）',
        reasoning:
          '满池要求对手守到 50%、跟注线升到 33.3%，价值:诈唬变成 2:1；这条街上真正能付钱给你的牌变少，等于把价值牌打成只能收到更强牌跟注的局面。',
        evLoss: '-0.4 BB/100',
      },
    },
  ],
  practice: {
    id: 'l4hu-gto-basics-practice',
    questions: [
      {
        id: 'l4hu-gto-basics-p1',
        difficulty: 'beginner',
        scenario: {
          heroHand: ['Td', '9d'],
          heroPosition: 'BB',
          previousActions: [
            { player: 'SB', action: 'raise 2BB' },
          ],
          street: 'preflop',
          potSize: 3,
          effectiveStack: 100,
          gameContext: { gameType: 'cash', tableDescription: 'HU 现金桌' },
        },
        options: [
          { action: 'Fold', isCorrect: false, explanation: 'T9s 面对 SB 宽范围可玩性好，fold 太紧。', evImpact: '-1.0 BB/100', evLoss: 1 },
          { action: 'Call', isCorrect: true, explanation: 'T9s 同花连张跟注便宜、可玩性好，均衡防守范围成员。', evImpact: '+1.0 BB/100', evLoss: 0 },
          { action: '3-bet', isCorrect: false, explanation: 'T9s 偏投机，3-bet 太激进，跟注即可。', evImpact: '-0.3 BB/100', evLoss: 0.3 },
        ],
        relatedLessonId: 'l4hu-gto-basics',
      },
      {
        id: 'l4hu-gto-basics-p2',
        difficulty: 'intermediate',
        scenario: {
          heroHand: ['Ah', 'Kh'],
          heroPosition: 'BB',
          previousActions: [
            { player: 'SB', action: 'raise 2BB' },
            { player: 'BB', action: '3-bet to 6BB' },
            { player: 'SB', action: 'call' },
          ],
          board: ['Kd', '8c', '3h'],
          street: 'flop',
          potSize: 12,
          effectiveStack: 90,
          gameContext: { gameType: 'cash', tableDescription: 'HU 现金桌，3-bet 底池' },
        },
        options: [
          { action: 'Bet 4BB（1/3 pot）', isCorrect: true, explanation: 'AK 顶对顶踢脚，3-bet 底池主动小注薄价值；SB 的弱牌只能廉价跟注。', evImpact: '+2.0 BB/100', evLoss: 0 },
          { action: 'Check', isCorrect: false, explanation: '顶对顶踢脚应下注薄价值，check 太被动。', evImpact: '-1.0 BB/100', evLoss: 1 },
          { action: 'All-in', isCorrect: false, explanation: '干燥面顶对 All-in 过度，小注即可。', evImpact: '-0.5 BB/100', evLoss: 0.5 },
        ],
        relatedLessonId: 'l4hu-gto-basics',
      },
      {
        id: 'l4hu-gto-basics-p3',
        difficulty: 'advanced',
        scenario: {
          heroHand: ['Qs', 'Js'],
          heroPosition: 'BB',
          previousActions: [
            { player: 'SB', action: 'raise 2BB' },
            { player: 'BB', action: 'call' },
          ],
          board: ['Jd', '7c', '2h'],
          street: 'flop',
          potSize: 4,
          effectiveStack: 95,
          gameContext: { gameType: 'cash', tableDescription: 'HU 现金桌' },
        },
        options: [
          { action: 'Check-Call', isCorrect: true, explanation: 'QJ 顶对，BB 先过牌再跟注，保留 SB 诈唬，干燥面控制底池。', evImpact: '+1.2 BB/100', evLoss: 0 },
          { action: 'Check-Raise', isCorrect: false, explanation: '顶对 x/r 赶走 SB 诈唬，浪费薄价值，应跟注。', evImpact: '-0.8 BB/100', evLoss: 0.8 },
          { action: 'Fold', isCorrect: false, explanation: 'QJ 顶对是强牌，fold 太弱。', evImpact: '-2.0 BB/100', evLoss: 2 },
        ],
        relatedLessonId: 'l4hu-gto-basics',
      },
      {
        id: 'l4hu-gto-basics-p4',
        difficulty: 'advanced',
        scenario: {
          heroHand: ['Ah', 'Qc'],
          heroPosition: 'BB',
          previousActions: [
            { player: 'SB', action: 'raise 2BB' }, { player: 'BB', action: 'call' },
            { player: 'BB', action: 'check' }, { player: 'SB', action: 'bet 2BB' },
            { player: 'BB', action: 'call' }, { player: 'BB', action: 'check' },
            { player: 'SB', action: 'bet 4BB' }, { player: 'BB', action: 'call' },
            { player: 'BB', action: 'check' }, { player: 'SB', action: 'bet 8BB（1/2 pot）' },
          ],
          board: ['Ad', '9s', '4h', '3c', '2d'],
          street: 'river',
          potSize: 24,
          effectiveStack: 92,
          gameContext: { gameType: 'cash', tableDescription: 'HU 现金桌，SB 连开三枪' },
        },
        options: [
          { action: 'Call', isCorrect: true, explanation: '半池只需 8 ÷ (16 + 8 + 8) = 25% 胜率即可保本，AQ 是顶对顶踢脚，正处在 MDF 67% 的防守范围顶端。', evImpact: '+2.0 BB/100', evLoss: 0 },
          { action: 'Fold（"顶对被三枪打穿"）', isCorrect: false, explanation: '把"尊重三枪"当纪律会系统性弃掉超过 MDF 的强牌：对手只要把半池的价值:诈唬比调到 3:1 以上，就能靠诈唬自动获利。', evImpact: '-2.2 BB/100', evLoss: 2.2 },
          { action: 'Raise to 24BB', isCorrect: false, explanation: '河牌加注只会留下更强的牌跟注，把薄价值翻成反向价值，同时让对手的诈唬轻松弃牌。', evImpact: '-1.0 BB/100', evLoss: 1 },
        ],
        relatedLessonId: 'l4hu-gto-basics',
      },
    ],
  },
  units: [
    { id: 'u1', title: '均衡与不可剥削', sections: L4HU_GTO_U1_SECTIONS, exampleId: 'l4hu-gto-basics-ex1' },
    { id: 'u2', title: '价值:诈唬比与 MDF', sections: L4HU_GTO_U2_SECTIONS, exampleId: 'l4hu-gto-basics-ex3' },
    { id: 'u3', title: '理论支撑与学习路径', sections: L4HU_GTO_U3_SECTIONS, exampleId: 'l4hu-gto-basics-ex2' },
  ],
};
