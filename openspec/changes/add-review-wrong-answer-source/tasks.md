# Tasks

## 1. 答错回源实现

- [x] 1.1 在 `ReviewSession` 仅对已提交的错误答案显示反馈与「回看来源」；点击先 `onOpenChange(false)`，再用 `getReviewRoute(currentItem)` 导航；保持 `processReview` / `recordLearningAnswer` 路径不变。
- [x] 1.2 为 `ReviewSession` 选择题、自评题、答对负例补 3 个组件回归，并给既有测试环境接入 `MemoryRouter`。
- [x] 1.3 zh/en `review` 新增对称的 `wrongFeedback` / `reviewSource`。

## 2. 验收

- [x] 2.1 运行定向 3 文件 26 测试、`pnpm typecheck`、`pnpm lint`、`pnpm arch:check`。
- [x] 2.2 运行 `pnpm verify`、`pnpm build`，在真实浏览器验证答错回看来源、答对无入口与控制台零错误；完成后记录证据并在合理节点提交。 验证证据见 §4。

## 3. 规格

- [x] 3.1 同步 PRD §5.14、TDD SRS 路由与 UI 组件说明、CHANGELOG，并写本 OpenSpec proposal / design / delta / tasks。


## 4. 验证记录

- `pnpm verify` exit 0（行数棘轮修复后全量通过）；`pnpm build` exit 0。
- 真实 Chrome：已通过基础入门门禁的策略选择题点错 → 反馈与「回看来源」→ 关闭复习并回到 `/lesson/l1-basics`，停留不再跳转，复习项点击前后相同；理论自评题显示答案时无入口，点「不记得」后出现并回到 `/theory/chapter/t1-combinatorics`；选择题答对时无反馈 / 无入口。
- 390×844：无横向溢出，回看按钮 118×44；console error 0、request failed 0。
