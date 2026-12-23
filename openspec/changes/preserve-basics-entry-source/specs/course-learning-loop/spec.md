# Spec Delta

## ADDED Requirements

### Requirement: 基础入门往返保留进入来源

当学员从带 `courseFrom` 的入口（实战地图、理论地图、学习轨道或枢纽）进入基础入门时，系统 MUST 在入口导航、未完成基础入门的 L1 课门禁重定向、基础入门返回控件与完成后进入首课的全过程保留同一来源 state。基础入门的返回目标与文案 MUST 由统一 `resolveCourseBack(state)` 解析：实战地图返回 `/academy` 并显示返回实战地图，理论地图返回 `/theory` 并显示返回理论地图，枢纽返回 `/lesson`。来源缺失或非法时 MUST 兜底 `/lesson` 与返回课程目录，不得按 referrer 猜测。保留来源 MUST NOT 改变解锁、完成态、ELO、SRS 或写入 store / persist。

#### Scenario: 从实战地图入口进入并返回
- **WHEN** 学员在 `/academy` 点击基础入门的 CTA 或学习工具入口，随后在基础入门点击返回
- **THEN** 返回目标是 `/academy`，链接文案为返回实战地图；不是固定的课程枢纽

#### Scenario: 理论地图先修卡保留来源
- **WHEN** 尚无进度的学员从 `/theory` 的先修引导卡进入基础入门
- **THEN** 基础入门返回理论地图；定位测评低分出口也保留同一理论地图来源

#### Scenario: 未完成基础入门的 L1 课门禁重定向
- **WHEN** 学员带着来源 state 打开未完成基础入门的 `/lesson/l1-basics`，门禁将其重定向到 `/academy/basics`
- **THEN** 重定向后的 location.state 仍带原 courseFrom；基础入门显示对应来源的返回文案

#### Scenario: 完成基础入门后继续首课仍保留来源
- **WHEN** 学员从实战地图带来源完成基础入门倒计时并自动进入 `/lesson/l1-basics`
- **THEN** 首课的 location.state 仍是同一 courseFrom，回到基础入门或执行页返回都仍回原实战地图；无来源时仍兜底 `/lesson`
