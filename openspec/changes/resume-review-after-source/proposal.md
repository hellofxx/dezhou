# Proposal

## Why

到期复习的「回看来源」把学员送到产生该题的课时 / 章节，但原实现同时关闭唯一挂载 `ReviewSession` 的首页会话：本轮题目顺序、已答记录、当前题与反馈态都在离开首页时丢失。看完来源回来只能重新开启新会话，既恢复不了同一轮，也无法从那里回到刚刚的错题继续。

本 change 在既有答错回源上补齐同一轮续航：来源页保留本轮快照并显示返回入口，回到首页后恢复同一题、已答进度与反馈，不碰 SRS 调度和持久化。

## What Changes

- `ReviewSession` 的「回看来源」经 `onReviewSource(route, snapshot)` 把可恢复本轮快照交给首页 hook，再跳现有 `getReviewRoute(currentItem)` 解析出的来源路线；首次由首页回源正常 push。
- 来源页的 AppLayout 在非首页且导航态有有效快照时显示 `ReviewResumeBanner`：本轮复习尚未结束、已答数 / 总数与「继续本轮复习」。点击以 replace 回 `/`，首页 `useReviewSessionResume` 自动用快照打开同一轮。
- `ReviewSession` 可接收 `resume` 并恢复原顺序题目、已答记录、当前索引、选择题选择、自评题显示答案态与已用时间；从续轮首页再次回源 replace 当前历史项，完成或关闭清 `location.state`，完成总结保持可见，`completeLearning({ action: 'review' })` 仍只结算一次。
- 快照只通过 React Router `location.state.reviewResume` 存活。新增 `reviewResume.ts` 形状校验与快照构造、中英 `common.reviewResume` 三键、回归测试；不改 store / persist schema、SRS 规则、路由、依赖或题目内容。

## Capabilities

### New Capabilities

无新增 capability。

### Modified Capabilities

- `course-learning-loop`：新增「回看来源后续上同一轮到期复习」要求。

## Impact

- 修改 `src/features/progress/components/srs/ReviewSession.tsx`、`ReviewSession.test.tsx`、`src/features/progress/components/path/JourneyHome.tsx`、`src/layouts/AppLayout.tsx` 与 zh/en `common.json`；progress `ui.ts` 不新增导出。
- 新增 `src/shared/utils/reviewResume.ts` 及测试、`src/layouts/ReviewResumeBanner.tsx`、`src/features/progress/hooks/useReviewSessionResume.ts`、`components/srs/ReviewSummaryStat.tsx` 与 `ReviewResumeFlow.test.tsx`。
- 同步 `docs/PRD.md` §5.14.3、`docs/TDD.md` SRS 设计、`src/features/progress/AGENTS.md`、`docs/CHANGELOG.md` 与本 change。
