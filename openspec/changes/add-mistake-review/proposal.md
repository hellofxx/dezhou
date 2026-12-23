# Proposal

## Why

掌握度反馈校准后，通过 / 待复习的结果页会让学员「回看错题解析」，但当前结果页只给分数、掌握度和下一步，并没有本轮错题的题面、正确选项或解析。`LessonQuiz` 的逐题解析在提交后随组件卸载，`wrongQuestionIds` 只进入既有 SRS 写入；学员刚得到薄弱项反馈时，无法立刻定位哪道题错了、为什么错，也就难以把「通过但未掌握 / 待复习」转成下一次可执行的复习。初学者需要的不只是分数结论，还需要可回看的错因与可重做的问题。

## What Changes

- 新增策略学院课时结果组件 `CourseMistakeReview`：以本轮 `wrongQuestionIds` 为唯一错题来源，在该课题库匹配题面，按当次错题顺序去重展示；无有效错题时不渲染。
- 每题默认折叠，只展示题号与题干供独立重做；展开后显示当前语言的正确选项与解析。题面、选项和解析经现有 `resolveQuizQuestion` 本地化，不用原始中文数据。
- `CourseView` 在测验完成时保留本轮 `wrongQuestionIds`，传给 `CourseDoneView` 与 `CourseDoneSlip`；重学或进入 Drill 时清空，避免把上一轮错题带到下一轮。
- `CourseDoneView` 在主结果面板显示复盘；`CourseDoneSlip` 在 `ResultSlip` 的详情槽中与重考说明并列显示。Drill 不展示复盘。
- 只读、零持久化：不新增 store 字段或 IndexedDB 存储、不改 `lessonAttempts` / `quizScores` / 完成 / 解锁 / 掌握度 / ELO / SRS / 路由；仅新增中英语文案、组件测试与对应产品 / 技术文档。

## Capabilities

### New Capabilities

无新增 capability。

### Modified Capabilities

- `course-learning-loop`：新增「课后测验结果提供本轮错题复盘」要求，明确只读当轮错题、默认折叠、双语解析、无错题与 Drill 不展示、重学后清空以及不改变学习记录边界。

## Impact

- 新增 `src/features/strategy-academy/components/CourseMistakeReview.tsx` 与对应组件测试。
- 修改 `CourseView.tsx`、`CourseDoneView.tsx`、`CourseDoneSlip.tsx` 及其回归测试；新增 `CourseView.mistakeReview.test.tsx`。
- 修改 zh/en `src/i18n/locales/*/academy.json` 的 `academy.courseView`；同步 `docs/PRD.md`、`docs/TDD.md` 与 `docs/CHANGELOG.md`。
- 不改 shared、progress、theory-academy、课程正文 / 题库数据、任一 store / persist schema、依赖或路由。
