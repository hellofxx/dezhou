# 理论学习 × 实战学习关系：教育优化候选

> 状态：OpenSpec change `link-theory-practice-learning` 的变更内候选文档（不是 Current 文档，不需文档索引）。
> 采样：2026-12-20（Asia/Shanghai），在 `F:\code\dezhou` 工作区对真实课程数据运行 `node scripts/audit-course-relations.mjs --json`。初检退出码 **1**（有诊断待评估，不是执行失败），随后按规范删除 4 条非法跨变体引用并复跑；**最终读数以修复后为准**。
> 体检脚本只读，不改课程、关系表或 i18n。以下均为可提交评审的建议，**不自动执行**；数字与诊断码来自真实运行。

## 1. 读数（汇总）

| 范围 | 扫描章（核心） | 扫描课（核心） | 扫描关系 | 扫描概念 | 扫描阶段章 | 诊断（error / warning / info） |
|---|---:|---:|---:|---:|---:|---:|
| standard | 44（37） | 92（55） | 219 | 15 | 42 | 186（0 / 185 / 1） |
| short-deck | 27（27） | 17（17） | 38 | 0 | 26 | 6（0 / 1 / 5） |
| heads-up | 37（37） | 12（12） | 44 | 0 | 23 | 27（0 / 27 / 0） |
| **合计** | **108（101）** | **121（84）** | **301** | **15** | **91** | **219（0 / 213 / 6）** |

> 初检读数：305 条关系、223 条诊断（error 4 / warning 213 / info 6）。规范关系 MUST 属于唯一扑克变体，实现时已删除 4 条非法 `chapter-map` 补充边（旧 `chapterPracticeMap` 保留作 legacy 依据）；修复后为 301 条关系、219 条诊断（error 0），仍有 warning 213 / info 6，退出码仍为 1，属于待人工评估的警告而非失败。
> 核心理论章 = 非 `supplemental` 章；核心实战课 = 非 `drill` 且非 `local` 分支课。`scannedConcepts` 只对 standard 扫描（概念—理论章映射是 standard-only），short-deck / heads-up 的 0 是设计预期，不是扫描空跑：它们的章、课、关系、阶段章计数均大于 0。

## 2. 诊断码分布（D8 全部 12 类）

| 诊断码 | 含义（CLI 分组标题） | severity | 条数 |
|---|---|---|---:|
| `dangling-chapter` | 悬挂理论章引用 | error | 0 |
| `dangling-lesson` | 悬挂实战课引用 | error | 0 |
| `cross-variant-reference` | 跨变体引用 | error | 0 |
| `legacy-one-way-chapter-only` | 旧数据仅理论章→实战方向 | warning | 57 |
| `legacy-one-way-lesson-only` | 旧数据仅实战课→理论方向 | warning | 150 |
| `duplicate-relation-type-conflict` | 同章同课主关系类型冲突 | error | 0 |
| `missing-primary-anchor` | 核心实战课缺主锚点 | warning | 0 |
| `no-practice-exit` | 核心理论章缺实践出口 | warning | 3 |
| `single-anchor-no-extension` | 单一主锚点无延伸（信息） | info | 6 |
| `missing-rationale` | 学员解释缺失 | warning | 0 |
| `concept-uncovered` | 概念未覆盖 | warning | 3 |
| `relation-data-uncovered` | 关系资料未覆盖该变体 | warning | 0 |

非零共 **5** 类：`legacy-one-way-chapter-only` 57、`legacy-one-way-lesson-only` 150、`no-practice-exit` 3、`single-anchor-no-extension` 6、`concept-uncovered` 3；逐类相加 57 + 150 + 3 + 6 + 3 = **219**。
本次 0 条：`dangling-chapter`、`dangling-lesson`、`cross-variant-reference`、`duplicate-relation-type-conflict`、`missing-primary-anchor`、`missing-rationale`、`relation-data-uncovered`。

## 3. 候选总览

