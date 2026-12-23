# Design

## Context

`shared/utils/courseBack.ts` 已提供 `courseFrom` state 类型、`hubFrom` / `theoryMapFrom` / `academyMapFrom` / `practiceBridgeFrom` 构造和 `resolveCourseBack` 唯一解析。多数入口已接入，但「去基础入门、被门禁送到基础入门、完成入门去首课」这一条新手主链路还在丢 state。

## Decisions

1. **沿用现有来源契约，不造新字段。** 所有入口继续只写 `{ courseFrom: ... }`，使用现有 helper；消费端只调 `resolveCourseBack(location.state)`，不写第二套判断。
2. **门禁重定向是透传而不是新来源。** `LessonRoute` 在 `!basicsCompleted && level === 1` 时 `<Navigate to="/academy/basics" replace state={location.state} />`；不改变解锁 / 跳过关系。
3. **基础入门完成前后保留同一来源。** `BasicsIntro` 的返回链接用解析后的 `to` 与 `labelKey`；完成倒计时进入 `/lesson/l1-basics` 传 `{ state: location.state }`。缺失或非法 state 由 `resolveCourseBack` 兜底 `/lesson` 与 `nav.backToCourseHub`。
4. **入口打点按所属地图。** `AcademyHome` 零状态 CTA 与工具格的「基础入门」、`LearningTracksView` 的基础入门分支用 `academyMapFrom()`；`TheoryHome` 先修卡与 `TheoryPlacementTest` 的入门向导链接用 `theoryMapFrom()`。其它工具入口不改。
5. **无持久化副作用。** 来源只是一次 history entry 的 `location.state`，不进入 store / persist schema，不改变完成、解锁、ELO、SRS 或路由表。

## Risks

- `location.state` 来自前端导航，格式可能被外部入口伪造；沿用 `resolveCourseBack` 的 whitelist 校验，非法值回退 `/lesson`。
- `<Navigate>` 若丢失 state 会让来源在门禁处断开；新回归测试锁 `MemoryRouter` 重定向后 state 仍在。
- `AcademyHome` 已很接近行数余量；本改动只改既有链接属性和 `onClick`，不新增结构性代码。
