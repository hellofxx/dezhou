# Tasks

## 1. 错题复盘实现与接线

- [x] 1.1 新增 `src/features/strategy-academy/components/CourseMistakeReview.tsx`：按本轮 `wrongQuestionIds` 匹配 `lesson.quiz`，去重并跳过未知 id；默认折叠题解，复用 `AcademyPeek` / `SectionLabel` / `AcademyQuizExplanation`，内容经 `resolveQuizQuestion` 本地化；无错题返回 `null`。
- [x] 1.2 `CourseView` 保存本轮 `wrongQuestionIds` 并清空于重学 / Drill 完成；将 `wrongQuestionIds` 与 `lesson.quiz` 传入 `CourseDoneView` 与 `CourseDoneSlip`。`CourseDoneView` 在结果面板、`CourseDoneSlip` 在 `ResultSlip.detail` 展示同一复盘，Drill 不展示。
- [x] 1.3 在 zh/en `academy.courseView` 新增 6 个对称文案 key（复盘标题、计数、提示、第 N 题、展开 label、正确答案前缀）；不新增动态拼 key。

## 2. 回归测试与静态验证

- [x] 2.1 新增 `CourseMistakeReview.test.tsx`：本轮顺序、去重、未知 id、默认折叠与展开后的正确选项 / 解析、空题库、英文界面翻译。
- [x] 2.2 新增 `CourseView.mistakeReview.test.tsx`：从 `LessonQuiz` 回调的 `wrongQuestionIds` 传给两个结果面、关闭纸条后完成页仍有复盘、重学全对后不残留上一轮。
- [x] 2.3 扩展 `CourseDoneView.mastery.test.tsx` / `CourseDoneSlip.mastery.test.tsx`：有错题显示复盘，Drill 即使收到错题列表也不显示。运行定向测试与 `pnpm typecheck`。

## 3. 规格、文档与验收

- [x] 3.1 将本轮 change 的 proposal / design / spec delta / tasks 落盘；同步 PRD 的错题复盘功能与验收口径、TDD 的结果反馈实现、`docs/CHANGELOG.md` 本轮记录（保持文档复核日期为当天）。
- [x] 3.2 运行 `pnpm verify` 与 `pnpm build`，并在真实浏览器检查结果页 / 结果纸条的错题显示、折叠展开、全对 / Drill 不显示、重学清空、中英切换与移动端布局；确认无新增持久化，记录验证结果并在合理节点提交。
  - 验收记录：`pnpm verify` exit 0；`pnpm build` exit 0。1440px 与 390px 真实预览：首考 80 的错题在两个结果面可见、默认折叠后展开显示正确答案与解析；关闭纸条后完成页复盘仍在；重学全对后的重考无上一轮错题；Drill 40% 虽记 4/10，但无掌握度标记、无错题复盘。中英切换显示对应题面与界面文案；状态仍为原 14 个 key，无新增持久化。
