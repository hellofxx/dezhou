# Design

## Context

动机与范围见 `proposal.md`，行为契约见两份 delta spec。现有实现的关键约束如下：

- `/lesson` 的 `CourseHub.tsx` 把 `CourseHubHeader`、`NextActionCard`（主 CTA + `secondary` 次要 CTA）、四段 `CourseStageCard`、`CourseLocalBranchCard`、`CourseMasteryDualCard`、`CourseCoverageCard` 与 `CourseHubCatalog` 一次性渲染；`useCourseHubModel.ts` 同时算出关系、掌握度、覆盖率和下一步。
- 唯一推荐入口 `buildHubNextAction` 的优先级是：基础入门 → 理论 SRS → 通用 SRS → 阶段内理论弱项 → 阶段内低分实战 → 下一门实战 → 阶段内未读理论章 → 完成。弱项阈值沿用 `ACADEMY_MASTERY_THRESHOLDS.passing` 的口径（当前 `hubNextAction` 另写了 `WEAK_SCORE_PASSING = 60`）。
- `buildNextStepSecondary` 只在首页的 `NextActionCard` 上提供「回看概念 / 去练实战」。实战阅读/完成页与理论章末已经有规范关系入口（`CourseConceptRail`、`CourseDoneView`、`PracticeBridgeCard`），可继续承担成对步骤。
- 阶段 `theoryChapterIds` / `lessonIds` 由既有快照构建，不改；`hubFrom(stageIndex)` 与 `resolveCourseBack` 已能把执行页的返回解析为 `/lesson#hub-stage-N`，`CourseHub` 已有按 hash 滚动到阶段卡的效果。
- `lessonAttempts[lessonId]` 在每次课后小测/Drill 后写入（含首次与重考），`academyProgress.quizScores[lessonId]` 是历史最高分；两者都不在本轮新增。

## Goals / Non-Goals

**Goals:**

- 默认 `/lesson` 只呈现一个可执行推荐（学什么、为什么、完成标准），并且推荐来自确定性纯函数与同一份学习快照。
- 完整双泳道、关系、补充章、掌握度、覆盖率与目录搬到同一个「完整课程地图」的按需视图；返回锚点自动打开地图。
- 把「先修」从门槛观感变为「建议先读」，只对真实门禁保留解锁措辞。
- 关系卡片在实战页 / 完成页按学习时刻渐进出现，并保持已有可访问性门禁与只读语义。

**Non-Goals:**

- 不改变任何 store、persist、Level / 理论解锁、首考认证、SRS、掌握度或完成协议。
- 不修改规范关系数据、课程正文、题库，也不在本轮处理体检候选。
- 不新建独立路由、后台、依赖或第二套关系事实源。
- 不把关系主锚点变成完成前置条件，不用每次访问写任何新状态。

## Decisions

### 决策 1：一个纯函数产出首页推荐，替换旧下一步决策而非叠加第二套

新增 `src/features/strategy-academy/utils/courseGuidance.ts`，导出 `buildCourseGuidance(input)`。入口输入沿用 `HubStage[]`、已完成课时/章、两种分数映射、到期数量、`theoryReady`、`basicsCompleted`、可访问章集合与 `lessonAttempts`。返回判别联合 `CourseGuidance`：

- `kind: 'basics' | 'review' | 'concept' | 'practice' | 'done' | 'blocked'`，带 `id`、`route`、可选 `stageIndex` / `chapterId` / `targetId`；
- `reason` 是带参数的判别对象（例如 `dueReview { count }`、`weakConcept { score, threshold }`、`weakLesson { score, threshold }`、`preparePractice { chapterId, lessonId }`、`nextLesson` / `nextConcept`），不是渲染好的字符串；
- `completionKind: 'basics' | 'review' | 'chapter' | 'lesson' | 'none'`，由卡片用 i18n 呈现「怎样算完成这一小步」。

