# Proposal

## Why

关系体检仍报告 `concept-ev`、`concept-cbet`、`concept-bluff` 三个 `concept-uncovered` warning：概念图谱对这 3 个概念只显示「理论章未覆盖」。检查既有标准理论课程后发现它们已有可用的同主题教学章，问题在概念映射与一条相关课时证据未补齐，而不是缺章节。

## What Changes

- 为 `concept-cbet` → `t6-srp-postflop`、`concept-bluff` → `t6-bet-purpose` 登记显式同主题映射；这两章的教学目标和正文已明确覆盖持续下注 / 诈唬目的、半诈唬。
- 为 `concept-ev` → `t2-ev` 补入 `l4-ev-thinking` 到概念的 `relatedLessons`，与该章既有标准关系相交；之后登记映射。
- 更新概念映射注释、守卫与概念图谱 / 真实仓库关系审计测试；保持未覆盖分支对未知概念仍返回 uncovered。
- 不修改理论章节数据、题库、持久化或路由。

## Capabilities

### New Capabilities

无新增 capability。

### Modified Capabilities

- `course-learning-loop`：补齐概念图谱的 3 个理论章入口及相交证据。

## Impact

- 修改 `src/features/strategy-academy/data/conceptChapterLinks.ts`、`conceptNodes.ts` 及相关 3 个测试；同步 `docs/PRD.md` §5.16.15、`docs/TDD.md` 概念图谱命名对应、`docs/CHANGELOG.md` 与本 change。