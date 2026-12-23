# Tasks

## 1. 回源续航实现

- [x] 1.1 新增 `reviewResume.ts` 快照类型、构造与严格校验及 4 条纯函数测试。
- [x] 1.2 `ReviewSession` 接入 `resume` / `onReviewSource` / `onReviewComplete` 并恢复题目、答案、选择 / 显示答案态与用时；新增 4 条组件恢复测试。
- [x] 1.3 新增 `useReviewSessionResume`、`ReviewResumeBanner` 与 `ReviewSummaryStat`，接入 `JourneyHome` / `AppLayout`（共享快照工具与 layouts 续轮条，不改 progress `ui.ts` 导出）；同步 zh/en `common.reviewResume`。
- [x] 1.4 新增跨页 `ReviewResumeFlow.test.tsx`（3 条）：首次 push、续轮 replace、恢复同题反馈、完成和关闭清理、再次打开是新会话。

## 2. 验证

- [x] 2.1 定向 4 文件 30 条（含行数守卫）通过；`pnpm typecheck`、`pnpm lint`、`pnpm arch:check` exit 0。
- [x] 2.2 运行 `pnpm verify`、`pnpm build`，真实 Chrome 验证来源页提示、续轮恢复与刷新不保留；验证 390×844 无溢出与 console / request failures 为 0，记录证据并提交。

## 3. 规格与文档

- [x] 3.1 同步 PRD §5.14.3 验收、TDD 回源续航与公共入口、progress AGENTS、CHANGELOG，并写本 change 的 proposal / design / delta / tasks。

## 4. 验证记录

- **2026-12-24 重定位后定向与公共守卫**：7 文件 41 条通过（`reviewResume.test.ts`、`ReviewSession.test.tsx`、`ReviewResumeFlow.test.tsx`、progressContractBudget、progressPublicApi、line-count、shared admission）；`pnpm typecheck`、`pnpm lint`、`pnpm arch:check`、`pnpm docs:check` exit 0；`pnpm verify` 593 文件 / 4592 测试全过，`pnpm build` exit 0。
- **2026-12-24 真实 Chrome（桌面）**：先真实完成引导与 BasicsIntro 六步，再种子两条到期项。答错 → 回源 `/lesson/l1-basics`（PUSH，已答 1/2）→ 继续（REPLACE，恢复 1/2、错答反馈、已答选项禁用）→ 下一题 → 显示答案 → 不记得 → 再次回源（REPLACE，已答 2/2）→ 继续 → 完成复习 → 确认后刷新不重开；另验中途关闭清快照、刷新不重开。console / pageerror 0，仅有 SPA 切换取消预取的 `net::ERR_ABORTED`。
- **2026-12-24 真实 Chrome（390×844）**：错答弹层、来源页、恢复弹层 `documentElement.scrollWidth===390`；「继续本轮复习」按钮 332×44 且完全在视口内；console / pageerror 0，无失败请求。浏览器证据共 19 项检查；截图在本地临时目录，不入库。
