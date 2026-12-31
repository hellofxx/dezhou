import type { Lesson } from '../../../../types';

export const SHORT_DECK_LEVEL_4_LESSONS: Lesson[] = [
  {
    id: 'l4sd-preflop-ranges',
    level: 4,
    order: 1,
    title: '短牌翻前范围',
    subtitle: '36 张牌环境下的起手牌价值重排与开局范围构建',
    duration: '9 min',
    objectives: [
      '分层构建短牌开池范围（顶级 AA/KK/QQ、次级 JJ-TT/AK、投机层小对子/同花连牌/同花 Ax），并说明对子与同花优先、非同花 AX 相对降值',
      '判断 AK 在短牌的真实地位（最强非对子、翻前全下对 66-QQ 等口袋对已接近五五开且对子越小越领先，仅对 AA/KK 明显落后），并区分它与满员桌口径的差异',
      '运用阻断牌选择 3-bet 诈唬层（A6s 阻断 AA/AK、被 4Bet 概率下降），并判断面对 3-bet 时小对子与同花连牌应收紧',
    ],
    variant: 'short-deck',
    variantContext: { stackDepth: 100 },
    content: [
      { type: 'heading', content: '短牌翻前范围：起手牌价值重排' },
      {
        type: 'text',
        content:
          '短牌 36 张牌环境下，起手牌价值被重排：口袋对价值上升（翻牌中三条概率约 17.1%，但三条只压顺子、会被葫芦/同花（以及更大的三条）反超，set mining 跟注要收紧）、AK 是最强非对子且对 66-QQ 已接近五五开、同花连牌可玩性好但次级。短牌翻前范围因此"对子与同花优先、非同花大高张相对降值"。',
      },
      {
        type: 'key-point',
        content: '短牌翻前范围铁律：对子（大对子为主，小对子 set mining 要收紧）与同花牌优先，AK 次级，非同花 AX 相对降值。构建范围时把更多组合配给对子/同花连牌，并用主动进攻替代被动挖三条。',
      },
      { type: 'heading', content: '短牌开局范围的分层' },
      {
        type: 'text',
        content:
          '短牌翻前开局范围分层：(1) 顶级——AA/KK/QQ（对子价值高，压制 AK）；(2) 次级价值——JJ-TT/AK（最强非对子，对 66-QQ 已接近五五开）；(3) 投机层——66-99（小对子：中三条概率约 17.1% 更高，但三条会被葫芦/同花（以及更大的三条）反超，set mining 跟注要收紧）/同花连牌 JTs+/同花 Ax。相比标准德州，短牌中小对子与同花连牌的比重上升，非同花 AX 的相对价值下降。',
      },
      {
        type: 'example',
        content:
          '实例：短牌 BTN 开池，你（BB）持 T♠9♠。T9s 在短牌范围中属投机层——能成同花（beats 葫芦）与顺子，可玩性好。面对 BTN 约 60% 开池范围，T9s 胜率不错且翻后潜力大，是标准跟注牌。若持 A♠K♦（非同花），则属次级价值——能中顶对，但翻牌对子密度高，顶对价值不如标准德州。',
      },
      {
        type: 'example',
        content:
          '实例二（3-bet 范围）：短牌你面对 BTN 开池，考虑 3-bet。3-bet 范围分两层：价值层（JJ+/AK）+ 诈唬层（A6s 等带阻断牌的牌——阻断 AA/AK，被 4Bet 可弃牌）。短牌中对子密度高，3-bet 价值层应含更多对子（因为对子 > AK）。',
      },
      {
        type: 'highlight',
        content: '反直觉点：短牌中 AK 的全下地位与满员桌不同。它压制所有非对子、翻后能中顶对，翻前全下对 66-QQ 已接近五五开（精确枚举：AKs vs QQ ≈ 51.4%、AKo vs QQ ≈ 48.6%，对子越小 AK 越领先），仅对 AA/KK 明显落后（AKs/AKo vs KK ≈ 46.3%/43.6%，vs AA ≈ 18.6%/15%）。把"AK 对口袋对 43%-45% 落后"的满员桌口径搬进短牌是最大误判。',
      },
      {
        type: 'pro-tip',
        content: '短牌翻前范围速记：顶级对子（AA/KK/QQ）+ 次级 AK + 投机对子/同花连牌。开池约 50%-60%（BTN），对子与同花优先。面对 3-bet 时，小对子与同花连牌应收紧（set mining 命中率虽约 17.1% 更高，但三条实现价值下降，投机跟注需要更强的隐含赔率）。',
      },
    ],
    quiz: [
      {
        id: 'l4sd-preflop-ranges-q1',
        question: '短牌翻前范围中，起手牌价值重排的核心是：',
        options: [
          'AK 最强',
          '对子与同花优先，非同花大高张相对降值',
          '同花连牌最强',
          '没有变化',
        ],
        correctIndex: 1,
        explanation: '短牌对子价值上升（三条牌级高）、同花价值提升，非同花大高张相对降值。',
      },
      {
        id: 'l4sd-preflop-ranges-q2',
        question: '短牌翻前你在 BTN 开池，CO 用 3-bet 反击。关于小对子（66-99）能否靠 set mining 继续跟注，下列做法最合理的是：',
        options: [
          '任何小对子都无条件跟注，因为翻牌中三条约 17.1%',
          '小对子一律 4-bet 全下，三条在短牌只输同花顺',
          '收紧靠 set mining 的跟注：按位置、筹码深度与对手范围评估隐含赔率，优先主动进攻',
          '小对子全部弃牌，短牌中三条毫无价值',
        ],
        correctIndex: 2,
        explanation: '短牌无 2-5，小对子只有 66-99。三条命中率约 17.1%（满员桌约 11.8%）确实更高，但三条 < 葫芦 < 同花，成牌后易被葫芦/同花（以及更大的三条）反超，隐含赔率与位置成本上升、实现价值下降。不能简单说 set mining 更值得：应收紧跟注门槛，优先用加注/3-bet 主动进攻。',
      },
      {
        id: 'l4sd-preflop-ranges-q3',
        question: '短牌 BTN 面对短牌开池，T9s 的正确处理是：',
        options: ['标准跟注/开池牌，能成同花与顺子', '弃牌', '只 3-bet', '完全没用'],
        correctIndex: 0,
        explanation: 'T9s 短牌可玩性好（成同花/顺子），是标准跟注/开池牌。',
      },
      {
        id: 'l4sd-preflop-ranges-q4',
        question: '短牌 3-bet 范围的价值层应包含：',
        options: [
          '只用 AK',
          '更多对子（对子 > AK）+ AK',
          '只用同花连牌',
          '只用小对子',
        ],
        correctIndex: 1,
        explanation: '短牌对子 > AK，3-bet 价值层应含更多对子（JJ+/AK），因为对子翻前全下更强。',
      },
      {
        id: 'l4sd-preflop-ranges-q5',
        question: '短牌现金桌，紧凶对手在 BTN 全下 100 ante，你在 BB 持 A♠K♠（AKs）。已知对手范围以 QQ、JJ、TT、66-99 为主，偶含 AA/KK。下列判断最合理的是：',
        options: [
          'AK 对所有对子都落后，应直接弃牌',
          'AKs 对 AA 约 18.6%（AKo 约 15%），所以永远弃牌',
          'AKs 对 QQ 约 51.4%、对 66 约 59%、对 KK 约 46.3%、对 AA 约 18.6%；范围以中小对子为主时跟注有利，含大量 AA/KK 时要谨慎',
          'AKs 对 KK 约 70%，应无条件全下',
        ],
        correctIndex: 2,
        explanation: '36 张牌精确枚举：AKs vs QQ ≈ 51.4%（AKo ≈ 48.6%）、vs KK ≈ 46.3%（AKo ≈ 43.6%）、vs AA ≈ 18.6%（AKo ≈ 15%），对 66 ≈ 59%。AK 对中小对子接近五五开、对子越小越领先，对 AA/KK 明显落后；跟注与否取决于对手范围里 AA/KK 的比重与底池赔率。',
      },
    ],
    examples: [
      {
        id: 'l4sd-preflop-ranges-ex1',
        title: '短牌小对子的处理：优先主动进攻',
        heroHand: ['7s', '7c'],
        heroPosition: 'BB',
        previousActions: [
          { player: 'BTN', action: 'raise 2 ante' },
        ],
        street: 'preflop',
        effectiveStack: 100,
        potSize: 5,
        correctDecision: {
          action: '3-bet',
          amount: '6 ante',
          reasoning: [
            '77 翻牌中三条概率约 17.1%（满员桌约 11.8%），但三条只压顺子、会被葫芦/同花（以及更大的三条）反超',
            'BB 无位置被动跟注 set mining，隐含赔率与位置成本上升、实现价值下降——不能按满员桌习惯默认跟注',
            '与其被动挖三条，不如 3-bet 主动进攻：77 有一定阻断、能直接拿下底池，被 4-bet 可弃牌',
            '若读对手 3-bet 持续范围极紧或筹码很浅，则应直接弃牌；原则是收紧 set mining 跟注、优先主动进攻',
          ],
        },
        commonMistake: {
          action: 'Call（跟注 set mine）',
          reasoning: '满员桌 BB 对 BTN open 常用 77 跟注 set mine，但短牌三条实现价值下降、无位置成本更高；命中率 17.1% 更高不等于更值得跟注。',
          evLoss: '-1.0 ante',
        },
      },
    ],
    practice: {
      id: 'l4sd-preflop-ranges-practice',
      questions: [
        {
          id: 'l4sd-preflop-ranges-p1',
          difficulty: 'beginner',
          scenario: {
            heroHand: ['9c', '9d'],
            heroPosition: 'BB',
            previousActions: [
              { player: 'BTN', action: 'raise 2 ante' },
            ],
            street: 'preflop',
            potSize: 5,
            effectiveStack: 100,
            gameContext: { gameType: 'cash', tableDescription: '短牌现金桌' },
          },
          options: [
            { action: 'Fold', isCorrect: false, explanation: '99 是小对子里较强的一手，直接弃牌太紧。', evImpact: '-1.0 ante', evLoss: 1 },
            { action: 'Call', isCorrect: false, explanation: '无位置被动跟注 set mining 的实现价值下降：三条只压顺子，会被葫芦/同花（以及更大的三条）反超；仅当对手跟注范围极宽且筹码很深时才混合少量跟注。', evImpact: '+0.4 ante', evLoss: 0.6 },
            { action: '3-bet', isCorrect: true, explanation: '与其无位置跟注挖三条（命中率 17.1% 更高但实现价值下降），不如 3-bet 主动进攻：争取直接拿下底池，被 4-bet 可弃牌。', evImpact: '+1.0 ante', evLoss: 0 },
          ],
          relatedLessonId: 'l4sd-preflop-ranges',
        },
        {
          id: 'l4sd-preflop-ranges-p2',
          difficulty: 'intermediate',
          scenario: {
            heroHand: ['As', 'Ks'],
            heroPosition: 'BB',
            previousActions: [
              { player: 'BTN', action: 'raise 2 ante' },
              { player: 'BB', action: '3-bet to 6 ante' },
            ],
            street: 'preflop',
            potSize: 9,
            effectiveStack: 90,
            gameContext: { gameType: 'cash', tableDescription: '短牌现金桌' },
          },
          options: [
            { action: 'Fold', isCorrect: false, explanation: 'AK 是最强非对子，3-bet 后不应弃牌。', evImpact: '-2.0 ante', evLoss: 2 },
            { action: 'Call 4 ante', isCorrect: true, explanation: 'AK 面对 BTN 4Bet 范围，跟注看翻后（中顶对价值），或 5Bet 全下看对手。', evImpact: '+1.2 ante', evLoss: 0 },
            { action: 'All-in', isCorrect: false, explanation: 'AKs 对 66-QQ 接近五五开（对子越小越领先），但对 AA/KK 明显落后（vs KK ≈ 46.3%、vs AA ≈ 18.6%）；被跟注后无位置，若 BTN 4Bet 范围含 AA/KK 占比高，全下需谨慎。', evImpact: '-0.5 ante', evLoss: 0.5 },
          ],
          relatedLessonId: 'l4sd-preflop-ranges',
        },
        {
          id: 'l4sd-preflop-ranges-p3',
          difficulty: 'advanced',
          scenario: {
            heroHand: ['Ad', '6d'],
            heroPosition: 'BB',
            previousActions: [
              { player: 'BTN', action: 'raise 2 ante' },
              { player: 'BB', action: '3-bet to 6 ante' },
            ],
            street: 'preflop',
            potSize: 9,
            effectiveStack: 90,
            gameContext: { gameType: 'cash', tableDescription: '短牌现金桌，BTN 面对 3-bet 弃牌率高' },
          },
          options: [
            { action: 'Fold', isCorrect: false, explanation: 'A6s 是标准 3-bet 诈唬牌（阻断 AA/AK），有弃牌率支撑。', evImpact: '-0.8 ante', evLoss: 0.8 },
            { action: 'Call', isCorrect: false, explanation: 'A6s 3-bet 后被 4Bet 可干净弃牌，跟注不是主要用途。', evImpact: '+0.3 ante', evLoss: 0.3 },
            { action: '3-bet', isCorrect: true, explanation: 'A6s 阻断 AA/AK，BTN 弃牌率高，3-bet 诈唬标准。', evImpact: '+1.5 ante', evLoss: 0 },
          ],
          relatedLessonId: 'l4sd-preflop-ranges',
        },
      ],
    },
  },
  {
    id: 'l4sd-nuts-equity',
    level: 4,
    order: 2,
    title: '坚果与权益计算',
    subtitle: '短牌高权益环境下的坚果追逐、胜率修正与成牌概率',
    duration: '8 min',
    objectives: [
      '用短牌口径计算听牌 outs 与胜率（同花 outs = 9 − 已见该花色张数、单街命中率 = outs ÷ 31，如 5 outs ≈ 16% 单街、30% 双街）',
      '判断短牌「outs 少不等于听牌弱」的逻辑（成牌是坚果级——同花 beats 葫芦，隐含赔率极佳）',
      '比较短牌与满员桌的 outs 口径差异（同花 5 outs vs 9 outs），并判断直接套用满员桌 outs 表会系统性高估胜率',
    ],
    variant: 'short-deck',
    variantContext: { stackDepth: 100 },
    content: [
      { type: 'heading', content: '短牌权益：高价值听牌的追逐' },
      {
        type: 'text',
        content:
          '短牌中权益（Equity）计算的核心调整是 outs 按 36 张牌重算（每花色 9 张）。同花听牌 outs = 9 − 已见该花色数，单街命中率用"outs ÷ 31"估算（翻牌后未知牌 = 36 − 2 − 3 = 31 张）。短牌虽 outs 绝对数字低，但同花成牌是坚果级（beats 葫芦，仅输四条/同花顺），而顺子只是中等成牌（输给三条及以上的成牌）——追同花的隐含赔率极佳，追顺子要看价格与成牌强度。',
      },
      {
        type: 'key-point',
        content: '短牌权益铁律：outs 按 36 张重算（同花 = 9 − 已见该花色），但成牌价值高（同花 beats 葫芦）→ 追逐坚果听牌的隐含赔率极佳。',
      },
      { type: 'heading', content: '短牌胜率修正与成牌概率' },
      {
        type: 'formula',
        content:
          '短牌 outs 与胜率修正：\n\n同花听牌 outs = 9 − 已见该花色数（手持 2 + 牌面 2 → 5）\n单街命中率 = outs ÷ 31（翻牌后未知牌 31 = 36 − 2 − 3）\n\n实例：同花听牌 5 outs → 单街 5/31 ≈ 16%，双街约 30%\n顺子听牌 8 outs → 单街 8/31 ≈ 26%，双街约 46%\n\n2/4 法则按 36 张修正：短牌每 outs 单街约 3.2%（1/31），用"outs × 3"估算单街；双街比例更高（8 outs → 约 46%），建议直接记基准表。\n\n成牌价值：同花是坚果级（beats 葫芦）；顺子强于两对但输给三条及以上 → 追同花隐含赔率极佳，追顺子仍需看价格与对子密度。（概念源自：《Short Deck Poker》outs 与权益）',
      },
      {
        type: 'text',
        content:
          '短牌权益计算的实践：虽然短牌听牌胜率绝对数字低于满员桌（outs 少），但成牌价值高——同花是坚果级（beats 葫芦）。所以追同花听牌的隐含赔率极佳，跟注与半诈唬都有利；顺子听牌成牌后仅强于两对，输给三条及以上的成牌，不能当坚果追。关键是用短牌修正后的 outs，而非满员桌 outs 表。',
      },
      {
        type: 'example',
        content:
          '实例：短牌你持 A♥K♥，翻牌 9♥7♥6♣。你听同花：已见红心 A♥K♥ + 牌面 9♥7♥ = 4 张，同花 outs = 9 − 4 = 5。对手下注半池，你跟注需 25% 胜率。你的同花 5 outs 单街 16%，但双街约 30%，且成同花是坚果（beats 葫芦）。加隐含赔率（成同花后榨取大锅），跟注 +EV，甚至可考虑加注半诈唬。',
      },
      {
        type: 'example',
        content:
          '实例二（坚果追逐）：短牌你持 T♠J♠，翻牌 8♦9♣6♥。你听 7 或 Q 组成顺子（8 个 Outs，7/Q 各 4 张 = 8）。此顺子（7-8-9-T-J 或 9-T-J-Q-K）只是中等成牌：短牌顺子 < 三条 < 葫芦 < 同花，只压两对与一对，任何三条及以上的成牌都能反超。双街约 46%，直接胜率不低、可跟注或半诈唬，但成牌后要控制底池、警惕葫芦/同花。',
      },
      {
        type: 'highlight',
        content: '反直觉点：短牌同花 outs 只有 5 个（满员桌 9 个），胜率绝对数字低——但成牌是坚果级（beats 葫芦），一旦成牌基本锁定底池。"outs 少"不等于"听牌弱"，关键是成牌后的相对强度。',
      },
      {
        type: 'pro-tip',
        content: '短牌权益速算：同花 5 outs ≈ 16% 单街、30% 双街；顺子 8 outs ≈ 26% 单街、46% 双街。背熟后结合"成牌是同花坚果，还是只用两对/一对的顺子"判断追不追。',
      },
    ],
    quiz: [
      {
        id: 'l4sd-nuts-equity-q1',
        question: '短牌翻牌圈你持 A♥K♥，牌面 9♥7♥6♣，对手下注半池。关于你同花听牌的 outs 与单街胜率，正确的一项是：',
        options: [
          '13 − 4 = 9 个 outs，单街约 19%',
          '恒为 5 个 outs，单街 5 ÷ 36 ≈ 14%',
          '9 − 4 = 5 个 outs，单街 5 ÷ 31 ≈ 16%',
          '9 − 2 = 7 个 outs，单街约 23%',
        ],
        correctIndex: 2,
        explanation: '短牌每花色 9 张，已见红心 A♥K♥9♥7♥ 共 4 张，同花 outs = 9 − 4 = 5；翻牌后未知牌 31 张（36 − 2 − 3），单街 5/31 ≈ 16%，双街约 30%。',
      },
      {
        id: 'l4sd-nuts-equity-q2',
        question: '短牌手持 2 张红心 + 牌面 2 张红心，同花 outs 为：',
        options: ['9', '5', '7', '4'],
        correctIndex: 1,
        explanation: '9 − 4（已见 4 张红心）= 5。',
      },
      {
        id: 'l4sd-nuts-equity-q3',
        question: '短牌翻牌圈你用 8 outs 的两头顺听牌面对半池下注（需要 25% 胜率）。下列说法正确的是：',
        options: [
          '8 outs 双街约 46%、单街约 26%，跟注有直接胜率基础；但成顺后仍输三条及以上的成牌',
          '8 outs 双街只有约 26%，应直接弃牌',
          '8 outs 单街约 46%、双街约 26%，只能看一张',
          '短牌 8 outs 双街约 17%，不如弃牌',
        ],
        correctIndex: 0,
        explanation: '短牌 8 outs 单街 8/31 ≈ 26%，双街 1−(23/31)×(22/30) ≈ 45.6%。半池需要 25%，翻牌圈跟注成立；但短牌顺子 < 三条 < 葫芦 < 同花，成顺不是坚果，需防范对手三条及以上的成牌。',
      },
      {
        id: 'l4sd-nuts-equity-q4',
        question: '短牌同花听牌（5 outs）胜率低但价值高的原因是：',
        options: ['底池更大', '没有原因', 'outs 更多', '成同花是坚果级（beats 葫芦），隐含赔率极佳'],
        correctIndex: 3,
        explanation: '短牌同花 beats 葫芦，成牌后是接近坚果的强牌，隐含赔率极佳。',
      },
      {
        id: 'l4sd-nuts-equity-q5',
        question: '短牌现金桌，翻牌圈你持同花听牌（5 outs），对手下注半池。你用单街口径快速口算直接胜率，正确做法是：',
        options: [
          '5 ÷ 47 ≈ 11%，其余靠隐含赔率',
          '5 ÷ 36 ≈ 14%，再判断是否跟注',
          '5 ÷ 52 ≈ 10%，必须弃牌',
          '5 ÷ 31 ≈ 16%，再结合双街约 30% 与隐含赔率判断',
        ],
        correctIndex: 3,
        explanation: '短牌翻牌后未知牌 31 张（36 − 2 − 3），单街命中率 ≈ outs ÷ 31：5/31 ≈ 16%；看两街则约 30%（1 − 26/31 × 25/30）。47 是满员桌分母，36 没有排除底牌与翻牌。',
      },
    ],
    examples: [
      {
        id: 'l4sd-nuts-equity-ex1',
        title: '短牌同花听牌的追逐',
        heroHand: ['Ah', 'Kh'],
        heroPosition: 'BTN',
        previousActions: [
          { player: 'BTN', action: 'raise 2 ante' },
          { player: 'BB', action: 'call' },
        ],
        board: ['9h', '7h', '6c'],
        street: 'flop',
        effectiveStack: 95,
        potSize: 5,
        correctDecision: {
          action: 'Call',
          amount: '2.5 ante',
          reasoning: [
            'AK 同花听牌：已见 4 张红心，outs = 9 − 4 = 5',
            '双街约 30% + A/K 高张 Outs，隐含赔率极佳',
            '成同花是坚果（beats 葫芦），值得追逐',
          ],
        },
        commonMistake: {
          action: 'Fold（"outs 太少"）',
          reasoning: '短牌同花 outs 少但成牌是坚果，隐含赔率极佳，fold 浪费高价值听牌。',
          evLoss: '-1.5 ante',
        },
      },
    ],
    practice: {
      id: 'l4sd-nuts-equity-practice',
      questions: [
        {
          id: 'l4sd-nuts-equity-p1',
          difficulty: 'beginner',
          scenario: {
            heroHand: ['Ad', 'Kd'],
            heroPosition: 'BTN',
            previousActions: [
              { player: 'BTN', action: 'raise 2 ante' },
              { player: 'BB', action: 'call' },
            ],
            board: ['9d', '8d', '6h'],
            street: 'flop',
            potSize: 5,
            effectiveStack: 95,
            gameContext: { gameType: 'cash', tableDescription: '短牌现金桌' },
          },
          options: [
            { action: 'Fold', isCorrect: false, explanation: 'AK 同花听牌（outs 5）+ A/K 高张，价值高，fold 太弱。', evImpact: '-1.5 ante', evLoss: 1.5 },
            { action: 'Call 2.5 ante', isCorrect: true, explanation: '同花听牌 5 outs + 高张，隐含赔率极佳，跟注追坚果。', evImpact: '+1.2 ante', evLoss: 0 },
            { action: 'All-in', isCorrect: false, explanation: '深筹码听牌 All-in 过度，跟注或半诈唬加注即可。', evImpact: '-1.2 ante', evLoss: 1.2 },
          ],
          relatedLessonId: 'l4sd-nuts-equity',
        },
        {
          id: 'l4sd-nuts-equity-p2',
          difficulty: 'intermediate',
          scenario: {
            heroHand: ['Td', 'Jd'],
            heroPosition: 'BB',
            previousActions: [
              { player: 'BTN', action: 'raise 2 ante' },
              { player: 'BB', action: 'call' },
            ],
            board: ['8d', '9c', '6h'],
            street: 'flop',
            potSize: 5,
            effectiveStack: 95,
            gameContext: { gameType: 'cash', tableDescription: '短牌现金桌' },
          },
          options: [
            { action: 'Check-Fold', isCorrect: false, explanation: 'TJ 在 8-9-6 面有顺子听牌（7/Q 共 8 outs），fold 太弱。', evImpact: '-1.0 ante', evLoss: 1 },
            { action: 'Check-Raise 半诈唬', isCorrect: true, explanation: '顺子听牌 8 outs 双街约 46%（单街约 26%），x/r 半诈唬保护并施压。', evImpact: '+1.2 ante', evLoss: 0 },
            { action: 'All-in', isCorrect: false, explanation: '听牌 All-in 过度，x/r 建立优势即可。', evImpact: '-1.2 ante', evLoss: 1.2 },
          ],
          relatedLessonId: 'l4sd-nuts-equity',
        },
        {
          id: 'l4sd-nuts-equity-p3',
          difficulty: 'advanced',
          scenario: {
            heroHand: ['7h', '8h'],
            heroPosition: 'BTN',
            previousActions: [
              { player: 'BTN', action: 'raise 2 ante' },
              { player: 'BB', action: 'call' },
            ],
            board: ['9h', '6d', 'Js'],
            street: 'flop',
            potSize: 5,
            effectiveStack: 95,
            gameContext: { gameType: 'cash', tableDescription: '短牌现金桌' },
          },
          options: [
            { action: 'Check', isCorrect: false, explanation: '78 有顺子听牌（听 T，4 outs）+ 同花听牌（6 outs = 9−3 已见），应主动下注半诈唬。', evImpact: '-0.8 ante', evLoss: 0.8 },
            { action: 'Bet 2.5 ante（半池）', isCorrect: true, explanation: '顺子 + 同花多重听牌（约 9 个有效 outs），半池半诈唬，短牌成牌价值高。', evImpact: '+1.2 ante', evLoss: 0 },
            { action: 'All-in', isCorrect: false, explanation: '听牌 All-in 过度，半池建立优势即可。', evImpact: '-1.2 ante', evLoss: 1.2 },
          ],
          relatedLessonId: 'l4sd-nuts-equity',
        },
      ],
    },
  },
  {
    id: 'l4sd-blocker-bluff',
    level: 4,
    order: 3,
    title: '阻断牌诈唬',
    subtitle: '短牌强牌密集环境下的阻断牌价值与诈唬选择',
    duration: '8 min',
    objectives: [
      '说明短牌阻断牌价值被放大的原因（同花 beats 葫芦、对子密度高，阻断对手同花/对子组合影响巨大）',
      '判断三张同花面持 A♠ 时对手坚果同花组合归零，并区分持/不持 A♠ 对诈唬与抓诈决策的加权差异',
      '运用翻前 3-bet 的阻断选择（A6s 阻断 AA/AK、被 4Bet 概率下降），并判断阻断牌是「基础范围对了之后的锦上添花」',
    ],
    variant: 'short-deck',
    variantContext: { stackDepth: 100 },
    content: [
      { type: 'heading', content: '短牌阻断牌实战：从数组合到做决策' },
      {
        type: 'text',
        content:
          '把理论 T4〈挡牌效应〉的结论落到牌桌：短牌只有 36 张牌，你手里的两张牌占掉对手组合的比例比满员桌更大，所以同一手牌在短牌里“拿掉了什么”更值得算。实战里不必背结论，按固定动作走：先看自己手里有没有 A♠、有没有对子，再数对手范围里哪些强牌组合被你拿掉了，最后判断这些被拿掉的牌是否正好是对手用来跟注或反诈唬的牌。',
      },
      {
        type: 'key-point',
        content: '实战三步：① 找关键张（A♠、你持有的对子）→ ② 数被削掉的强组合 → ③ 判断对手范围还剩多少能跟注的牌。三张同花面持 A♠ 是最标准的练习场景。',
      },
      { type: 'heading', content: '例一：三张黑桃面，AA 该不该抓' },
      {
        type: 'text',
        content:
          '牌例：翻牌 K♠9♠6♠，你持 A♦A♣（无黑桃 A）。问题不是“AA 很强”，而是“对手下注范围里还有多少同花”。先看自己的两张牌：既没有 A♠，也没有黑桃，对手的 A♠X♠ 组合全部保留；再看对手范围，同花组合没有被你削掉，下注范围偏强，AA 抓诈唬的价值下降，倾向弃牌。反过来若你持 A♠（例如 A♠6♦），A♠X♠ 组合归零，对手只剩下中小同花，诈唬成功率上升。',
      },
      {
        type: 'example',
        content:
          '练习步骤（同一牌面换手牌重做）：牌面 K♠9♠6♠，对手在 BTN 下注。把 A♦A♣ 换成 A♠6♦，各问三个问题：我拿着 A♠ 吗？对手最强的同花组合还剩几个？对手范围内还有多少能跟注的牌？答案分别是“持 A♦A♣：没有，A♠X♠ 完整保留”“持 A♠6♦：拿着，A♠X♠ 为 0”。练习目标不是背“A♠ 好”，而是养成先数组合、再看下注范围的习惯。',
      },
      {
        type: 'example',
        content:
          '练习二（翻前 3-bet）：面对 BTN 开池，你（BB）考虑 3-bet 诈唬，比较 A♦6♦ 与 7♦6♦。逐项数：A♦6♦ 的 A 拿掉对手 AA 组合的一半（3 个 → 1 个），也拿掉一部分 AK，被 4-bet 时更少撞上最顶端的 AA/KK；7♦6♦ 不拿掉任何强组合，被 4-bet 更常遇到强牌。A6s 的优势来自阻断与可干净弃牌，不是牌力更强。',
      },
      {
        type: 'highlight',
        content: '常见误区：把阻断牌当成“万能钥匙”。持 A♠ 只是削掉对手一条强牌组合，并不代表对手没有同花；对手范围里仍有中小同花与暗三条。阻断牌只能在基础范围分析对了之后做微调。',
      },
      {
        type: 'pro-tip',
        content: '实战练习：每遇到两张以上同花公牌就花 10 秒数“自己手里是否握着该花色关键张”，并在复盘笔记里写下它改变了哪个决策。概念与完整推导回看理论 T4〈挡牌效应〉。',
      },
    ],
    quiz: [
      {
        id: 'l4sd-blocker-bluff-q1',
        question: '短牌中阻断牌的特殊价值源于：',
        options: ['同花价值极高（beats 葫芦）且对子密度高', '底池更大', '牌发得慢', '没有原因'],
        correctIndex: 0,
        explanation: '短牌同花价值极高（beats 葫芦）、对子密度高，阻断同花/对子的挡牌效果被放大。',
      },
      {
        id: 'l4sd-blocker-bluff-q2',
        question: '短牌三张黑桃面 K♠9♠6♠，你在 BB 持 A♠6♦，对手在 BTN 下注。与持 A♦A♣ 相比，A♠ 这手牌带来的实际变化是：',
        options: ['对手的组合数没有变化', '对手完全不可能有同花', '你的 A 高张本身已经成同花', 'A♠X♠ 坚果同花组合降为 0，对手范围顶端变薄，抓诈唬/反加更有利'],
        correctIndex: 3,
        explanation: '持 A♠ 使对手 A♠X♠ 坚果同花组合为 0，下注范围顶端变薄，抓诈唬或反加成功率上升；但对手仍有中小同花与暗三条等，A 高不等于成牌。持 A♦A♣ 时不阻断同花，应更谨慎。',
      },
      {
        id: 'l4sd-blocker-bluff-q3',
        question: '短牌翻前 3-bet 诈唬，为什么 A6s 优于 76s？',
        options: [
          'A6s 阻断 AA/AK，被 4Bet 概率下降',
          '76s 阻断更多强牌',
          'A6s 牌力更强',
          '没有区别',
        ],
        correctIndex: 0,
        explanation: 'A6s 的 A 阻断对手 AA/AK，降低被 4Bet 频率；76s 不阻断强牌，撞上 QQ+ 概率更高。',
      },
      {
        id: 'l4sd-blocker-bluff-q4',
        question: '短牌中阻断牌的适用边界是：',
        options: [
          '可以推翻任何基础分析',
          '是边缘局面的边际工具，需建立在正确基础范围之上',
          '只在翻前有效',
          '只用于跟注',
        ],
        correctIndex: 1,
        explanation: '阻断牌调整组合比例而非改写范围，基础范围正确时锦上添花，基础错误时无法救你。',
      },
      {
        id: 'l4sd-blocker-bluff-q5',
        question: '短牌翻牌 K♠9♠6♠，你在 BB 持 A♦A♣（无黑桃 A），BTN 下注 2/3 池。按阻断牌逻辑，下列决策顺序最合理的是：',
        options: [
          '先看自己有没有 A♠：没有 → 对手 A♠X♠ 组合完整保留 → AA 抓诈唬价值下降，倾向弃牌',
          'AA 是超对 → 无条件加注全下',
          '对手范围全是空气 → 无脑跟注三条街',
          '阻断牌只对诈唬有用，与抓诈唬无关',
        ],
        correctIndex: 0,
        explanation: '持 A♦A♣ 不握 A♠，对手 A♠X♠ 坚果同花组合全部保留，下注范围偏强；AA 只是对子，抓诈唬价值下降。阻断牌同时影响诈唬与跟注：能削掉对手强组合才利于跟注/加注。',
      },
    ],
    examples: [
      {
        id: 'l4sd-blocker-bluff-ex1',
        title: '短牌 A 高阻断同花的诈唬',
        heroHand: ['As', '6d'],
        heroPosition: 'BTN',
        previousActions: [
          { player: 'BTN', action: 'raise 2 ante' },
          { player: 'BB', action: 'call' },
        ],
        board: ['Ks', '9s', '6h'],
        street: 'flop',
        effectiveStack: 95,
        potSize: 5,
        correctDecision: {
          action: 'Bet',
          amount: '3.3 ante（2/3 pot）',
          reasoning: [
            '持 A♠ 阻断坚果同花 A♠X♠ 全部组合',
            '对手"最强牌"被证伪，诈唬成功率上升',
            '短牌同花价值高，阻断效果放大',
          ],
        },
        commonMistake: {
          action: 'Check',
          reasoning: '持 A♠ 阻断坚果同花，诈唬价值高，check 浪费阻断优势。',
          evLoss: '-1.0 ante',
        },
      },
    ],
    practice: {
      id: 'l4sd-blocker-bluff-practice',
      questions: [
        {
          id: 'l4sd-blocker-bluff-p1',
          difficulty: 'beginner',
          scenario: {
            heroHand: ['Ad', '6c'],
            heroPosition: 'BTN',
            previousActions: [
              { player: 'BTN', action: 'raise 2 ante' },
              { player: 'BB', action: 'call' },
            ],
            board: ['Qd', '8d', '6s'],
            street: 'flop',
            potSize: 5,
            effectiveStack: 95,
            gameContext: { gameType: 'cash', tableDescription: '短牌现金桌，两张方块' },
          },
          options: [
            { action: 'Check', isCorrect: false, explanation: 'A6 有同花听牌（6 outs = 9−3 已见）+ 高张，可半诈唬，check 太被动。', evImpact: '-0.8 ante', evLoss: 0.8 },
            { action: 'Bet 1.7 ante（1/3 pot）', isCorrect: true, explanation: 'A6 高牌 + 同花听牌（6 outs），1/3 池半诈唬，短牌成牌价值高。', evImpact: '+1.0 ante', evLoss: 0 },
            { action: 'All-in', isCorrect: false, explanation: 'A 高 All-in 过度，小注半诈唬即可。', evImpact: '-1.5 ante', evLoss: 1.5 },
          ],
          relatedLessonId: 'l4sd-blocker-bluff',
        },
        {
          id: 'l4sd-blocker-bluff-p2',
          difficulty: 'intermediate',
          scenario: {
            heroHand: ['As', '6s'],
            heroPosition: 'BB',
            previousActions: [
              { player: 'BTN', action: 'raise 2 ante' },
            ],
            street: 'preflop',
            potSize: 3,
            effectiveStack: 100,
            gameContext: { gameType: 'cash', tableDescription: '短牌现金桌，BTN 面对 3-bet 弃牌率高' },
          },
          options: [
            { action: 'Call', isCorrect: false, explanation: 'A6s 是标准 3-bet 诈唬牌，跟注浪费阻断优势。', evImpact: '+0.3 ante', evLoss: 0.3 },
            { action: '3-bet', isCorrect: true, explanation: 'A6s 阻断 AA/AK，BTN 弃牌率高，3-bet 诈唬标准。', evImpact: '+1.5 ante', evLoss: 0 },
            { action: 'Fold', isCorrect: false, explanation: 'A6s 有阻断价值 + 弃牌率支撑，fold 太紧。', evImpact: '-0.8 ante', evLoss: 0.8 },
          ],
          relatedLessonId: 'l4sd-blocker-bluff',
        },
        {
          id: 'l4sd-blocker-bluff-p3',
          difficulty: 'advanced',
          scenario: {
            heroHand: ['Kh', 'Qh'],
            heroPosition: 'BB',
            previousActions: [
              { player: 'BTN', action: 'raise 2 ante' },
              { player: 'BB', action: 'call' },
            ],
            board: ['9h', '7h', '6c'],
            street: 'flop',
            potSize: 5,
            effectiveStack: 95,
            gameContext: { gameType: 'cash', tableDescription: '短牌现金桌，三张红桃' },
          },
          options: [
            { action: 'Check-Call', isCorrect: false, explanation: 'KQ 同花听牌 + 高张，x/r 半诈唬更优。', evImpact: '+0.5 ante', evLoss: 0.5 },
            { action: 'Check-Raise 半诈唬', isCorrect: true, explanation: 'K♥ 阻断对手 K♥X♥ 同花，同花听牌 5 outs（9−4 已见），半诈唬保护。', evImpact: '+1.2 ante', evLoss: 0 },
            { action: 'Fold', isCorrect: false, explanation: 'KQ 同花听牌价值高，fold 太弱。', evImpact: '-1.5 ante', evLoss: 1.5 },
          ],
          relatedLessonId: 'l4sd-blocker-bluff',
        },
      ],
    },
  },
  // ===== GTO 与博弈论（短牌 L4 后半） =====
  {
    id: 'l4sd-gto-fundamentals',
    level: 4,
    order: 4,
    title: '短牌 GTO 基础',
    subtitle: '短牌博弈树差异、频率基准与 GTO 策略的适用边界',
    duration: '9 min',
    objectives: [
      '说明短牌 GTO 与标准德州的差异来源（对子密度高、同花价值大、听牌常见 → 均衡下注频率更高、极化更明显、尺度可更大）',
      '计算价值:诈唬比（满池 f = b/(1+2b) = 1/3 即 2:1、半池 25% 即 3:1）与 MDF（1/(1+b)，半池防 67%、满池防 50%），并说出短牌的调整点（价值下注可更大、诈唬密度可略高）',
      '判断「短牌 GTO 就是打得紧」是误读，并运用最小必要偏离纪律（幅度以对手修正后你仍不亏为限）',
    ],
    variant: 'short-deck',
    variantContext: { stackDepth: 100 },
    content: [
      { type: 'heading', content: '短牌 GTO 实战演练：用两个河牌牌例算频率' },
      {
        type: 'text',
        content:
          '理论 T5〈GTO 适配〉给出了平衡的推导，这一节只做一件事：把公式放进两个具体的河牌场景，自己算一遍，再去做练习。算完你应该能在桌上顺手给出：满池下注应有的诈唬占比、面对半池该守多少、看到对手偏离后该加多少诈唬。',
      },
      {
        type: 'key-point',
        content: '实战只记两条：满池下注价值:诈唬 = 2:1（诈唬 1/3），面对满池要守住 50%；半池下注价值:诈唬 = 3:1（诈唬 1/4），面对半池要守住 67%。数字算不准时先算底池赔率，再配诈唬。',
      },
      { type: 'heading', content: '牌例一：河牌底池 100，你下注 100' },
      {
        type: 'formula',
        content:
          '演练（满池下注 100 进 100）：\n\n对手跟注需要权益 = 100 ÷ (100 + 100 + 100) ≈ 33.3%\n让对手对跟注与弃牌无差别 → 下注范围中诈唬占 1/3、价值占 2/3（价值:诈唬 = 2:1）\n\n同一底池改为下注 50（半池）：\n对手跟注需要权益 = 50 ÷ (100 + 50 + 50) = 25%\n下注范围内价值:诈唬 = 3:1（诈唬占 1/4）\n\n反过来看防守：\n面对半池 MDF = 100 ÷ (100 + 50) ≈ 67%\n面对满池 MDF = 100 ÷ (100 + 100) = 50%\n\n（完整推导见理论 T5〈GTO 适配〉：v:b 比例中诈唬占 b/(1+2b)，MDF = 1/(1+b)。）',
      },
      {
        type: 'text',
        content:
          '演练步骤：在练习里遇到河牌下注，先写三行——底池多少、下注多少、对手跟注拿到的底池赔率；再写一行你下注范围里价值牌与诈唬牌各多少；最后检查诈唬占比是否等于对手跟注所需的赔率。重复两三次之后，比例会成为直觉。',
      },
      {
        type: 'example',
        content:
          '练习实例（牌例一续）：河牌你持同花（价值牌，能被更差的同花/三条跟注）与未中的顺子听牌（天然诈唬牌）。若只拿同花下满池，对手可以弃掉所有抓诈牌，价值下注得不到支付；若拿所有未中听牌都下注，对手随手跟注就赚。按 2:1 配：每 2 手价值牌配 1 手诈唬牌。',
      },
      {
        type: 'example',
        content:
          '练习二（对手只跟 25%）：河牌底池 100，你下注 100。对手理论上至少跟注 50% 才不让你随便诈唬；若他只跟 25%，你的诈唬有四分之三的时候直接拿下底池。训练动作：写出一个反制——提高诈唬比例（在原本 2:1 的范围里混入更多未中听牌），并设纪律上限：若对手把跟注率修正到 40%，你的下注组合仍然不亏，才继续加码。',
      },
      {
        type: 'highlight',
        content: '实战提醒：短牌 GTO 不是“打得紧”的借口。对子密度高、同花成牌强，均衡里高频下注与半诈唬很常见；但频率只在具体底池赔率下成立，不能脱离尺度背数字。',
      },
      {
        type: 'pro-tip',
        content: '练习路径：选一个短牌河牌节点，在求解器里只看三件事——下注尺度、下注范围里的价值:诈唬、过牌范围；然后关掉求解器，用 3 个自己的牌例重算一遍。完整概念与推导见理论 T5〈GTO 适配〉。',
      },
    ],
    quiz: [
      {
        id: 'l4sd-gto-fundamentals-q1',
        question: '短牌 GTO 与标准德州的核心差异是：',
        options: ['短牌更紧', '完全相同', '成牌价值高、听牌常见，下注范围更极化、尺度可更大', '短牌无 GTO'],
        correctIndex: 2,
        explanation: '短牌同花/顺子价值高、听牌常见，下注范围更极化、尺度可更大，频率基准调整。',
      },
      {
        id: 'l4sd-gto-fundamentals-q2',
        question: '短牌河牌底池 100，你计划下注 100（满池）。按均衡，你的下注范围中价值牌与诈唬牌应如何配比，才能让对手抓诈时无差别？',
        options: ['价值:诈唬 = 1:1', '价值:诈唬 = 3:1（诈唬占 1/4）', '全部价值牌下注，不诈唬', '价值:诈唬 = 2:1（诈唬占 1/3）'],
        correctIndex: 3,
        explanation: '满池下注给对手 100÷300 ≈ 33.3% 的跟注权益；你下注范围中诈唬占 1/3、价值占 2/3（价值:诈唬 = 2:1）时对手抓诈无差别。半池才是 3:1（诈唬占 1/4）。',
      },
      {
        id: 'l4sd-gto-fundamentals-q3',
        question: '短牌河牌底池 100，对手下注 50（半池），你计划只用 40% 的范围继续防守。按 GTO，正确的调整是：',
        options: ['范围合理：40% 正好是防守所需', '范围过窄：至少要用约 67% 的范围继续，否则对手任意诈唬自动盈利', '范围过宽：应把继续范围压缩到 33% 左右', '与 MDF 无关，只看自己这手牌的牌力'],
        correctIndex: 1,
        explanation: 'MDF = 1/(1+0.5) = 2/3 ≈ 67%。只防守 40% 意味着弃牌 60%，远高于半池诈唬保本的 33.3%，对手任意两张牌诈唬都自动盈利；应把继续范围扩到约 67%。',
      },
      {
        id: 'l4sd-gto-fundamentals-q4',
        question: '短牌河牌底池 100，你常下满池。观察对手面对大注只跟注 25%（均衡 50%）。按最小必要偏离纪律，你的正确处理是：',
        options: [
          '假装没看见，坚持 2:1 的均衡比例',
          '立刻把每手空气都下注——对手水平低，不需要纪律',
          '减少下注，只在有同花时下注',
          '上调满池诈唬比例，但以“对手把跟注修正到 40% 时你仍不亏”为上限',
        ],
        correctIndex: 3,
        explanation: '对手跟注不足、弃牌过多，你可以增收诈唬；但偏离幅度以对手修正后你仍不亏为限（例如跟注率回到 40% 时仍能盈利）。若把诈唬加到过半，对手全跟即可剥削你；均衡时让对手抓诈与弃牌无差别。',
      },
      {
        id: 'l4sd-gto-fundamentals-q5',
        question: '短牌转牌湿润面，有人说“短牌 GTO 就是打得紧”。下列理解正确的是：',
        options: ['GTO 就是翻前紧、翻后不诈唬', 'GTO 就是松，下注越多越好', '均衡包含高频下注与半诈唬，只是价值与诈唬保持对手无法反制的比例', '短牌听牌少，诈唬应比标准德州更少'],
        correctIndex: 2,
        explanation: '短牌对子密度高、同花成牌强、听牌不少，均衡下注范围更极化、尺度可更大；但本质仍是比例平衡，不是“打得紧”，也不是“随便松”。',
      },
    ],
    examples: [
      {
        id: 'l4sd-gto-fundamentals-ex1',
        title: '短牌均衡防守',
        heroHand: ['Td', '9d'],
        heroPosition: 'BB',
        previousActions: [
          { player: 'BTN', action: 'raise 2 ante' },
        ],
        street: 'preflop',
        effectiveStack: 100,
        potSize: 3,
        correctDecision: {
          action: 'Call',
          amount: '2 ante',
          reasoning: [
            'T9s 短牌可玩性好（成同花/顺子），是均衡防守范围成员',
            '面对 BTN 宽开池，跟注 EV 为正',
            'BB 翻后无位置，因此更依赖 T9s 这类可玩性高的同花连牌，而非被支配的高张',
          ],
        },
        commonMistake: {
          action: 'Fold（"T9s 太弱"）',
          reasoning: '短牌同花连牌价值高，T9s 是标准跟注牌，fold 太紧。',
          evLoss: '-1.0 ante',
        },
      },
    ],
    practice: {
      id: 'l4sd-gto-fundamentals-practice',
      questions: [
        {
          id: 'l4sd-gto-fundamentals-p1',
          difficulty: 'beginner',
          scenario: {
            heroHand: ['9c', '9d'],
            heroPosition: 'BB',
            previousActions: [
              { player: 'BTN', action: 'raise 2 ante' },
            ],
            street: 'preflop',
            potSize: 3,
            effectiveStack: 100,
            gameContext: { gameType: 'cash', tableDescription: '短牌现金桌' },
          },
          options: [
            { action: 'Fold', isCorrect: false, explanation: '99 是小对子里较强的一手，对 BTN 均衡开池直接弃牌太紧。', evImpact: '-1.0 ante', evLoss: 1 },
            { action: 'Call', isCorrect: true, explanation: '均衡防守：99 以最低成本跟注实现权益，但别把 17.1% 的命中率当成加钱理由——三条会被葫芦/同花（以及更大的三条）反超，实现价值下降，刻意 set mining 要收紧。', evImpact: '+1.0 ante', evLoss: 0 },
            { action: '3-bet', isCorrect: false, explanation: '99 可少量 3-bet 混合，但面对 BTN 均衡开池以跟注为主；无位置加注需更强阻断与弃牌率支撑。', evImpact: '+0.3 ante', evLoss: 0.3 },
          ],
          relatedLessonId: 'l4sd-gto-fundamentals',
        },
        {
          id: 'l4sd-gto-fundamentals-p2',
          difficulty: 'intermediate',
          scenario: {
            heroHand: ['Ah', 'Kh'],
            heroPosition: 'BB',
            previousActions: [
              { player: 'BTN', action: 'raise 2 ante' },
              { player: 'BB', action: '3-bet to 6 ante' },
              { player: 'BTN', action: 'call' },
            ],
            board: ['Kd', '8c', '6h'],
            street: 'flop',
            potSize: 13,
            effectiveStack: 90,
            gameContext: { gameType: 'cash', tableDescription: '短牌现金桌，3-bet 底池' },
          },
          options: [
            { action: 'Bet 4.3 ante（1/3 pot）', isCorrect: true, explanation: 'AK 顶对顶踢脚，短牌成牌价值高，IP 小注薄价值。', evImpact: '+2.0 ante', evLoss: 0 },
            { action: 'Check', isCorrect: false, explanation: '顶对顶踢脚应下注，check 太被动。', evImpact: '-1.0 ante', evLoss: 1 },
            { action: 'All-in', isCorrect: false, explanation: '干燥面顶对 All-in 过度，小注即可。', evImpact: '-0.5 ante', evLoss: 0.5 },
          ],
          relatedLessonId: 'l4sd-gto-fundamentals',
        },
        {
          id: 'l4sd-gto-fundamentals-p3',
          difficulty: 'advanced',
          scenario: {
            heroHand: ['Qs', 'Js'],
            heroPosition: 'BB',
            previousActions: [
              { player: 'BTN', action: 'raise 2 ante' },
              { player: 'BB', action: 'call' },
            ],
            board: ['Jd', '7c', '6h'],
            street: 'flop',
            potSize: 5,
            effectiveStack: 95,
            gameContext: { gameType: 'cash', tableDescription: '短牌现金桌' },
          },
          options: [
            { action: 'Check-Call', isCorrect: true, explanation: 'QJ 顶对，IP 跟注保留对手诈唬，干燥面控制底池。', evImpact: '+1.2 ante', evLoss: 0 },
            { action: 'Check-Raise', isCorrect: false, explanation: '顶对 x/r 赶走弱牌，干燥面应跟注控池。', evImpact: '-0.8 ante', evLoss: 0.8 },
            { action: 'Fold', isCorrect: false, explanation: 'QJ 顶对是强牌，fold 太弱。', evImpact: '-2.0 ante', evLoss: 2 },
          ],
          relatedLessonId: 'l4sd-gto-fundamentals',
        },
      ],
    },
  },
  {
    id: 'l4sd-solver-readout',
    level: 4,
    order: 5,
    title: 'Solver 结果解读',
    subtitle: '阅读短牌 Solver 输出并提炼为可执行的实战策略',
    duration: '9 min',
    objectives: [
      '列举短牌 Solver 输出的三个特征（下注范围更极化、尺度偏大、半诈唬频率高）与各自的成因',
      '运用解读三问（为何这个尺度？这手牌为何进下注范围？转牌后频率为何变？）与五步法提炼可复用原则',
      '判断转牌完成对手听牌时 Solver 下调开火频率的逻辑（牌面易手、对手能击败你的组合变多）',
    ],
    variant: 'short-deck',
    variantContext: { stackDepth: 100 },
    content: [
      { type: 'heading', content: '短牌 Solver：解读输出的方法论' },
      {
        type: 'text',
        content:
          'Solver（求解器）通过迭代逼近短牌均衡策略，输出每个节点上每手牌的动作频率与尺度。短牌 Solver 结果与标准德州有差异（范围更极化、下注尺度更大、半诈唬更多），解读的关键不是背频率，而是理解"为什么"。',
      },
      {
        type: 'key-point',
        content: '解读短牌 Solver 三问：为什么这个牌面用这个尺度？为什么这手牌进下注范围？为什么转牌后频率变了？理解结构，频率自然会记住。',
      },
      { type: 'heading', content: '短牌 Solver 输出特征' },
      {
        type: 'text',
        content:
          '短牌 Solver 输出的常见特征：(1) 下注范围更极化——强成牌 + 强听牌半诈唬，中间牌过牌；(2) 尺度偏大——湿润面 2/3 池以上保护成牌；(3) 半诈唬频率高——同花/顺子听牌价值大，被跟注有改进空间。识别这些特征，你就能把 Solver 输出转化为实战策略。',
      },
      {
        type: 'example',
        content:
          '实例：短牌 Solver 在翻牌 9♦8♣6♥（湿润面）输出：超对（KK/QQ）用 2/3 池以上下注保护，A 高与中小对子过牌，顺子/同花听牌混合半诈唬下注。理解后提炼为：湿润面强成牌大注保护、听牌半诈唬、中等牌过牌。这就是把 Solver 转化为可执行策略。',
      },
      {
        type: 'example',
        content:
          '实例二（转牌频率变化）：短牌 Solver 在转牌完成对手听牌时（如出同花/顺子面）下调开火频率。理解后提炼为：转牌河牌牌面易手时，即使你领先也要下调下注频率——因为对手范围里能击败你的组合变多了。',
      },
      {
        type: 'highlight',
        content: '反直觉点：Solver 不是"答案"，而是"坐标系"。背 Solver 频率会忘记，理解结构才能迁移到不同牌面。短牌高手的标志是"用 Solver 理解为什么"，而非"抄 Solver 怎么做"。',
      },
      {
        type: 'pro-tip',
        content: '解读 Solver 五步：(1) 看下注范围结构（价值/半诈唬/过牌比例）；(2) 看尺度分布（为何用这个尺度）；(3) 看街间变化（转牌河牌频率如何变）；(4) 提炼一条可复用原则；(5) 实战验证。每解读一个牌面，你的短牌框架就完整一分。',
      },
    ],
    quiz: [
      {
        id: 'l4sd-solver-readout-q1',
        question: '短牌 Solver 输出的常见特征是：',
        options: ['下注范围极化、尺度偏大、半诈唬频率高', '范围线性不极化', '尺度总是小注', '从无半诈唬'],
        correctIndex: 0,
        explanation: '短牌 Solver 输出范围极化、尺度偏大、半诈唬频率高，因成牌价值高、听牌常见。',
      },
      {
        id: 'l4sd-solver-readout-q2',
        question: '解读短牌 Solver 的核心是：',
        options: ['背每个频率', '忽略频率', '只抄尺度', '理解"为什么"（尺度/范围/街间逻辑）'],
        correctIndex: 3,
        explanation: '背频率会忘记，理解结构（为什么用这个尺度/这手进下注范围）才能迁移到不同牌面。',
      },
      {
        id: 'l4sd-solver-readout-q3',
        question: '短牌湿润面（9♦8♣6♥）Solver 对超对的输出是：',
        options: [
          '1/3 池小注',
          '2/3 池以上大注保护',
          '过牌',
          '弃牌',
        ],
        correctIndex: 1,
        explanation: '短牌湿润面超对用 2/3 池以上大注保护，让听牌付费。',
      },
      {
        id: 'l4sd-solver-readout-q4',
        question: '短牌 Solver 在转牌完成对手听牌时，开火频率会：',
        options: ['下调（牌面易手）', '上调', '不变', '消失'],
        correctIndex: 0,
        explanation: '转牌完成对手听牌时（牌面易手），对手范围里能击败你的组合变多，Solver 下调开火频率。',
      },
      {
        id: 'l4sd-solver-readout-q5',
        question: '把 Solver 输出转化为实战的正确方式是：',
        options: ['照抄每个频率', '忽略 Solver', '提炼可复用原则（如湿润面大注保护）并实战验证', '只看赢多少'],
        correctIndex: 2,
        explanation: '从 Solver 提炼"湿润面大注保护、听牌半诈唬、中等牌过牌"等原则并实战验证，是正确转化。',
      },
    ],
    examples: [
      {
        id: 'l4sd-solver-readout-ex1',
        title: '短牌湿润面 Solver 策略提炼',
        heroHand: ['Kc', 'Kd'],
        heroPosition: 'BTN',
        previousActions: [
          { player: 'BTN', action: 'raise 2 ante' },
          { player: 'BB', action: 'call' },
        ],
        board: ['9h', '8s', '6d'],
        street: 'flop',
        effectiveStack: 95,
        potSize: 5,
        correctDecision: {
          action: 'Bet',
          amount: '3.3 ante（2/3 pot）',
          reasoning: [
            '短牌 Solver 在湿润面对超对输出大注保护',
            'KK 在 9-8-6 面易被顺子/两对反超，2/3 池让听牌付费',
            '短牌成牌价值高，湿润面大尺度是 Solver 共识',
          ],
        },
        commonMistake: {
          action: 'Bet 1/3 pot',
          reasoning: '短牌湿润面小注给听牌太便宜，Solver 会大注保护，小注是标准德州惯性。',
          evLoss: '-0.8 ante',
        },
      },
    ],
    practice: {
      id: 'l4sd-solver-readout-practice',
      questions: [
        {
          id: 'l4sd-solver-readout-p1',
          difficulty: 'beginner',
          scenario: {
            heroHand: ['Ac', 'Kc'],
            heroPosition: 'BTN',
            previousActions: [
              { player: 'BTN', action: 'raise 2 ante' },
              { player: 'BB', action: 'call' },
            ],
            board: ['Qh', '8c', '6s'],
            street: 'flop',
            potSize: 5,
            effectiveStack: 95,
            gameContext: { gameType: 'cash', tableDescription: '短牌现金桌' },
          },
          options: [
            { action: 'Check', isCorrect: false, explanation: 'AK 高牌在干燥面有下注价值，check 太被动。', evImpact: '-0.8 ante', evLoss: 0.8 },
            { action: 'Bet 1.7 ante（1/3 pot）', isCorrect: true, explanation: '干燥 Q 高面，AK 高牌 + 后门改进，Solver 倾向小注半诈唬。', evImpact: '+1.0 ante', evLoss: 0 },
            { action: 'All-in', isCorrect: false, explanation: 'AK 高牌 All-in 过度。', evImpact: '-1.5 ante', evLoss: 1.5 },
          ],
          relatedLessonId: 'l4sd-solver-readout',
        },
        {
          id: 'l4sd-solver-readout-p2',
          difficulty: 'intermediate',
          scenario: {
            heroHand: ['Td', 'Jd'],
            heroPosition: 'BB',
            previousActions: [
              { player: 'BTN', action: 'raise 2 ante' },
              { player: 'BB', action: 'call' },
            ],
            board: ['6h', '9c', 'Qs'],
            street: 'flop',
            potSize: 5,
            effectiveStack: 95,
            gameContext: { gameType: 'cash', tableDescription: '短牌现金桌' },
          },
          options: [
            { action: 'Check-Fold', isCorrect: false, explanation: 'TJ 在 6-9-Q 面有顺子听牌（8/K 共 8 outs），Solver 会半诈唬，fold 太弱。', evImpact: '-1.0 ante', evLoss: 1 },
            { action: 'Check-Raise 半诈唬', isCorrect: true, explanation: 'TJ 有顺子听牌，Solver 倾向 x/r 半诈唬（成牌价值高）。', evImpact: '+1.2 ante', evLoss: 0 },
            { action: 'All-in', isCorrect: false, explanation: '听牌 All-in 过度，x/r 建立优势即可。', evImpact: '-1.2 ante', evLoss: 1.2 },
          ],
          relatedLessonId: 'l4sd-solver-readout',
        },
        {
          id: 'l4sd-solver-readout-p3',
          difficulty: 'advanced',
          scenario: {
            heroHand: ['Jd', 'Jc'],
            heroPosition: 'BTN',
            previousActions: [
              { player: 'BTN', action: 'raise 2 ante' },
              { player: 'BB', action: 'call' },
            ],
            board: ['7h', '8s', '9c'],
            street: 'flop',
            potSize: 5,
            effectiveStack: 95,
            gameContext: { gameType: 'cash', tableDescription: '短牌现金桌，极湿连接面' },
          },
          options: [
            { action: 'Bet 1.7 ante（1/3 pot）', isCorrect: false, explanation: '极湿面小注给听牌太便宜，Solver 会大注或 check。', evImpact: '-0.5 ante', evLoss: 0.5 },
            { action: 'Check', isCorrect: true, explanation: '极湿连接面（7-8-9）BB 坚果优势大，JJ 超对 Solver 常混合 check 控池。', evImpact: '+1.0 ante', evLoss: 0 },
            { action: 'All-in', isCorrect: false, explanation: '超对 All-in 过度。', evImpact: '-1.5 ante', evLoss: 1.5 },
          ],
          relatedLessonId: 'l4sd-solver-readout',
        },
      ],
    },
  },
];
