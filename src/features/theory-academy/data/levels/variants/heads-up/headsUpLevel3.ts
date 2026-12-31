import type { TheoryLevelInfo } from '../../../../types';
import type { PokerVariant } from '@/shared/types/elo';
import { headsUpRules } from '../variantRules';

const variant: PokerVariant = 'heads-up';

export const HEADS_UP_LEVEL_3: TheoryLevelInfo = {
  id: 't3hu',
  level: 3,
  tier: 'basic',
  title: '单挑位置与起手牌',
  description: '精通 SB/BB 位置的差异策略',
  icon: 'userRound',
  variant,
  unlockRequirement: '完成 T2HU 全部章节',
  practiceRecommendations: {
    lessons: [
      { id: 'l4hu-bn-opening', title: '按钮位开局加注' },
      { id: 'l3hu-bb-defense', title: 'BB 防守' },
    ],
    trackId: undefined,
  },
  chapters: [
    {
      id: 't3hu-sb-strategy',
      level: 3,
      order: 1,
      title: 'SB 位置策略',
      subtitle: '翻前 limp 范围与按钮位结构',
      duration: '15 min',
      eloDimension: 'preflop',
      objectives: [
        '理解单挑 SB 的结构独特性——SB 兼按钮位、只放 0.5BB 小盲（不是额外 Ante），翻前先行动、翻后最后行动，与满员桌 SB 完全相反',
        '掌握 SB 开池尺度的数学：按增量风险口径计算盈亏平衡弃牌率与 MDF，理解 min-raise 为何是单挑主武器',
        '学会划分 limp 叠与 raise 叠，理解单挑 limp 的 GTO 合理性及随对手的调整条件',
      ],
      content: [
        { type: 'heading', content: '从标准 6-max 到单挑：先校准这四条规则' },
        {
          type: 'text',
          content:
            '标准 6-max 的通用工具可以直接带进单挑，但桌上的人数和位置结构变了，先把四条结构事实校准到位：① 盲注结构——每手只有 SB 放 0.5BB 小盲、BB 放 1BB 大盲，翻前底池 1.5BB；SB 兼按钮位，不另收 Ante。② 行动顺序——翻前 SB 先行动、BB 后行动；翻后每条街都是 BB 先行动、SB 最后行动（有位置）。③ 范围宽度——两人桌里每手不是 SB 就是 BB，只需打败一个对手；可玩起手牌从 6-max 的 15%-20% 放宽到 50% 以上，SB 开池约 80% 的手牌，BB 防守 60% 以上；对手的范围越宽，你的牌越该往前打。④ 每手牌权益——同一手牌在单挑里的胜率通常更高：少一个对手就少一份被压制、被反超的概率，Outs 更干净，成牌更常赢；但底池通常更小、支付密度更低。',
        },
        {
          type: 'key-point',
          content:
            'L1/L2 的通用工具——EV 三分支、底池赔率、所需胜率、Outs 与波动公式——在单挑里全部继续有效；必须重估的只有位置与范围：位置看“翻前 SB 先、翻后 SB 最后”，范围看“对手只有一个人、范围宽得多”。每一章开打前，先回到这四条结构事实校准一次。',
        },
        { type: 'heading', content: '单挑 SB：翻后最后行动的唯一玩家' },
        {
          type: 'text',
          content:
            '满员桌的 SB 是全桌最惨的位置：翻前倒数第二个行动、翻后永远无位置、被迫投入盲注却几乎无翻后优势。单挑的 SB 则完全不同——SB 兼按钮位，只放 0.5BB 小盲（不是额外 Ante）；这 0.5BB 只按小盲收取，一旦投入就成为底池中已沉没的成本。两个结构事实叠加，让单挑 SB 成为翻前最先表态、翻后却握着全部信息的位置：翻前你必须先行动，翻后每一街都是 BB 先动、你最后决定。理解这个双重身份，是本章所有策略的起点。（概念源自：《Heads-Up No-Limit Hold’em》Collin Moshman Ch.3 翻前策略；《Easy Game》Andrew Seidman Ch.4 位置）',
        },
        {
          type: 'key-point',
          content:
            '单挑中 SB 兼按钮位，放的是 0.5BB 小盲，不是额外 Ante；这 0.5BB 投入后就是底池的一部分，也是已沉没的成本。翻后你最后行动——这是满员桌 SB 梦寐以求的待遇，代价是翻前必须先表态（位置反转，详见本级『位置反转』章）。',
        },
        { type: 'heading', content: '开池尺度：min-raise 是主武器' },
        {
          type: 'formula',
          content:
            'SB min-raise 到 2BB 的数学（SB 已投 0.5，额外风险 1.5BB；BB 已投 1，可弃牌或再补 1）：\n\n纯偷盲模型（以 SB 直接弃牌为基准，0.5BB 小盲已沉没）：SB 额外风险 1.5BB，BB 弃牌则赢得整个 1.5BB 底池\nEV(raise) = f×1.5 − (1−f)×1.5（f = BB 弃牌率）\n盈亏平衡：f×1.5 = (1−f)×1.5 → f = 50%\n即 BB 弃牌率超过 50% 时，SB 用任意两张牌 min-raise 的纯偷盲部分开始盈利；\n等价地，BB 的最小防守频率 MDF = 1 − 50% = 50%。\n\n开池尺度对比（SB 额外风险 → 盈亏平衡弃牌率）：\nmin-raise 2BB：1.5BB → 1.5÷3 = 50%\n2.5BB：2BB → 2÷3.5 ≈ 57.1%\n3BB：2.5BB → 2.5÷4 = 62.5%\n\n结论：尺度越小，自动盈利的门槛越低；单挑中 BB 实际防守 60%-70% 以上（弃牌仅 30%-40%），min-raise 的纯偷盲部分为负——盈利的大头在翻后。（概念源自：《Applications of No-Limit Hold’em》Matthew Janda Ch.3 盲注博弈；《Heads-Up No-Limit Hold’em》Collin Moshman Ch.3 翻前策略）',
        },
        {
          type: 'text',
          content:
            '为什么单挑开池以 min-raise 为主？三点：(1) 偷盲门槛低——2BB 只需 50% 弃牌率，而单挑 BB 面对 min-raise 的真实弃牌率只有约 30%-40%，纯偷盲几乎不盈利，所以开池的价值不在偷盲而在翻后，尺度越小翻后越容易控池；(2) 大尺度在单挑是"自我惩罚"——BB 的跟注范围随尺度收窄，你花 3BB 只换来一个更强的跟注范围；而你翻后虽握着位置，用宽范围去打大底池，位置优势也补不回范围劣势的代价，这远高于满员桌；(3) 频率与平衡——min-raise 让你能用约 80% 的手牌开池，范围足够宽才能覆盖翻后的各种牌面。满员桌"偷盲要加大尺度"的经验在单挑要反过来用：尺度服务于翻后，而不是服务于偷盲。',
        },
        {
          type: 'text',
          content:
            '单挑 SB 的 limp 是满员桌教条的例外。满员桌 SB 几乎从不 limp，因为 limp 后面对多人加注会失去位置、被动进池，且放弃 Fold Equity；但单挑中三条理由让 limp 成为 GTO 合理选项：(1) 赔率——补 0.5 看 1.5 的底池，所需胜率仅 25%，任何牌对 BB 的宽范围都接近甚至超过这条线；(2) 结构——BB 翻前最后行动，limp 后 BB 只能 check 或 raise（isolate），而你的翻后按钮位由规则决定、不会因为改成 limp 而丢失；(3) 范围保护——limp 范围混入 AA/KK 等强牌，BB 就不能对 limp 无脑 isolate。求解器显示单挑 SB 会以约 20%-30% 的频率选择 limp（随筹码深度与对手调整），其余以 min-raise 为主。（概念源自：《Modern Poker Theory》Michael Acevedo Ch.3 翻前玩法与 limp 混合；《Heads-Up No-Limit Hold’em》Collin Moshman Ch.3 翻前策略）',
        },
        {
          type: 'example',
          content:
            '实例：单挑 100BB 深，你（SB）持 A♠5♠。先给牌分档：强成牌（JJ+、AK）进 raise 叠，靠价值与偷盲双重收益；投机牌（小对子、同花连张、A5s 类）在 limp 叠与 raise 叠之间混合；垃圾牌（K8o、Q6o）直接弃牌。A5s 的归属取决于 BB 的 3-bet 频率：BB 3-bet 约 15% 时，A5s 被 3-bet 的概率约 15%，被 3-bet 后 A5s 通常只能弃牌——min-raise 的 EV 被侵蚀约 0.15×1.5 ≈ 0.23BB，此时把 A5s 放进 limp 叠更划算；BB 3-bet 低于 8% 时，A5s 的阻断价值（对手更少 AA/AK）和翻后坚果听牌潜力让 min-raise 成为更优选择。同一手牌，对手的 3-bet 频率决定它的归属——这是"范围随对手移动"的第一次实战。',
        },
        {
          type: 'example',
          content:
            '实例二：你（SB）持 7♥6♥，100BB 深。对手是跟注站（翻后几乎不弃牌）：min-raise 的偷盲 EV = 0.35×1.5 − 0.65×1.5 ≈ −0.45BB（纯偷盲口径），而 limp 后 76s 对 BB 随机范围约有 43% 胜率，深筹码下中顺子/同花对手照单全收——limp 进翻牌（甚至直接弃掉边缘牌）明显优于 raise。换一个对手：BB 是 nit（弃牌率约 70%），min-raise 的偷盲 EV = 0.7×1.5 − 0.3×1.5 = +0.6BB，此时 76s 也值得 raise。同一手 76s，跟注站面前 limp、nit 面前 raise——单挑 SB 的尺度与行动不是固定的，而是对 BB 防守频率的直接响应。',
        },
        {
          type: 'highlight',
          content:
            '反直觉点："limp 是软弱行为、永远错误"是满员桌的教条，直接搬进单挑会持续损失 EV。单挑 SB 的 limp 拥有 GTO 依据：补注赔率 25%（补 0.5BB 看 1.5BB 底池）、翻后按钮位不受影响、范围保护三合一。真正的错误不是 limp 本身，而是"limp 范围里没有强牌"——那才会被 BB 无脑 isolate。',
        },
        {
          type: 'pro-tip',
          content:
            'SB 开池速记三叠：raise 叠（JJ+、AK、A5s 等阻断牌）、limp 叠（中小对子、同花连张、弱同花 Ax）、弃牌叠（K8o 以下的垃圾）。每 50 手检查一次：你的 limp 叠里是否混入了足够强牌？BB 的 3-bet 是否正在把你赶出 raise 叠？两个答案决定下一轮的频率调整。',
        },
      ],
      quiz: [],
      variant,
      variantRules: headsUpRules,
    },
    {
      id: 't3hu-bb-defense',
      level: 3,
      order: 2,
      title: 'BB 位置防守',
      subtitle: '应对 SB 的激进攻击',
      duration: '15 min',
      eloDimension: 'preflop',
      objectives: [
        '理解单挑 BB 的赔率优势如何把满员桌的亏损位变成盈利位，并认识翻后无位置所需的补偿',
        '按增量风险口径掌握 MDF 的计算，区分防守底线与最优防守频率，理解 60%+ 防守的数学依据',
        '学会跟注防守与 3-bet 防守的划分，掌握面对 SB limp 的 isolate 策略',
      ],
      content: [
        { type: 'heading', content: 'BB：单挑中最赚钱的位置' },
        {
          type: 'text',
          content:
            '满员桌的 BB 是长期亏损位：翻前最后行动是唯一的慰藉，翻后永远无位置让 85%-92% 的权益实现率成为常态。单挑的 BB 保留了翻前最后行动的权利，且自己已投的 1BB 成为死钱，跟注价格因此极低；但翻后最先说话的是 BB，SB 在翻后最后说话（按钮位）。所以单挑 BB 的盈利来自赔率与范围宽度，而不是翻后位置：BB 在翻前最后行动，却买不到翻后的位置，每街都要先表态，必须用 check-raise 杠杆与更宽的防守来补偿这段劣势。（概念源自：《Heads-Up No-Limit Hold’em》Collin Moshman Ch.2 位置与权益；《Easy Game》Andrew Seidman Ch.4 位置）',
        },
        {
          type: 'formula',
          content:
            'BB 面对 SB 开池的防守底线（MDF）：统一按增量风险口径\n\n单挑中 SB 已投 0.5BB 小盲，开池加注到 X BB 时 SB 的额外风险 R = X − 0.5；底池 1.5BB 是双方盲注之和。\nSB 自动盈利所需弃牌率 f* = 额外风险 ÷（额外风险 + 底池）= R ÷ (R + 1.5)\nBB 的最小防守频率 MDF = 1 − f* = 底池 ÷（底池 + 额外风险）= 1.5 ÷ (1.5 + R)\n\n逐一计算：\nSB 开池 2BB（min-raise，额外风险 1.5BB）：f* = 1.5 ÷ (1.5+1.5) = 50% → MDF = 50%\nSB 开池 2.5BB（额外风险 2BB）：f* = 2 ÷ (2+1.5) ≈ 57.1% → MDF ≈ 42.9%\nSB 开池 3BB（额外风险 2.5BB）：f* = 2.5 ÷ (2.5+1.5) = 62.5% → MDF = 37.5%\n\n结论：同一个增量风险模型覆盖所有开池尺度——SB 开池 2BB 时 BB 的防守底线是 50%、2.5BB 约 42.9%、3BB 是 37.5%，即底线随尺度从 50% 降到 37.5%（约 37.5%-50%）。低于这个底线，SB 用任意两张牌开池的纯偷盲部分就自动盈利。（概念源自：《Applications of No-Limit Hold’em》Matthew Janda Ch.3 盲注博弈与 MDF；《Heads-Up No-Limit Hold’em》Collin Moshman Ch.3 翻前赔率计算）',
        },
        {
          type: 'text',
          content:
            '但 MDF 只是"阻止自动盈利"的底线，不是最优防守频率。求解器中单挑 BB 面对 SB 开池的实际防守约 60%-70%（跟注约 35%-50% + 3-bet 约 15%-25%），远高于面对对应尺度的 37.5%-50% 底线（2BB 为 50%、2.5BB 约 42.9%、3BB 为 37.5%），原因有三：(1) 底池里已注的钱——SB 已投的 0.5BB 小盲让跟注价格便宜，面对 min-raise 只需再跟 1BB，所需胜率 = 跟注额 ÷（当前底池 + 对手下注 + 跟注额）= 1 ÷ (1.5 + 1.5 + 1) = 1 ÷ 4 = 25%（当前底池 1.5 里含 BB 自己已投的 1BB，它是死钱但仍在分母中，不可剔除）；同一结论可由 t2hu 的 EV(call) = E×(P+B) − (1−E)×B 复算：P = 对手总投入 2BB、B = 你的跟注额 1BB，令 EV=0 得 E = B ÷ (P + 2B) = 1 ÷ (2 + 2) = 25%；(2) SB 范围宽且弱——单挑 SB 开池约 80% 的手牌，BB 的弱牌对宽范围的胜率天然高，压过 25% 的跟注线并不困难；(3) MDF 模型把"继续"的 EV 记为零，可 BB 只要在翻后利用先行动权（check-raise 与 check-call）实现一部分权益，跟注就转为正 EV。代价也写在结构里：BB 在翻后 OOP，权益要打折实现，所以防守要比满员桌更宽才划得来。MDF 回答"最少防守多少"，死钱与对手范围回答"还能多防守多少"——单挑 BB 的 60%+ 是这两者之和。',
        },
        {
          type: 'key-point',
          content:
            '单挑 BB 的"60%+ 防守"是赔率换来的防守：你在翻前最后行动、且已投的盲注是死钱，用边缘牌跟注的代价远低于满员桌。把满员桌"BB 只能打紧"的直觉搬进单挑，等于把这条便宜的跟注线白白扔掉。',
        },
        { type: 'heading', content: '跟注 vs 3-bet：防守的两条腿' },
        {
          type: 'text',
          content:
            '面对 SB 开池，BB 的防守范围分两叠。跟注叠：中小对子（22-TT）、同花连张（65s 以上）、弱 A 同花（A2s-A9s）、弱 K 同花（K6s-K9s）——这些牌靠便宜的赔率与隐含赔率实现权益，跟注不摊牌也能赢。3-bet 叠分两层：价值层（JJ+、AK，对 SB 宽范围领先明显，打价值也压缩 SB 的偷盲频率）与诈唬层（A5s、A4s、K8s 等带阻断牌的组合——阻断 AA/KK/AK，让 SB 更难反加）。面对 3-bet，SB 可选择跟注（有位置、合适赔率时）、4-bet 或弃牌，视手牌与深度而定；因此 BB 的 3-bet 诈唬层应选被跟注也有可玩性、被 4-bet 能干净弃牌的组合，并按 SB 的跟注/4-bet 频率调整诈唬比例。Gap Concept 在单挑 BB 的修正：满员桌跟注加注需要更强牌（Gap），但单挑 BB 已投 1BB 死钱、跟注价格极低，可以大幅突破 Gap——这就是 BB 防守 60%+ 与满员桌 BB 防守 25%-50% 的差距来源。（概念源自：《The Theory of Poker》David Sklansky Ch.2-3 Gap Concept；《Heads-Up No-Limit Hold’em》Collin Moshman Ch.3 翻前策略）',
        },
        {
          type: 'example',
          content:
            '实例：单挑 100BB 深，SB min-raise 到 2BB，你（BB）持 K♠7♠。K7s 是求解器 BB 跟注范围的典型边缘牌：跟注 1BB，跟注后总底池 = SB 2 + BB 已投 1 + 你的跟注 1 = 4BB，所需胜率 = 1 ÷ 4 = 25%（通式：跟注额 ÷（当前底池 1.5 + 对手下注 1.5 + 自己跟注 1））；K7s 对 SB 约 80% 的开池范围胜率约 48%——富余约 23 个百分点。翻后你先行动（OOP）：翻牌出 K 可薄价值，出同花/顺子听牌可便宜追，完全 miss 可放弃。弃牌等于放弃 25% 赔率下可争夺的 48% 权益——这是单挑 BB 最典型的错误：把满员桌"K7s 是烂牌"的记忆带进来。满员桌面对 UTG 开局 K7s 确实是弃牌，但单挑面对 SB 的 80% 范围，它是 +EV 的跟注。',
        },
        {
          type: 'example',
          content:
            '实例二（isolate）：SB limp（补 0.5 看翻牌），你（BB）持 A♠8♠，100BB 深，SB 面对加注弃牌约 55%。isolate 加注到 4BB：EV ≈ 0.55×1.5（对手弃牌赢死钱）+ 0.45×(+0.5)（被跟注后主动权与范围优势约 +0.5BB）≈ +1.05BB；而 check 的 EV 只有约 +0.7BB（底池小、让 SB 免费实现弱范围）。isolate 比 check 多赚约 0.35BB。但注意：isolate 不是偷盲——SB 的 limp 已经暴露弱范围，你的加注是在"惩罚弱范围 + 夺取主动权"，被跟注后 A8s 的摊牌价值让你翻后游刃有余。对手 limp-fold 频率越高，isolate 的频率就该越高。',
        },
        {
          type: 'highlight',
          content:
            '反直觉点：BB 防守 60%+ 不等于"跟注站"。真正的跟注站没有 3-bet 叠、没有隔离加注——而单挑 BB 的 60% 由跟注、3-bet 价值、3-bet 诈唬三部分构成，每一部分都随 SB 的倾向移动。防守的宽度与防守的被动是两回事。',
        },
        {
          type: 'pro-tip',
          content:
            'BB 防守速查三步：(1) 报底池赔率——SB 开池 2BB 时跟注线 25%（再跟 1BB ÷ 跟注后总池 4BB），3BB 时 33.3%（再跟 2BB ÷ 跟注后总池 6BB）；(2) 分叠——便宜赔率跟注叠、强成牌价值 3-bet、阻断牌诈唬 3-bet；(3) 看 SB——弃牌多的 SB 提高 3-bet 频率，limp 多的 SB 提高 isolate 频率，3-bet 多的 SB 收窄跟注叠。三步走完，60% 的防守就是有结构的选择，而不是"舍不得弃牌"。',
        },
      ],
      quiz: [],
      variant,
      variantRules: headsUpRules,
    },
    {
      id: 't3hu-position-reversal',
      level: 3,
      order: 3,
      title: '位置反转',
      subtitle: '翻后 BB 先行动的影响',
      duration: '12 min',
      eloDimension: 'postflop',
      objectives: [
        '理解单挑"位置反转"结构：SB 翻前最先表态、BB 在翻前最后行动；翻后由 BB 先行动、SB 在翻后最后行动',
        '掌握位置优势的街间衰减规律（river 位置价值最大）及其量化模型',
        '学会 OOP 的三大补偿工具（check 为主、check-raise、罕见 donk）与 IP 的应对',
      ],
      content: [
        { type: 'heading', content: '位置反转：单挑独有的身份互换' },
        {
          type: 'text',
          content:
            '满员桌的位置是"定额"：BTN 每手都最后行动，SB/BB 每手都无位置，位置属性终生不变。单挑的位置是"反转"的：BB 在翻前最后行动，翻后却最先表态（失去位置）；SB 恰好相反——翻前必须先行动，翻后最后行动并握着按钮位。每一手牌，翻前占便宜的人翻后还债，翻前被动的人翻后收租。这个反转是单挑最容易被忽视的结构事实：满员桌玩家初上单挑桌，往往还在用"我是 aggressor 我有主动权"的满员桌心态打翻后，结果被 SB 的位置优势反复收割。（概念源自：《Heads-Up No-Limit Hold’em》Collin Moshman Ch.2 位置理论；《Easy Game》Andrew Seidman Ch.4 位置）',
        },
        {
          type: 'key-point',
          content:
            '位置反转的残酷面：BB 在翻前最后行动，却买不到翻后的位置。翻前你是最后表态的一方，翻后你才是 OOP——"主动权"只在翻牌圈之前属于你，翻牌一发，SB 的每个决策都比你晚一步。',
        },
        {
          type: 'formula',
          content:
            '位置优势的街间量化模型（limp 底池 2BB 起，每街半池下注+跟注）：\n\n底池序列：翻牌 2BB → 转牌 4BB → 河牌 8BB\n每街下注额：翻牌 1BB → 转牌 2BB → 河牌 4BB\n\n设位置带来"每街 5% 的决策优势"（信息优势 + 控池权折合）：\n翻牌贡献：1BB × 5% = 0.05BB\n转牌贡献：2BB × 5% = 0.10BB\n河牌贡献：4BB × 5% = 0.20BB\n位置总价值 ≈ 0.35BB/手，其中河牌占 0.20 ÷ 0.35 ≈ 57%\n\n结论：位置价值的一半以上在河牌兑现——"river 位置最大"不是口号，而是底池几何级数放大的数学必然。注意：T2 提到的位置价值 0.5-1BB/手 包含翻前位置优势的总量估计；本节的 0.35BB 仅量化翻后位置在保守假设下的街间分配，是前者的组成部分。（概念源自：《Heads-Up No-Limit Hold’em》Collin Moshman Ch.2 位置与权益；《Harrington on Hold’em》Dan Harrington Vol.1 Ch.5 位置与权益）',
        },
        {
          type: 'text',
          content:
            '为什么河牌位置价值最大？三条机制：(1) 底池最大——同样的 5% 决策优势，作用在 8BB 底池上的筹码当量是翻牌圈的 4 倍；(2) 范围最窄、信息最全——经过翻牌转牌两轮过滤，双方范围大幅收窄，最后行动者可以在最精确的读牌上做最终裁决；(3) 决策不可逆——河牌是最后一街，IP 可以"下注后被加注弃牌"，OOP 却要承受"过牌被偷、下注被加注"的两难。BTN 的机制在这里同样适用：单挑的 BTN 就是 SB，每手如此——这就是单挑 SB 能在翻后兑现更多权益的量化解释。',
        },
        {
          type: 'example',
          content:
            '实例：单挑 100BB 深，SB（按钮位）min-raise 到 2BB，BB 持 A♠Q♠ 跟注，底池 4BB。翻牌 K♥8♦3♣。位置反转的第一个镜头：BB 在翻前最后行动、拿到最便宜的跟注价，翻牌却要最先表态——SB 才是翻后有位置的一方。BB 过牌，SB 下注 2BB（半池，底池来到 6BB），BB 跟注后底池 8BB、投入 2BB，所需胜率 25%。这手 AQ 的权益：SB 在这张 K 高牌面的下注范围里 Kx 密度约 30%（这是教学锚点值；即便按 SB 约 80% 的开池范围整体估到约 20%，加权也只升到约 23%），无 K 时 AQ 靠 6 个高张 Outs 加后门花约有 27% 权益，有 K 时只剩约 6%——加权约 0.7×27% + 0.3×6% ≈ 21%，两种取值的 21%-23% 都在 25% 的跟注线之下，标准答案是弃牌。同一手 A♠Q♠ 若换到 SB 视角：他可以在 BB 过牌后下注半池拿下底池，也可以随后过牌免费看转牌，AQ 从"跟注线边缘的弃牌"变成"主动权的载体"。反转让同一手牌在两个位置差出近一个底池的价值。',
        },
        { type: 'heading', content: '补偿工具：OOP 的三大杠杆' },
        {
          type: 'text',
          content:
            'OOP 面对反转，靠三个工具补偿：(1) check 为主——OOP 的默认动作是把决策权交给 IP，用"过牌范围"隐藏牌的强度，SB 若随后过牌你就免费看牌；(2) check-raise（x/r）——OOP 范围中约 10%-15% 的决策选择 x/r，范围由坚果/超强牌 + 合适的诈唬（强听牌、阻断牌）构成，作用是压制 IP 的下注频率、保护 check-call 范围不被剥削；(3) donk bet——OOP 主动下注，求解器中罕见（约 2%-5% 的牌面结构），因为 donk 范围天然偏强、被加注时无法平衡，且放弃 x/r 杠杆；例外出现在 OOP 范围占优的特定牌面（如 SB limp 后击中 6♠5♦4♣ 的两对/顺子密度），此时 donk 保护权益反而是最优。记住：donk 是例外不是常态，满员桌新手最爱用 donk"保护牌"，在单挑中这是范围失衡的免费告示。（概念源自：《Modern Poker Theory》Michael Acevedo Ch.4 翻后玩法与 OOP 结构；《Harrington on Hold’em》Dan Harrington Vol.1 Ch.5 位置与权益）',
        },
        {
          type: 'example',
          content:
            '实例二（river 位置价值）：单挑盲注 0.5/1，翻前 SB min-raise 2BB、BB 跟注，底池 4BB。翻牌 Q♠8♦3♣，BB 过牌、SB 下注 2BB，底池 8BB。转牌 2♥，BB 过牌、SB 下注 4BB，底池 16BB。河牌 9♠，双方各持一张 Q 配 K 踢脚（如你持 K♦Q♦、对手持 K♥Q♥，顶对 Q + K 踢脚）。场景 A——你在 SB（有位置）：BB 过牌，你下注 1/3 池约 5BB 薄价值，被加注可以安全弃牌（BB 范围里的 88/33/99 都是合理加注），净赚约 5BB；场景 B——你在 BB（无位置）：你过牌，SB 下注 8BB，你的顶对沦为"跟注抓诈或弃牌"的二选一；你主动下注 8BB，被加注时顶对 Q 在 100BB 深局中很难弃。同一手牌、同一条下注线，IP 兑现 5BB 薄价值，OOP 只能被动响应——河牌 57% 的位置价值占比，在这里变成真金白银。',
        },
        {
          type: 'highlight',
          content:
            '反直觉点：翻前的 aggressor 虽然握着位置，却不能每条街都下注。SB 的持续下注（cbet）频率远低于满员桌 BTN，因为 BB 的防守范围极宽，SB 用整个宽范围进翻后时权益被"稀释"，而先表态的一方随时可以用 check-raise 反击。主动权的正确用法是"叙事权"，不是"必须下注权"：OOP 的 check 不是示弱，而是把球踢给 IP 再决定接不接。',
        },
        {
          type: 'pro-tip',
          content:
            'OOP 决策流程四问：底池多大（SPR 决定要不要控池）？我过牌后 IP 下注的频率大概多少（决定 check-call 还是 x/r）？我的范围里有坚果吗（决定 x/r 频率）？这个牌面我的范围占优吗（决定是否 donk）？四问走完，反转的位置就从被动挨打变成有结构的博弈。',
        },
      ],
      quiz: [],
      variant,
      variantRules: headsUpRules,
    },
  ],
};

// ========== T4: 范围理论（单挑版）==========
