# Design

## Context

动机与范围见 `proposal.md`，行为契约见 delta spec。当前实现与约束：

- `src/features/strategy-academy/utils/academyMastery.ts` 已定义 80/60 两阈值与 `getMasteryState`、`resolveFirstScore`、`summarizeMastery`；但只有枢纽及策略工具引用，策略完成组件与理论章末完成页没有引用它。
- `CourseDoneSlip` / `CourseDoneView` 只接收 `quizScore`，完成态无条件使用「本课已掌握」或「课程完成！」与成功图标；`TheoryChapterDone` 以 `result.score >= 70` 选择 Trophy / BookOpen，标题始终「本章完成」。
- `CourseView` 的 `lessonAttemptRecord` 来自 `lessonAttempts[lessonId]`；`completeCourse` 后同步可读，record 含 `firstScore`、`attempts`、`lastScore` 等。理论 `TheoryChapterView` 的 `attempt = chapterAttempts?.[chapter.id]` 同理，`recordChapterAttempt` 首次写 `firstScore`，重考不改它。
- `LessonQuiz` 在最后一题 `setFinished(true)` 并调用 `onComplete`；生产父层立刻切到 done 并卸载它，因此内部 70 分结果屏与「重新测验」只在单测中可达。
- PRD 5.16.10 / 5.27.5 / 5.27.12 与掌握度表：首次正式成绩定掌握度（≥80 已掌握、60–79 通过、<60 待复习）；重考只更新 best/last 并进 SRS，不改掌握度 / ELO；掌握度只读、不门禁，低分不得拦。

## Goals / Non-Goals

**Goals:**

- 两院结果页对同一首次成绩给出同一个掌握度结论，阈值只有一个事实源。
- 结果页同时回答「掌握得怎样」与「下一步先做什么」，重考不让学员误以为掌握度被刷新。
- 保留完成 / 解锁 / 首考 / ELO / SRS 全部现有语义；低分反馈只是更准确的教学建议。

**Non-Goals:**

- 不修改任何 store、persist、课程数据、题库、解锁、认证或 ELO/SRS 写入。
- 不新增门槛、不把掌握度变成锁定条件、不隐藏或禁用「下一课 / 下一章」。
- 不重构结果页的共享壳层或视觉令牌，不改无关的关系桥接与轨道推荐。

## Decisions

### 决策 1：掌握度阈值与状态判定抽到 shared，旧路径保留 re-export

新增 `src/shared/utils/academyMasteryScale.ts`，只放 `ACADEMY_MASTERY_THRESHOLDS = { mastered: 80, passing: 60 }`、`MasteryThresholds` 与 `getMasteryState(score, thresholds?)`。`strategy-academy/utils/academyMastery.ts` 从 shared 导入并 re-export 它们，继续拥有 `resolveFirstScore` / `summarizeMastery`。

两院结果页都直接调用 shared 的 `getMasteryState(firstScore)`，不做本地分数比较，不复制 80 或 60；提示中的阈值数字从常量插值取得。共享准入由 strategy util 与 theory 结果组件两个生产消费者满足；旧路径继续存在，避免无关引用与历史文档同时失效。

**备选**：把整个 `academyMastery.ts` 移入 shared 并改所有 import。否决：改动面大且文档/历史引用多，且 `resolveFirstScore` / `summarizeMastery` 目前仍只有策略消费方；只抽两院共用的最小单元即可。

### 决策 2：判定口径是首次正式成绩；重考只并列显示、不重判掌握度

`CourseView` 把 `firstScore = lessonAttemptRecord?.firstScore ?? quizScore` 与 `attemptCount = lessonAttemptRecord?.attempts ?? 1` 传给 `CourseDoneView` 与 `CourseDoneSlip`；`TheoryChapterView` 把 `attempt?.firstScore` 与 `attempt?.attempts` 传给 `TheoryChapterDone`（组件 props 均设为可选，缺省回退本次成绩与 1 次，保证旧调用与渲染测试不破坏）。

结果页始终显示本次 `quizScore` / `result.score`。`attemptCount > 1` 时另列首考成绩并显示「重考只作练习；掌握度仍按首次测验成绩判定」之类的说明；首考时不必冗余说明。判状态时 `firstScore` 优先于本次成绩，0 分是合法值，不做 truthy 判断。

**备选**：用 `max(firstScore, latestScore)` 或每次都用本次成绩判断。否决：与 PRD「掌握度保持首次成绩，重考只更新 best/last」冲突，重考满分会制造虚假的掌握度。