顺序固定为：基础入门 → 理论到期复习 → 通用到期复习 → 理论弱概念 → 低分实战 → 当前阶段下一课（必要时先读主锚点章）→ 阶段内未读理论章 → 完成。没有 `current` 阶段时沿用旧逻辑，在已解锁阶段中收尾未读理论章再回到 done。重复传入同一份状态必须产生完全相同的对象；纯函数不做日期、随机、I/O 或读取 store。`hubNextAction.ts` 与其测试迁移到这一入口并删除旧函数；弱分阈值统一引用 `ACADEMY_MASTERY_THRESHOLDS.passing`，删除本地 60 常量。弱项候选只取当前阶段内可访问、未完成且非免修的目标（章看 `accessibleChapterIds` 与 `completedChapters`，课看 `accessibleLessonIds`、`nonExemptLessonIds` 与 `completedLessons`）；已完成课即使首考分低也不再被推荐，后续由 SRS / 复习承接。

**备选**：保留 `hubNextAction` 并另写 `guidance.ts` 在 hook 中二选一。否决：同一首页会出现两套可能分叉的优先级与阈值，守卫也无法证明它们一致。

### 决策 2：「先读主概念」是下一课步骤的形态，不是新优先级或门槛

在弱项、到期复习都处理完、准备推荐 `current.nextLessonId ?? firstIncomplete` 时，先读以下条件**全部**成立才把这一步变成“为新课做准备”的理论章推荐：

1. `theoryReady` 为真（理论快照存在，不能把未加载当作未读）；
2. `getLessonRelations(variant, lessonId)` 为 `ok` 且有 tier=primary 且 type=prerequisite 的主锚点（application / extension 主锚点保留展示但不触发先读；例如 l1-basics 与 t1-combinatorics 调整为 application 主锚点，让学员先掌握规则与牌型，再深化组合计数，不强迫先读数理）；
3. 该主锚点章在既有理论门禁可访问集合内；
4. 该章未在 `completedChapters` 中；
5. 该课没有任何练习证据：`lessonAttempts[lessonId]` 未定义，且 `academyProgress.quizScores[lessonId]` 未定义，且该课不在 `completedLessons` 中。

可访问性以共享 `getAccessibleLessonIds` 为准：除阶段门禁、免修与已完成前项外，还应用课时级 `lessonPrerequisites`，且跨变体课时不进入集合；先读章也必须在理论门禁可访问集合内。

条件不满足就直接推荐该实战课。若关系资料缺失/该变体未覆盖（`unavailable` / `empty` / `not-found`），也直接推荐该课，并在卡片上用现有的「关系资料暂不可用」提示，不猜锚点。`reason.kind='preparePractice'` 携带章与课 id，卡片从标题映射取课名，用建议性语言说明“先读这一章，为下一步练《某课》准备”，完成标准仍是本章小测。只有这个函数会改变首页推荐；直接打开 `/lesson/:id`、理论章页、完成页的路径和门禁完全不变，所以先读建议不会成为新门槛。

为避免「刚读完章但尚未小测」与「练过但没读完章」反复横跳：章是否已有完成记录只看 `theorySnapshot.completedChapters`（阅读页完成章后写入），课是否练过看上述证据；两者任一满足就不再加先读步骤。弱项未读不一定已完成：弱概念只从已有低分（`conceptScores`）且可访问的章里选，未测章不是弱项；弱实战只从 `lessonScores` 的低分里选，沿用旧口径。

**备选**：把理论章设成实战的门禁，或把一章一课固定为“学习单元”。否决：规范关系是多对多且章可跨阶段复用，设门禁会改变既有完成/解锁语义；固定单元还会造成重复学习或漏掉共享章。

### 决策 3：推荐理由与触发条件共用同一个对象

卡片不重新计算分数或比较阈值，只读 `guidance.reason`：到期复习显示 `count`；弱概念/弱课显示产生本次触发用的 `score` 与 `threshold`；先读显示目标课名；普通下一课/章只显示「开始新内容 / 下一课」通用说明，不推断不熟；done / blocked 用固定解释。分数来源沿用现有：概念 `resolveFirstScore`（`chapterAttempts.firstScore` 优先、回退 `quizScores`），实战 `lessonAttempts.firstScore` 优先、回退 `quizScores`。数字展示前由视图确认是有限数值（旧数据可能缺失），无值时只说明当前状态而不编造。理由文案全部新加到 `academy` locale 的 zh/en（不新增 i18n namespace），使用插值参数而不是在函数里拼中文；不产生「你还不熟」等没有证据的措辞。

