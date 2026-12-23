# Design

## Context

`ReviewItem.metadata.route` 在出题时已写入来源路线，已有 `getReviewRoute(item)` 处理 `route` 优先、category 回退且不抛错的既有规则；`SpacedRepetitionPanel` 的列表已用它提供回源。`ReviewSession` 以 `currentItem` 展示题面，答题提交后写入 `answers[currentIndex]`，该状态已经驱动解析与判分反馈。

## Decisions

1. **只在答错后显示入口**：条件为 `answerForCurrent && !answerForCurrent.isCorrect`。选择题与自评题共用反馈区；自评题只有提交「不记得」才满足条件，作答前与答对后都不显示。不能以是否展示答案作为显示条件。
2. **复用唯一路由解析**：点击 `handleReviewSource` 先调用 `onOpenChange(false)`，再 `navigate(getReviewRoute(currentItem))`。不改 `reviewRoute.ts` 的解析口径，也不在 `ReviewSession` 内重写 category 映射。
3. **只读，不接 SRS 写路径**：回看入口不调用 `processReview` / `recordLearningAnswer`，不改 `markReviewItemReviewedToday`。复习调度仍只由既有提交路径推进；不新增 store 字段或持久化。

## Risks

- 早期或无 `metadata.route` 的项依赖 `getReviewRoute` 的安全回退；不新增分支或抛错。
- 新增 Router 依赖后，现有组件测试需要 `MemoryRouter` 包装；用 LocationProbe 和 onOpenChange 断言验证唯一跳转与关闭。