| 候选 | 级别 | 证据诊断码（条数） | 建议类型 |
|---|---|---|---|
| OPT-01 | 已处理 | `cross-variant-reference`（初检 4，修复后 0） | 删除非法边（本次实现） |
| OPT-02 | warning | `no-practice-exit`（3） | 建议新内容（需确认） |
| OPT-03 | warning | `legacy-one-way-chapter-only`（57） | 补关系 |
| OPT-04 | warning | `legacy-one-way-lesson-only`（150） | 补关系 |
| OPT-05 | info | `single-anchor-no-extension`（6） | 补关系（可选）/ 补解释（可选） |
| OPT-06 | warning | `concept-uncovered`：`concept-ev`（1） | 补关系（先补证据） |
| OPT-07 | warning | `concept-uncovered`：`concept-cbet`、`concept-bluff`（2） | 建议新内容（需确认） |

初检 7 个候选覆盖 223 条诊断（4 + 3 + 57 + 150 + 6 + 1 + 2 = 223）；其中 OPT-01 已在本次实现中处理。剩余 6 个待确认候选覆盖 219 条诊断（3 + 57 + 150 + 6 + 1 + 2 = 219）。本次没有「改练习顺序」候选：诊断没有给出顺序或先修失效的证据，不凭空建议；`missing-rationale` 本次为 0，也未虚构补解释候选。

## 4. 候选详情

### OPT-01｜已处理：删除 4 条跨变体引用（初检 error 4，修复后 0）

- **初检证据**：`cross-variant-reference` ×4（`severity=error`），被引用的实战课属于 standard，不属于当前变体目录。
- **涉及条目**（修复前）：

| variant | chapterId（理论章） | lessonId（被引用实战课） | 初检 source |
|---|---|---|---|
| heads-up | `t1hu-outs`（Outs 计算） | `l3-draws`（standard「听牌处理」） | `src/shared/data/courseRelations/heads-up.ts` |
| heads-up | `t1hu-probability`（两人对局概率） | `l1-hand-selection`（standard「起手牌选择」） | `src/shared/data/courseRelations/heads-up.ts` |
| short-deck | `t1sd-combinatorics`（组合数计算） | `l1-hand-selection`（standard「起手牌选择」） | `src/shared/data/courseRelations/short-deck.ts` |
| short-deck | `t1sd-outs`（Outs 快速估算） | `l3-draws`（standard「听牌处理」） | `src/shared/data/courseRelations/short-deck.ts` |

- **核实**：4 行的 `lessonId` 都在 standard 课表中；12 门 heads-up 课和 17 门 short-deck 课中没有同名现成课。没有足够教学证据确认可承接时，不凭标题相近替换。
- **处理结果（本次实现）**：4 条都是 `source: chapter-map` 的 `supplementary` 边，已从两张规范关系表删除。旧 `chapterPracticeMap` 保留作 legacy 映射证据，体检遇到非法边会诊断并跳过，不会把它们当成新规范关系或合法出口。
- **复验**：修复后 `cross-variant-reference` 0，扫描关系 305→301，error 4→0；`no-practice-exit` 仍为 3 章（删除非法边不产生合法出口），详见 OPT-02。若未来要承接这些主题，应由课程负责人确认同变体课程或转入 OPT-02 内容流程。
- **教育收益**：变体理论卡片不再给出跨变体/无效实战出口；从理论到练习的每一跳都落到当前变体且可访问的课，同时给 OPT-02 留下干净的缺口台账。

### OPT-02｜为 3 个无实践出口的核心理论章确认并补配套实战内容（warning）

- **证据**：`no-practice-exit` ×3（`severity=warning`）；3 条 `message` 均含「现有旧映射未给出可推断的候选课」，`suggestion` 要求课程负责人确认。
- **涉及条目**（3 章；初检时各有一条 OPT-01 的非法跨变体引用，这些边已随 OPT-01 删除，不会产生合法出口）：

| variant | chapterId（理论章） | source |
|---|---|---|
| heads-up | `t1hu-outs`（Outs 计算） | `src/shared/data/courseRelations/heads-up.ts` |
| heads-up | `t1hu-probability`（两人对局概率） | `src/shared/data/courseRelations/heads-up.ts` |
| short-deck | `t1sd-outs`（Outs 快速估算） | `src/shared/data/courseRelations/short-deck.ts` |

