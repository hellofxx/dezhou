# Design

## Context

掌握度反馈校准（`align-mastery-feedback`）已把完成与掌握分开：结果页按首次正式成绩显示三态，并在通过 / 待复习提示中承诺「回看错题解析」。当前真正可用的解析只在答题后的逐题反馈里；结果阶段 `LessonQuiz` 已卸载，`CourseView` 的 `CompleteCourseParams` 使用 `wrongQuestionIds` 写 SRS，但没有向结果组件提供题解。用户已授权按目标最优方案直接执行，不再询问。

- `LessonQuizResult`（`LessonQuiz.tsx`）已包含本轮的 `wrongQuestionIds: string[]`，由 `LessonQuiz` 在每次答错时记录题目的稳定 `id`。
- `CourseView` 的 `handleQuizComplete(result)` 保存 `quizScore` 并调用 `completeCourse`，然后进入 `done` 并打开 `CourseDoneSlip`；`handleRestart` 回到 `reading`，`handleDrillComplete` 进入 Drill 完成态。
- `CourseDoneView` 与 `CourseDoneSlip` 是同一完成态的两个结果面；后者通过共享 `ResultSlip` 的 `detail` 槽在动作区之前渲染可滚动内容。
- 当前课题库为 `lesson.quiz`；`resolveQuizQuestion(t, question)` 是已建立的双语解析函数，读取 `academy.lessonQuiz.<id>.*`，无内容包时回退原始数据。
- `AcademyPeek` 已提供默认折叠的按钮、`aria-expanded` / `aria-controls` 与展开滚动区；`SectionLabel` 提供 section 标题；`AcademyQuizExplanation tone="neutral"` 提供中性解析容器。

## Goals / Non-Goals

**Goals:**

- 在结果阶段把本轮错题的「重做 → 核对 → 理解」接到既有掌握度反馈后面。
- 同时覆盖结果页与结果纸条，不限分数档位；不把完成或低分变成新门禁。
- 不同轮次、不同语言下只显示当轮真实错题；无错题或 Drill 不出现空壳。

**Non-Goals:**

- 不做错题本、不做跨轮持久化错题集、不新增专门复习路由。
- 不改变作答、抽题、判分、首考 / 重考、掌握度、ELO、SRS、完成 / 解锁或 persist。
- 不改 `LessonQuiz` 的逐题反馈、结果签约或掌握度三态面板；不新增依赖或 shared 层文件。

## Decisions

### 决策 1：错题只取本轮结果，不新建持久状态

`CourseView` 新增局部 `wrongQuestionIds` state，在 `handleQuizComplete` 中用 `result.wrongQuestionIds` 覆盖；在 `handleRestart` 与 `handleDrillComplete` 清空。它仅服务当前渲染的结果面，不写入 store。这样刷新 / 重学后的下一次测验不会残留上一轮错题，也不改变已被测试与持久化守卫锁定的学习记录。

**备选**：把错题集放进 store。否决：本轮无跨轮回顾需求，且会扩大 persist schema 与迁移面；现有 SRS 已承接错题，不需要第二份永久数据。

### 决策 2：新结果组件是共享的结果子视图，不是新路由或 shared 层模块

新增 `src/features/strategy-academy/components/CourseMistakeReview.tsx`，接受 `wrongQuestionIds`、`questions` 与可选 `className`。它用 Map 找题、Set 去重，保留 `wrongQuestionIds` 顺序并跳过不存在的 id；输出题号与题干，每题经 `AcademyPeek` 默认折叠，展开后以中性的 `AcademyQuizExplanation` 显示「正确答案：…」与解析。无有效错题返回 `null`。

组件只被策略结果页和结果纸条使用（同一 feature）；理论结果面当前没有等价题解需求或错题数据线，不能为了 shared 准入硬造第二消费者，因此留在策略模块。复用既有 `AcademyPeek` / `SectionLabel` / `AcademyQuizExplanation`，不复制折叠交互或手写按钮。

**备选**：放到 `shared/` 以便未来复用。否决：single-consumer 违反 shared 准入门槛；需要时再抽取最小单元。

### 决策 3：题干与解析必须走现有双语解析，而不是直接显示数据原文

匹配到 `QuizQuestion` 后调用 `resolveQuizQuestion(t, source)`，再渲染题面、正确选项和解析。它与 `LessonQuiz` 作答时使用的翻译 key 一致，所以英文模式能看到英文题面 / 选项 / 解析（若内容未命中则按函数既有 `defaultValue` 回退）。正确选项由 `options[correctIndex] ?? ''` 取值，不复用可能尚未解析的原始题干。

新增的界面文案只使用 `academy.courseView` 静态 key（标题、计数、提示、题号、展开按钮、正确答案前缀），zh 与 en 对称；不使用动态拼 key。

### 决策 4：两个结果面都展示，但 Drill 与无错题时不展示

`CourseDoneView` 在分数提示之后、动作按钮之前插入复盘；`CourseDoneSlip` 把复盘放进 `ResultSlip` 的 `detail` 槽，并与重考说明一起包在间距容器内。两者只在 `!isDrill` 且错题数组与题库均非空时传入。`ResultSlip` 已有 76vh 滚动，不新增模态、层级或高度限制；`AcademyPeek` 自身折叠让结果面在未展开时保持紧凑。

Drill 没有掌握度判定，也不承诺题解复盘；即使调用方误传 `wrongQuestionIds`，两个结果组件也不会渲染。无错题（全对）不出现「错题复盘」空标题。

### 决策 5：只做反馈，不改变学习记录与门禁

本轮不修改 `completeCourse`、`strategySrs`、progress、`lessonAttempts`、`quizScores`、ELO / SRS / 解锁或掌握度函数。错题仍由既有 `completeCourse` 写 SRS；本组件只读本轮 id 与该课题库。结果页主次 CTA、下一课可用性与既有三态结论保持原样。

## Risks / Trade-offs

- 结果纸条在展开多道复盘后变高：复用既有滚动容器与折叠默认关闭；用真实浏览器检查桌面与 390px 移动视口。
- 错题 id 缺失或重复：跳过未知 id 并去重，避免 React key 冲突和空解析；组件测试锁定顺序与去重。
- 错题会被下一轮覆盖、重学清空：符合「本轮」语义，不承担跨轮错题本；不将当前错题写成新的 SRS 写入来源。
- 本次不新增跨模块契约，因此无需修改根 `AGENTS.md` 或 `src/shared/AGENTS.md`；TDD 的掌握度反馈段落补复盘证据，PRD 新增独立功能行与验收标准。
