import type { Lesson } from '../../../../types';

export const SHORT_DECK_LEVEL_5_LESSONS: Lesson[] = [
  {
    id: 'l5sd-bankroll',
    level: 5,
    order: 1,
    title: '短牌资金管理',
    subtitle: '高波动短牌局的风险控制、资金规则与升/降级纪律',
    duration: '7 min',
    objectives: [
      '计算短牌资金要求（≥150 个买入，如打 5 ante 级别需 750 ante），并说明比标准德州 50-100 买入更保守的原因（全下胜率多落在 45%-55%、标准差更高）',
      '运用升/降级纪律（资金达 2 倍才升级、跌破当前级买入数即降级），并判断「盈利时升级过快」的风险',
      '判断输到波动预算（如一场输 30 个买入）时应暂停复盘而非翻本追加',
    ],
    variant: 'short-deck',
    variantContext: { stackDepth: 100 },
    content: [
      { type: 'heading', content: '短牌资金管理：高波动的必然要求' },
      {
        type: 'text',
        content:
          '短牌波动显著高于标准德州（翻牌率/听牌/底池大），资金管理必须更保守。标准德州现金桌约 50-100 个买入，短牌建议 ≥150 个买入。原因：短牌标准差更高（全下胜率多落在 45%-55%），需要更大缓冲才能在波动中生存并让期望收敛。',
      },
      {
        type: 'key-point',
        content: '短牌资金铁律：≥150 个买入（标准差更高）。资金是你在短牌波动中生存的缓冲，不遵守资金纪律，短期波动会击穿你。',
      },
      { type: 'heading', content: '升/降级纪律' },
      {
        type: 'formula',
        content:
          '短牌资金升/降级规则：\n\n升级：资金达到当前级别买入数的 2 倍以上（如 150 买入 → 升到 75 买入级别）\n降级：资金跌破当前级别买入数（如 75 买入 → 降到 150 买入级别）\n\n实例：短牌你打 5 ante 级别，需 150×5 = 750 ante 资金；\n资金涨到 1500 ante → 可考虑升到 10 ante 级别；\n资金跌破 750 ante → 降回更小级别\n\n纪律：升级要慢（2 倍才升），降级要快（破线即降）。（概念源自：短牌高波动资金管理框架）',
      },
      {
        type: 'text',
        content:
          '短牌资金管理实践：升级要慢、降级要快。因为短牌波动大，一次下风期可能消耗 20-30 个买入，资金缓冲不足会迫使你在最差时刻降级。同时遵守"止损重开"纪律——输到预算点暂停，而非翻本追加。',
      },
      {
        type: 'example',
        content:
          '实例：短牌你带 150 个买入（1500 ante）打 10 ante 级别。一场 session 输 30 个买入（300 ante）——虽未破线但接近波动预算。正确做法：暂停复盘，而非"再打一场翻本"。短牌波动大，一次追回可能连输更多。',
      },
      {
        type: 'example',
        content:
          '实例二（降级纪律）：短牌你资金跌破 75 个买入（750 ante）。虽然"牌势不错"，但按纪律应降级到更小级别重建资金。短牌玩家最容易在资金不足时加注翻本——这是违反资金纪律的危险行为。',
      },
      {
        type: 'highlight',
        content: '反直觉点：短牌资金管理最难的是"盈利时升级过快"。赢了几个买入就升级到更高级别，会把自己置于更大的波动中。短牌升级要慢（2 倍资金才升），降级要快。',
      },
      {
        type: 'pro-tip',
        content: '短牌资金管理三件套：(1) ≥150 个买入；(2) 升级 2 倍、降级破线即降；(3) 输到波动预算暂停复盘，不翻本追加。三件事守住，波动不再击穿你。',
      },
    ],
    quiz: [
      {
        id: 'l5sd-bankroll-q1',
        question: '你打 5 ante 级别的短牌现金桌，按本课资金纪律至少应准备多少资金？',
        options: ['250 ante（50 个买入）', '500 ante（100 个买入）', '1500 ante（300 个买入）', '750 ante（150 个买入）'],
        correctIndex: 3,
        explanation: '短牌建议 ≥150 个买入；5 ante 级别即 150×5 = 750 ante。标准差更高，门槛比标准德州更保守。',
      },
      {
        id: 'l5sd-bankroll-q2',
        question: '短牌资金管理需要更保守的原因是：',
        options: [
          '短牌更容易赢',
          '短牌标准差高（全下胜率 45%-55%），波动更大',
          '短牌买入更贵',
          '没有原因',
        ],
        correctIndex: 1,
        explanation: '短牌波动大，需要更大资金缓冲才能在波动中生存并让期望收敛。',
      },
      {
        id: 'l5sd-bankroll-q3',
        question: '短牌升级级别的资金标准是：',
        options: ['达到当前级别买入数的 2 倍以上', '资金翻倍就升', '赢一场就升', '随时升'],
        correctIndex: 0,
        explanation: '短牌升级要慢，达到当前级别买入数的 2 倍以上才考虑升级。',
      },
      {
        id: 'l5sd-bankroll-q4',
        question: '短牌资金跌破级别买入数时应：',
        options: ['加注翻本', '继续硬扛', '降级重建资金', '忽略'],
        correctIndex: 2,
        explanation: '短牌降级要快，资金破线即降级重建，避免加注翻本的危险行为。',
      },
      {
        id: 'l5sd-bankroll-q5',
        question: '短牌资金管理最难的情况是：',
        options: ['连续输牌', '牌发得慢', '平局', '盈利时升级过快，把自己置于更大波动'],
        correctIndex: 3,
        explanation: '盈利时升级过快最危险——把自己置于更大的波动中，短牌升级要慢。',
      },
    ],
    examples: [
      {
        id: 'l5sd-bankroll-ex1',
        title: '短牌资金降级纪律',
        heroHand: ['Ah', 'Kh'],
        heroPosition: 'BTN',
        previousActions: [],
        street: 'preflop',
        effectiveStack: 100,
        potSize: 1.5,
        correctDecision: {
          action: '遵守资金纪律',
          amount: '降级重建资金',
          reasoning: [
            '短牌资金跌破级别买入数，即使牌势不错也应降级',
            '资金纪律优先于短期牌势',
            '避免在资金不足时加注翻本',
          ],
        },
        commonMistake: {
          action: '继续硬扛加注翻本',
          reasoning: '短牌资金不足时加注翻本是违反纪律的危险行为，波动会击穿你。',
          evLoss: '-3.0 ante',
        },
      },
    ],
    practice: {
      id: 'l5sd-bankroll-practice',
      questions: [
        {
          id: 'l5sd-bankroll-p1',
          difficulty: 'beginner',
          scenario: {
            heroHand: ['Qc', 'Qd'],
            heroPosition: 'BTN',
            previousActions: [],
            street: 'preflop',
            potSize: 1.5,
            effectiveStack: 100,
            gameContext: { gameType: 'cash', tableDescription: '短牌现金桌' },
          },
          options: [
            { action: 'Fold', isCorrect: false, explanation: 'QQ 短牌顶级强牌，fold 荒谬。', evImpact: '-3.0 ante', evLoss: 3 },
            { action: 'Raise', isCorrect: true, explanation: 'QQ 短牌顶级对子，标准开池加注。', evImpact: '+2.0 ante', evLoss: 0 },
            { action: 'Call', isCorrect: false, explanation: 'QQ 应加注而非 limp，limp 太被动。', evImpact: '+0.5 ante', evLoss: 0.5 },
          ],
          relatedLessonId: 'l5sd-bankroll',
        },
        {
          id: 'l5sd-bankroll-p2',
          difficulty: 'intermediate',
          scenario: {
            heroHand: ['Jd', 'Jc'],
            heroPosition: 'BTN',
            previousActions: [
              { player: 'BTN', action: 'raise 2 ante' },
              { player: 'BB', action: 'call' },
            ],
            board: ['9h', '8s', '6d'],
            street: 'flop',
            potSize: 5,
            effectiveStack: 95,
            gameContext: { gameType: 'cash', tableDescription: '短牌现金桌，湿滑连接面' },
          },
          options: [
            { action: 'Bet 1.7 ante（1/3 pot）', isCorrect: false, explanation: '湿滑面小注给听牌太便宜，短牌应大注保护。', evImpact: '-0.5 ante', evLoss: 0.5 },
            { action: 'Bet 3.3 ante（2/3 pot）', isCorrect: true, explanation: 'JJ 超对湿润面 2/3 池大注保护，让听牌付费。', evImpact: '+1.5 ante', evLoss: 0 },
            { action: 'Check-Fold', isCorrect: false, explanation: '超对是强牌，fold 太弱。', evImpact: '-2.0 ante', evLoss: 2 },
          ],
          relatedLessonId: 'l5sd-bankroll',
        },
        {
          id: 'l5sd-bankroll-p3',
          difficulty: 'advanced',
          scenario: {
            heroHand: ['As', 'Ks'],
            heroPosition: 'BTN',
            previousActions: [],
            street: 'preflop',
            potSize: 1.5,
            effectiveStack: 100,
            gameContext: { gameType: 'cash', tableDescription: '短牌现金桌，已输 30 买入接近波动预算' },
          },
          options: [
            { action: 'All-in', isCorrect: false, explanation: '已接近波动预算，应先考虑暂停而非激进行动。', evImpact: '-1.5 ante', evLoss: 1.5 },
            { action: 'Raise', isCorrect: false, explanation: 'AK 可正常开池，但接近波动预算应先暂停复盘。', evImpact: '+1.0 ante', evLoss: 0 },
            { action: '暂停复盘', isCorrect: true, explanation: '已输 30 买入接近波动预算，应暂停复盘而非继续。', evImpact: '+0 ante', evLoss: 0 },
          ],
          relatedLessonId: 'l5sd-bankroll',
        },
      ],
    },
  },
  {
    id: 'l5sd-tilt-control',
    level: 5,
    order: 2,
    title: '短牌情绪控制',
    subtitle: '短牌大底池波动的情绪管理、下风期识别与纪律训练',
    duration: '7 min',
    objectives: [
      '列举短牌 tilt 的三个来源（结果依赖、期望落空、报复心理），并计算连输 6 个 50% 全下的概率（0.5^6 ≈ 1.6%）说明高波动为何更易触发',
      '运用情绪控制三防线（情绪红灯自我觉察、预设止损点、过程归因只问 EV），并判断连输后加大尺度追回损失即 tilt 循环',
      '区分「数学波动」与「策略错误」（AK 对 66 全下五五开偏上、输掉但 EV 为正即打对），并判断赢钱后的松懈与输钱冲动同样危险',
    ],
    variant: 'short-deck',
    variantContext: { stackDepth: 100 },
    content: [
      { type: 'heading', content: '短牌情绪控制实战：识别情绪红灯，执行暂停纪律' },
      {
        type: 'text',
        content:
          '本课是理论 T8〈情绪控制〉的实战版。理论已经讲清 tilt 的来源与三防线，这里只做一件事：把防线落到短牌桌上可执行的动作——先看见情绪红灯，再执行暂停，最后回到 EV 问「这手牌按范围该怎么打」。',
      },
      {
        type: 'key-point',
        content: '实战顺序：情绪红灯（想翻本、想加注、想换桌）→ 执行预设动作（暂停 10 分钟或离桌）→ 回桌按范围与 EV 重算。防线必须在桌外预设，tilt 时才用得上。',
      },
      { type: 'heading', content: '短牌牌例里的三个 tilt 现场' },
      {
        type: 'text',
        content:
          '现场一：连输 6 个 50% 全下（0.5^6 ≈ 1.6%），短牌每小时全下频繁，这类下风会更快到来；区分它和策略错误靠决策日志。现场二：刚赢 3 个买入后放松，在 UTG 用边缘牌开池、追听牌不看赔率。现场三：被 river 反超后，下一手立刻拿弱牌 3-bet 想「打回来」。',
      },
      {
        type: 'example',
        content:
          '现场一复盘：BTN 拿 K♠Q♠ 面对 UTG 加注，连输后的你打算 3-bet 全下翻本。动作拆解：① 「翻本」不是加注理由 → 情绪红灯；② 按预案暂停 10 分钟或离桌；③ 回桌后按范围重算：KQs 对 UTG 开池范围更适合跟注，全下是过度。',
      },
      {
        type: 'example',
        content:
          '现场二复盘（过程 vs 结果）：AKs 对 66 全下约 59% 领先，river 被反超。若底池赔率合适，全下是 +EV，结果输了但过程正确。tilt 玩家只看「又输给对子」，高手问「全下时 EV 是否为正是」。',
      },
      {
        type: 'highlight',
        content: '反直觉：赢钱后的松懈比输钱时的冲动更隐蔽——连赢后放宽开池、用边缘牌追听牌，会把刚赚的送回去。理论 T8〈情绪控制〉同样强调纪律须全程一致。',
      },
      {
        type: 'pro-tip',
        content: '离桌前三句自检（对应理论 T8 三防线）：① 我想加注是因为 EV 还是想翻本？② 今天输到预设止损/波动预算了吗？③ 复盘写的是输赢，还是决策理由？',
      },
    ],
    quiz: [
      {
        id: 'l5sd-tilt-control-q1',
        question: '你在短牌现金桌连输 4 个全下后，开始用 K5o 在 UTG 开池。这个动作最直接的 tilt 信号是：',
        options: [
          '翻后下注尺度的正常调整',
          '想翻本的报复冲动让开池范围过松',
          '对手范围变宽，K5o 可以开池',
          '升级后的正常放宽',
        ],
        correctIndex: 1,
        explanation: '连输后的报复冲动会让开池过松、跟注过宽、追听过凶；理论 T8〈情绪控制〉把这种范围扭曲列为 tilt 的典型破坏。先暂停，再按范围重算 K5o。',
      },
      {
        id: 'l5sd-tilt-control-q2',
        question: '你用 A♠K♠ 在 BTN 跟注 UTG 的全下，对手亮出 Q♠Q♥ 并赢下底池。按过程归因，正确的复盘是：',
        options: ['只看全下时的底池赔率与范围，若 EV 为正就算打对', '输给 QQ 说明不该跟注，下次弃牌', '下次改用更弱的牌去跟，把运气找回来', '以后不再看这个对手的摊牌'],
        correctIndex: 0,
        explanation: 'AKs 对 QQ 约 51.4%，单次输赢是波动；复盘只问决策时 EV 是否为正，不因结果改策略。',
      },
      {
        id: 'l5sd-tilt-control-q3',
        question: '短牌赢下 3 个买入后，你开始在 CO 用 6♠7♠ 平跟 UTG 加注、翻牌追后门花。这最可能是：',
        options: ['连输后的报复心理', '资金不足导致的保守', '赢钱后的松懈与过度自信', '正确的范围扩张'],
        correctIndex: 2,
        explanation: '赢钱后的松懈同样危险：放松警惕、玩边缘牌，把优势送回去。理论 T8〈情绪控制〉提醒纪律须全程一致。',
      },
      {
        id: 'l5sd-tilt-control-q4',
        question: '短牌下风期识别的关键是：',
        options: ['只看输多少', '完全停手', '加注翻本', '区分数学波动与策略错误，用决策日志记录推理'],
        correctIndex: 3,
        explanation: '下风期要区分数学波动（45%-55% 全下连败）与策略错误，用决策日志只问 EV。',
      },
      {
        id: 'l5sd-tilt-control-q5',
        question: '短牌你刚被 river 反超输掉一个 100 ante 底池，下一手在 UTG 拿 7♦6♣想加注「打回来」。最合适的动作是：',
        options: [
          '立刻加注，把损失打回来',
          '暂停 10 分钟或离桌，情绪红灯解除后按范围决策',
          '换到更高级别桌',
          '提高下注尺度追回',
        ],
        correctIndex: 1,
        explanation: '这是输钱后的报复冲动，属于 tilt 循环。执行预设动作：暂停/离桌 → 自查止损 → 回桌按 EV 与范围重算。',
      },
    ],
    examples: [
      {
        id: 'l5sd-tilt-control-ex1',
        title: '短牌 tilt 时的暂停纪律',
        heroHand: ['Ac', 'Kc'],
        heroPosition: 'BTN',
        previousActions: [],
        street: 'preflop',
        effectiveStack: 100,
        potSize: 1.5,
        correctDecision: {
          action: '暂停复盘',
          amount: '',
          reasoning: [
            '已连输多个全下，识别到报复冲动',
            '情绪红灯触发，强制暂停 10 分钟',
            '重新用 EV 而非"翻本"决策',
          ],
        },
        commonMistake: {
          action: '加大尺度追回损失',
          reasoning: 'tilt 循环——加大尺度追回损失会让范围扭曲，输更多。',
          evLoss: '-3.0 ante',
        },
      },
    ],
    practice: {
      id: 'l5sd-tilt-control-practice',
      questions: [
        {
          id: 'l5sd-tilt-control-p1',
          difficulty: 'beginner',
          scenario: {
            heroHand: ['Kh', 'Qh'],
            heroPosition: 'BTN',
            previousActions: [],
            street: 'preflop',
            potSize: 1.5,
            effectiveStack: 100,
            gameContext: { gameType: 'cash', tableDescription: '短牌现金桌' },
          },
          options: [
            { action: 'Fold', isCorrect: false, explanation: 'KQs 短牌可玩性好，fold 太紧。', evImpact: '-1.0 ante', evLoss: 1 },
            { action: 'Raise', isCorrect: true, explanation: 'KQs 同花连牌可玩性好，标准开池加注。', evImpact: '+1.0 ante', evLoss: 0 },
            { action: 'All-in', isCorrect: false, explanation: 'KQs 深筹码 All-in 过度。', evImpact: '-1.5 ante', evLoss: 1.5 },
          ],
          relatedLessonId: 'l5sd-tilt-control',
        },
        {
          id: 'l5sd-tilt-control-p2',
          difficulty: 'intermediate',
          scenario: {
            heroHand: ['Jd', 'Jc'],
            heroPosition: 'BTN',
            previousActions: [
              { player: 'BTN', action: 'raise 2 ante' },
              { player: 'BB', action: 'call' },
            ],
            board: ['9h', '8s', '6d'],
            street: 'flop',
            potSize: 5,
            effectiveStack: 95,
            gameContext: { gameType: 'cash', tableDescription: '短牌现金桌，连输后情绪不稳' },
          },
          options: [
            { action: 'All-in', isCorrect: false, explanation: '情绪不稳时 All-in 是 tilt 信号，超对应正常下注。', evImpact: '-1.5 ante', evLoss: 1.5 },
            { action: 'Bet 3.3 ante（2/3 pot）', isCorrect: true, explanation: 'JJ 超对湿润面大注保护，正常决策不因情绪扭曲。', evImpact: '+1.5 ante', evLoss: 0 },
            { action: 'Check-Fold', isCorrect: false, explanation: '超对是强牌，fold 太弱。', evImpact: '-2.0 ante', evLoss: 2 },
          ],
          relatedLessonId: 'l5sd-tilt-control',
        },
        {
          id: 'l5sd-tilt-control-p3',
          difficulty: 'advanced',
          scenario: {
            heroHand: ['As', 'Ks'],
            heroPosition: 'BTN',
            previousActions: [],
            street: 'preflop',
            potSize: 1.5,
            effectiveStack: 100,
            gameContext: { gameType: 'cash', tableDescription: '短牌现金桌，已输 45BB 接近止损点' },
          },
          options: [
            { action: 'All-in', isCorrect: false, explanation: '接近止损点，应先暂停而非激进行动。', evImpact: '-1.5 ante', evLoss: 1.5 },
            { action: 'Raise', isCorrect: false, explanation: 'AK 可正常开池，但接近止损点应先暂停。', evImpact: '+1.0 ante', evLoss: 0 },
            { action: '暂停离桌', isCorrect: true, explanation: '输 45BB 接近止损点，执行预设纪律暂停离桌。', evImpact: '+0 ante', evLoss: 0 },
          ],
          relatedLessonId: 'l5sd-tilt-control',
        },
      ],
    },
  },
];