- **建议类型**：建议新内容（需确认）；若负责人确认现有同变体课可承接，则实施时改为补关系。
- **⚠️ 待课程负责人确认 + 来源审校步骤**：
  1. **负责人先确认**：这 3 章是否必须有实践出口；是否允许新增课程内容，或明确接受它们为纯理论章（接受则保留 warning，不伪造关系）。
  2. **再定内容路径**：优先审阅同变体现有课能否承接该章（需同主题与教学证据，不能只是标题相近）；若无，再新增配套实战课/练习。任何新增主题、章节或课程事实都属「待课程负责人确认」范围。
  3. **来源审校**：记录可追溯来源（教材名/版本/章节/页码，或权威文章 URL 与访问日期）；复核变体规则边界（36 张短牌牌组、单挑概率与样本差异）及 Outs/概率计算；由内容负责人做事实审校，并同步 zh/en 双语与练习/题解。
  4. **落表并复验**：为新内容登记一致的理论锚点与章节推荐，写全规范关系的 `type` / `tier` / `rationaleKey`；重跑 `pnpm relation:audit --variant <variant>`，确认 `no-practice-exit` 消失且没有新增 `cross-variant-reference`。
- **预期教育收益**：补上「Outs 计算」「两人对局概率」「Outs 快速估算」从理论到变体实战的断点，学员学完概率/Outs 后能在对应变体的练习中迁移；避免把标准课的错误入口当作伪出口，也避免为了清警告而硬配不相关课程。

### OPT-03｜统一 57 条只来自「章节实践推荐」的关系（warning）

- **证据**：`legacy-one-way-chapter-only` ×57（`severity=warning`）。诊断说明这些有效关系只来自 `chapter-map`（章节实践推荐），对应课的旧 `lessonMeta.theoryAnchors` 没有该章；`suggestion` 要求确认「补回 lessonMeta.theoryAnchors」还是「移除单向边」。
- **涉及条目**（每行 `chapterId → lessonId`，完整 57 条）：

**standard（37 条；source = `src/shared/data/courseRelations/standard.ts`）**

```text
t1-sixmax-table → l2-raise-sizing
t1-variance → l5-session-review
t2-implied-odds → l4-ev-thinking
t2-pot-odds → l3-draws
t3-blind-battle → l1-position
t3-fundamental-theorem → l3-bet-sizing
t3-fundamental-theorem → l3-cbet
t3-starting-hands → l2-raise-sizing
t4-preflop-structure → l4-mdf
t4-sixmax-ranges → l2-3bet-basics
t4-sixmax-ranges → l2-raise-sizing
t5-gto-concept → l8-exploitative-adjustments
t5-multiway-frequency → l4-mdf
t6-3bet-pot → l2-3bet-basics
t6-3bet-pot → l2-4bet-strategy
t6-3bet-pot → l3-cbet
t6-bet-purpose → l3-bet-sizing
t6-equity-realization → l3-cbet
t6-equity-realization → l3-draws
t6-geometric → l4-overbet
t6-srp-postflop → l3-bet-sizing
t6-srp-postflop → l3-cbet
t6-srp-postflop → l3-multistreet
t6-turn-river → l3-bluffing
t6-turn-river → l4-overbet
t7-exploit → l8-pool-tendencies
t7-stats → l4-opponent-reading
t8-mindset → l5-session-review
t8-session → l5-tilt
t9-alpha → l8-exploitative-adjustments
t9-cash-vs-mtt → l6-bounty
t9-mop → l4-frequency-balance
t9-sixmax-capstone → l3-multistreet
t9-sixmax-capstone → l4-range-thinking
t9-sixmax-capstone → l8-exploitative-adjustments
t9-unified → l4-gto-basics
t9-unified → l8-pool-tendencies
```

**short-deck**：0 条。

**heads-up（20 条；source = `src/shared/data/courseRelations/heads-up.ts`）**