### 决策 4：同一 `/lesson` 内分两种呈现，地图用查询参数与 hash 恢复

不新增路由。`CourseHub` 维护 `view: 'task' | 'map'`，初值由 URL 决定：`location.search` 中 `view=map`，或 `location.hash` 匹配 `#hub-stage-N` 时即为 `map`。默认 task 视图包含：精简页头（课程名/当前阶段标题、最小进度数字、既有 `VariantToggle`）、单张 `CourseGuidanceCard`、显眼的「查看完整课程地图」按钮，以及通往既有 `/academy`、`/theory` 地图的入口。默认视图不渲染 `CourseStageCard`、掌握度双卡、覆盖率、完整目录，也不渲染第二个学习动作 CTA。

学员点击「查看完整课程地图」时把 URL 变为 `/lesson?view=map` 再渲染；提供「回到当前任务」把 URL 变回 `/lesson`。地图视图保留 `CourseHubHeader`、四段 `CourseStageCard`（含全部关系）、`CourseLocalBranchCard`、`CourseMasteryDualCard`、`CourseCoverageCard`、`CourseHubCatalog`，顶部不再放 `NextActionCard`，避免推荐与地图争抢。`/lesson#hub-stage-N` 或 `/lesson?view=map#hub-stage-N` 要在本视图下等待一次渲染后滚动到目标元素，滚动效果依赖 `[view, location.hash, stages.length]`；`hash` 为空且 `view` 不为 map 时回到 task。默认任务卡入口统一传 `hubFrom()`（不带 stageIndex），执行页返回 `/lesson` 任务视图；只有地图的阶段卡 / 泳道链接传 `hubFrom(stageIndex)`，返回 `/lesson#hub-stage-N` 重新打开地图并定位到原阶段。理论章完成页 `PracticeBridgeCard` 进入实战时传 `practiceBridgeFrom(chapterId)`；`resolveCourseBack` 对 `hub` 来源且经路径白名单校验的 `returnTo` 回到原 `/theory/chapter/:id`（labelKey=`nav.backToOriginChapter`），不回课程主线。只要打开地图或从地图进入又返回，推荐与学习状态都不变。

**备选**：新增 `/lesson/map` 路由。否决：会新增一条导航主线并需要更多 route/lazy chunk 与返回适配；查询参数与 hash 足够表达并按需渲染，也不改变现有 `/lesson` 深链。

### 决策 5：删除首页并列 CTA；成对步骤回到学习情境里

`useCourseHubModel` 不再计算 `secondary`；删除 `buildNextStepSecondary.ts` 及其测试，`NextActionCard` 由 `CourseGuidanceCard` 取代（只保留一个 `<Link>` 主 CTA，非 CTA 的纯文本完成标准不作为一个动作）。`academyNextStepConsistency.guard.test.ts` 保留并改为验证新推荐函数的跨状态不变量：每个任务的 route 对应可访问目标、先读章必须是 type=prerequisite 的 primary、可访问且未完成、练习证据存在时不得再推荐同一章先读、没有可访问章时必须直接给实战课、结果确定。

理论章完成的 `PracticeBridgeCard`、实战阅读/完成页的 `CourseConceptRail` 仍以规范主关系给出成对入口；它们不改首页优先级。`CourseConceptRail` 改为先显示主锚点的一句「建议先读 · 目的」链接（可访问），再提供「查看全部 N 条概念关系」折叠按钮，把现有 `TheoryBridgeCard` 的全部锚点列表放进展开区；主章不可访问时显示现有门禁说明且不出可点击链接。`CourseDoneView` 的「查看理论推导」区复用同一边界：先给主锚点回链与理由，再按需展开全部锚点；检查点入口继续只在 `isCheckpointUnlocked` 为真时渲染，不放宽检查点条件、不写记录。理论章末实践推荐保持已过滤的当前变体可访问项并排除已完成课时（全部已完成只提示可去轨道挑战，原本无关联则提示无关联），仅调整文案语义。地图 StageLane 的实战 / 概念关系出口同样按真实可访问性过滤：不可访问目标渲染为非链接说明并保留真实解锁条件。`RelationBridgeDisclosure` / `CourseConceptRail` / `CourseDoneView`、地图泳道的关系出口和枢纽引导卡的关系提示只在 items 为空或资料不可用时显示未关联 / 不可用；有补充关系但缺主锚点时仍展示全部，不误报未关联。

