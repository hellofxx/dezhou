# Proposal

## Why

策略课后测验已有本轮错题复盘，但理论章末小测的通过 / 待复习提示仍写着「回看错题解析，再挑战一次」。做完小测后，逐题解析随 `TheoryQuiz` 卸载，`TheoryChapterView` 只把 `wrongQuestionIds` 用于 SRS 入队，进入结果态便丢失；学员此时无法看到刚做错的题、正确选项或解析。这是理论学习的必经主路径，也是现有反馈文案承诺却无法兑现的教学闭环缺口。

## What Changes

- 把策略与理论共用的错题复盘视图抽成 `shared/components/academy/AcademyMistakeReview`：接收本轮错题 id、题库、解析函数与文案，负责按顺序去重、跳过未知 id、默认折叠答案与解析、无有效错题返回空。策略 `CourseMistakeReview` 与新增理论 `TheoryMistakeReview` 各自只做本地化薄包装。
- `TheoryChapterView` 在本地保存本轮 `wrongQuestionIds`，并在试卷完成、重考、返回阅读与切换章节时正确更新 / 清空；将本轮错题传给 `TheoryChapterDone`。
- `TheoryChapterDone` 在成绩面板之后展示回看题解，继续使用 `chapter.quiz` 与 `resolveTheoryQuizQuestion` 的当前语言翻译；无有效错题不显示空壳。
- 新增 zh/en 理论复习文案与组件、view 集成回归；同步 PRD / TDD / 架构登记 / CHANGELOG，保持只读、不新增持久化、不改掌握度、ELO、SRS、完成与解锁。

## Capabilities

### New Capabilities

无新增 capability。

### Modified Capabilities

- `course-learning-loop`：将「课后测验结果提供本轮错题复盘」从策略课时扩展到理论章末小测；两院共享同一复盘 UI，理论继续使用既有理论题解析，只读且清空边界不变。

## Impact

- 新增 `src/shared/components/academy/AcademyMistakeReview.tsx`、`src/features/theory-academy/components/TheoryMistakeReview.tsx` 与对应测试；策略 `CourseMistakeReview.tsx` 改为薄包装。
- 修改 `TheoryChapterView.tsx`、`TheoryChapterDone.tsx`、理论结果测试、shared 学院组件 facade、zh/en theory locale；同步 shared 学院组件清单与文档。
- 不改理论 store / persist、SRS、掌握度、解锁、路由、题库数据或依赖；不改作答与评分语义。
