# Proposal

## Why

学员完成课后测验或章末小测后，结果页既要解释「我现在掌握得怎样」，也要决定「接下来先做什么」。当前实现把完成与掌握混同：策略完成页无论得分都展示「本课已掌握」与成功图标；理论完成页以 70 分为界切换图标且标题始终是「本章完成」，与 PRD 的 ≥80 已掌握、60–79 通过、<60 待复习不一致；`LessonQuiz` 还保留一份生产不可达的 70 分结果屏。初学者可能把 60 分当成掌握，或把重考的满分当成已经扭转了首次掌握度，从而系统性高估能力，也不知道下一步该补哪里。

## What Changes

- **掌握度判定回到唯一阈值源**：把 `ACADEMY_MASTERY_THRESHOLDS`、`MasteryThresholds` 与 `getMasteryState` 抽到 `src/shared/utils/academyMasteryScale.ts`；策略旧文件只做 re-export 保持兼容，理论结果页直接消费同一函数。两院不再各自比较分数，也不得出现 70 分口径。
- **策略课后测验结果分层反馈**：`CourseDoneView` 与 `CourseDoneSlip` 按 `getMasteryState(firstScore)` 显示「本课已掌握 / 通过，继续巩固 / 待复习」，并给出状态相应的图标、色彩与提示。未掌握时「重学本课」为主 CTA、「下一课」降级但保持可点；已掌握时「下一课」为主 CTA。
- **重考不刷新掌握度**：结果页显示本次 `quizScore`；`attemptCount > 1` 时另列首考 `firstScore`，并注明重考只作练习、掌握度仍按首次测验。`firstScore` 与 `attemptCount` 由 `CourseView` 从 `lessonAttempts` 读取并传给两个结果组件。
- **理论章末小测同源反馈**：`TheoryChapterDone` 用同一阈值函数与首次成绩显示三态标题、图标与下一步提示；重考并列展示本次与首考并说明掌握度仍按首考；未掌握时以重考为主、下一章降级但保持可访问。
- **删除生产不可达的第二套结果屏**：`LessonQuiz` 不再渲染以 70 为界的结果屏或本地「重新测验」，最后一题只调用一次 `onComplete`，由父级 `CourseView` 的 result 组件呈现反馈。
- **Drill 不伪装成掌握度判定**：Drill 不套用课程掌握度阈值；其完成纸条使用「训练完成」而非没有定义依据的「训练达标」。
- 同步补齐 zh/en 文案、组件回归测试、PRD/TDD 当前契约与 `docs/CHANGELOG.md` 条目；不改 store、persist、首考/重考写入、ELO、SRS 或解锁规则。

## Capabilities

### New Capabilities

无新增 capability。

### Modified Capabilities

- `course-learning-loop`: 新增「测验结果反馈按掌握度分层」与「课后测验的结果只由父结果页呈现」两条要求，明确首次成绩口径、三种掌握度结论、重考展示、不门禁，以及移除 70 分第二套结果屏。

## Impact

- `src/shared/utils/academyMasteryScale.ts`（新）及 `src/features/strategy-academy/utils/academyMastery.ts`（re-export）；策略 `CourseView`、`CourseDoneView`、`CourseDoneSlip`、`LessonQuiz` 与相关测试；理论 `TheoryChapterView`、`TheoryChapterDone`、`NextChapterNav` 与测试。
- `src/i18n/locales/{zh,en}/{academy,theory}.json` 的结果反馈文案；`docs/PRD.md`、`docs/TDD.md`、`docs/CHANGELOG.md`、根 `AGENTS.md` 与 `src/shared/AGENTS.md` 的掌握度归属说明。
- 不改 `src/features/progress/**`、任一 store / persist / schema、课程数据、题库、解锁条件、首考判定、ELO 或 SRS；不新增依赖、路由或后台。