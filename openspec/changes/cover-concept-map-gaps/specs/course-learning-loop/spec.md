# Spec Delta

## ADDED Requirements

### Requirement: 概念图谱所有概念都提供有证据的理论章入口

概念图谱中每个概念 MUST 至少有一个显式登记的同主题理论章入口；该映射 MUST 满足概念相关课时与章节标准关系 lessonId 相交，且该章存在于当前标准理论目录。没有相交证据的新增概念 MUST 保持 `uncovered` 且仅显示未覆盖提示，不得按名称硬配；提供入口 MUST NOT 改变理论门禁、解锁、进度或持久化。

#### Scenario: EV 概念入口

- **WHEN** 学员查看 `concept-ev` 的概念卡
- **THEN** 显示对应理论章入口「期望值（EV）：所有决策的统一度量」，且其相关课时包含 `l4-ev-thinking`，与 `t2-ev` 的标准关系相交

#### Scenario: C-Bet 概念入口

- **WHEN** 学员查看 `concept-cbet` 的概念卡
- **THEN** 链接到以持续下注为目标的 `t6-srp-postflop`；不指向只顺带提及的概念无关章节

#### Scenario: 诈唬概念入口

- **WHEN** 学员查看 `concept-bluff` 的概念卡
- **THEN** 链接到以价值、诈唬、保护为目的的 `t6-bet-purpose`，相关课时 `l3-bluffing` / `l3-checkraise` 与该章关系相交

#### Scenario: 保留未覆盖降级

- **WHEN** 请求不存在或未来新增但无相交证据的 conceptId
- **THEN** 覆盖状态为 `uncovered`，页面不生成对应理论章链接