**备选**：把所有关系卡片直接删掉或全部默认折叠隐藏。否决：它们正是“先读—练习—回看”的完整学习环，只是不应代替首页决策。

### 决策 6：把「先修 / 主关联」改成建议性文案，但只改学员可见值

不重命名数据类型、关系键或审计码（`prerequisite`、`primary`、`primaryBadge` 等仍存在）；只改 i18n 的学员可见值为「建议先读」「主要对应」「读完后可练这里」等，不出现 `primary` 或让人误以为可进入内容被锁的文案。`theory` 与 `academy` 各自的 `relation.*` 文案要同步改（两院各自消费），并保留真实门禁的解锁文案（理论章可访问性、检查点 `checkpointLocked`、阶段/Level 解锁）。关系不可用 / 未关联的状态沿用既有 4 态读取，`unavailable` 仍提示资料暂不可用并保留普通章/课入口。

### 决策 7：边界状态都可解释、可退出

- 阶段数据为空：保留骨架与 10s 超时；超时态除说明外提供重试（页面刷新）与去 `/academy`、`/theory` 现有地图的链接，不渲染空任务卡。
- `blocked`：任务卡显示说明，并给完整地图入口；`done`：显示完成说明与去 `/academy`、`/theory` 地图及完整地图入口，不重新推荐已完成项。
- 理论快照未就绪（`theoryReady=false`）：不推荐未读理论章、不读取概念分做弱项判断；可推荐下一实战（不再做先读决定），卡片显示关系资料暂不可用的说明。`beforeTheoryReady` 与现有 skeleton 一样不阻塞基础/复习/实战。

## Risks / Trade-offs

- [地图藏在按需视图后，新用户找不到完整课程] → 首页保留醒目的地图按钮、课程目录链接与「已完成/总数」最小进度；从地图返回后 hash 自动重开并定位；默认视图只隐藏地图，不删除入口。
- [先读建议让学员误以为是强制门槛] → 文案只讲用途与下一步，无锁图标、use 建议性动词；直接打开/完成课时的现有路径与门禁不变；守卫断言先读不参与可访问性判定。
- [推荐显示与计算口径不一致] → 理由与触发共用 `reason` 对象；不在组件里重算阈值或分数；单测覆盖同一输入下理由数字等于输入分数。
- [旧 `hubNextAction` 的调用与守卫一起删改导致回归] → 先保留优先级输入不变量表，将旧决策测试迁到 `courseGuidance.test.ts` 并追加先读分支的边界用例；guard 全状态扫描。
- [hash 自动打开地图造成默认视图闪烁或滚动落空] → `view` 初始值由 hash 同帧推导，避免先渲染任务卡再切换；滚动放在地图卡挂载后的 effect，按 `[view, hash, stages.length]` 重跑；无 hash 时严格回 task。
- [文案大改造成 zh/en 漏 key 或既有测试文案断言失败] → 只改值不加新 namespace；`staticKeyGuard` / i18n 双语守卫 / content 相关守卫全跑；逐处更新测试断言，不为过测试保留旧措辞。
- [运动/移动回归] → 使用既有 Button/Link 与焦点环，展开按钮仍是原生 button，触控目标最少 44px；测试断点与键盘，不以悬停作为唯一入口。

## Migration Plan

无数据迁移、无 persist version 变更、无新增依赖。实施顺序：先写纯函数与测试（先读逻辑可独立验证）→ 切换 `useCourseHubModel` 与首页任务卡 → 地图视图 / URL 恢复 → 课程与完成页渐进关系 → 文案 / 守卫 / 文档 → `pnpm verify`、真实浏览器验收（桌面与移动）→ 清理。回滚只需 revert 本次 UI / 纯函数提交；因为它没有写持久化字段，旧版本可直接使用现有数据。

## Open Questions

无。粒度文案与逐条理由是否专属属于实现自定，不影响契约、方案或任务拆分。
