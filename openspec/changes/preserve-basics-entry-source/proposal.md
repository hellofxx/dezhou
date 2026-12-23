# Proposal

## Why

基础入门是新手被门禁引导到的第一站。学员从实战地图、理论地图或学习轨道进入后，本应返回原地图；但现状 `/academy/basics` 链接不带 `courseFrom`，`LessonRoute` 的未完成重定向丢失 state，`BasicsIntro` 的 BackLink 固定 `/lesson`、完成后去首课也不带 state。学员因此丢失来路，返回和首课之后都只能回课程枢纽，打断地图 / 轨道上的学习上下文。

## What Changes

- 所有地图 / 轨道 / 理论侧的 `/academy/basics` 入口带既有 `courseFrom` state（`academyMapFrom` / `theoryMapFrom` 单一 helper）。
- `LessonRoute` 的 L1 基础入门门禁 Redirect 透传 `location.state`。
- `BasicsIntro` 用 `resolveCourseBack(location.state)` 决定返回目标与文案；完成倒计时后进入 `/lesson/l1-basics` 时保留同一来源 state。
- 扩展 `BasicsIntro`、`AcademyHome`、`TheoryHome`、`TheoryPlacementTest`、`LearningTracksView` 回归并新增 `LessonRoute` 门禁重定向回归。
- 纠正 PRD / TDD 中已过期的「入口尚未全部携带来源」陈述。不改 store / persist / gating / 路由或依赖。

## Capabilities

### New Capabilities

无新增 capability。

### Modified Capabilities

- `course-learning-loop`：补充「基础入门往返保留进入来源」。

## Impact

- 修改 `src/features/strategy-academy/components/{AcademyHome,BasicsIntro,LearningTracksView,LessonRoute}.tsx` 与 `src/features/theory-academy/components/{TheoryHome,TheoryPlacementTest}.tsx`；同步对应测试与新增 `LessonRoute.test.tsx`。
- 同步 `docs/PRD.md` §5.16.15、`docs/TDD.md` §17 来源覆盖、`docs/CHANGELOG.md` 与本 change。
