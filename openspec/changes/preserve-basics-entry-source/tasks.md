# Tasks

## 1. 来源透传实现

- [x] 1.1 `LessonRoute` 的基础入门门禁重定向透传 `location.state`；`BasicsIntro` 以 `resolveCourseBack` 解析返回目标 / 文案，并在完成后带同一 state 进入 `/lesson/l1-basics`。
- [x] 1.2 `AcademyHome` 零状态 / 工具基础入门、`LearningTracksView` 基础入门分支传 `academyMapFrom()`；`TheoryHome` 先修卡、`TheoryPlacementTest` 入门向导传 `theoryMapFrom()`。
- [x] 1.3 扩展 5 个现有测试文件并新增 `LessonRoute.test.tsx`，覆盖入口 state、门禁透传、返回文案 / 目标与完成后首课 state；定向 6 文件 45 条通过。

## 2. 规格与验证

- [x] 2.1 同步 PRD 5.16.15、TDD §17 来源覆盖，移除过期「尚未全部携带」陈述，新增本 change 的 proposal / design / delta / tasks。
- [x] 2.2 通过 `pnpm verify`、`pnpm build`，并在真实浏览器确认走通基础入门后返回来源；更新 CHANGELOG 与验证记录，提交。

## 3. 验证记录

- **2026-12-24 自动化**：定向 6 文件 45 条通过（BasicsIntro 11、AcademyHome 17、TheoryHome.basicsGuide 4、TheoryPlacementTest 4、LearningTracksView 8、LessonRoute 1）；`pnpm typecheck`、`pnpm lint`、`pnpm arch:check`、`pnpm docs:check` exit 0；`pnpm verify` 594 文件 / 4600 测试全过；`pnpm build` exit 0。
- **2026-12-24 真实 Chrome**：零状态 `/academy` → 基础入门（返回链接「返回实战地图」→ `/academy`）；完成 BasicsIntro → `/lesson/l1-basics`（history `courseFrom=academy-map`，课程按钮「返回实战地图」）→ `/academy`；理论先修卡 → 基础入门显示「返回理论地图」→ `/theory`；`basicsProgress.completed=false` 时带 `academy-map` 来源直入 `/lesson/l1-basics`，门禁重定向到 `/academy/basics` 后 state 仍保留。390×844 无横向溢出，返回链接 358×44；console / pageerror 0，除 SPA 切换取消的 `net::ERR_ABORTED` 外无失败请求；浏览器 15 项检查通过。