```text
t1hu-variance → l7hu-stakes
t2hu-odds → l3hu-bb-defense
t2hu-risk → l4hu-counter-strategies
t3hu-position-reversal → l3hu-sb-continuation
t3hu-sb-strategy → l3hu-sb-continuation
t4hu-blocking → l4hu-counter-strategies
t4hu-polarization → l4hu-gto-basics
t4hu-range-advantage → l4hu-gto-basics
t5hu-frequency → l3hu-sb-continuation
t5hu-postflop-equilibrium → l3hu-sb-continuation
t5hu-preflop-equilibrium → l4hu-gto-basics
t6hu-barrel → l3hu-bn-aggression
t6hu-barrel → l3hu-sb-continuation
t6hu-bet-purpose → l3hu-sb-continuation
t7hu-patterns → l5hu-opponent-psychology
t7hu-stats → l4hu-counter-strategies
t8hu-session → l7hu-stakes
t9hu-mop → l7hu-stakes
t9hu-pro-study → l8hu-exploitative
t9hu-unified → l8hu-exploitative
```

- **建议类型**：补关系（补章节推荐对应的课时锚点），或按复核结论移除过时推荐。
- **建议动作**：按章分批交课程负责人确认：若确实推荐该课，把该章补回对应课的 `theoryAnchors`，并让规范关系表保留/补齐可读 `rationaleKey`；若推荐已过时或主题不匹配，则从章节实践推荐与规范关系表中移除。先对齐旧来源再影响规范表，不要只改一端。
- **预期教育收益**：让「章推荐了该课」和「课回看该章」表达同一学习意图，学习者在理论章入口与课时回看看到一致的理论背景；也减少双源漂移带来的路径不可预测，并为后续阶段/推荐计算提供可靠的关系方向。

### OPT-04｜统一 150 条只来自「课时理论锚点」的关系（warning）

- **证据**：`legacy-one-way-lesson-only` ×150（`severity=warning`）。诊断说明这些有效关系只来自 `lesson-meta`（课时理论锚点）方向，章节实践推荐未包含该课；`suggestion` 要求确认「补上章节实践推荐」还是「评估该锚点是否仍成立并更新关系表」。
- **涉及条目**（每行 `chapterId → lessonId`，完整 150 条）：

**standard（145 条；source = `src/shared/data/courseRelations/standard.ts`）**

