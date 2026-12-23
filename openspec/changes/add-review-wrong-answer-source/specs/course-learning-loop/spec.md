# Spec Delta

## ADDED Requirements

### Requirement: 到期复习答错后可从反馈回看来源
`ReviewSession` MUST 在学员提交到期复习答案为错误后，显示提示与「回看来源」入口；该入口 MUST 能被选择或键盘激活，激活后 MUST 先关闭复习会话，再导航至该题 `metadata.route` 指向的来源课时 / 章节，缺省时按既有 `getReviewRoute` 的安全回退解析。入口 MUST 同时适用于选择题与自评题（自评题在提交「不记得」后），且在作答前与答对后 MUST NOT 显示。

回看来源 MUST 只读：不得改动复习间隔、ease、repetitions、`lastReviewedOn`、学习记录、首考、掌握度、解锁或 persist；不得新增写路径。

#### Scenario: 选择题答错后可回源

- **WHEN** 学员在到期复习的选择题提交错误答案并看到解析

- **THEN** 反馈显示该题会再次出现与「回看来源」，点击后复习会话关闭且位置为 `getReviewRoute(currentItem)` 解析出的来源路线；该题调度尚未因回源而推进

#### Scenario: 自评题在提交不记得后出现入口

- **WHEN** 学员打开一道自评题并先点「显示答案」，尚未提交自评

- **THEN** 此时没有回看入口；点「不记得」后出现入口，点击跳到来源章节

#### Scenario: 答对不显示入口

- **WHEN** 学员在到期复习中提交正确答案

- **THEN** 不显示答错提示或「回看来源」，复习结果与既有调度一致

#### Scenario: 回源不改复习调度

- **WHEN** 学员答错后点击「回看来源」

- **THEN** 回看只关闭会话并导航，不改该题的复习推进记录、学习记录或持久化字段
