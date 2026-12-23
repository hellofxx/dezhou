# Design

## Context

`ReviewSession` 只由 `JourneyHome` 的本地 state 打开。答错反馈原先调用 `onOpenChange(false)` 后直接导航到 `getReviewRoute(currentItem)`；路由切换会卸载首页，弹层内的 `todayItems` / `answers` / `currentIndex` / `selectedOption` / `showAnswer` 全部丢失。到期队列在答错时已推进调度，重新打开不会重新得到同一轮。

React Router 的 `location.state` 随 history entry 存活，天然只属于这一次导航：刷新或新开标签不会残留，也不需要新增 store 字段或 persist 迁移。

## Decisions

1. **用导航态承载快照，不新建持久化状态。** `ReviewResumeSnapshot` 含原顺序 items、answers（itemId / isCorrect / timeTakenMs）、currentIndex、selectedOption、showAnswer、elapsedMs。`createReviewResumeSnapshot` 复制 items 数组与 answers 对象，避免离开后的 state 更新改写已导航数据。快照不写 store / persist，不改 SRS。
2. **读取时做边界校验。** `readReviewResume(state)` 校验非空 items 与 id、currentIndex 为界内整数、answers 长度不超过 currentIndex + 1 且逐项 itemId 对齐、时间非负且有限、selectedOption 为 null 或非负整数、showAnswer 为 boolean、elapsedMs 非负有限；任一项不符即忽略并退回普通页面。
3. **恢复同一题的展示态。** `ReviewSession` 的 `resume` 直接初始化题目、索引、答案、选择 / 显示答案态与已用时间；`questionStartRef` 设为恢复时刻，已用时间仍是整轮 elapsed。重挂载不会再次调用已答题的 `recordLearningAnswer`。
4. **历史项不重复堆叠。** 首次离开首页时正常 push 来源路线；首页已有快照（从来源页带回）时再次回源用 replace，避免留下仍含旧快照的首页条目。来源页 banner 以 replace 回 `/`；关闭或完成同样 replace 清当前条目的 `state`。
5. **完成总结不被清态打断。** 首页 hook 在完成回调清 `location.state` 后立即 `setOpen(true)`；`ReviewSession` 用 `openedRef` 使打开初始化每轮只执行一次，`resume` 从对象变 null 时不会把总结页重置成空白新会话。完成仍走既有 `completedRef` / `completeLearning({ action: 'review' })` 唯一结算分支；普通关闭没有完成调用。
6. **不动行数棘轮。** `ReviewSession` 抽出纯展示的 `ReviewSummaryStat`，来源页展示放 `ReviewResumeBanner`；AppLayout 与 ReviewSession 均在既有行数预算内，不放宽 allowlist 或复杂度预算。
7. **跨模块走共享层，不扩充 progress 公共入口。** `shared/utils/reviewResume.ts` 供 progress 与 AppLayout 共用（无 store / i18n 依赖），`src/layouts/ReviewResumeBanner.tsx` 由 AppLayout 同层消费；progress 的 `ui.ts` 不新增导出，保持 `progressContractBudget` 快照不变。`common.reviewResume.*` 属于 CORE_MODULES，来源页无需为 banner 再加载 review 包。

## Risks

- `location.state` 可被前进入口伪造；所有字段由 `readReviewResume` 严格校验，形状不符不会自动打开或渲染 banner。
- 刷新来源页会失去快照并回落普通来源页，这是「仅当次导航存活」的预期边界，不误报为持久学习记录。
- 菜单/动画下即时断言不稳定：恢复链集成测试等待退出动画后的新题可见，再验证按钮语义与路由导航类型。
- AppLayout 距现有行数预算余量很小（304 / 307）；本 change 不扩大它，后续如再增长应先拆分布局外构件。
