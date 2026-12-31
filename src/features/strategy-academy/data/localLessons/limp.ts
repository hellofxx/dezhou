import type { Lesson } from '../../types';

/**
 * P2-1.2 模块 1：Limp 局应对（3 课）
 *
 * 国内低级别现金桌最常见的结构——多人 Limp 入池。
 * 本模块讲解如何在 Limp 局中通过隔离加注、范围调整与多人底池策略获取盈利。
 */
export const LIMP_LESSONS: Lesson[] = [
  // ===== local-limp-intro =====
  {
    id: 'local-limp-intro',
    level: 7,
    order: 8,
    title: 'Limp 局的特点与挑战',
    subtitle: '国内低级别最常见的桌型，理解它才能盈利',
    duration: '8 min',
    objectives: [
      '复述 Limp 局的四个核心特征（多人底池频率高、100BB 无前注时 SPR 约 18-40、玩家被动少加注、抽水占比相对高）',
      '判断多人底池中顶对顶踢脚（TPTK）为何大幅贬值，并说出把多人底池当单挑打是最致命错误的原因',
      '列举 Limp 局的三大盈利来源（强牌隔离加注、投机牌便宜看翻牌、翻后精准剥削被动玩家）',
      '识别国内低级别 Limp 局的四大常见误区（跟注范围太宽、强牌不隔离、TPTK 大注打光、忽视抽水）',
    ],
    content: [
      { type: 'heading', content: '什么是 Limp 局？' },
      { type: 'text', content: '国内线下俱乐部和线上低级别（NL2-NL25）最常见的结构就是 Limp 局：翻前多人只跟注大盲而不加注，导致底池多人、底池相对有效筹码很小（SPR 高）、决策复杂。这与 GTO 教学中假设的"开牌-3-bet-弃牌"单挑场景截然不同。\n\n典型场景：UTG limp、MP limp、CO limp、BTN limp，到你在大盲只需补一个盲注就能看到 5 人底池的翻牌。' },
      { type: 'key-point', content: 'Limp 局的核心特征：①多人底池频率高；②底池小、SPR 通常较高（100BB 无前注、单 Limper 底池约 2.5-3.5BB 时 SPR 约 28-40；3-5 人入池约 3.5-5.5BB 时约 18-28），适合隐含赔率游戏；③玩家被动、少加注；④抽水占比相对高。这些特征要求你大幅调整标准 GTO 策略。' },
      { type: 'heading', content: 'Limp 局的盈利来源' },
      { type: 'text', content: '在 Limp 局中，盈利主要来自三个方面：\n\n1. 用强牌隔离加注（Isolate）：把多人底池压缩成单挑，让 Limp 玩家付出代价\n2. 用投机牌便宜看翻牌：同花连牌、小对子在多人底池有更高隐含赔率\n3. 翻后精准剥削：Limp 玩家通常翻后被动，应以价值下注为主、减少诈唬（他们跟注宽、弃牌少）' },
      { type: 'heading', content: '常见误区' },
      { type: 'text', content: '国内低级别玩家在 Limp 局最常犯的错误：\n\n• 用太宽的范围跟注 Limp（如 K5o、96o 这种垃圾牌也补一脚）\n• 强牌不隔离加注，AA/KK 也跟着 Limp，结果被多人底池反超\n• 翻后用顶对弱踢脚在多人底池大注打光，忽视多人底池顶对贬值\n• 忽视抽水，长期打小底池被抽水吃光' },
      { type: 'highlight', content: 'Limp 局最致命的错误：把多人底池当单挑打。多人底池中顶对顶踢脚（TPTK）的价值大幅下降，必须收紧价值范围。' },
      { type: 'pro-tip', content: '在 Limp 局中，位置的价值更高。BTN 或 CO 可以用更宽的范围 Limp behind（跟着 Limp），因为翻后可以最后行动，剥削被动玩家更高效。' },
    ],
    quiz: [],
  },

  // ===== local-limp-isolate =====
  {
    id: 'local-limp-isolate',
    level: 7,
    order: 9,
    title: '隔离加注（Isolate）策略',
    subtitle: '用强牌把 Limp 玩家单独拎出来打',
    duration: '9 min',
    objectives: [
      '说明隔离加注的三大目标（建立底池获取强牌价值、减少对手人数提升胜率、获取翻后 C-Bet 主动权）',
      '给出面对单人/两人/三人 Limp 的隔离加注尺度（4-5BB / 6-7BB / 8-10BB），并说明为何要大于标准 GTO 尺度',
      '区分适合隔离加注的价值范围（TT+、AQ+、KQs）与形态范围（A2s-A5s、56s-9Ts），并识别不适合隔离的中等牌力与垃圾牌',
      '判断连续 3 次隔离都被多人跟注时的调整方向（收紧隔离范围、加大尺度或转用 Limp behind）',
    ],
    content: [
      { type: 'heading', content: '为什么要隔离加注？' },
      { type: 'text', content: '当有人 Limp 时，他们通常持有宽而弱的范围（任意两张同花、连牌、小对子、甚至 K5o 这种垃圾）。如果你手持强牌（如 AQ+、TT+）只跟着 Limp，结果是 5 人底池，你的强牌优势被稀释。\n\n隔离加注的目的：把多人底池压缩成单挑或 Heads-Up，让你在翻后用位置和牌力优势压制对手。' },
      { type: 'key-point', content: '隔离加注的三大目标：①建立底池（强牌价值）；②减少对手人数（提升胜率）；③获取主动权（翻后 C-Bet 优势）。' },
      { type: 'heading', content: '隔离加注的尺度' },
      { type: 'text', content: '国内 Limp 局的隔离加注尺度需要比标准 GTO 更大：\n\n• 单人 Limp：加注到 4-5BB（标准是 3-4BB）\n• 两人 Limp：加注到 6-7BB\n• 三人 Limp：加注到 8-10BB\n\n原因：Limp 玩家的跟注范围太宽，小加注无法把他们赶走。加大尺度既能减少跟注人数，又能用强牌建立更大底池获取价值。' },
      { type: 'example', content: '示例牌局：NL25 现金桌，100BB 有效\nUTG limp（VPIP 45 的跟注站），MP limp，CO fold\n你在 BTN 持有 A♠K♥\n\n正确做法：加注到 6BB（隔离两个 Limp 玩家）\n• UTG 跟注（范围宽，常见）\n• MP 弃牌（理想结果）\n• 翻后 heads-up，你用 AK 在 BTN 后位 C-Bet\n\n错误做法：跟着 Limp，5 人底池看翻牌，AK 价值被稀释' },
      { type: 'heading', content: '隔离加注的范围' },
      { type: 'text', content: '适合隔离加注的牌：\n• 价值范围：TT+、AQ+、KQs（强牌想建立底池）\n• 形态范围：A2s-A5s、56s-9Ts（投机牌但有同花潜力）\n\n不适合隔离加注的牌：\n• 中等牌力：AT、KJ、QT（隔离后被 4-Bet 或跟注后处于劣势）\n• 垃圾牌：K5o、96o、72o（没有任何理由加注）' },
      { type: 'highlight', content: '隔离加注失败的情况：如果连续 3 次隔离都被多人跟注，说明桌风太松，应该收紧隔离范围、加大尺度，或转用 Limp behind 策略用投机牌便宜看翻牌。' },
      { type: 'pro-tip', content: '隔离加注后翻牌若 miss（如 AK 翻牌 7♠8♦2♣），不要默认高频 C-Bet。Limp 玩家常是跟注站（Fold to C-Bet 仅 15-25%），诈唬长期负 EV；应 check 保留免费牌，或只针对能弃牌的紧弱玩家做 1/3 池小注。' },
    ],
    quiz: [],
  },

  // ===== local-limp-multiway =====
  {
    id: 'local-limp-multiway',
    level: 7,
    order: 10,
    title: '多人 Limp 底池的翻后应对',
    subtitle: '4-5 人底池中如何调整 C-Bet 与价值范围',
    duration: '10 min',
    objectives: [
      '比较 TPTK 在 3 人底池（胜率约 40-50%）与 5 人底池（约 20-25%）的价值差异，判断多人底池必须收紧价值范围',
      '给出多人底池 C-Bet 频率区间（4+ 人约 30-40%、3 人约 40-50%、单挑约 60-70%），并区分应该 C-Bet 与不该 C-Bet 的场景',
      '列出多人底池多条街价值下注的牌力门槛（4 人底池两对起、5+ 人底池三条起、TPTK 只值一条街）',
      '运用"加注即两对+"黄金法则判断国内 Limp 玩家在多人底池加注的含义，并说出听牌隐含赔率在多人底池为何极佳',
    ],
    content: [
      { type: 'heading', content: '多人底池的本质变化' },
      { type: 'text', content: '当 4-5 人看到翻牌时，发生根本性变化：\n\n• 顶对价值大幅贬值：3 人底池顶对胜率约 40-50%，5 人底池降到约 20-25%\n• 听牌价值上升：同花/顺子听牌在多人底池赔率极佳\n• C-Bet 成功率骤降：单挑 C-Bet 成功率约 50%，5 人底池降到 25%\n• 强牌组合更可能：多人中"两对+"概率显著上升' },
      { type: 'key-point', content: '多人底池策略原则：①收紧价值范围（顶对不再值三条街）；②减少 C-Bet 诈唬（成功率低）；③用听牌便宜看翻牌（隐含赔率好）。' },
      { type: 'heading', content: 'C-Bet 策略调整' },
      { type: 'text', content: '多人底池的 C-Bet 频率应大幅降低（4+ 人约 30-40%、3 人约 40-50%、单挑约 60-70%）：\n\n应该 C-Bet 的场景：\n• 你持有真正的强牌（两对+）→ 价值 C-Bet\n• 牌面干燥（如 K82r）且你击中顶对 → 价值 C-Bet\n• 你是翻前加注者且 heads-up 后位 → 可以选择性 C-Bet\n\n不该 C-Bet 的场景：\n• 牌面湿润（如 T♥9♥8♠）多人底池 → 太容易被加注\n• 你完全 miss 且有多个跟注站 → 诈唬成功率低\n• 中等牌力（顶对弱踢脚）多人底池 → 控制底池更优' },
      { type: 'example', content: '示例牌局：NL10，4 人底池，BB 翻前 Limp behind\n你持有 8♠9♠ 在 BB，UTG/MP/BTN 都 Limp，你 check\n翻牌：7♠T♠2♦\n\n分析：\n• 你持有 OESD + 同花听牌（共 15 outs：顺子缺 6/J 各 4 张、同花缺 9 张黑桃，重叠 6♠/J♠ 不重复计）\n• 4 人底池，C-Bet 价值低（你不是翻前加注者）\n• 但你可以 check-raise 偷取底池\n\n正确做法：check，若有人下注 1/2 pot 则加注（半诈唬，大量 outs 支撑）\n错误做法：主动 donk bet，暴露牌力且面临多人加注风险' },
      { type: 'heading', content: '价值下注范围调整' },
      { type: 'text', content: '多人底池中价值下注需要的牌力门槛：\n• 4 人底池：两对起才能多条街价值下注\n• 5+ 人底池：三条起才值得多条街价值\n• 顶对顶踢脚：只能在翻牌下一条街价值，转牌后控制底池\n• 听牌成牌：成花/成顺后可以多条街价值下注\n\n记住：多人底池中"奇怪的两对"（如 87s 在 8-7-2 翻牌）非常常见，TPTK 不再安全。' },
      { type: 'highlight', content: '多人 Limp 底池的黄金法则：当有人主动加注时，几乎可以确定他持有两对或更好的牌。国内 Limp 玩家极少诈唬，加注即代表强牌。' },
      { type: 'pro-tip', content: '在多人底池中，听牌的隐含赔率极佳。如果你在 BB 持有 5♠6♠，UTG/MP/CO 三人 Limp、SB 弃牌，你只需 check 补 1BB 就能看 4.5BB 底池（0.5+1+3），击中同花后可赢 30-50BB，这种投入产出比远胜单挑场景。' },
    ],
    quiz: [],
  },
];
