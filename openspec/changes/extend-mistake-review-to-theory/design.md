# Design

## Context

`TheoryChapterView` 的 `phase` 为 reading / quiz / done。`TheoryQuiz` 在最后一题完成时回传 `wrongQuestionIds`，父层只用它创建本章 SRS 复习项与写章级尝试，随后 `setResult({ score, correct, total })`，错题 id 未进入结果态。`TheoryChapterDone` 的通过 / 待复习提示承诺复看解析，但界面只有分数与下一章 / 重考动作。策略上一轮已经有结果态错题复盘，现有结构可抽取复用。用户已授权按目标最优方案执行，无需再询问。

- 理论题源为 `chapter.quiz`，本地化入口是 `resolveTheoryQuizQuestion(t, q)`，与 `TheoryQuiz` 作答时使用同一组 `theory.quiz.<id>.*` key。
- 既有 `AcademyPeek` 默认折叠题解，`AcademyQuizExplanation tone="neutral"` 是中性答案与解析容器，`SectionLabel as="h3"` 提供区块标题与计数。
- 策略 `CourseMistakeReview` 只读本地 `wrongQuestionIds`；理论同样不需要把错题写入 store。SRS 仅由既有 `handleQuizComplete` 写入，复盘不写。

## Goals / Non-Goals

**Goals:**

- 理论章末结果可立即回看本轮错题的题面、正确选项与解析，先重做再展开。
- 两个学院共享同一复盘行为与 DOM/无障碍语义，各自保留本地化薄包装与题面解析方式。
- 无错题、未知 id 不渲染；重考或重新阅读不残留上一轮。

**Non-Goals:**

- 不新增跨轮错题本、持久化字段、SRS 写入或专门路由。
- 不改`TheoryChapterView` 的抽题、判分、首考口径、掌握度三态、主次 CTA、下一章解锁或理论进度记录。
- 不将复盘扩展至 Drill 或策略已有行为之外的其他反馈面。

## Decisions

### 决策 1：共享纯展示组件，两院只做本地化薄包装

新增 `AcademyMistakeReview`，导出 `AcademyMistakeReviewLabels`、`AcademyMistakeReviewProps` 与组件。它不 import 任何 feature、i18n 或 store；调用方传入 `wrongQuestionIds`、`questions`、`resolveQuestion` 与六个文案构造器。它内部建 id→题 Map、按输入顺序 Set 去重、未知 id 跳过、经 `resolveQuestion` 返回已解析题目。`CourseMistakeReview` 改为调用 `resolveQuizQuestion` 的薄包装；新增 `TheoryMistakeReview` 调用 `resolveTheoryQuizQuestion`。两个真实生产消费者满足 shared 准入。

**备选**：复制策略组件到理论模块。否决：会增加一份默认折叠、去重、可访问性与错误处理的重复实现，还会让两院结果体验漂移。

### 决策 2：错题仅存于当前视图的本地状态

`TheoryChapterView` 把本轮 `wrongQuestionIds` 并入已有的本地 `result` state：仅在官方小测完成回调中随成绩保存，`onReview` 回阅读、`onRetry` 开始重考、切换章节时以 `setResult(null)` 清空（不另设平行 state）。它不写 store、不改 persist。`TheoryChapterDone` 接收可选 `wrongQuestionIds?`，与 `result && wrongQuestionIds?.length` 时有条件渲染；题源仍是 `chapter.quiz`。没有有效错题时交由共享组件返回 `null`，不显示空壳。

### 决策 3：保留理论双语解析，不显示题库原始中文

`TheoryMistakeReview` 的 `resolveQuestion` 必须调用既有的 `resolveTheoryQuizQuestion`，使用 `theory.quiz.<id>.question/options.N/explanation` 与 `defaultValue` 回退。界面文案用新增的 `theory.chapterView.mistakeReview*` 静态 key，zh / en 对称，不在组件中拼装翻译 key。正确答案取 `options[correctIndex] ?? ''`，不依赖原选项顺序。

### 决策 4：只读反馈不改掌握度或学习记录

结果页的 `masteryState`、首次成绩、重考显示与 CTA 布局保持原样。展开 / 收起错题只改 `AcademyPeek` 的本地 UI 状态；不调用 `recordLearningAnswer` / SRS / `recordChapterAttempt` / 完成命令。结果页面无新增隐藏、禁用或权限判断。

### 决策 5：把共享项登记为主契约

在根 AGENTS.md 的学院共享组件契约、shared AGENTS 的学院共享组件清单、TDD 的对应实现与变更记录中登记该共享复盘组件与两院消费者；运行 shared 准入、行数、i18n 与 agents map 守卫并同步生成物。

## Risks / Trade-offs

- `TheoryChapterView` 接近 300 行上限：复盘实现独立成 `TheoryMistakeReview` 并复用共享组件；错题 id 并入已有 `result` state，复盘的交互状态留在 `AcademyPeek` 内，视图维持 304 行（≤ 原 307 行预算，不放宽复杂度上限）。
- 测试断言真实题面时可能受语言解析 / 随机顺序影响：包装测试直接由 `findChapterById` 提供题源，界面集成测试用既有抽题函数定位本轮错题。
- 复盘展开会增加长列表高度：共享 `AcademyPeek` 保留默认折叠与滚动，同时用真实 1440 与 390 视口检查无横向溢出。
- 不触碰任何持久化或解锁，避免本轮把教学过程反馈误变成新门禁。