```text
t1-combinatorics → drill-hand-ranking
t1-combinatorics → l1-basics
t1-outs → drill-l3-odds
t1-outs → drill-outs
t1-sixmax-table → drill-l2-position-range
t1-sixmax-table → drill-position
t1-variance → l1-bankroll
t2-ev → drill-l4-ev
t2-ev → drill-pot-odds
t2-ev → l1-leaks
t2-ev → l4-ev-real-cases
t2-ev → l6-bounty
t2-implied-odds → drill-l7-deepstack
t2-implied-odds → l3-draws
t2-implied-odds → l4-ev-real-cases
t2-implied-odds → l7-deepstack
t2-implied-odds → local-deep-implied-odds
t2-implied-odds → local-deep-suited-connectors
t2-pot-odds → drill-l3-odds
t2-pot-odds → drill-outs
t2-pot-odds → drill-pot-odds
t2-pot-odds → l2-raise-sizing
t2-pot-odds → l4-mdf-real-cases
t3-blind-battle → l2-blind-war
t3-blind-battle → l6-finaltable
t3-position-value → drill-position
t3-position-value → l7-straddle
t3-position-value → local-straddle
t3-starting-hands → local-deep-suited-connectors
t3-starting-hands → local-limp-isolate
t4-combinatorics → drill-l2-3bet
t4-combinatorics → l2-3bet-basics
t4-preflop-structure → drill-l2-3bet
t4-preflop-structure → drill-l6-pushfold
t4-preflop-structure → l2-3bet-basics
t4-preflop-structure → l2-4bet-strategy
t4-preflop-structure → l2-short-stack
t4-preflop-structure → l2-squeeze
t4-preflop-structure → l6-pushfold
t4-preflop-structure → local-ante
t4-preflop-structure → local-limp-intro
t4-range-advantage → l3-check-range
t4-range-advantage → l3-texture
t4-range-thinking → drill-l4-range-id
t4-range-thinking → l2-4bet-strategy
t4-range-thinking → l4-range-construction
t4-sixmax-ranges → drill-l2-position-range
t4-sixmax-ranges → l2-blind-war
t4-sixmax-ranges → l2-squeeze
t4-structure-economics → l5-online-vs-live
t4-structure-economics → l7-straddle
t4-structure-economics → local-straddle
t5-game-theory → l4-game-tree
t5-gto-concept → drill-l3-cbet
t5-gto-concept → drill-l4-gto
t5-gto-concept → l3-cbet
t5-gto-concept → l3-float-probe
t5-gto-concept → l4-frequency-balance
t5-gto-concept → local-gto-vs-exploit
t5-mdf-alpha → drill-l4b-frequency
t5-mdf-alpha → l3-bet-sizing
t5-mdf-alpha → l3-checkraise
t5-mdf-alpha → l4-bluffcatching
t5-mdf-alpha → l4-mdf-real-cases
t5-mixed-strategy → drill-l4-gto
t5-mixed-strategy → drill-l4b-frequency
t5-mixed-strategy → l3-check-range
t5-mixed-strategy → l4-game-tree
t5-multiway-frequency → drill-l7-multiway
t5-multiway-frequency → local-limp-multiway
t6-3bet-pot → l3-3bet-postflop
t6-bet-purpose → drill-l3-cbet
t6-bet-purpose → l3-bluffing
t6-bet-purpose → l3-checkraise
t6-equity-realization → l3-3bet-postflop
t6-equity-realization → l3-texture
t6-geometric → drill-l7-deepstack
t6-geometric → l2-short-stack
t6-geometric → l3-multistreet
t6-geometric → l7-deepstack
t6-geometric → local-deep-implied-odds
t6-srp-postflop → l3-float-probe
t7-exploit → drill-l8-exploit
t7-exploit → l5-data-driven
t7-exploit → l8-population-analysis
t7-exploit → local-exploit-calling-station
t7-exploit → local-exploit-lag
t7-exploit → local-exploit-maniac
t7-exploit → local-exploit-nit
t7-exploit → local-limp-intro
t7-exploit → local-limp-isolate
t7-exploit → local-when-to-deviate
t7-hand-reading → drill-l4-range-id
t7-hand-reading → l4-blockers
t7-hand-reading → l4-bluffcatching
t7-hand-reading → l4-opponent-reading
t7-player-types → drill-l8-pool
t7-player-types → local-exploit-calling-station
t7-player-types → local-exploit-lag
t7-player-types → local-exploit-maniac
t7-player-types → local-exploit-nit
t7-player-types → opp-drill
t7-stats → drill-l8-pool
t7-stats → l5-data-driven
t7-stats → l5-online-vs-live
t7-stats → l5-session-review
t7-stats → l5-tools
t7-stats → l8-pool-tendencies
t7-stats → l8-population-analysis
t7-stats → opp-drill
t8-bankroll-psych → l1-bankroll
t8-bankroll-psych → local-mental-session-management
t8-bankroll-psych → local-mental-stop-loss
t8-mindset → drill-l5-tilt
t8-mindset → l1-leaks
t8-mindset → l5-game-selection
t8-mindset → l5-tilt
t8-mindset → l7-table-selection
t8-mindset → local-mental-tilt-recognition
t8-session → drill-l5-session
t8-session → l5-game-selection
t8-session → l7-table-selection
t8-session → local-mental-session-management
t8-session → local-mental-stop-loss
t8-tilt → drill-l5-session
t8-tilt → drill-l5-tilt
t8-tilt → local-mental-tilt-recognition
t9-alpha → drill-l4-ev
t9-alpha → l3-bluffing
t9-alpha → l7-rake
t9-cash-vs-mtt → drill-l6-icm
t9-cash-vs-mtt → l6-bubble
t9-icm → drill-l6-icm
t9-icm → drill-l6-pushfold
t9-icm → l6-bounty
t9-icm → l6-bubble
t9-icm → l6-finaltable
t9-icm → l6-pushfold
t9-mop → l5-tools
t9-multiway → drill-l7-multiway
t9-multiway → local-limp-multiway
t9-unified → drill-l8-exploit
t9-unified → l8-exploitative-adjustments
t9-unified → local-gto-vs-exploit
t9-unified → local-when-to-deviate
```

**short-deck**：0 条。

**heads-up（5 条；source = `src/shared/data/courseRelations/heads-up.ts`）**

```text
t2hu-risk → l4hu-ev-adjustments
t5hu-preflop-equilibrium → l4hu-bn-opening
t7hu-exploit → l4hu-counter-strategies
t7hu-stats → l8hu-exploitative
t9hu-unified → l7hu-stakes
```