### 决策 3：结果页是反馈与下一步建议，不是新门禁；三种状态对应不同主次动作

阈值结论均只来自 `getMasteryState(firstScore)`：

- mastered（≥80）：标题「已掌握」；成功/Trophy 语义；已有下一课时把「下一课」作为主 CTA，重学作为次动作。
- passing（60–79）：标题「通过，继续巩固」；用通过态而非奖杯/已掌握措辞；未达掌握线时「重学本课 / 重新挑战小测」为主，「下一课 / 下一章」降级但保留可用。
- needsReview（<60）：标题「待复习」；提示先回看错题解析或重学；主 CTA 同样是重学/重考，下一课仍可点。

`ResultSlip` tone 映射为 mastered → success、passing → neutral、needsReview → warning（避免 Trophy 与 danger 的惩罚性误读），并显示「掌握度：…」徽章；内联 `CourseDoneView` 的图标分别用 Trophy / CheckCircle2 / AlertTriangle 与已有 mastery 色 token（`--poker-success`、`--brass-bright`、`--poker-terra-bright`）。`TheoryChapterDone` 用同一三态标题、图标与提示。`NextChapterNav` 增加可选 `variant`（缺省保持 `default`，既有调用不变），非 mastered 时下一章降级为 outline、重考为主。

`CourseDoneSlip` 原本 detail 里的重复「重学本课」并入 `ResultActions`；actions 的顺序与 variant 随状态变，但下一课始终存在且可点。`ResultActions` 继续负责 44px 触控、focus ring 与堆叠。

实现 MUST NOT 修改 `completeCourse` / `recordChapterAttempt` 的结果写入，也不新增任何 `isLocked` 判断。低分学员的完成记录仍会写入，SRS 仍由既有协调器承接。

**备选**：低分时隐藏下一课。否决：PRD 明确掌握度只读不门禁；且这会改变完成解锁语义。

### 决策 4：移除 LessonQuiz 内部的 70 分结果屏，结果只由父级 page 呈现

`LessonQuiz` 在最后一题提交时保留一次性的 `finished` 守卫，但 `if (finished) return null`：不再渲染 70 分图标 / 「通过」文案 / 本地「重新测验」，也不再保留重置所有 state 的 `handleRetry`。删除无用的 Trophy、RotateCcw 等 import；`BookOpen` 仍用于「回顾本课」入口。`onComplete` 仍只带既有 `LessonQuizResult`，签约不变。

**备选**：把 70 改成 60/80 并保留内部结果屏。否决：生产不可达，且同一结果会由父层结果页再显示一次，形成两套不同步的反馈；删除死分支最小且消除 70 魔数。

### 决策 5：Drill 只看完成，不套用掌握度

Drill 没有通过/掌握阈值。保留 `CourseDoneView` 的「训练完成！」，并把 `CourseDoneSlip` 的 drill 标题从「训练达标」改为既有 `academy.courseView.drillComplete` 的「训练完成！」；Drill 的分数 / 正确率 / 用时与按钮流程不变，不调用 `getMasteryState`。

### 决策 6：文案、测试与文档同批交付

zh/en 用静态 key 新增三态标题与提示、首考 / 本次得分标签、重考说明与掌握度徽章；使用插值传阈值、首考分数，不拼中文，不动态拼 key。所有结果反馈 key 同时落 zh 与 en。组件测试覆盖 80/79/60/59 边界、重考（首考 60 / 本次 100）、三种主 CTA 与「下一课不被隐藏」；理论测试覆盖同样阈值与提示；LessonQuiz 测试改为断言 `onComplete` 恰一次、不出现旧 70 屏。

`docs/PRD.md` 补结果反馈契约；`docs/TDD.md` 与根 `AGENTS.md` / `src/shared/AGENTS.md` 更新掌握度归属（阈值 shared + 策略汇总）；`docs/CHANGELOG.md` 加本轮条目。最后 `pnpm verify`、`pnpm build` 与浏览器验证（三种分数状态、重考并列、按钮可用）通过。

## Risks / Trade-offs

- `firstScore` 仅在 record 存在时才有保障；旧数据无 record 时回退本次成绩（与既有 `resolveFirstScore` 的回退一致），组件 props 缺失也按本次处理。
- 文案变长可能使结果纸条变高；ResultSlip 的 76vh 滚动与按钮 min-h-11 不变，需浏览器复核移动端不溢出。
- `NextChapterNav` 新增可选 variant 不能改变既有解锁态提示与阅读页缺省调用；保留现有测试并新增完成页目标态。