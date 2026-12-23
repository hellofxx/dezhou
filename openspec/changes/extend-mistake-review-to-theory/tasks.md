# Tasks

## 1. 共享复盘实现与理论接线

- [x] 1.1 新增 `src/shared/components/academy/AcademyMistakeReview.tsx`：通用纯展示组件接收错题 id / 题库 / 解析器 / 文案，按本轮顺序去重、跳过未知 id、默认折叠题解、空结果返回 null；在 shared 学院组件 facade 导出。
- [x] 1.2 将 `CourseMistakeReview` 改为薄包装并保持 `resolveQuizQuestion` 与 academy 文案；新增 `TheoryMistakeReview` 薄包装，使用 `resolveTheoryQuizQuestion` 与理论文案。
- [x] 1.3 `TheoryChapterView` 保存本轮 `wrongQuestionIds`，在完成、重考、回阅读、切换章节时更新 / 清空并传入 `TheoryChapterDone`；`TheoryChapterDone` 在有效错题时展示理论复盘，无有效错题不渲染。Drill 不涉及。
- [x] 1.4 zh/en `theory.chapterView.mistakeReview*` 新增六个对称文案 key（标题、计数、提示、第 N 题、展开按钮、正确答案前缀）。

## 2. 回归测试与定向验证

- [x] 2.1 新增 `TheoryMistakeReview.test.tsx`：本轮顺序 / 去重 / 未知 id；默认折叠与展开后的正确选项、解析；无错题 / 空题库；英文界面与英文题干 / 答案 / 解析。
- [x] 2.2 扩展 `TheoryChapterDone.test.tsx`：本轮错题可见、折叠交互、全对与未知 id 不显示，既有掌握度边界、首考并列、主次 CTA 与下一章行为保持。
- [x] 2.3 扩展 `TheoryChapterView.srs.test.tsx`：真实答题回调产生的本轮错题出现在结果页；重考进入答题即清空；第二轮只展示新错题。运行新测试、既有策略错题复盘回归与 `pnpm typecheck`。

## 3. 规格、文档与全量验收

- [x] 3.1 将本轮 OpenSpec proposal / design / spec delta / tasks 落盘；同步 PRD（理论结果页错题复盘）、TDD（共享组件与两院包装）、根 AGENTS、shared AGENTS、CHANGELOG、shared facade / 架构预算与生成物及文档复核日期。
- [x] 3.2 运行全量 `pnpm verify` 与 `pnpm build`；在真实生产预览用理论章末小测完整答题，验证结果页本轮错题、折叠 / 展开、重考清空、英文和 390px 视口，浏览器控制台无新增错误；记录验收证据并在合理节点提交。

## 4. 验收记录

- 2026-12-24（本地）：最终代码、测试、生成物与文档态运行 `pnpm verify` exit 0（591 个测试文件 / 4578 条通过，含 arch、内容指纹、typecheck、lint、docs 与 agents map 守卫）；最终代码态 `pnpm build` exit 0（vite built in 2.01s）。环境未安装 OpenSpec CLI，本记录未运行其校验命令。
- 真实 Chrome + 生产预览（`.tmp-verify/acceptance-theory-results.mjs`）：3 个场景、191 条断言通过，browserErrors 为空。覆盖：首考 60 3/5 → 重考 100 5/5 仍显示通过且首考 60；首考 40 2/5 → 待复习，仅本轮 3 道错题按错序复盘、默认折叠、展开首题只显示该题；首考 100 → 已掌握且无空复盘壳；英文界面、重考清空上一轮、主次 CTA 与下一章真实导航均通过。390×844 视口横向滚动宽 390。
- 390px 英文完成态章头的 h2 曾被右侧元信息挤压到约 50px；修复后实测标题宽 358px、元信息下移并换行、行高从 78px 增至 125.66px，`md+` 恢复左右排布（结构断言见 `TheoryChapterHeader.test.tsx`）。最终构建复测页面 scrollWidth 仍为 390。
