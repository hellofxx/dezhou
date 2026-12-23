# Proposal

## Why

到期复习会再次暴露没有掌握的题，答错当下正是回看来源的记忆峰值。`ReviewSession` 的逐题反馈只显示答案与解析，随后进入下一题；学员无法从这里回到产生这道题的课时或章节。PRD §5.16.10 已要求「错题按题级进入 SRS 并可回跳所属课时」，此前只由 `SpacedRepetitionPanel` 的复习列表入口兑现。

## What Changes

- `ReviewSession` 在到期复习的选择题与自评题答错后显示提示，提供「回看来源」按钮；点击先关闭复习会话，再按现有 `getReviewRoute(currentItem)` 跳到来源课时 / 章节。
- 作答前与答对后都不显示该入口，不改变答题、掌握度、首考、SRS 调度、学习记录或持久化。
- 仅复用已有 `ReviewItem.metadata.route` 与路由解析；新增 zh/en `review.wrongFeedback` / `review.reviewSource` 文案、组件回归与规格记录。

## Capabilities

### New Capabilities

无新增 capability。

### Modified Capabilities

- `course-learning-loop`：新增「到期复习答错后可从反馈回看来源」要求。

## Impact

- 修改 `src/features/progress/components/srs/ReviewSession.tsx` 与 `ReviewSession.test.tsx`、zh/en `src/i18n/locales/*/review.json`。
- 同步 `docs/PRD.md`、`docs/TDD.md`、`docs/CHANGELOG.md` 与本 change 的计划 / delta。
- 不新增或修改 store / persist schema、SRS 调度函数、路由、依赖或内容题库。