- **建议类型**：补关系（补章节侧实践推荐），或移除已失效的课时锚点。
- **建议动作**：按课/章分批确认。若课时声称「学这章有助于这门课」仍成立，在对应章的实践推荐中补上该课并对齐规范关系；若过时或关联牵强，删去该理论锚点及规范关系表中的对应单边，避免为了消警告而盲目补推荐。
- **预期教育收益**：把课时里声称的理论先修/应用真正呈现在理论章的学习出口里，学习者在理论页就能找到相应实战课；同时让推荐集合更可信，避免章节页出现未被课程侧承认的「孤立推荐」。

### OPT-05｜为 6 门单一主锚点核心实战课评估补充延伸（info，不阻塞）

- **证据**：`single-anchor-no-extension` ×6（`severity=info`）。`message` 均表示该核心实战课只有一条 `primary` 关系，没有补充或延伸关系；`suggestion` 为信息性提示，不阻塞。
- **涉及条目**：

| variant | chapterId（唯一 primary 理论章） | lessonId（核心实战课） | source |
|---|---|---|---|
| short-deck | `t2sd-reverse`（反向隐含赔率） | `l7sd-shallow-stack`（短牌浅筹码） | `src/shared/data/courseRelations/short-deck.ts` |
| short-deck | `t3sd-rankings`（起手牌重排） | `l3sd-intro`（短牌德州入门 (6+ Hold'em)） | `src/shared/data/courseRelations/short-deck.ts` |
| short-deck | `t6sd-barrel`（连续下注） | `l3sd-check-raise`（短牌过牌加注） | `src/shared/data/courseRelations/short-deck.ts` |
| short-deck | `t6sd-barrel`（连续下注） | `l3sd-donk`（短牌 Donk 下注） | `src/shared/data/courseRelations/short-deck.ts` |
| short-deck | `t9sd-tournament-structure`（短牌锦标赛结构与前注制门槛） | `l6sd-tourney-ii`（短牌锦标赛（二）） | `src/shared/data/courseRelations/short-deck.ts` |
| standard | `t1-combinatorics`（组合计数与起手牌概率） | `l1-basics`（德州扑克规则与牌型） | `src/shared/data/courseRelations/standard.ts` |

- **建议类型**：补关系（可选，补第二个 application/extension 锚点）；若评审认为单锚点已足够，可改为补解释（在课内简短说明为何这章足够），也属可选。
- **建议动作**：逐门确认是否存在同主题、能把该课用于另一理论情境的第二章；有则补 `application`/`extension` 关系与可读理由；没有则保持单锚点并记录决定，**不要为了信息性提示硬配**。
- **预期教育收益**：对可加锚点的课，帮助学员把单一理论（如入门课「德州扑克规则与牌型」只连「组合计数与起手牌概率」）迁移到更多决策场景；对保持单锚点的课，明确教学边界可减少「为什么没有更多理论解释」的困惑。

### OPT-06｜补 `concept-ev` 的 EV 概念→理论章学习证据（warning）

- **证据**：`concept-uncovered` ×1，`variant=standard`，`conceptId=concept-ev`（期望值（EV）），`source=src/features/strategy-academy/data/conceptChapterLinks.ts`。同文件维护说明指出：`t2-ev` 理论章存在，但其关系锚点与 `concept-ev.relatedLessons`（`l1-basics`、`l3-bet-sizing`）没有交集，因此当前不硬配。
- **涉及条目**：`concept-ev`（期望值（EV），`relatedLessons: [l1-basics, l3-bet-sizing]`）；候选理论章 `t2-ev`（现有关系锚点为 `l1-leaks`、`l4-ev-thinking`、`l4-ev-real-cases`、`l6-bounty`、`drill-pot-odds`、`drill-l4-ev`，但不是 concept 的 relatedLessons；来源 `src/shared/data/courseRelations/standard.ts`）。
- **建议类型**：补关系（先补学习关系证据）。
- **建议动作**：由课程负责人确认 `t2-ev` 是否确为 EV 概念的系统理论锚点。若是，先评估并补充该章与 `l1-basics` 或 `l3-bet-sizing` 的恰当教学关系（含 `type` / `tier` / `rationaleKey` 及理由），再按“relatedLessons 与章关系有交集”的既有规则登记 `concept-ev → t2-ev`。不要仅凭概念名与章名相近直接加链接；若不成立，保留未覆盖或转 OPT-07 的新内容路径。
- **预期教育收益**：让概念图中的「期望值（EV）」节点能进入系统讲解，学员从 EV 定义继续学到计算、应用和误区，并与 EV 相关实战课形成可解释的路径；证据不足时保留「未覆盖」则避免把概念误导到不相关的章。

### OPT-07｜为 `concept-cbet`、`concept-bluff` 确认是否新增理论内容（warning，需确认）

- **证据**：`concept-uncovered` ×2，`variant=standard`，`source=src/features/strategy-academy/data/conceptChapterLinks.ts`。同文件维护说明记录：理论目录当前没有「持续下注」「诈唬」主题章；既有章只是经补充关系带到相关实战课，不能作为该概念的同主题对应章。
- **涉及条目**：

| conceptId（概念） | relatedLessons | 说明 |
|---|---|---|
| `concept-cbet`（持续下注） | `l3-cbet` | 理论目录无持续下注主题章 |
| `concept-bluff`（诈唬策略） | `l3-bluffing`、`l3-checkraise` | 理论目录无诈唬主题章；补充关系所指主题对应不明确 |

- **建议类型**：建议新内容（需确认）。
- **⚠️ 待课程负责人确认 + 来源审校步骤**：
  1. **先确认是否新增**：课程负责人确认是否要为「持续下注」「诈唬策略」新增独立理论章（以及覆盖范围、先修位置）；若不新增，应维持「未覆盖」并记录决定，不能为降低诊断数硬配主题不符的章。
  2. **确认来源与审校**：新增章节前收集可追溯来源（教材名/版本/章节/页码，权威文章 URL 与访问日期）；核对术语、例子、频率/范围等表述是否与现有 GTO/实战课程一致，再走内容负责人审校流程。
  3. **落内容与关系**：通过审校后编写理论数据、题测与 zh/en 文案；若该章要作为对应概念的理论入口，补齐概念 `relatedLessons` 与章关系的交集证据，再登记 `CONCEPT_CHAPTER_LINKS` 及可读 `rationaleKey`。任何新增课程事实在确认前不得写入。
  4. **复验**：重跑 `pnpm relation:audit --variant standard`，确认对应 `concept-uncovered` 消失且未新增其他诊断。
- **预期教育收益**：填补「持续下注」「诈唬策略」从概念图定义到系统理论讲解的断点，让学员能把相关实战课（如 `l3-cbet`、`l3-bluffing`、`l3-checkraise`）学到的做法回溯到完整理论框架，并支撑 `concept-range` / `concept-ev` 等先修概念之间的学习路径。

## 5. 本次未触发的诊断与处理约定

0 条的 6 类：`dangling-chapter`、`dangling-lesson`、`duplicate-relation-type-conflict`、`missing-primary-anchor`、`missing-rationale`、`relation-data-uncovered`。当次没有对应候选，也不虚构诊断。

### missing-rationale（本次 0 条）：保留解释模板，不改造正文

若后续关系新增出现 `missing-rationale`，缺的是学员可读的「学习理由」，**不要改写理论章正文**。建议在 zh/en 的 `relation.rationale.*` 补一条解释并让 `rationaleKey` 指向它（或在现有该类型通用文案中补足），模板为：

> 学完「{理论章标题}」后，你可以在「{实战课标题}」中识别「{具体情境}」，用「{本章概念或公式}」判断「{决策点}」；这能减少「{常见错误}」。这条学习关系属于{前提/应用/延伸}：{一句话说明为什么先学或如何用}。

新增或修改 rationale 后需同时检查 zh/en 两套 locale（key 存在且非空），再重跑体检；不要只改英文或只改中文。

## 6. 复现与快照校验

- 人类可读：`pnpm relation:audit`（可选 `--variant standard|short-deck|heads-up`）。本次退出码 1，stderr 是 pnpm 自己的 `$ node ...` 命令回显；分组中含 variant、chapterId、lessonId、conceptId、source。
- 纯 JSON：`node scripts/audit-course-relations.mjs --json`，或 `pnpm --silent relation:audit --json`。脚本本身只写 stdout，不写文件；`--json` 的 stdout 可直接 `JSON.parse`。
- 注意：直接 `pnpm relation:audit --json` 在退出码 1 时，pnpm 会在纯 JSON 之后追加 `[ELIFECYCLE] Command failed with exit code 1.`；程序化读取请用上面的 `node` 或 `pnpm --silent`。
- 快照指纹：对当次 `--json` 的 `diagnostics` 数组按原顺序 `JSON.stringify` 后取 SHA-256 = `2c607f2916e4fc26db9537825d99f5d113a692f744a1fcf20e46e1fda82b3843`。数据未变时重跑应一致；数据变化则以新体检输出为准，不要沿用本清单中的数字。

## 7. 迁移主锚点复核确认记录（2026-12-20）

- **复核授权**：本 change 实施负责人（lead）按用户「按照计划，如需询问意见直接按最优推荐执行，不需询问」的明确授权代为确认。这里是迁移映射的电子确认记录，**不是新增课程事实的内容审校签字**；OPT-02、OPT-06、OPT-07 等新增内容/补证据候选仍待课程负责人单独确认与来源审校，未执行。
- **复核版本**：`src/shared/data/courseRelations/standard.ts` SHA-256 `4cf3f45729d3c496860db77326330c0ef57268578056a0fdda7785724c4f42b8`；`short-deck.ts` `f3bafb1e6d64388e1f6ca17b8e0030f9290cd618dd188b443b9ed887267c65f7`；`heads-up.ts` `926694ab96b21016cc4322403469a0c49f61c91b9947dc8db02ddf9dc7e79ecc`。
- **复核规则（既有映射的继承性迁移，不改课程正文）**：
  1. 仅接受属于当前变体目录的旧边；初检 4 条跨变体 `chapter-map` 边不进入规范表（旧映射留作证据），保留合法的 `lesson-meta` 与 `chapter-map` 并集。
  2. 逐课以旧 `theoryAnchors` 的表序首项为唯一 `primary`（学员先懂该章才能进入该课，统一为 `prerequisite`）；其余 `theoryAnchors` 为 `application`，仅来自章推荐的边为 `extension`；两边都有的保留 `source: both`。经 `hasPrimaryAnchor`/`selectPrimaryAnchor` 与体检核对：121 门课各恰有 1 条 primary、没有第二 primary，也没有核心课静默缺少主锚点（`missing-primary-anchor` 为 0）。
  3. `rationaleKey` 采用本轮实现已确认可接受的按关系类型通用解释（`relation.rationale.prerequisite` / `application` / `extension`），不逐条虚写新事实；说明面向所有学员可读且在 zh/en 均存在。`secondaryTypes` 可选留空，不从旧映射捏造类型。
  4. 逐变体核对：standard 219 边 / 92 门课（primary 92、supplementary 127；prerequisite 92、application 90、extension 37）；short-deck 38 边 / 17 门课（primary 17、supplementary 21；prerequisite 17、application 21）；heads-up 44 边 / 12 门课（primary 12、supplementary 32；prerequisite 12、application 12、extension 20）。合计 301 边、121 primary，来源分别为 `both` 94、`lesson-meta` 150、`chapter-map` 57。
  5. 复验：最终 `pnpm relation:audit` 读数为 error 0 / warning 213 / info 6；`dangling-chapter`、`dangling-lesson`、`cross-variant-reference`、`duplicate-relation-type-conflict`、`missing-primary-anchor`、`missing-rationale`、`relation-data-uncovered` 均为 0。保留的 warning/info 与候选编号一一对应，不靠伪造关系清零。
- **确认结论**：同意以上版本进入实现；每个已知实战课的主关系唯一、次关系按旧锚点/章推荐顺序保留，主次展示和学员理由符合本轮设计。后续若课程负责人要改主锚点或新增关系，应改规范表与对应课程元数据并重跑体检，不复用本次签字覆盖新内容。
- **负责人确认签字**：`lead`（依用户授权代理）/ 2026-12-20；范围：仅本轮迁移映射与既有关系，不含新增课程内容。
