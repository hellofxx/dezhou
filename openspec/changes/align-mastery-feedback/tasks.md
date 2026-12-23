# Tasks

## 1. 单一掌握度阈值内核

- [x] 1.1 新建 `src/shared/utils/academyMasteryScale.ts`，迁出 `ACADEMY_MASTERY_THRESHOLDS`、`MasteryThresholds` 与 `getMasteryState`；`src/features/strategy-academy/utils/academyMastery.ts` 改为 import + re-export，保留 `resolveFirstScore` / `summarizeMastery`。跑原 `academyMastery.test.ts` 与 `pnpm typecheck`。
- [x] 1.2 运行 shared 准入守卫并确认两个生产消费者（策略 util / 理论结果组件）都直接 import shared 阈值函数。验证：`pnpm test src/shared/admission-guard.test.ts src/features/strategy-academy/utils/academyMastery.test.ts`。

## 2. 策略结果反馈

- [x] 2.1 `CourseView` 把 `firstScore` / `attemptCount` 传给 `CourseDoneView` 与 `CourseDoneSlip`；两者按 `getMasteryState(firstScore)` 显示 mastered/passing/needsReview 的标题、图标/tone、提示与「掌握度：…」；重考并列首考并说明掌握度仍按首考。验证定向组件测试与 typecheck。
- [x] 2.2 按状态调整主次动作：未掌握以「重学本课」为主、下一课降级但可点；已掌握下一课为主；移除 Slip 重复重学 detail；Drill 标题使用「训练完成」且不走掌握度。补 `CourseDoneView` / 新 `CourseDoneSlip` 测试覆盖边界 80/79/60/59、重考 60→100、下一课存在与不存在。验证：`pnpm test src/features/strategy-academy/components/CourseDoneView.test.tsx src/features/strategy-academy/components/CourseDoneView.mastery.test.tsx src/features/strategy-academy/components/CourseDoneSlip.mastery.test.tsx`。

## 3. 理论章末反馈

- [x] 3.1 `TheoryChapterView` 将 `attempt?.firstScore` / `attempt?.attempts` 传给 `TheoryChapterDone`；`TheoryChapterDone` 用 shared `getMasteryState` 显示三态标题、图标与提示，重考并列首考并说明首考口径。验证：扩展 `TheoryChapterDone.test.tsx` 覆盖 80/79/60/59 与重考。
- [x] 3.2 非 mastered 时使重考小测为主、下一章为 outline 次动作（`NextChapterNav` 可选 variant，缺省保持 default），下一章未解锁展示保持原样；不过滤、不隐藏下一章。验证：`pnpm test src/features/theory-academy/components/TheoryChapterDone.test.tsx src/features/theory-academy/components/NextChapterNav.test.tsx`。

## 4. 移除 LessonQuiz 的第二套结果屏

- [x] 4.1 删除 `LessonQuiz` 的 finished 结果屏、`handleRetry`、70 分分支与无用 import；最后题仍只调用一次 `onComplete`，`if (finished) return null` 防重复。更新 `LessonQuiz.test.tsx` 断言不出现旧 70 屏与本地重试，保留 `/LessonQuiz.review.test.tsx` 的回顾门。验证：`pnpm test src/features/strategy-academy/components/LessonQuiz.test.tsx src/features/strategy-academy/components/LessonQuiz.review.test.tsx`。

## 5. 文案、文档与验证

- [x] 5.1 zh/en academy/theory locale 补齐三态结果文案、首考/本次标签、重考说明与掌握度徽章；更新 PRD、TDD、根 AGENTS、src/shared/AGENTS 与 CHANGELOG；必要时更新 docs 复核日期。验证：`pnpm docs:check`、i18n 守卫与 `pnpm content:check`。
- [x] 5.2 跑 `pnpm verify`、`pnpm build`，再在浏览器复核三态结果、重考与移动端无溢出；最终 `git status --short` 只含本轮变更与既有 untracked 文件；按用户授权在验证通过后提交本逻辑单元。