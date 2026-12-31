# 变更日志（CHANGELOG）

> 状态：Historical · 最后复核：2026-12-31
> 本文件归档德州扑克训练平台的版本演进，仅保留当月变更。
> 跨月记录从 git 历史追溯；本地 `.archive/` 仅作备份，不入库、不作事实源。
> PRD.md 与 TDD.md 仅保留当前规格，执行历史统一汇集于此。

---

## [Unreleased]

### 2026-12-31 课程学习入口与导航收敛（P0 + P1）

- **首页统一课程主线入口**：`JourneyTrack` 不再自算 `nextAction` / 「继续学习」CTA（不再用 `findNextLesson` 生成主按钮），改为固定的「现在学什么？」入口条（`data-home-entry`），副文案说明到期复习、先读章节与下一课统一在课程主线按进度安排，按钮「去课程主线」固定指向 `/lesson`；阶段卡未锁课时 chip 与 `nextLessonId` 当前高亮保留；`dashboard.path.hubEntryTitle` / `hubEntrySub` / `hubEntryCta` 双语新增，旧 `nextTitle` / `nextSub` / `continue` / `startBasics` 保留。
- **任务卡区分行为完成与掌握目标**：`CourseGuidanceCard` 在 `chapter` / `lesson` 完成标准下增加「掌握目标（按首次小测）」只读说明，阈值注入 `ACADEMY_MASTERY_THRESHOLDS`（≥80 已掌握 / 60–79 通过 / <60 待复习），不参与完成、解锁或 SRS 判定；`basics` / `review` 不显示。推荐理由改为教育性表述（复习先巩固易忘知识；下一课先读讲解理解原理、再用练习检验、最后完成小测；下一章先弄清概念再回到实战）。
- **「所处环节」侧栏条件化**：侧栏改名为「所处环节」并注明「仅表示当前所在环节，不是学习进度条」；仅在基础入门 / 概念 / 实战三类任务显示当前高亮，到期复习与 done / blocked 不渲染侧栏且内层不保留 220px 空列。
- **地图入口收敛**：`CourseHub` 任务视图移除 `2xl` 右侧 300px 自由浏览面板，实战地图 / 理论地图降级为任务卡下方单一 `quiet` 链接组（`data-hub-explore`、`min-h-11`），`mapHint` 说明只保留在完整地图；「查看完整课程地图」与路由目标不变，全任务视图仍只有一枚 `.btn-brass` 主 CTA。
- **导航命名与完成度语义**：`nav.path`「学习路径」→「学习首页」（en `Learning Home`），`nav.course`「课程」→「课程主线」（en `Course Path`）；`navSections` 注释、`CourseHubHeader` 标题及相关单测 / E2E 夹具同步。`CourseHubHeader` compact 进度行增加 `academy.courseHub.progressLineAria`（「课程完成度：概念 x，实战 y」），进度环 `ringAria` 同为课程完成度语义，不改统计口径。
- **文档同步**：PRD §主导航与页面职责、§5.6.2、§5.16.12、§5.16.15、§5.27.8 / §5.27.17、§9.2.1；TDD §17 任务视图 / 首页入口；根 `AGENTS.md` 跨模块契约表。
- **验证**：全量 Vitest 608 个测试文件、4769 个用例通过；`tsc --noEmit`、变更文件 ESLint、`docs:check`、`agents:map:check`、`arch:check`、`repo:check`、内容 manifest / 指纹检查通过；E2E 类型检查与 ESLint 通过，受影响 Playwright 用例（ia-navigation / lesson-hub / daily-habit）13 例通过；Chrome 无头浏览器复核 1920 / 1440 / 1280 / 390 视口与暗色主题：无横向溢出，首页固定入口、任务卡掌握目标、「所处环节」侧栏、地图 quiet 链接组与完整地图视图均符合预期。

### 2026-12-29 课程枢纽任务视图版式优化

- **任务视图宽屏两栏**：`CourseGuidanceCard` 根容器去掉 `max-w-3xl` 限宽改为全宽 `panel`（`px-5 py-6 md:px-7 md:py-7`），`xl` 起正文右侧保留 220px「本步定位」侧栏；`h2` 提升为 `font-display` 22/26px 并收紧行高，完成标准改为黄铜标签 + 柔和正文，主 CTA 与完整地图入口同行。
- **自由浏览入口收进面板**：`CourseHub` 任务视图改为 `2xl:grid-cols-[minmax(0,1fr)_300px]`（`<2xl` 上下堆叠），原来的裸链接组改为右侧 `panel`：`Compass` eyebrow + `mapHint` 说明 + 实战地图 / 理论地图两个 `outline` `Button`（`min-h-12`，带 `Target` / `BookOpen` 与 `ArrowUpRight`），任务视图仍只有一枚 `.btn-brass` 主 CTA；地图视图未改动。
- **测试与验证**：`CourseGuidanceCard.test.tsx` 改为全宽网格断言，`CourseHub.test.tsx` 增加两栏任务视图与自由浏览面板断言；定向 Vitest 3 文件 36 用例通过，`tsc --noEmit` 与变更文件 ESLint 通过；Chrome 无头截图复核 1920/1440/1280/1024/390 视口与暗 / 亮主题（无横向溢出）。

### 2026-12-29 课程学习路径有效性修复（9 批）

- **结果反馈与重练**：策略课后小测结果页按「下一课 / 重练本课 / 回课程地图」三档收敛，完成纸条与完成页共用 `onRetryQuiz`，重练直达 `quiz` 阶段且清空上一轮错题；理论章末结果页同口径直接进入下一章；到期复习任务卡直达复习会话，`ReviewSession` 接受 `initialItems` 空数组契约并保留回源续航。
- **下一步解析单源**：`shared/utils/courseNext.ts` 收拢 `resolveNextLessonId` / `resolveCourseNext`，策略学院向导、`CourseGuidanceCard`、每日训练计划与守卫断言改用同一解析；删除 `weakConcept` / `weakLesson` / `reviewTheory` / `reviewGeneric` 死分支，复习路由令牌统一为 `/?review=theory`。
- **信用免修与锁定页**：`CourseLockedView` 按 `variant` 取真实关卡，复用 `isCourseStageUnlockedByCompleted` / `isStageCredited`，L1–L4 定位免修只放宽自身与向前路径并显示「已免修」无 CTA；未解锁关卡只说明无「去完成」按钮；`TheoryLockedView` 前置章只列可访问章，`TheoryBridgeCard` 支持 `accessibleChapterIds`，`AcademyHome` 完成度纳入免修。
- **节点显示状态**：新增 `shared/utils/courseNodeStatus.ts`（exempt / completed / mastered / passing / needs-review / unread / locked），理论 `TheoryChapterChip` / `TheoryLadder` 与策略 `StageLane` 共用；徽章只读首考 `firstScore`，可访问未读不落 locked，`isCurrentStep` 只影响 `aria-current`；`TheoryHome` 基础门禁读真实 `basicsCompleted`，学习轨道消费真实 `creditLevels`。
- **阶段与来源回传**：`buildHubStages` 按 `nonExemptLessonIds` 对称统计 `doneLessons/totalLessons` 并输出 `exemptCount` 与 `preferredStageId`；`localTrackGate` 按 `variant` 解析分支与常开课；`TheoryHome` 实践桥、`CourseStudyRail` / `TheoryChapterRail` 术语链、`TheoryHome` / `CourseLocalBranchCard` 地图链补齐 `courseBack` 来源 state，`CourseView` 理论跳转与轨道跳转统一走 `academyMapFrom()`。
- **地图泳道降噪**：`StageRelationList` 从 `StageLane` 拆出（关系出口默认折叠为 `details[data-stage-relations]`），课程目录保序不再按未读重排，未读 chip 去半透明、锁定 chip 用 `saturate-50` 与说明文本，阶段卡五态（exempt / complete / current / unlocked / locked）与基础必读默认收起；主线下一步 `nextLessonId` 用 `aria-current="step"` 高亮。
- **枢纽与回执收口**：`CourseGuidanceCard` 以 h2 承载目标名、完成标准带具体课时 / 章名，地图入口退为 quiet；`CourseHubHeader` 去掉重复进度与身份说明，任务视图仅保留一枚主 CTA；`CourseDoneSlip` 打开时取代 `CourseDoneView`（单一回执，不再并存）；返回图标统一 `ArrowLeft`，`stateForBackTarget` 为返回落点生成与来源一致的 state，阶段返回文案改「返回原课程阶段」；掌握卡按 `totalCoreChapters` / 最弱章 CTA 与「重考只作练习」文案对齐，学习导轨分母按核心章且锁定项不可点。
- **验证**：`tsc --noEmit` / `tsc -b`、全量 `eslint src`、`arch:check`（824 模块 / 3282 边）、`content:check`、`content:fingerprint:check`、`repo:check`、`docs:check`、`agents:map:check`、`vite build`、`release:check`、`size:check` 均通过；全量 Vitest 606 文件 / 4744 用例通过（其中 `TheoryChapterView.backNav.test.tsx` 阶段返回文案断言已随 `backToStageInCourseHub` 同步）；Playwright e2e（Chromium 桌面 + 移动视口，系统 Chrome 本地兜底）36 用例全量通过；首轮 2 处失败已修复——`e2e/lesson-hub.test.ts` 阶段返回按钮断言随 `nav.backToStageInCourseHub` 更新，`e2e/progress-center.test.ts` 补侧栏跳转落点等待以消除进度页与训练页同名链接的竞态。逐提交在临时 detached worktree 中独立 `tsc --noEmit` 全部通过。本批不改课程正文、题库、持久化版本与用户历史进度。
- **code-review 补遗**：返回入口 `BackLink` 透传 `state`，`TheoryLockedView` 与 `CourseView` 的锁定页 / 课程头返回按 `stateForBackTarget` 携带来源；每日计划 `resolveNextLessonId` 传调试旁路；`JourneyReviewSession` 仅在直达会话激活时传过滤后的 `initialItems`，普通开始复习回退 store 全量；完成页与回执在已掌握态保留描边重练小测，`getNextLessonSummary` 校验下一课可访问性。合并 main 时保留 `CourseGuidanceCard` 的 xl「本步定位」侧栏并用合并后的任务阶段高亮，补回归测试。合并后 `tsc --noEmit`、`eslint src`、`arch:check`、`content:check`、`content:fingerprint:check`、`repo:check`、`docs:check`、`agents:map:check`、`vite build`、`release:check`、`size:check` 通过；全量 Vitest 607 文件 / 4753 用例通过。
### 2026-12-28 图标体系统一：Lucide 规范名、尺寸档与语义常量

- **配置与命名**：`src/app/providers.tsx` 挂载 `LucideProvider strokeWidth={1.5} color="currentColor"`；移除 `GradeIcon` / `RankIcon` / `OpponentGlyph` / `VariantGlyph` 的 1.75 描边覆盖；14 个 Lucide 旧别名在 58 个文件中改为规范名（如 `Home → House`、`AlertTriangle → TriangleAlert`），help-center 图标 key `bar-chart3 → chart-column`。
- **尺寸与词表**：Lucide 图标统一用 `size={N}`（交互档 12/14/16/20/24，插画偶数 28–80），不在 `className` 写 `w-*`/`h-*`/`size-*`；新增 `src/shared/constants/icons.ts`（导航 / 模块 / 状态 / 动作 / 学习 / 数据 / 牌桌），`ModuleEntryCard` / `ModuleGrid` 从词表取图标，首屏壳层 `MobileNav` / `HeaderQuickActions` 保持直接导入规范名（避免整表把图标依赖拉入首屏 modulepreload）；`dailyTrainingPlan` 的 GTO 图标 `Bot → Gamepad2`，`TryAgainButton` 的重做图标 `RefreshCw → RotateCcw`。
- **守卫与文档**：新增 `src/guards/iconUsage.guard.test.ts` 并登记 `src/guards/README.md`；同步 `DESIGN.md` §7、`docs/TDD.md` §16、根 `AGENTS.md` 契约表与 `src/shared/AGENTS.md`。

### 2026-12-25 课程学习路径审查整改：门禁一致、出口补齐与续航校验

- **可访问性同源**：`AcademyLearningStagesSnapshot.accessBranches` 以纯数据投影独立分支，策略快照生成、枢纽与理论页只读消费；本土门禁改由共享 `getAccessibleBranchLessonIds` 判定，保留情绪管理课常开与 debug 旁路，不再旁路其他本土课的核心前置。枢纽阶段改取共享 `isCourseStageUnlockedByCompleted` 的原始 Level 判定：L1–L4 定位免修仅可放宽自身及向前路径，L5+ 仍须实际完成；基础未完成时，实际完成也不能通过隐式前项放行。测试覆盖标准 / 短牌 / 单挑、定位免修、基础门禁与分支常开边界。
- **枢纽与下一步**：`buildCourseGuidance` 的兜底阶段不再只检查 `unlocked && !complete`，还须有可访问、未完成、未免修实战，避免免修段或所有候选均不可访问时误开任务；概念收尾链保持原优先级。复习续航校验补上 `answers.length < currentIndex` 与当前题选项越界拒绝；有 `selectedOption` 时必须已有当前题答案，同时保留“刚进入下一题、`selectedOption=null`、已答题少于题号”的合法恢复态。
- **补齐实践出口（诊断 9→6）**：短牌 `t1sd-outs → l4sd-nuts-equity`，单挑 `t1hu-probability → l4hu-bn-opening`、`t1hu-outs → l4hu-ev-adjustments`，均登记为同变体 `application` 补充关系，替换理论推荐中错挂到标准课的旧出口，并同步三课 `theoryAnchors`、规范关系源、生成清单与阶段 golden。`no-practice-exit` 3→0；关系审计 304 条，error / warning 均 0，余下 6 条 `single-anchor-no-extension` 信息诊断不阻塞且不伪造补充关系。
- **验证与文档**：新增 / 更新共享门禁、枢纽阶段与导学、关系完整性、课程卡、复习续航回归；`pnpm verify` 全绿（594 文件 / 4606 测试）。PRD、TDD、根 `AGENTS.md` 同批同步本轮口径；未改课程正文、题库、持久化或用户历史进度。

### 2026-12-24 历史单向学习关系逐批复核修复（206→0）

- **来源对齐**：以规范关系表（0 dangling / duplicate / missing-primary）为唯一依据，分四批复核 206 条 `legacy-one-way-*`：`legacy-one-way-chapter-only` 57 条（标准 37、单挑 20）补入 8 个 lessonMeta 文件的 `theoryAnchors`；`legacy-one-way-lesson-only` 149 条（标准 144、单挑 5）补入 standard / heads-up 的 `chapterPracticeMap`。206 条规范边的 `source` 统一为 `both`；不增删关系，不改 `type` / `tier` / `rationaleKey` / 访问性。
- **守卫、白名单与快照**：`theoryIntegrity` 的 `EXPECTED_PRACTICE_LESSON_IDS` 扩为 Level + 章节统一白名单（31→92 个标准课时，合集等值断言）；`curriculumIntegrity` 的 `CROSS_MODULE_LESSON_IDS` 同步新登记 60 个标准课时；`theoryReferenceIntegrity` 的单挑 anchors 快照 24→44；`learningStages.theoryChapterIds` golden 随 `theoryAnchors` 新增显式更新（`scannedStageChapters` 91→105），重新生成 theory manifest 的 `contentLoaders.generated`。PRD 5.27.6、TDD 白名单 / 阶段说明同步；OpenSpec 新增 `reconcile-legacy-one-way-relations`。
- **验证**：`pnpm verify` 594 文件 / 4600 测试全过；`pnpm build` exit 0；`relation:audit --json` 从 warning 212 / diagnostic 218 降至 warning 3 / info 6 / diagnostic 9（error 0），`legacy-one-way-*` 与 `concept-uncovered` 均为 0；剩余 3 条 `no-practice-exit` 为需真实变体内容的既有缺口。

### 2026-12-24 概念图谱补齐最后三个理论章入口

- **概念映射**：`concept-ev → t2-ev`（在 `concept-ev.relatedLessons` 补入 `l4-ev-thinking`，与该章标准关系相交）、`concept-cbet → t6-srp-postflop`（该章以持续下注为核心目标）、`concept-bluff → t6-bet-purpose`（该章讲价值、诈唬、保护与半诈唬）。标准概念图谱 15 个概念全部有显式同主题理论章入口；未覆盖状态仍保留给未来无证据的新增概念，不按名字硬配。
- **守卫与体检**：更新 `conceptChapterLinks.test`、`ConceptGraphView.test`、真实仓库 `courseRelationAudit.script.test`；`concept-uncovered` 从 3 降为 0（warning 212→209，diagnostic 218→215，error 仍 0）。未改理论章节正文 / 题库 / 解锁 / 持久化。
- **验证**：定向 3 文件 20 条通过，`pnpm verify` 594 文件 / 4600 测试全过，`pnpm build` exit 0；真实 Chrome 概念图谱渲染 15 个理论章按钮、0 个未覆盖提示，点击 `t2-ev` / `t6-srp-postflop` / `t6-bet-purpose` 均到达 `/theory/chapter/<id>` 且保留 `academy-map` 来源，console/pageerror 0、无非取消失败请求。同步 PRD 5.16.15、TDD 概念图谱命名对应与 OpenSpec `cover-concept-map-gaps`。

### 2026-12-24 基础入门往返保留课程来源

- **基础入门来源链路**：从实战地图、理论地图、学习轨道进入 `/academy/basics` 的入口携带既有 `courseFrom`；`LessonRoute` 的 L1 未完成基础入门门禁重定向用 `Navigate state={location.state}` 透传，不被门禁截断。`BasicsIntro` 改由 `resolveCourseBack(location.state)` 解析返回目标与文案（`nav.backToAcademyMap` / `nav.backToTheoryMap` / `nav.backToCourseHub`），倒计时完成后进入 `/lesson/l1-basics` 继续传同一 `location.state`；无来源或非法来源仍兜底 `/lesson`。不改 store、persist、解锁、SRS、路由或依赖。
- **测试与验证**：新增 `LessonRoute.test.tsx` 并扩展 `BasicsIntro`、`AcademyHome`、`TheoryHome.basicsGuide`、`TheoryPlacementTest`、`LearningTracksView` 回归（6 文件 45 条）；`pnpm typecheck`、`pnpm lint`、`pnpm arch:check`、`pnpm docs:check` exit 0；最终 `pnpm verify` 594 文件 / 4600 测试全过，`pnpm build` exit 0。PRD 5.16.15、TDD §17、OpenSpec `preserve-basics-entry-source` 同步。
- **真实 Chrome**：零状态 `/academy` → 基础入门 → 返回 `/academy`；完成 BasicsIntro → `/lesson/l1-basics`（history 保留 `academy-map`，课程按钮「返回实战地图」）→ 返回 `/academy`；理论先修卡 → 基础入门显示「返回理论地图」→ 返回 `/theory`；把 `basicsProgress.completed=false` 后带来源直入 `/lesson/l1-basics`，被门禁重定向到 `/academy/basics` 后仍保留 `academy-map`；390×844 无横向溢出，返回链接 358×44，console / pageerror 0，除 SPA 切换取消的 `net::ERR_ABORTED` 外无失败请求。浏览器 15 项检查通过。

### 2026-12-24 到期复习答错可回看来源

- **错题复习回源**：`ReviewSession` 在选择题与自评题答错后显示 `review.wrongFeedback`（role=`status`）与「回看来源」按钮；点击先关闭复习会话再按 `getReviewRoute(currentItem)` 跳到来源课时 / 章节。作答前与答对不显示入口；不调用 `processReview` 或记学习记录，不改调度、首考、掌握度、解锁、persist。
- **双语文案与测试**：zh/en `review` 新增 `wrongFeedback` / `reviewSource`；`ReviewSession.test.tsx` 补 3 条用例并接入 `MemoryRouter`。定向 3 文件 26 条（含 wiring / reviewRoute）通过，`pnpm typecheck`、`pnpm lint`、`pnpm arch:check` exit 0；最终 `pnpm verify` 全量通过（含行数棘轮守卫），`pnpm build` exit 0。
- **真实浏览器验收**：已过基础入门门禁的到期复习项在真实 Chrome 中点错选择题后显示反馈与「回看来源」，点击回到 `/lesson/l1-basics` 并停留，复习项与点击前一致；理论自评题显示答案时仍无入口，点「不记得」后出现并可回 `/theory/chapter/t1-combinatorics`；答对时无反馈 / 无入口。390×844 弹层无横向溢出（回看按钮 118×44），console / request failed 为 0。
- **回源后续航**：新增 `reviewResume` 导航态快照（`ReviewResumeSnapshot` + `createReviewResumeSnapshot` / `readReviewResume` 校验），`ReviewSession` 恢复同题、已答记录、选择 / 显示答案态与已用时间；`useReviewSessionResume` 首次回源 push、续轮再次回源 replace，关闭或完成清导航态（完成仍只结算一次）。快照工具位于 `src/shared/utils/reviewResume.ts`（progress 与 AppLayout 共用），不扩充 progress 公共入口；`src/layouts/ReviewResumeBanner.tsx` 在来源页显示已答 / 总数与「继续本轮复习」。快照只随导航态存活，不写 store / persist、不改 SRS 调度。摘要统计拆为 `ReviewSummaryStat`，ReviewSession 保持行数上限。
- **续航测试与校验**：新增 `reviewResume.test.ts`（4）、`ReviewResumeFlow.test.tsx`（3，push / replace、恢复同题反馈、完成与关闭清态）并扩 `ReviewSession.test.tsx`（+4）；迁入 shared / layouts 后定向 7 文件 41 条通过（含 progress 公共契约预算、progressPublicApi、shared 准入与行数守卫），`pnpm typecheck`、`pnpm lint`、`pnpm arch:check`、`pnpm docs:check` exit 0；最终 `pnpm verify` 593 文件 / 4592 测试全过、`pnpm build` exit 0。zh/en `common.reviewResume` 三键与 PRD §5.14.3、TDD 回源续航、progress / shared AGENTS 同批同步。
- **真实浏览器验收**：真实 Chrome 从空存储经引导与 BasicsIntro 六步后，种子到期项：答错选择题 → 回看来源 `/lesson/l1-basics`（PUSH，1/2 banner）→ 继续（REPLACE，恢复同题、错答反馈与已答禁用态）→ 下一题不记得 → 再次回源（REPLACE，2/2）→ 继续 → 完成复习（总结）→ 确认并刷新不重开；另一路中途关闭后刷新亦不重开。390×844 错答弹层、来源页与恢复弹层 `scrollWidth===390`，继续按钮 332×44，console / pageerror 0，除 SPA 切换取消的 `net::ERR_ABORTED` 外无失败请求。

### 2026-12-23 理论章末小测错题复盘：两院共用复盘组件

- **共享底座**：新增 `src/shared/components/academy/AcademyMistakeReview.tsx`（经学院 facade 导出）；只接收 `wrongQuestionIds` / 本轮题库 / resolver / 已翻译 labels，按错题顺序去重并跳过未知 id。先显示题号与题干，正确选项与解析经 `AcademyPeek` 默认折叠，用 `AcademyQuizExplanation tone="neutral"` 显示。策略 `CourseMistakeReview` 改薄包装并继续走 `resolveQuizQuestion`；理论 `TheoryMistakeReview` 走 `resolveTheoryQuizQuestion`；两院文案与解析各归各院，shared 不读 i18n / store。
- **理论章闭环**：`TheoryChapterView` 仅完成时把本轮 `wrongQuestionIds` 并入本地 `result` 后传给 `TheoryChapterDone`（仅 result 存在且有 id 时按 `chapter.quiz` 显示复盘）；重考、返回阅读与切换章节时 `setResult(null)` 清空，只显示当轮错题。复盘只读，不改完成 / 解锁 / ELO / SRS / 掌握度或 persist，无有效错题不渲染。
- **测试与规格**：zh/en `theory.chapterView` 新增 6 个对称 key；补 `TheoryMistakeReview`、`TheoryChapterDone`、`TheoryChapterView` 链路测试；同步 PRD §5.27.18、TDD 结果反馈与共享契约、根 / shared AGENTS 及 OpenSpec change `extend-mistake-review-to-theory`。
- **窄屏章头可读性**：修复 `TheoryChapterHeader` 在 390px 下把完成态标题挤到约 50px 宽的问题；`<md` 标题列占满内容宽、时长 / 难度 / 最佳分下移可换行，`md+` 仍左右排布；补结构回归并在真实浏览器实测标题宽 358px、页面无横向溢出。

### 2026-12-23 课后测验错题复盘：当轮错因可重做、可核对

- **复盘闭环**：新增策略学院 `CourseMistakeReview`，只消费本轮 `LessonQuizResult.wrongQuestionIds` 与该课 `quiz`：按错题顺序去重并跳过未知 id，先给题号与题干，正确答案与解析默认折叠；展开走 `AcademyPeek` 与中性的 `AcademyQuizExplanation`，题目 / 选项 / 解析经 `resolveQuizQuestion` 使用当前界面语言（与作答时同一翻译源）。无有效错题不渲染。
- **结果面与边界**：`CourseView` 暂存本轮错题并传入 `CourseDoneView` 与 `CourseDoneSlip`（`ResultSlip.detail`，和重考说明同处）；重学或 Drill 完成时清空上一轮。Drill 不展示复盘，无误写 store / persist，完成、首考 / 重考、掌握度、解锁、ELO、SRS 与主次 CTA 均不变。
- **文案与测试**：zh/en `academy.courseView` 新增 6 个对称 key；新增 `CourseMistakeReview.test.tsx`、`CourseView.mistakeReview.test.tsx`，扩展两张 mastery 结果测试覆盖 Drill 排除。同步 PRD §5.16.17、TDD §5.8b §20 与 OpenSpec change `add-mistake-review`。

### 2026-12-23 掌握度反馈校准：首次成绩、三态与动作层级

- **结果反馈统一首次成绩口径**：新增 shared `utils/academyMasteryScale.ts` 承载 `ACADEMY_MASTERY_THRESHOLDS`（80 / 60）与 `getMasteryState` 三态；`strategy-academy/utils/academyMastery.ts` 只 re-export 旧阈值入口并保留汇总。`CourseDoneView` / `CourseDoneSlip` / `TheoryChapterDone` 按首次正式成绩显示「已掌握 / 通过，继续巩固 / 待复习，先补薄弱点」、提示与「掌握度：…」徽章，不再把学完写成已掌握；反馈只读，不改完成、解锁、ELO、SRS 或 persist。
- **重考不改掌握度，下一课仍可点**：`attemptCount > 1` 并列本次与首考成绩并说明掌握度仍按首次正式成绩判定；未掌握时以重学本课 / 重新挑战小测为主 CTA，下一课 / 下一章降级为 outline 但仍可见可点，已掌握时下一课 / 下一章为主。Drill 不套掌握度阈值、不显示徽章，统一显示「训练完成！」。
- **结果只有一套**：`LessonQuiz` 删除 70 分通过的第二结果屏与本地重试，答完最后一题经 `completionSentRef` 只触发一次 `onComplete`，由父层完成面板承担三态反馈；同步新增 / 更新中英 `academy.courseView` 与 `theory.chapterView` 文案。
- **回归与文档**：新增 `CourseDoneView.mastery.test.tsx`、`CourseDoneSlip.mastery.test.tsx`，扩展 `TheoryChapterDone.test.tsx` 与 `NextChapterNav.test.tsx`，覆盖 80 / 79 / 60 / 59 边界、重考 60→100、主次 CTA、有 / 无下一课 / 下一章与 outline 可点击、Drill 低分中立；同步 PRD §5.16.10 · §5.16.16 · §5.27.5 · §5.27.12、TDD §16–17、根 AGENTS 契约、shared AGENTS 与 OpenSpec change `align-mastery-feedback`。
- **验证**：4 个定向测试文件 36 条通过；`pnpm typecheck`、`pnpm lint` exit 0。

### 2026-12-22 课程学习路径审查整改：可访问性、证据与返回闭环

- **先读与弱项口径**：`buildCourseGuidance` 仅当 primary 锚点是 prerequisite 时插入先读（application / extension 只展示）；下一步先在当前变体可访问、未完成、未免修候选中取（`nonExemptLessonIds` + `accessibleLessonIds`）；弱概念 / 低分课排除已完成与不可访问项。`l1-basics ↔ t1-combinatorics` 的 primary 纠正为 application（先规则牌型再组合计数），并补入该章实践推荐；课时级 `lessonPrerequisites` 经 `getAccessibleLessonIds` 统一应用（debug 旁路除外）。
- **可访问出口与空态**：枢纽双泳道关系出口按 `accessibleChapterIds` / `accessibleLessonIds` 过滤，不可访问项只显示锁与说明（新增 `lockedPractice`，优先从 i18n 取章节 / 课时标题，关系类型独立徽标）；理论章完成页桥接过滤已完成课，只留当前变体可访问且未完成目标，区分「全部实践已完成」与「无关系」；实战完成页 / 概念导轨 / 地图实践泳道有补充关系但无 primary 时展示全部条目，不误报未关联，枢纽引导卡也不再对这类关系误报；删除 `lessonHasPrimaryAnchor` 与零引用关系文案。
- **返回与状态**：默认任务卡入口统一 `hubFrom()` 回任务视图，只有地图入口传 stageIndex 回原阶段；`practiceBridgeFrom(chapterId)` 携 `returnTo` 白名单，从理论章完成页桥接实战后「返回原理论章」，非法值兜底 `/lesson`。
- **守卫与测试**：`academyNextStepConsistency` 守卫传入 `accessibleLessonIds` / `lessonAttempts` / `quizScores` 并构造部分完成态，覆盖有证据不再先读；新增 `PracticeBridgeCard.state.test.tsx` / `StageLane.test.tsx`，补 courseBack、CourseConceptRail、CourseDoneView 回归；清理旧 `courseHub.next` / `courseHub.reason` 与关系死 key。
- **文档**：同步 PRD §5.16.15、TDD §16–17、OpenSpec change design / delta specs / tasks §6 与根 AGENTS 契约。
- **验证**：定向 unit / component / guard 回归通过；`pnpm verify` 全绿；`pnpm typecheck:e2e`、`pnpm lint:e2e`、`pnpm build`、`pnpm release:check`、`pnpm size:check` 均 exit 0；聚焦 Playwright（lesson-hub + ia-navigation）11 通过；OpenSpec strict validate 通过；关系审计 error=0、warning=212、info=6、diagnosticCount=218。

### 2026-12-21 课程学习路径简化：单一任务、按需地图与渐进关系

- **单一推荐内核**：`buildCourseGuidance` 取代 `buildHubNextAction` / `buildNextStepSecondary`（连同 `NextActionCard` 删除），首页只出一张 `CourseGuidanceCard` 与一个主 CTA；理由只来自同一个 `reason` 对象（到期次数、首考分 / 60 分线、主章与目标课）；无成绩不编造薄弱诊断，阶段空 / done / blocked 如实说明。
- **先读证据**：下一实战在理论快照就绪、`type=prerequisite` 的规范主锚点可访问且未完成、且无练习 / 完成证据时才建议先读该章；章已完成、有成绩或已练过即直接实战。建议不参与解锁判定，从地图仍可直接进入并完成（2026-12-22 审查修复补齐证据与 prerequisite 口径）。
- **双视图**：`/lesson` 默认只留精简页头、任务卡与完整地图入口；`?view=map` 或 `#hub-stage-N` 首帧即既有完整地图（阶段双泳道、掌握度、覆盖率、目录），回到当前任务清 query；来源返回仍落回原阶段。空阶段保留骨架 / 10 秒超时 / 重试与两院地图链接。
- **渐进关系与建议性措辞**：实战阅读页与完成页默认只给一条主锚点入口与理由，原生 `aria-expanded` 按钮按需展开全部锚点（复用 `TheoryBridgeCard`）；检查点仍只认 `isCheckpointUnlocked`，跳转不写记录。zh/en `relation.*` 改为建议先读 / 主要对应 / 读完后可练，保留真实门禁文案；store、persist、解锁、认证、SRS、课程正文与题库未改。
- **文档与验证**：同步 TDD §17 / PRD 5.16.11 · 5.16.12 · 5.16.15 / 本日志；新增与重写推荐内核、任务卡、枢纽与关系披露组件测试；未新增路由、依赖或持久化字段。

### 2026-12-20 理论学习 × 实战关系链接

- **规范学习关系**：新增 shared 显式关系表（standard / short-deck / heads-up 共 301 条），每门课至多一条主锚点，区分先修 / 应用 / 延伸并带理由文案；关系读取区分 ok / empty / unavailable / not-found，按变体隔离。旧 `theoryAnchors` 与 `chapterPracticeMap` 保留为历史事实源，阶段 `theoryChapterIds` 仍按旧锚点投影并以三变体 golden 锁定；清理 4 条旧表跨变体引用。
- **学习入口串联**：课程枢纽阶段卡同时展示每门实战课的全部概念锚点与每章的实践出口；课时页概念导轨、完成页回链、理论章实践推荐与概念图谱命名标注改用同一关系数据。读取遗漏、未关联、不可用与锁定章均给真实降级，不造链接。
- **可访问性与下一步**：抽 shared 可访问性纯函数，策略学院与理论推荐共用基础门禁、逐级完成、L1–L4 免修与 debug 规则；下一步卡的概念 / 实战成对建议仅指向已解锁且未重复的伙伴，无可用伙伴时不显示次按钮。完成页仅在本级核心章全部完成时显示检查点入口，不写完成 / SRS / 认证记录。
- **只读体检**：新增 `pnpm relation:audit`（不改文件、不接入 verify）与 `optimization-candidates.md`；修复跨变体引用后真实仓库为 0 error、213 warning、6 info，主要剩旧映射待迁移、单锚点扩展、无实践出口与未覆盖概念等需负责人确认的教育候选。
- **范围**：不新增 store、不改 persist schema；同步 PRD / TDD §17 / MODULE_MAP 与 zh/en 文案。

### 2026-12-20 冗余清理与缺陷修复

- **手牌与评级**：修复 9 人桌位置表重复 `MP`、缺 `UTG2`；GTO 对手评分改为复用 shared `calculateGrade`，删除 worker 的阈值拷贝；`gto-simulator` / `hand-history` 的手牌记法统一复用 `shared/utils/handClassifier.classifyHand`，删除三份重复实现。
- **学院修复与减重**：结果纸条「下一课」统一走 `goNextLesson` 重置完成态；v5→v6 迁移过滤 `practice-*` 伪课时；删除无消费方的 `dailyPlan` 生成器 / action / 类型 / 持久化字段（strategy persist v8→v9），合并两处 Fisher–Yates 洗牌与 ELO 五维定义。
- **首考结算与进度持久化**：理论 / 策略 / 练习首考 `answerKey` 改为稳定键，新增 progress `processedFirstAttemptKeys` 持久账本（v18→v19），避免重挂载 / 刷新重复计 ELO / 情绪；记录写入按 id 的逐条代次 token 取消，删除后同 ID 重导入不再被永久墓碑阻断；每日计划两张卡复用同一 30 天 / ≥10 题弱项快照。
- **死代码与单一来源**：删除无生产消费的 `TheoryResume`、progress 旧展示组件与 legacy indexedDB 封装、零引用导出及对应测试；理论小测与定位测评共用排序策略，`StatPair` 单消费回迁 strategy-academy；同步 TDD、模块 AGENTS 与 `MODULE_MAP`。
- **验证**：补充稳定首考键、删后同 ID 重导入、弱项口径、学院迁移与下一课回归锁；最终 `pnpm verify` 全绿。

### 2026-12-18 课程枢纽下一步更具体 · 移动端定位条更紧凑

- **下一步卡**：下一实战理由显示具体课时名（`{{lesson}}`），不再只说“下一步是实战课”；复习到期改用专属「开始复习」CTA（新增双语 `ctaReview`），保留唯一主 CTA 与既有 nextAction 优先级 / 路由。
- **移动端定位条**：<768px 总进度环置于定位条右上（`top-5 right-5`），标题区预留右侧内边距，变体切换保留一行，下一步卡更早进入首屏；≥768px 布局不变。阶段卡概念 / 实战的「查看全部」按钮增加泳道上下文 `aria-label`，展开后切换为「概念/实战: 收起」。
- **测试**：新增 `NextActionCard.test.tsx`（下一实战课时名与目标、复习 CTA）并扩展 `CourseStageCard.test.tsx`（同名按钮上下文与展开状态）；定向 4 文件 / 31 用例通过，`pnpm verify:release` 全链通过（36 条 E2E）。

### 2026-12-18 首屏主行动前置

- **学习旅程**：`JourneyTrack` 将「下一步」条（`h3` 标题 + 唯一「继续学习」主 CTA）从阶段网格之后移到面板头之后、地图之前；普通状态指向首个未完成课时，`basicsCompleted=false` 时同位置提供「下一步 · 基础入门」→ `/academy/basics`，全部完成时隐藏；无数据源兜底也遵循基础入门门禁。轨道保持四段布局与既有响应式，仅将 `.next-lesson` 间距改为下方 12px。回归测试覆盖 DOM 阅读顺序、标题与入门 CTA 链接。

### 2026-12-18 构建可追溯 · 受控的 Service Worker 更新提示

- **构建元数据**：`resolveBuildInfo()` 统一解析 `package.json` 语义版本、`APP_BUILD_NUMBER`、`GITHUB_SHA` / `GITHUB_RUN_ID` 与构建时刻；部署序号改由 `.github/workflows/deploy.yml` 显式注入 `APP_BUILD_NUMBER: ${{ github.run_number }}`，不设置该变量的本地 / PR CI 构建自动带 `-dev`，预发布版序号追加到 prerelease 后；非法序号或基础版本使构建失败。`__APP_BUILD_INFO__` 增 `commitSha` / `runId`，Vite 同时产出 `build-info.json` 并接入 `release:check`；e2e 升级夹具改读产物，删除重复的版本解析公式。
- **诊断可见**：设置关于页显示版本、构建时间（「更新于」语义改为「构建于」）、commit 短 SHA 与 run ID，新增「复制诊断信息」；`formatBuildDiagnostics()` 统一内容纠错报告、备份导出与持久化失败下载载荷的诊断字段（`buildInfo` / commit / run / builtAt），`PersistErrorNotice` 与导出 payload 同步。
- **受控 Service Worker 更新**：新增 `src/app/serviceWorkerUpdate.ts` 监听 waiting / updatefound → installed；已有 controller 时 toast 提示新版本（同 worker 去重、首装不提示），用户点击「立即更新」才 message `SKIP_WAITING`，`public/sw.js` 仅在 message 监听中调用 `skipWaiting()`，确认的本页在 `controllerchange` 后 reload 一次；不自动跳过等待、不 `clients.claim`。online / 恢复可见时按 30 分钟节流 `registration.update()`；补齐中英 `common.update.*` 文案与更新提示 / 消息协议测试。
- **验证**：定向测试 9 个文件 / 106 条用例通过；`pnpm verify:release` 全链 exit 0（verify、e2e 类型检查 / lint、生产构建、release:check、size:check、E2E；`PLAYWRIGHT_LOCAL_CHANNEL=chrome`）。

### 2026-12-17 推荐顺序2 · 学习档案导入安全与 SRS v2

- **v4 导入确认**：解析与全部 store prepare 通过后先展示摘要（版本、四分区数、训练记录 / 牌局数、无效记录、partial）；用户可选「仅合并记录与牌局」（不改学习状态，按 ID 合并）或「完整恢复」，取消 / 失败 / 前置条件不满足零写入。完整恢复要求备份完整、四 store 齐全、`recordsLoaded` 且无无效 / 重复 ID，记录与牌局分别单事务替换，失败尽量回滚，不再一律合并。
- **原子替换底座**：`recordDatabase.replaceAll` / `replaceAllHands` 新增单事务 clear + put；`replacePersistedRecords` 在有 pending / 在途写入时拒绝，防旧写补偿删除新恢复记录；旧 v1–v3 导入路径保留。
- **SRS v2**：`getTodayReviewItems` 增加每日 20 项上限（用 `metadata.lastReviewedOn` 当日实际复习计数扣减）、逾期最久 → 难度因子低 → 连续正确少的排序、`repetitions≥5 且 interval≥30` 掌握退出；新增 `markReviewItemReviewedToday` / `isReviewItemGraduated`。存量课时级整课复习项不迁移、不删除，沿用同一调度并自然退出。
- **补齐 PracticeDrill / QuickDrill 错题入队**：`practiceDrillSrs.ts` 把新题答错（含超时）写成题级 `strategy:<questionId>`；label/front/options 使用 `academy.practice.srsFront` 与 `academy.lessonPractice.*` i18n key，保留原选项索引；QuickDrill 的 `review-*` 复习题不新建、只走既有回写。
- **英文复习载荷补加载**：`useEnsureReviewSourceI18n` 接受 canonical `/lesson/<id>`（兼容旧 `/academy/lesson/...`）并从 `academy.lessonPractice.*` 选项 key 收集 lessonId；同时 QuickDrill 回写在 `metadata.lastReviewedOn` 记录当日复习。
- **测试**：导入确认 / 取消 / 合并 / 完整恢复 / 部分备份 / 记录未加载等 28 条设置用例；替换事务、持久化 busy / 失败、队列上限 / 掌握退出 / 排序、PracticeDrill 错答入队与 preload 分类均补回归；`completeCourse` 冷导入首例测试补 20s 超时。
- **浏览器门禁收敛**：按用户确认移除 Playwright Firefox / WebKit 项目、`e2e/cross-browser.test.ts`、`test:e2e:cross`、CI 的浏览器安装与当前文档中的跨浏览器承诺；仅保留 Chromium 桌面 + 移动视口。新增 `e2e/settings-import.test.ts` 覆盖 v4 导出 → 文件导入 → 摘要 → 完整恢复 → 刷新保留（真实 UI / 文件输入）。
- **GTO 口径对齐**：PRD §5.3 / §5.23 与帮助中心不再把 heuristic 情景称为预计算 GTO 最优 / 精确 EV；明确仅标准 6-max / 100BB 翻前为 `calibrated`，其他配置与全部翻后为启发式参考，隐藏 EV 数值与五级评级。
- **冷加载抖动收敛**：Vitest 全局 `testTimeout=20s` / `hookTimeout=30s`（不启用重试、不放宽断言），缓解并发 verify 下首次动态 import 偶发超过 5s；新增的 `e2e/settings-import.test.ts` 已用本地 Chrome 单独跑通。
- **HandImporter Worker 化**：手牌文本解析从主线程抽到 `utils/parseHands.ts` 纯函数，并由模块 Worker `workers/handImportWorker.ts` 执行；Worker 缺失 / 崩溃 / 消息异常时同步降级。新增 requestId 防过期、重复点击保护、文本修改 / 卸载取消与 terminate；解析结果、warnings 与 dbError 文案不变（30 文件 / 267 用例通过）。
- **学习效果元数据**：`QuestionResult` 新增可选 `errorKind`（wrong / timeout / unanswered）；谜题补 wrong、范围写 actionType topic + 既有 relatedLessonId 映射并只发布已答明细（timeout 单列）、赔率写 category + wrong。`getLearningWeakness` 跳过 unanswered；新增 `quizResultDetails` 纯函数与测试。
- **学习效果报告与弱项统一**：`getModuleWeaknessRanking` 抽出同一排序口径；每日训练计划弱项改读它（仅 range / pot-odds，<80%，30 天 / ≥10 题），不再另算全历史弱项或把未练模块自动当弱项。新增 `learningEffectReport.ts` + 概览 `LearningEffectReport` 组件（近 14 天 vs 前 14 天、当前关注、topic / errorKind 覆盖；样本不足显示提示），补齐双语与测试。
- **训练记录长期归档**：`recordDatabase` 升到 v2，新增 `records-archive`；cleanup 先把超过 1000 条的旧记录带 archivedAt 写入 archive 再删 active（同一事务，失败回滚）。clear/replaceAll 同步清 archive；v4 导出合并 archive + active（id 去重、active 优先、createdAt 升序），archive 读取失败标记部分备份并保留 active；含 v1→v2 升级与冲突回滚测试。
- **写入合并与清理早退**：`runInProgressPersistBatch` 把一次答题 / 完成中的 ELO、情绪、SRS、训练日多次状态写合并为每 key 最后一版并同步 flush（异常同样 flush）；`recordDatabase.cleanup` 先用 count 早退，未满 1000 条不扫描 / 排序全量记录。新增 persist batching 与一次 flush 集成测试。
- **结构债拆分**：`PracticeDrill.tsx` 1001→898（Countdown 组件 / 动作难度纯函数外提）、`ConceptGraph.tsx` 648→549（图模型外提）；新增模型/样式测试与 allowlist/budget 精确收紧；拆分引起的 fanIn 复用按 ADR-0007 登记。
- **验证**：`pnpm verify` 通过（577 个测试文件 / 4433 条用例）；`pnpm verify:release` 通过（`PLAYWRIGHT_LOCAL_CHANNEL=chrome`，Chromium 桌面 + 移动视口 E2E 36/36，约 2.4 分钟；含学习效果报告、弱项统一与结构拆分）。

### 2026-12-17 推荐顺序1 · 学习档案备份 v4 / SRS 错题口径 / 门禁加固

- **完整学习档案备份 v4**：设置页导出新增 `stores`（progress / strategy / theory / puzzle 四个 persist store 的 `schemaVersion + state`），新增 shared `learningArchiveRegistry`、三院 provider 适配器与入口按需 loader；导入先按各 store 的 persist migrate 校验、全部 prepare 通过后统一 apply（不经过 `completeLearning`，不重评 ELO/SRS、不发训练事件），v1–v3 旧备份路径保留。`dataVersion > 4` 拒绝；未来版本 / 形状不匹配零写入；`recordsLoaded:false` / hands 读取失败 / provider 缺失以 `missingSections + partial` 明确标注。恢复覆盖学习状态，训练记录与牌局仍按 ID 合并。
- **SRS 错题入队单一语义**：`training.srs` 改为 `wrong-answers`，范围 / 赔率 / GTO 答对不再新建或推进题级复习项；`review` 答对仍推进已有项；`completeCourse` 满分或 Drill 不再创建课时级复习项，仅按 `wrongQuestionIds` 写题级 SRS；同步帮助文案、空态与 PRD/TDD。
- **移除模拟完成人数**：每日谜题删除基于 dateSeed 的『今日已有 100–999 人完成』chip、工具函数、导出、中英文案及相关测试。
- **门禁稳定性**：QuickDrill en 用例在渲染前 await 现有课程 i18n 加载并使用显式超时；`store.gates` 用例预热首次 store 图，避免负载下首次 transform 超时。
- **架构台账**：学习档案 v4 带来的 `progress/store.ts` / `progress/types.ts` 复用型 fanIn 增长登记到预算与台账（35 / 22，reason + date 见 `architecture-budget.baseline.json`）。
- **验证**：`pnpm verify` 通过（565 个测试文件 / 4362 条用例，约 198 秒；arch / content / fingerprint / typecheck / lint / repo / docs / agents:map 全通过）。`verify:release` 通过（本地 Chrome 兜底，E2E 35/35，2.7 分钟）；首轮 E2E 的 daily-habit 在并行负载下加载课程 i18n 超过默认 10 秒，放宽该断言等待至 20 秒后整套通过。

### 2026-12-09 课程区收口 · 变体对齐、来源返回与展示层清理

- **变体 canonical**：策略 store 为唯一 canonical，理论 bootstrap 在自身注册后与学院数据源注册时对齐一次（`AcademyDataSource.getActiveVariant` 新增可选读侧），关闭「深链 / 刷新直进理论页不经过枢纽」留下的两院变体漂移窗口；不新增 store、不改 persist schema / version。
- **来源感知返回**：课程区进入执行页的前进链接全部携带 `courseFrom` state——概念图谱、学习轨道、策略检索、课时导轨、锁定视图、练习 Drill、认证结果锚点，以及理论侧术语、书目、学习路径、推荐卡、补强卡、章节导轨与检索；课时 / 章节导轨与理论支撑块改为沿用当前 `location.state`；理论支撑块由原生 `<a href>` 改为 router `Link`（不再整页刷新）。理论地图「实践桥接」跳实战地图不再传无效 state（地图根按 R3 只回主线）。
- **展示层**：枢纽变体切换控件并入定位条（不再单独占一块面板），覆盖报告默认折叠；两张地图的只读变体面板压为单行；课程阶梯 chip 表面与当前 Level 行阴影抽为 `--chip-inset` / `--level-active-shadow` token（暗色值不变，浅色翻为抬升木色 / 暖棕投影，不新增组件级 light 补丁），完成态徽章与 chip 边框改用 `--poker-success` 混色；`level-row-head` / `academy-tool-tile` 边框统一到 `--walnut-border`。

### 2026-11-29 架构审查整改 · 学习回归与门禁闭环

- **学习会话**：谜题 answerKey 加入挂载代次，避免重新进入同一会话时吞掉合法重答；SRS 复习打开时冻结题目快照，按实际作答数完成，单题不漏记、多题不提前记 Streak。
- **副作用边界**：理论 Checkpoint 首轮只写 ELO 与错题 SRS，不再写 Emotion；零作答 Basics 完成不再虚增训练日；课程首考/重考标签改由 `recordLessonAttempt` 的返回值判定。
- **完成协议**：`LearningCompletionInput` 改为判别联合，协调器统一执行 SRS policy；`wrong-answers` / `review-only` / `false` 不再被完成载荷绕过。
- **数据完整性**：hand-history 批量写同步失败时 abort 事务，备份导入过滤非法牌局 id，避免提示失败却部分落库。
- **发布与架构门禁**：SW 清单 hash 重算比对；E2E 使用构建输入与全部 dist 制品的 `.build-fingerprint` 内容指纹，避免 public 旧 mtime 误报并拒绝旧/被修改 JS；cross 命令接入同一检查；本地 Chrome 兜底只跑 Chromium；架构扫描补入口、shared 分层、feature 预算与 AST 导入/导出/变体 action 覆盖；并行 verify 同步新增门禁。
- **学院内容**：体积守卫使用真实 payload marker 与 fixture；生成器校验全部 bundle registry；学院懒加载 E2E 先完成 Basics，再断言 L1 正文/题库 payload。
- **文档**：TDD/README/PRD/AGENTS/DECISIONS 清理旧 `trainingEvents` 外部通道与旧发布链描述，Current 文档统一到 `completeLearning` / `verify:release`。

### 2026-11-29 架构治理 · 学习语义、内容分层与发布门禁

- **学习完成协议**：新增 `progressCommands.recordLearningAnswer` / `completeLearning` 统一逐题与完成编排，外部禁止直接 emit/recordTrainingDay/updateElo/recordAnswer/SRS 写命令；首考、练习、复习副作用由语义表单源锁定，理论重考记录真实学习会话但不再重复更新 ELO/情绪；复习完成按 PRD 计入当日 Streak。
- **结构例外**：range `getEasyQuestion` 下沉纯工具以打断 store/hook 文件环；删除失效 `STORAGE_KEYS`；hand-history IndexedDB 契约收敛 shared 适配器；shared ErrorBoundary 与 GTO 纯工具改为翻译注入。
- **学院内容分层**：manifest 之外生成 loader registry 与 i18n bundle registry，运行时只消费摘要/registry；全量内容 key 枚举迁入 test-utils，新增内容不再手改 loader。
- **发布与架构门禁**：统一 `verify:release`，构建期生成 Pages 404，SW 明确排除 404 并固定 index fallback；新增依赖/循环/热点预算检查与 Firefox/WebKit 关键闭环。
- **数据边界**：不实现完整学习档案备份（按本轮范围排除），不改 persist schema。
- **验证**：`pnpm verify` 通过（546 个测试文件 / 4209 条用例）；`content:check`、`arch:check`、E2E 类型/Lint、生产构建、`release:check`、`size:check` 均通过；Chromium 桌面/移动 E2E 34/34 通过。Firefox/WebKit 用例已接入，但本机按用户选择未安装/运行。

### 2026-11-28 浏览器验收收口 · 新鲜度、覆盖与文档同步

- **构建新鲜度**：`test:e2e` 前置校验除 `dist/index.html` 存在外，还要求 dist 不早于 `src` / `public` / `index.html` / `vite.config.ts` / `scripts` / `package.json`（测试文件与 `src/test-utils` 不计入），陈旧构建直接失败并提示 `pnpm build`。
- **禁止复用旧服务**：`playwright.config.ts` 改为 `reuseExistingServer: false`，避免本地复用仍在内存中服务旧构建的 preview 进程；测试体系守卫锁定该口径。
- **E2E 扩面**：新增设置页闭环（顶栏入口、七个折叠分区、主题切换与刷新保留、关闭回到首页）与牌局导入闭环（PokerStars 文本解析成功、列表出现该牌局）；`MIN_E2E_TEST_FILES` 由 2 提升到 13。
- **文档同步**：修正 `playwright.config.ts` 指向已删除 `docs/testing/README.md` 的注释；TDD §11.3 / §18 更新实际 E2E 覆盖与剩余缺口（赔率训练、牌局回放、英文界面、跨浏览器）。

### 2026-11-28 训练模块 · OCR 审查整改

- **范围与变体**：`activeVariant` / `currentGameVariant` 双向同步；首页、学习页、测验深链共用变体校正，preset 拒绝旧题库成员；用户暂停与快捷键浮层暂停分离，消除双模态。
- **GTO**：2-max BTN 兼任 SB 的盲注、底池、跟注额与 EV 投入统一；`heroInvested` 改为必填；ActionSelector 快捷键在 Dialog/输入控件/组合键中让权。
- **QuickDrill / Pot Odds**：SRS 显式 source 优先并按难度严格过滤；复习题改用真实题干/可验证场景，不展示占位牌面；救援题 CTA 统一为“再做一题”。
- **可访问性**：反馈 Sheet 关闭后优先聚焦续做入口，暂停退出回退到可聚焦主内容。
- **数据边界**：不猜测迁移旧范围 SRS key；缺难度旧项不进入严格速训，仍保留通用 SRS 复习。

### 2026-11-28 进度中心 · 今日训练焦点与可信空态

- **决策首屏**：普通概览前置“今日重点”卡，复用近 30 天、至少 10 题的四模块弱项快照，提供“开始补练”主行动与“查看弱项分析”次级行动；无记录/无足量样本分别引导首次训练与继续训练。
- **可信空态**：无记录时正确率和平均用时显示破折号，最近训练提供范围训练入口；未训练变体显示待校准；新用户排行榜不再进入虚构对手排名。
- **口径与移动端**：ELO 解释为决策能力评分，趋势标注近 14 天、模块统计标注全部记录；核心标签最低 11px，排行榜筛选补齐 `aria-pressed` 与 44px 触摸目标；进度中心、模块统计与排行榜收敛为单一滚动容器。
- **持久化**：不新增 store、依赖或 persist schema / version / migrate。
- **审查修复**：加载期间完整保留本批裁剪墓碑，单次裁剪超过 1000 条时延迟快照不再回填已裁记录；排行、回放与模块统计统一等待记录恢复，空模块统计不再显示 0.0% / 0.0s，未校准 Hero 不再展示默认段位；新增训练入口收敛到模块路由单源，同一弱项深链可重复聚焦，英文移动端指标标签改为换行避免截断；清理失败测试补回读断言。阈值文案改为常量插值，成就读屏标点归入双语资源，每日挑战映射与训练模式派生收敛单源，区分首次空态与筛选空态，移除未使用路由出口并消除 `DrillMode` 公共类型重名。
- **验证**：`pnpm verify` 通过（522 个测试文件 / 3914 条用例）；`pnpm build` 与 `pnpm size:check` 通过；1440px 与 390px、暗色与亮色 Chrome 实测无横向溢出、控制台错误或 axe WCAG A/AA 违规，390px 英文指标标签无截断；弱项卡“开始补练”可直达对应训练台，页面恢复单一滚动所有者。Playwright 全量串行 28/28 通过（5.0 分钟）；并行运行中唯一课程枢纽旧文案断言曾因资源竞争超时，单 worker 复跑与全量串行均通过。

### 2026-11-27 设置页 · 纸面台卡重构与偏好备份

- **视觉**：纸条内 Hero 改为纸面台卡（原暗色 `hero-surface-gradient` 不随 `.dealer-slip` 重锚，纸面墨色标题对比度不足）；分区卡片改用抬升纸面，关闭按钮与 Hero 分离。
- **信息架构**：保持单栏折叠手风琴（无侧栏导航），折叠态直接显示当前取值摘要（主题/语言、限时/题量/上限、变体/冻结卡、记录数、版本）；主题、语言、限时、题量、每日上限改为分段控件，开关与输入补齐 ≥44px 触摸目标与焦点环。
- **i18n**：`/settings` 不在 `lazyPage` 路由表内，`settings` / `sessionLimit` 命名空间从未预加载（英文界面靠中文 defaultValue 兜底）；改为纸条宿主懒加载时并入 `preloadI18n`。
- **备份 v3**：导出新增 `preferences`（教练风格 / 游戏变体 / 每日题量上限），导入按白名单校验恢复并单独提示；导入 `settings.language` 后同步切换 i18n；备份仅含偏好时也可识别。
- **实现**：`SettingsPage` 710 行拆为 primitives + 7 个分区组件 + `backupFormat`（全部 ≤300 行），移除行数 allowlist 条目；未新增依赖、store 字段或 persist schema 变更。
- **验证**：设置定向 36/36、守卫与 i18n 定向 51/51；桌面与 390px 移动端、中英文、明暗主题浏览器复核（无横向溢出）。

### 2026-11-27 训练模块 · 三批修复

- **第一批（阻断与错误教学）**：QuickDrill 开局冻结题包；赔率/谜题移动端关闭反馈 Sheet 后保留重开与继续/结算；赔率第 10 题改判负 EV 弃牌；GTO 统一翻前贡献额、多街实际下注、raise-to 新增投入与 Exploit 启发式校准。
- **第二批（状态完整性）**：范围暂停/超时/同 tick 重答/变体同步与完整 SRS 键；赔率答题与结算幂等、隐含收益纳入 EV；Rush 墙钟 deadline 与 Daily 题源日；QuickDrill SRS i18n 解析和严格模式池。
- **第三批（体验收口）**：移动底栏安全区、GTO 触控与画像文字对比度、速训难度按钮和快捷键让权、范围暂停 Dialog 焦点陷阱与学习页精准订阅。
- **数据边界**：旧范围 SRS 键缺少变体/动作信息，保留 legacy 项，不猜测迁移或删除。
- **验证**：最终 `pnpm verify` 通过（525 个测试文件 / 3976 条用例，仅 2 条既有 lint 警告）；390×844 Chrome 实测反馈关闭后可继续、QuickDrill 答题不换题、GTO 触控 44px、范围暂停焦点陷阱/归还正常，无页面错误或横向溢出。安全区 `env()` 由组件测试锁定，本机 Chrome 不支持 CDP 安全区模拟，真机安全区未测。

### 2026-11-27 进度中心 · 弱项闭环与记录可靠性

- **弱项同源**：新增近 30 天、至少 10 题、仅四个训练模块的 `getModuleWeakness`；DrillHub 与进度中心共用同一口径，加载中不误报空态，无数据不展示分析 CTA。
- **导航闭环**：弱项入口携带 `focus` / `fromMode` 深链，进度中心聚焦同名模块卡并提供“去补弱项”和来源返回；主 Tab 支持方向键，时间筛选改用 `aria-pressed`。
- **记录可信度**：重复导入重新确认落库结果；IndexedDB 最近 1000 条裁剪同步内存；加载失败重置初始化闸门，重试可真正重新读库；`recordsLoaded` 运行态驱动进度页骨架且不进入 persist。
- **可访问性**：CardTitle 支持语义标题，进度页修复标题层级；每日任务与成就分类触控目标≥44px，成就弹窗修复对比度与滚动区域焦点。
- **持久化**：不新增 store、依赖或 persist schema / version / migrate；新增 `recordsLoaded` 为 partialize 排除的运行态字段。
- **审查修复**：模块训练路由与深链收敛到单一契约；清理回调异常不再误报持久化失败，裁剪 ID 增加墓碑保护，加载重试引入代次屏障；修复弱项三态可读性、加载播报、Tab 焦点竞争与成就弹窗语义/焦点兜底。
- **验证**：`pnpm verify` 通过（521 个测试文件 / 3899 条用例）；生产构建与体积门禁通过；Playwright 28/28 通过。生产浏览器延迟 IndexedDB 探针确认加载期不渲染 0 值；英文 / 亮色 / 640px（200% 缩放等效）下概览、回放、成就弹窗与训练场 axe 均为 0 violations，成就弹窗关闭后焦点返回入口。

### 2026-11-27 GTO 模拟器 · OCR 评审修复

- **翻后动作一致性**：生成场景写入本街真实对手下注（Hero 先行动时先 Check），跟注额/最小加注从当前街历史推导，不再用 pot×cbet 虚构；翻后最小加注忽略翻前 raise。
- **展示与口径**：不可用场景隐藏频率/建议加注；支持频率内动作的 `optimalEV` 与 `userEV` 对齐；非标定结果环改用「参考一致率」；首页区分 heuristic / unavailable。
- **复盘恢复**：全不可用结果不写缓存，Worker 恢复后重新挂载可重试；不可用数量文案使用 i18next 复数。
- **验证**：GTO + 复盘定向 295/295 通过。

### 2026-11-27 GTO 模拟器 · 可信度与交互全量修复

- **策略可信度**：标准 6-max/100BB 翻前缺失手牌显式按 fold 补齐 169 手；其他人数、筹码、短牌与翻后标记为启发式，隐藏精确 EV / 五级评级，结果页与首页改用参考口径；混合策略支持动作不再误罚，零频率/超注动作不再判最优。
- **动作与结果**：新增合法动作上下文（Check / Call / 最小加注到 / 加注禁用），结果页校验 sessionId，结果矩阵只读并支持移动端横向滚动。
- **复盘诚实性**：Worker 失败/超时/回传不足统一标记不可用，复盘统计排除不可用项，不再伪造 best / 0BB；标题与说明改为启发式口径。
- **验证**：新增 GTO 桌面与移动 Playwright 回归；GTO 定向 242/242、复盘定向 42/42 通过。

### 2026-11-27 GTO 模拟器 · 第一批止血修复

- **移动端闭环**：首页为固定底栏预留安全高度；反馈 Sheet 关闭后保留「查看反馈 / 继续」入口，恢复答题流程。
- **状态与判分**：提交与继续操作幂等，页面副作用只在受理后执行；Exploit 必须选对手且保留 GTO/剥削双策略；修正 BB/SB/3-bet 跟注金额、同花/葫芦/四条牌力与零损失 worstSpots。
- **复习与复现**：GTO SRS id 纳入变体、人数、筹码、街道与板面；seed 混入 index，决策节点 id 不再依赖系统时间。
- **验证**：GTO 定向测试 205/205 通过；策略数据覆盖与 EV 可信度重构不在本批。

### 2026-11-26 帮助中心 · 内容同步与全文检索

- **内容同步**：帮助教程对齐课程枢纽、双学院、QuickDrill、每日谜题、牌局复盘、进度与设置现状；补充快速训练和设置数据教程，修正每日谜题本地生成、冻结卡 Earn Back、认证范围、数据清除与备份边界。
- **检索与导航**：新增覆盖教程正文、概念与 FAQ 的中英文全文检索，支持多关键词同时匹配、结果计数、空态、清除与 Escape；Hero 改真实 hash 链接并移动焦点，文章新增上一篇/下一篇导航。
- **无障碍与稳定性**：FAQ 使用稳定 ARIA id 与筛选编号，保留折叠态 `aria-controls`；移动端检索、FAQ 正文与文章导航收敛，数量承诺改为清单插值。
- **验证**：帮助中心定向测试 48/48 通过；补充 Playwright 检索、锚点焦点、FAQ 与移动端溢出用例。未新增 store、依赖或 persist schema 变更。

### 2026-11-25 文档体系精简 · 单源合并

- **单源合并**：AI_GUIDE → `docs/TDD.md` §16「工程规范」；COURSE_IA → §17「课程区信息架构」；testing 规范 → §18「测试体系」；4 篇 ADR → `docs/DECISIONS.md`（只追加）；how-to / agents 交付规则 / 知识库说明 → `AGENTS.md`；DEPLOY_CHECKLIST → `README.md` §部署与回滚。
- **移出仓库**：history / changelog / architecture / qgraphflow / ops / testing / how-to / adr 目录与旧 AI_GUIDE、COURSE_IA、knowledge-guide 移到本地 `.archive/docs-merge-2026-11-25/`（gitignore）；历史从 git 追溯。
- **索引收敛**：`docs/README.md` 只保留 Current（PRD / TDD / DECISIONS）、Generated（MODULE_MAP）与 Historical（CHANGELOG）；`docs:check` 同步移除已删除目录的索引依赖。
- **验证**：`pnpm verify` 通过。

### 2026-11-25 文档治理 · docs:check v2 与入口修复

- **门禁升级**：`docs:check` 新增内联代码仓库路径、标题锚点、`pnpm` 脚本、孤儿文档与文件头新鲜度校验；历史 / 快照 / ADR 的断链与路径只告警，锚点校验为阻断级。
- **入口修复**：PR 模板收敛为单一当前清单并保留在 `.github/PULL_REQUEST_TEMPLATE.md`；移除错位的 Issue Template PR 清单；新增 `CONTRIBUTING.md`、`SECURITY.md` 与 ISC `LICENSE`；Claude 指针文件更名为大写 `CLAUDE.md`。
- **生成物归位**：为 `docs/qgraphflow/` 增加 Generated 说明并登记到文档索引；清理历史索引中的已退场模板与脚本引用。
- **验证**：`pnpm docs:check` 通过（62 个 Markdown / 179 个本地链接 / 517 个内联路径 / 12 个锚点）；`pnpm verify` 通过（515 个测试文件 / 3807 条用例）。

### 2026-11-24 谜题与速训 · 弱项回流与每日任务编排

- **定位对齐**：速训明确为策略学院课程弱项 + SRS 训练，模式文案改为翻前 / 数学 / 混合；移除“跨模块混合谜题”的未实现承诺。
- **弱项闭环**：谜题训练明细写入主题与关联课程；progress 派生近 30 天、至少 3 次、正确率低于 70% 的前 3 个弱项，QuickDrill 优先抽取对应课程题并展示推荐原因，不直接折算 ELO。
- **完成态与统计**：首页习惯任务改用 `lastQuickDrillDate` 与当日每日谜题记录判断完成；5 题速训与 8 题每日谜题二选一；QuickDrill 训练记录使用独立 `quick-drill` mode，进度统计与最近训练标签独立展示。
- **持久化**：不新增 store、不改 persist schema / version / migrate；新增字段均为训练明细可选元数据。
- **验证**：`pnpm verify` 通过（515 个测试文件 / 3804 条用例）；`pnpm build`、`pnpm size:check` 通过；Playwright 19/19 通过，包含「首页习惯任务二选一 → 完成每日谜题 → 返回首页显示完成态」新增浏览器闭环。

### 2026-11-23 课程 IA 批次 4 · 学习闭环化与地图瘦身

- **阶段卡闭环**：阶段卡按 `01 概念 / 02 实战 / 03 自查` 排序；步骤③仅标准变体，链 `/academy#assessment` 评估区锚点（`AcademyHome` hash 滚动，`reduced-motion` 降级 `auto`），不直链检查点页以保住「工具页回地图 → 地图根回主线」闭环。
- **双泳道进度**：阶段头部以理论 / 实战两个迷你 `ProgressRing` 各自播报完成度（占位降级不伪造）；`complete` 与解锁语义不变（仍由实战完成态驱动）。
- **课时级配对**：实战 chip 增加「前置概念：{chapter}」副标题（`lessonMeta.theoryAnchors[0]`，Drill / 无锚点降级不显示）。
- **地图瘦身**：`/academy`、`/theory` 移除掌握度卡（单源回枢纽 `CourseMasteryDualCard`，含双泳道最弱项导航）；实战学习工具与理论阅读统计默认折叠（原生 `details`，理论统计 `flaggedQuestions > 0` 自动展开保 SRS 入口）。
- **清理与回迁**：删除 0 消费者 `StrategyMasteryCard` / `TheoryMasteryCard` / `theoryMastery`（含测试）；`academyMastery` 因单消费由 `shared/utils/` 回迁 `strategy-academy/utils/`（准入守卫强制），`shared` 保留 `academySrs`；同步 AGENTS 契约表、`src/shared/AGENTS.md`、AI_GUIDE、TDD §5.8c、COURSE_IA §2/§9、DESIGN §5.25。
- **测试**：新增 `CourseStageCard.test.tsx`、`TheoryHome.stats.test.tsx`；`CourseHub` / `AcademyHome` 增补闭环、双环、配对、折叠与锚点断言；e2e 增「步骤③ → 评估区 → 回主线」与「工具默认折叠」。
- **持久化**：不新增 store、不改两院 persist schema / version / migrate。

### 2026-11-23 课程 IA 批次 3 · 地图去重与覆盖/评估

- **地图去重**：`/academy`、`/theory` 移除与主线/首页重复的续学 Hero 与每日计划装配；续学归 `/lesson`，每日计划归首页。
- **覆盖报告**：枢纽新增只读 `CourseCoverageCard`（理论↔实战映射计数，`hubStages` + `lessonMeta.theoryAnchors`；短牌降级「概念关联待补充」），不门禁。
- **评估区聚合**：`/academy` 评估区集中检查点 / 认证 / 定位；`/theory` 评估区集中定位 / 检查点（理论不发证书）；行为与门禁不变。
- **清理**：删除无生产消费者的 `AcademyResume` / `DailyPlanCard` / `TheoryPlacementCard` 及测试；`StatPair` 由覆盖卡复用保持 shared ≥2。

### 2026-11-23 课程 IA 批次 2 · 变体统一契约（docs-first）

- **契约**：`shared/types/theoryDataSource.ts` 的 `TheoryDataSource` 新增可选 `getActiveVariant(): PokerVariant` / `switchVariant(variant): void`；课程主线是变体（标准 / 短牌 / 单挑）的 canonical 切换命令发出方，地图与执行页只读当前变体。可选方法保持向后兼容，未实现时消费方降级为只读展示。
- **边界**：registry 机制不变（theory bootstrap 注册、progress 只消费接口）；切换复用两院既有 action / 字段，不新增 store、不改两院 persist schema / version / migrate。
- **文档**：PRD §5.16.15 修订为「只读投影 + 单一变体切换命令」；TDD §5.8c 增「变体上下文」段；AI_GUIDE §课程枢纽与双泳道登记变体命令；`docs/COURSE_IA.md` R5 标注批次 2 落地并在数据边界登记单一切换命令；根 AGENTS 契约表与归属表（新增「课程变体上下文」）同步。
- **未包含**：theory bootstrap 实现与枢纽切换 UI 由批次 2 后续单元落地（本批仅契约与文档）。

### 2026-11-23 课程 IA 批次 1 · 来源感知返回与地图角色

- **返回契约**：新增 `shared/utils/courseBack.ts`（`COURSE_FROM_KEY` / `hubFrom` / `theoryMapFrom` / `academyMapFrom` / `resolveCourseBack`）；枢纽阶段卡前进链接携带 `courseFrom` state，课时与理论章节执行页按来源返回课程主线 `/lesson[#hub-stage-N]`、理论地图 `/theory` 或实战地图 `/academy`，深链 / 刷新 / 非法 state 兜底 `/lesson`。
- **锚点回位**：`CourseHub` 按 `#hub-stage-N` 对阶段卡 `scrollIntoView`，`prefers-reduced-motion` 降级为 `auto`。
- **地图角色**：`nav.academy` / `nav.theory` 改为「实战地图 / 理论地图」（zh/en 同步），两张地图根只提供「返回课程目录」→ 主线；地图下工具页返回所属地图。
- **壳层**：`WIDE_ROUTES` 纳入 `/lesson` 与 `/theory`（主线与两张地图同宽，阅读页仍由模块内部限宽）；导航「课程」项激活态覆盖 01 组三前缀（桌面侧栏与移动底栏共用 `isCourseSectionPath`，仅作用于课程项）。
- **文档**：新增 Current 文档 `docs/COURSE_IA.md`（教育目的 / 学习逻辑 / 评估分层 / IA / 规则 R1–R10 / 数据边界 / 返回旅程），同步 TDD §5.8c 与 §7.2、PRD §5.16.15 与 §5.27.8、AI_GUIDE §返回入口、根 AGENTS 契约表与归属表。
- **测试**：`AppLayout` 展宽 / 课程激活 / 地图页名断言，`navSections` 01 组与地图页名，e2e 地图页名 + 地图根回主线、枢纽 → 课时 → 返回目录并回位、工具页回所属地图。
- **持久化**：不新增 store、不改两院 persist schema / version / migrate。

### 2026-11-22 课程语义收敛 · 基础必读与短牌锚点（v1.13.1）

- **命名**：学习者可见文案统一为「课程 / 概念 / 实战 / 补充阅读 / 概念手册」；移除「策略学院 / 理论学院」在导航、返回、帮助、成就、设置与课程正文中的残留（`nav.academy` / `nav.theory` 文案更新，键名不变）。
- **基础必读**：`TheoryChapterIndexEntry` 增加 `tier`；未锚定的 basic 层章节进入阶段卡常驻「基础必读」，不再折叠进「补充阅读」，其余未入边章仍折叠。标准变体 Sklansky 基本定理、单挑 T1/T2 基础章由此前置可见。
- **短牌锚点**：新增 `lessonMeta/shortDeck.ts`（17 课），由理论侧 `short-deck/chapterPracticeMap` 反演；短牌课程枢纽从「概念关联待补充」恢复为双泳道，27 章中 26 章有课时锚点，T1 Outs 进入基础必读。
- **守卫**：`lessonMeta.integrity.test.ts` 扩为三变体（覆盖 / 锚点存在性 / 去重 / 变体隔离 / ELO 维度）；章节实践推荐补 `l3sd-donk`。
- **入口**：仪表盘「课程」模块卡改指 `/lesson` 课程枢纽（不再回旧 `/academy` 首页）；AI_GUIDE 增补「界面命名 ↔ 代码入口」对照表，明确目录 / 路由 / persist / 事件 id 不随文案改名。
- **持久化**：不新增 store、不改 persist schema/version/migrate；两院 store 仍独立。

### 2026-11-21 课程枢纽 · 双泳道阶段路径（v1.13.0）

- **课程入口**：`/lesson` 由「自动跳下一节策略课」改为课程枢纽 CourseHub；`/lesson/:id`、`theory:` 前缀与 `/academy/lesson/:id` 旧深链保持兼容。
- **共享契约**：`AcademyLearningStage` 增加 `theoryChapterIds`；`TheoryDataSource` 增加 `getLearningSnapshot` / `getChapterCatalog`；`academyJourneyGroups` / `academyJourneyProgress` 上移 shared；`resolveFirstScore` / `isTheoryReviewItem` 上移 shared。
- **课程展示**：四段双泳道（概念 / 实战）、下一步卡、补充阅读、短牌「概念关联待补充」降级；课程阅读页新增本课概念导轨；理论章完成页新增回课程枢纽入口。
- **推荐**：基础入门 → 理论 SRS → 通用 SRS → 段内弱概念 → 段内下一实战 → 段内未读概念 → 完成；弱项概念复用共享掌握度阈值。
- **持久化**：不新增 store、不改 persist schema/version/migrate；两院 store 仍独立。
- **门禁**：新增 hub/共享纯函数、组件、路由与 e2e 用例；`pnpm verify` 与 `pnpm verify:e2e` 为发布门禁。

### 2026-11-21 功能回补 · 二级训练站与结果纸条（v1.12.0）

- **路由**：新增 `/drill/range|odds|puzzle` 二级站；恢复学院 8 个工具/认证页与理论 5 个工具页；旧 `/range-trainer`、`/pot-odds`、`/puzzle`、`/academy/tracks` 全部改指 canonical 并保留 query；新增静态链接完整性守卫（`src/guards/linkIntegrity.guard.test.ts`）。
- **入口**：DrillHub 四卡进入二级站；范围/赔率/谜题站首页恢复学习、计算器、每日/主题入口；首页 ModuleGrid、每日计划、复习路由、每日挑战、帮助中心统一切到 canonical。
- **速训**：`/quick` 缺省 5 题混合速训，`?quick=false` 保留 8 题完整练习；横幅文案同步 5 题。
- **结果纸条**：新增 shared `ResultSlip`（overlay / page），课程完成、范围、赔率、谜题、速训结算统一 dealer-slip；GTO 结果使用 page 变体；`ResultHeader` 默认 h2，页面级 h1 收敛到壳层。
- **视觉**：学院/理论/复盘/排行页头与材质收口；`/lesson/:id` 成为唯一课时 canonical。
- **测试/门禁**：链接守卫、路由快照、e2e IA/训练夹具同步；`pnpm verify` 与 `pnpm verify:e2e` 为发布门禁。

### 2026-11-21 IA 收编 · 原型即产品（5 视图 + 木纹壳层 + 学习旅程）

- **壳层**：168px 程序化木纹侧栏（竖向导管）+ 56px 木梁顶栏（横向）+ 12px 桌沿；`src/app/woodNoise.ts` 纯函数生成无缝 value-noise fbm 瓦片，`woodTexture.ts` 启动注入 `--wood-h/--wood-v`（无 2D context 回退轴向细纹）；浅色牌室按 v1.9.0 规则使用浅木漆面。
- **牌桌**：`.felt-arena` 改真椭圆（桌面 50%/50%、移动 50%/40%），顶部 Rim 光弧替代双细环；移动端统计条层级与遮挡修复。
- **IA**：主路由收编为 `/`（学习路径）、`/lesson/:id`（课程）、`/drill`（训练枢纽）、`/quick`（速训）、`/progress`（进度中心）；设置以纸条浮层 `/settings` 打开。范围/赔率/谜题旧入口重定向到训练枢纽并保留 query；GTO 选择、会话、复盘、理论章节、帮助保留为次要深链。侧栏 6 项、移动底栏 5 项（删除训练 Sheet）。
- **首页**：JourneyHome 取代 Dashboard；学习旅程经 `AcademyDataSource.getLearningStagesSnapshot()`（按 `activeVariant` 稳定快照）渲染先修 Level 阶段（桌面 3×3、移动单列），每段环形进度 + 单色线稿图标 + 课时 chip + 下一步 CTA；速训横幅增加主 CTA。
- **进度中心**：三分区 tab（概览 / 回放 / 排行），吸收每日挑战、多变体 ELO、成就、进步回放、情绪与最近训练；回放提供全部手牌入口。
- **测试/门禁**：新增 `e2e/ia-navigation.test.ts`（5 主路由 + 3 重定向 + 返回）；e2e 夹具与移动用例改新导航；升级夹具按 `package.json + GITHUB_RUN_NUMBER` 解析 `APP_VERSION`；两个重懒加载组件测试放宽等待。`pnpm verify` / `verify:e2e` 全绿。

### 2026-11-20 构建版本自动递增 · 侧边栏更新时间

- **版本注入**：`vite.config.ts` 通过 `define` 注入 `__APP_BUILD_INFO__`——版本 = `package.json` 语义版本 + `GITHUB_RUN_NUMBER`（部署 workflow 每次运行 patch +1，不回写仓库；本地保持基础版本），同时记录构建时刻；`package.json` 版本对齐产品 `0.1.0`。
- **展示**：`AppLayout` 侧边栏版本行显示 `vX.Y.Z · 更新于 <本地化时间>`（折叠态以 title 提示）；测试 / 未注入环境回退 `0.0.0-dev` 且隐藏时间。
- **测试**：新增 `shared/constants/app.test.ts`（版本递增 / 非法输入 / 时间格式化 / 回退）与 AppLayout 版本行断言。

### 2026-11-20 学院阅读页双栏 · 学习导轨（理论章节 / 策略课时）

- **共享骨架**：新增 `AcademyReadingPlane`（`shared/components/academy`）——主阅读列保持 768px 上限，xl 起右侧 264px sticky 学习导轨，`<xl` 回落居中单栏；补 `index.ts` 导出并在 AGENTS / AI_GUIDE / TDD / shared AGENTS / DESIGN §6.5 登记。
- **理论章节页**：新增 `TheoryChapterRail`（本级章节列表、完成勾选、增补章标记、进度条、返回目录）；`TheoryChapterView` 以双栏骨架包裹面包屑、页头与正文，消除宽屏两侧留白。
- **策略课时页**：新增 `CourseStudyRail`（本 Level 课程列表、完成勾选、进度条、课时时长 / 题量）；`CourseView` 仅在常规课时阅读态启用双栏（Drill 保持宽交互台面，本土课无 Level 目录不启用）。
- **测试**：新增两院导轨组件契约、两页接入回归（导轨 landmark + 同级路由链接）与共享骨架测试；既有 CourseView 断言改用 `getAllByText`，接纳「页头 + 导轨」同名标题。
- **验证**：`pnpm verify` 全绿。

### 2026-11-12 浏览器门禁 · progress 公共入口收敛 · 持久化可靠性与数据管理语义

- **E2E 门禁落地（Playwright）**：用例置于仓库根 `e2e/`（`training.test.ts` 训练闭环 / `offline.test.ts` 离线冒烟，夹具在 `e2e/fixtures/`），后缀 `.test.ts`，与 Vitest 双项目互不收集；`playwright.config.ts` 以 `testDir: './e2e'` + `testMatch: '**/*.test.ts'` 限定范围，`forbidOnly: true`、`retries: 0`（禁止聚焦与重试变绿），`webServer` 指向 `vite preview`（真实 dist 产物）。新增 `e2e/require-build.mjs` 前置校验缺构建并给出修复命令；`pnpm typecheck:e2e` / `pnpm test:e2e` / `pnpm verify:e2e`（= verify → build → size:check → test:e2e）构成浏览器发布门禁。`src/guards/testSystem.guard.test.ts` 同步校验用例文件数下限、禁 only/skip/fixme、配置收集口径与「用例不直写 localStorage / IndexedDB 绕过 UI」。
- **progress 公共入口收敛**：跨模块只允许 `@/features/progress`（index）、`/api`、`/api.types`、`/ui` 四个入口；`store` / `store.bootstrap` / `components/*` / `utils/*` / `types` / `data/*` 明确为模块内部。装配例外仅 `src/main.tsx` 的 `store.bootstrap` 与 `src/app/routes.tsx` 的页面 lazy import（`components/*` 只允许出现在 lazyPage 的 `import()` 中）。新增守卫 `src/guards/progressPublicApi.guard.test.ts`（复用 `@/test-utils/admissionGraph` 的去注释与路径解析，失败信息给 `file:line → 目标文件`，扫描面与判定逻辑双向自检），并登记 `src/guards/README.md`。
- **持久化可靠性与迁移保护**：训练记录「内存优先 + 提交结果可断言」——`persistRecord` 永不 reject，返回 `RecordPersistResult`（`inserted` / `exists` / `invalid` / `cancelled` / `failed` + `retainedInMemory`），只有 `ok: true` 才算已保存；失败记录进入运行态 pending 队列，`retryPendingRecords()` 只重写 IndexedDB（不重新 emit、不重新评分 / 计数）；`deleteRecord` / `clearAllRecords` 先取消在途与待写任务并补偿删除，避免删除 / 清空被旧任务复活。新增 `persistenceStatus`（`localStorage` / `records` / `cleanup` 三源分治，运行态不进 persist，代次机制防止迟到的成功抹掉更新的失败）。legacy 桥接保持幂等：v13 前遗留在 localStorage 的 records 由 `store.bootstrap` 以 put 迁入 IndexedDB，延迟加载用 `epoch` 屏障 + `removedIds` 过滤，清空后不会被旧快照回填。
- **失败可见性**：`ProgressPersistErrorNotice` 经 `ui` 入口在 `AppLayout` 与 `BlankLayout` 各挂一次（两类布局互斥，不重复渲染），按来源区分「学习状态未保存 / 训练记录仅本次可见 / 历史记录加载失败 / 维护清理失败」，提供重试、前往设置与「下载当前数据」（明示为部分备份，不含尚未加载的历史与牌局）。
- **数据管理语义澄清**：设置页导出为完整备份（含牌局复盘数据），导入逐条校验记录字段并对重复记录跳过，清除只清训练记录（不动 ELO / SRS / 设置 / 学院 / 牌局）。
- **文档同步**：根 `AGENTS.md`（环境与命令补 E2E 命令、质量门禁新增「E2E」与「浏览器发布门禁」两条、跨模块契约表新增 progress 公共入口）、`src/features/progress/AGENTS.md`（公共入口 / 保存语义 / 分源持久化状态 / legacy 桥接保护四节）、`docs/TDD.md` §5.5（第 11–12 条）、`docs/AI_GUIDE.md` §跨模块复用契约（progress 公共入口与保存语义）、`docs/PRD.md` 用户可见语义、`src/guards/README.md` 守卫清单、`progress-dev` / `platform-dev` 与 7 个消费方子代理文件（各一行公共入口约束）。
- **验证**：`pnpm test src/guards`、`pnpm docs:check`、`pnpm agents:map:check`、`pnpm typecheck`、`pnpm exec eslint src/layouts src/guards` 均通过；`pnpm build` 后 `pnpm test:e2e` 由发布门禁 `verify:e2e` 执行。

### 2026-11-07 Service Worker 全量预缓存与部署竞态消除（P0-1）

- **预缓存插件**：新增 `scripts/sw-precache-plugin.ts`（自研 Vite 插件，零新依赖）——`renderSwSource` 纯函数（去重排序 → sha256 前 8 位 → 替换两个占位符）+ `swPrecachePlugin`（`apply:build`，`generateBundle` post 钩子收集全部 bundle 资产与 public 文件，注入清单与 hash 后 emitFile 覆盖 `dist/sw.js`）；`vite.config.ts` 接线。
- **SW 模板重写**：`public/sw.js` install 改 shell `cache:reload` + 清单 32/批 `addAll`（失败重试一次再抛出，不容忍 404）；去掉跳过等待与立即接管，activate 经 `poker-training-meta` 记录上一版、保留当前 + 上一版 + meta 并删除其余 `poker-training-*`；缓存名含清单 hash（`poker-training-<版本>-<hash>`，同版本重部署也换名）；导航仅 `response.ok` 回写 shell；资产匹配 `ignoreVary`（模块请求带 Origin 头而预缓存请求没有，兼容服务器 `Vary: Origin`，浏览器实测发现的离线 miss 修复）；fetch 三规则与 BASE 推导保留；dev 占位符降级空清单 + `dev` hash。
- **守卫**：新增 `src/guards/swPrecache.guard.test.ts`（模板不变式 / renderSwSource 确定性与注入 / 假 bundle 插件钩子 / vite.config 接线 + 扫描面自检），登记 `src/guards/README.md`（testSystem 双向校验）。
- **文档**：新增 ADR-0004（Accepted，记录约 7MB 安装期下载、新版生效延迟至标签页全关闭、旧标签页在线刷新后断网懒加载缺口三项已接受代价）并登记 adr 索引；同步 AGENTS §路由构建与离线、TDD §12.2、PRD 5.20.2 与 6.6、DEPLOY_CHECKLIST §3（生效方式 + 离线未访问路由验证项）。
- **验证**：`pnpm verify` 全绿；`pnpm build` 产出 `dist/sw.js` 无占位符残留、含全量清单（数百条）与 8 位 hash；`pnpm size:check` 通过（根目录 sw.js 不计入首屏体积门禁）。浏览器离线与部署竞态实测由编排者执行。

### 2026-11-06 共享层结构收口（准入守卫 · 语义目录 · 装配复用）

- **准入守卫重建**：新增 `src/test-utils/admissionGraph.ts`（import 图 + shared→shared 传递闭包 + 消费者计数 + 双向 baseline 校验），`src/shared/admission-guard.test.ts` 改为真校验：0 生产消费者直接失败、1 生产消费者失败（仅「只降不升」baseline 内可临时存在，收口后 baseline 已清空）、`components/ui/**` 豁免 ≥2 但仍禁 0 消费、`utils/localStorageStub` / `utils/persistShape` 按测试消费者计数豁免。旧实现只扫 `shared/utils` 且统计 `import` 方向相反，单消费者文件长期漏检。
- **删除零消费者**：`business/FreezeChip`（progress 已有同字节文件）/ `MilestoneMarker` / `feedback/FeedbackGrade` / `feedback/GradeBadge` / `layout/LiveDot` / `ui/tabs`（同时移除 `@radix-ui/react-tabs` 依赖）与旧 `shared/utils/quizOrder.ts`；连带清理 `.milestone-marker` / `.live-dot` / `@keyframes live-pulse` 样式与 `common.ui.live` 文案。
- **单消费回归模块**：`CasinoPlaque` / `DailyGoalCard` / `MottoEngraved` / `GameVariantSelector` / `RankIcon` / `Sparkline` / `moduleLabels` / `useModuleLabel` / `useAcademyDataSource` / `types/ability` → progress；`TableRail` → `src/layouts/`；`pokerMath` → `pot-odds/utils/`；`ResultSummary` → `gto-simulator/components/`；删除 `range-trainer` 的 `rangeParser` / `handClassifier` 纯 re-export shim 与 `shared/utils/index.ts` 半桶 barrel（统一深路径导入）。
- **`business/` 拆解**：目录撤销，组件按语义域归位 `poker/`（VariantGlyph / VariantToggle / OpponentGlyph）、`quiz/`（QuizCard / quizCardModel，range-trainer 与 onboarding 专用）、`academy/`（ContentBlocks）、`data-display/`（ProgressBar / ProgressRing / StatCard）、`system/`（ErrorBoundary）、`feedback/`、`layout/`、`ui/`；`components/academy/index.ts` 是唯一 barrel facade。
- **装配复用**：`ProgressRing`（`valueMax` / `variant` / `center` / `ariaLabel`）统一房间环与学院环、`StatCard` 收敛三份本地实现并新增 `StatPair`、`ResultHeader` / `ResultActions` 统一结果页标题层级（h1 整页 / h2 嵌入）与动作组、`BackLink` 统一约 25 处返回入口（text / pill / button 三变体，`historyBack` 走 `navigate(-1)`）；`pageHeadingGuard` 的 H1 allowlist 随之收敛到 `ResultHeader`。
- **选项排序收口**：新增 `shared/utils/optionOrder.ts`（numeric / shuffle / action / conditional 四类策略 + `computeOptionOrder` / `applyOptionOrder` / `remapCorrectIndex`），pot-odds / theory-academy / onboarding / puzzle-trainer / strategy-academy 五方改为薄包装（导出名与行为不变）；迁移前先为五方各落固定样本黄金断言，`seededShuffle.ts` 底座保持不动。
- **行数守卫**：`src/shared/components/**` 纳入豁免（跨模块装配体不按行数拆分）；`shared/utils` / `types` / `constants` / `stores` 仍守 ≤300 行目标、>400 行失败。
- **文档同步**：重写 `src/shared/AGENTS.md`（目标目录全量、准入与导入规则、测试桩例外）、根 `AGENTS.md`（代码组织 shared 清单 / 跨模块复用契约新增 optionOrder · ResultHeader·Actions · BackLink / 质量门禁 shared 准入）、`docs/AI_GUIDE.md` §跨模块复用契约、`docs/TDD.md` shared 组件树与 §5.9 选项排序、`src/guards/README.md` 与相关子代理文件的旧 shared 路径。
- **验证**：`pnpm docs:check` / `pnpm agents:map:check` 通过；组件行为由 jsdom 覆盖，视觉与响应式未实机复核（Batch 4–7 统一交 `ui-ux-dev` 复核）。
### 2026-11-06 后续修复：理论搜索跟随变体 + 短牌 L4 课时 order

- **理论搜索**：`TheorySearch` 的目录层与全文层统一改用理论 store 的 `activeVariant`（`getChapterSummariesByVariant(activeVariant)` / `loadTheoryLevelsForVariant(activeVariant)`），单挑 37 章的标题、正文与小测均可检索；全文结果按变体打标，切换变体后旧变体结果不再命中。新增 jsdom 用例断言加载参数为当前变体。
- **短牌 L4 order**：`l4sd-gto-fundamentals` / `l4sd-solver-readout` 的 order 由 1/2 改为 4/5，修复 L4 合并为单一条目后 order 重复导致的关卡进度百分比少算与图谱排序交错；`manifest.parity.test.ts` 新增「变体每个 Level 的课时 order 严格递增且不重复」守卫，manifest 已重新生成。
- **范围外 / 遗留**：短牌内容扩章、变体认证、持久化 schema 不变；成就 / 推荐卡与 `theoryTitleKeys` / `contentAppendOnly` 守卫扩展仍为后续批次。
- **验证**：全量门禁通过（439 文件 / 3323 用例；typecheck / lint / repo:check / docs:check / agents:map:check 均通过）。组件行为由 jsdom 覆盖，视觉与响应式未实机复核。

### 2026-11-05 策略学院单挑变体全量对齐（12 课 · 独立题库 · 元数据/搜索）

- **课程结构**：12 门单挑课拆为 `data/lessons/variants/heads-up/lessons/<lessonId>.ts` 每课单文件；`headsUpLevel3..8.ts` 改为薄转发兼容层；L4 课时 order 修正为 1–4。
- **题库与评估**：题库迁入 `heads-up/quizBank/l3hu..l8hu.ts`，每课 10 题（q1–q5 逐字保留、q6–q10 新增），复用 `applyQuizBank`（shared `mergeQuizBank`）注入，课时仍抽 5；各 Level 新增 `quantAudit.l*hu.test.ts` 复算审计。
- **正文深对齐**：每课 3 个 HandExample、2 条 `theory-reference`、3 个手写 units、takeaway（量化课加 formula）与 p4（l7 保持 5）；`variantContext` 统一 `anteStructure='sb_ante'`。
- **元数据与运营**：新增 `lessonMeta/headsUp.ts`（12 课 ELO 维度 + `t*hu-*` 锚点），标准/单挑分表守卫；`contentOps` 纳入单挑 12 课 `lastReviewed`；全文搜索按当前变体懒加载并缓存（标准全量 / 单挑 12 课），UI 复用 shared `AcademySearchShell`。
- **i18n**：`academy-course/heads-up.json` 拆为 `heads-up-l3..l8.json`（zh/en），`deriveAcademyCourseFilesForLesson` 按 `l<n>hu-` 映射；`huPositionOrderGuard` 扫描六份新文案。
- **守卫**：新增 `headsUpVariantParity.test.ts`（10 题 / 3 牌例 / ≥4 practice / ≥10 段 / ≥2 理论引用 / ≥2 units）；`curriculumIntegrity` 覆盖变体 quiz / practice / units；`quizShuffle` 纳入全部变体课时（857 题，分布 <50%）。顺带修复短牌两处存量重复牌（`l7sd-deep-stack-p2` / `l8sd-exploit-i-p2`），变体卡牌校验恢复全量。
- **变体 L4 去重与门禁**：`generate-academy-manifest` 对变体按数字 level 去重，短牌 / 单挑 L4 合并为单一条目（id 保留 `l4b`，标题「进阶思维 · 范围、EV 与 GTO」，解锁「完成 Level 3」），不再把同一组课重复挂到 l4a / l4b；L8 的 `prerequisiteLevelIds: ['l4b']` 仍可解析。单挑 manifest 由 7 层/16 课收敛为 6 层/12 课。同时 `isLevelEntryUnlockedByCompleted` 接受当前变体 Level 序列，store 按 `activeVariant` 解析前置与上一级：单挑完成 L3 解锁 L4、完成 L4 解锁 L5，L8 仍只依赖 L4b；L1/L2 共享基础层回退标准序列。
- **行数守卫**：课程内容数据文件（策略 lessons/variants、localLessons、basicsContent；理论 levels/variants 的 Level / chapters / quizBank / blocks / 章节推荐）不做行数限制；移除 `QUIZ_BANK_ALLOWLIST`，逻辑 / UI 文件仍 ≤300 目标、>400 失败，非课程超大文件逐文件 allowlist 保留。
- **范围外 / 遗留**：短牌内容、变体认证、持久化 schema 不变。
- **验证**：全量 `pnpm verify` 通过（439 文件 / 3321 用例；typecheck / lint / repo / docs / agents-map 均通过）；`pnpm build` 通过，单挑 chunk 188.62 KB（gzip 56.04 KB，懒载）；`pnpm size:check` 通过（首屏 727.83 KB / gzip ~218.35 KB）。组件行为由 jsdom 测试覆盖，视觉与响应式未实机复核。

### 2026-11-05 理论学院单挑变体全量对齐（heads-up 37 核心章）

- **章节与题库**：单挑 +15 章达到 37 核心章（T4 / T5 各 5、T6 / T7 / T8 各 4、T9 6），新增章落 `variants/heads-up/chapters/t<level>hu-*.ts`；全部章末题迁入独立题库 `variants/heads-up/quizBank/t1hu..t9hu.ts`（每章 8–12 题），旧题逐字迁移、题号与选项顺序不变；抽题仍为 T1–T3 抽 5、T4–T9 抽 6。
- **组合单源**：新增 `variants/composeVariantChapters.ts`，静态聚合 `heads-up/index.ts`（eager glob 吸收新章 / 题库 / 块）与运行时 `loaders.ts`（glob 按变体查表）共用同一组合顺序，`headsUpStaticRuntimeParity.test.ts` 深比较两条路径；题库注入泛化为 `applyTheoryQuizBank`（单挑 `strict`，未知章节键 fail loud）、块注入为 `applyTheoryContentBlocks`，标准侧改为别名再导出以保持既有 import。
- **富文本块**：`variants/heads-up/blocks/t2hu.ts`、`t4hu..t9hu.ts` 镜像标准覆盖（table / decision-tree / range-matrix），只追加到正文尾部，不改既有下标型 key。
- **共享规则卡**：新增 `shared/types/variantRules.ts` / `shared/constants/headsUpRules.ts` / `shared/utils/academyVariantRules.ts` / `shared/components/academy/AcademyVariantRuleCard`；理论 `TheoryVariantRuleCard` 与策略 `StrategyVariantRuleCard` 各做薄包装，单挑规则卡在章节页与课时页正文前展示，方向值由 `positionDynamics` 派生。`huPositionOrderGuard` / `variantRuleCopyGuard` 的单源路径改到 shared。
- **persist v5 宽限**：`TheoryProgress` 增 `legacyUnlockedLevels`，v4→v5 按历史快照（对齐前 22 个单挑核心章）把当时已解锁的 Level 写入宽限名单，只放宽解锁、不写 `completedChapters`，存量进度不倒退。
- **行数豁免边界**：`QUIZ_BANK_ALLOWLIST` 逐个登记 `heads-up/quizBank/t[1-9]hu.ts`（逐文件上限、只减不增）；`chapters/` 与 `blocks/` 不豁免。
- **内容运营**：单挑 37 章 `contentOps.lastReviewed` 随本批纳入；理论搜索覆盖单挑、成就 / 推荐卡、`theoryTitleKeys` / `contentAppendOnly` 守卫扩展不在本批，短牌内容不动，变体认证仍为后续批次。
- **文档同步**：PRD §1.3.1 范围界定（标准与单挑已对齐）、TDD §5.8b 第 23 条与 persist 迁移条目、AI_GUIDE §文件大小 / §跨模块复用契约（变体规则卡）、AGENTS 共享组件与能力归属表、theory-academy-dev / strategy-academy-dev 代理文件、`src/guards/README.md` 行数守卫口径。
- **验证**：文档侧 `pnpm docs:check` 通过；全量 `pnpm verify` / `pnpm build` / `pnpm size:check` 由集成阶段执行，结果以该批提交为准。

### 2026-11-04 策略学院学习工具与形成性评估（P2，非变体）

- **定位测评**：16 题概念测评（牌型 / 位置 / 赔率 / 翻前范围 / C-bet / EV / GTO / ICM），分档 0–4→L1、5–8→L2、9–11→L3、12–14→L4A、15–16→L4B；结果只写 `placement.creditLevels`（放宽条目访问），不写 `completedLessons`、不计进度，重测取并集不降级；最高免修 L4B、L5+ 不接受 credit。路由 `/academy/placement`。
- **Level Checkpoint**：每级 12 题形成性测评，仅该级核心课全部完成后开放；首轮按题目来源课维度写 ELO 与情绪计数，错题按来源课进题级 SRS（`checkpoint:l<n>:<qid>`），重考只更新成绩；**不发证、不解锁下一级**。路由 `/academy/checkpoint/:level`。
- **课时工具与内容运营**：课时书签（toggle + 收藏页 `/academy/bookmarks`）、纯文本笔记（2000 字上限、显式保存、空文本即删除）、课时「最近校对」`lastReviewed`（92/92 标准课时，`data/contentOps.ts`）与内容纠错入口（mailto / 剪贴板降级，无后端）；策略参考书目 11 本按 Level 聚合（`/academy/bibliography`，只读，不复制理论书目数据）。
- **全文搜索**：`/academy/search` 升级为标题即时 + 正文全文；首次查询 ≥2 字符时懒加载全量标准课时并缓存索引，命中标题 / 副标题 / objectives / 正文 / 小测题干，结果去重、上限 20，加载失败降级为标题搜索。
- **共享层**：`shared/components/academy/` 新增 `AcademyBookmarksPanel` / `AcademyNotesPanel` / `ContentIssueReportDialog`，理论（`TheoryBookmarksPanel` / `TheoryNotesPanel` / `ContentIssueReport`）与策略（`StrategyBookmarksPanel` / `StrategyNotesPanel` / `StrategyContentIssueReport`）各自薄包装。
- **persist 与 v8 清理**：v6 新增 `lessonAttempts`、v7 新增 `placement` / `checkpoints` / `bookmarkedLessons` / `lessonNotes`、v8 删除 `abilityAssessment`、`firstAttemptScores` / `lastAttemptScores` 镜像与 legacy `attemptCertification`；`lessonAttempts` + `submitCertificationAttempt` 成为唯一事实源，`ProgressReplay` 改读 `AcademyDataSource.getLessonAttemptsSnapshot()`，progress 新增 `seedEloFromOnboardingAbility` 取代 `syncEloFromAcademyAbility`。
- **文档同步**：PRD §5.16.12–5.16.14 与对应验收项；TDD §5.8 修订第 19 / 20 / 23 / 24 条并新增第 26–30 条，§6.4 / §9.4 持久化字段、§7.2 路由表与 persist 迁移记录同步；AGENTS 共享组件契约与 AI_GUIDE 学院共享层补充 P2 工具与 v8 清理记录；strategy-academy-dev / progress-dev / theory-academy-dev 代理文件更新。
- **验证**：`pnpm verify` 全绿（418 文件 / 3091 用例；typecheck / lint / repo / docs / agents-map 通过）；`pnpm build` 通过；`size:check` 通过（首屏 725.67 KB / gzip ~217.7 KB）。Playwright 1440×900 / 390×844 × 亮/暗实测策略首页、定位测评、Checkpoint、收藏、书目、全文搜索、课时页：0 console error/warn、0 page error、无横向溢出；截图归档 `C:\Users\24533\.qoder\tmp\p2-e2e`。英文文案由 localeParity/staticKeyGuard 与既有英文冒烟覆盖。

### 2026-11-04 策略学院评估与学习闭环整改（P0+P1，标准变体）

- **题库与评估**：标准 70 门非 Drill 课迁入 `quizBank/level1..8.ts` + `local.ts`，目标 8–12 题/课；课时抽 5、Level 认证抽 20；首次成绩计掌握度/ELO，重考只更新 best/last 并进题级 SRS。
- **认证**：标准变体 70% 通过、30 天有效、失败 24h 冷却、过期续期；完成门禁、变体模式隐藏入口并拒绝 `wrong-variant`；题量按实考记录。短牌/单挑认证明确 de-scope，PRD §5.16.8 / §5.17.3 同步。
- **能力链路**：策略课时首考/Drill 写 `progress.updateElo`；`dailyPlan` / QuickDrill 弱点改读 ELO；`abilityAssessment` 降为自适应难度内部启发式（同批 P2 的 v8 清理已将其移除）；onboarding 初值种子化 ELO（P2 收敛为 `seedEloFromOnboardingAbility`）。
- **桥接与工具**：`lessonMeta` 覆盖 92 门标准课（`eloDimension` + `theoryAnchors`）；策略首页/课程完成页/认证失败页/理论 Checkpoint 双向入口；掌握度卡、搜索页、术语入口、leak-fix 动态推荐。
- **共享层**：新增 `shared/components/academy/*` 与 `shared/utils/academy*`；理论 `PracticeBridgeCard` / `TheoryMasteryCard` / `TheorySearch*` / `theorySrs` / `applyQuizBank` / `quizDraw` 与策略侧对应实现改为薄包装。
- **内容修正**：`l2-3bet-basics` 持 A♠ 的 3-bet 范围组合数由 26→22 修正为 26→17（AA 6→3、AKs/A5s 各 4→1）；`standardQuantAudit` 索引同步。
- **验证**：`pnpm verify` 全绿（397 文件 / 2930 用例；typecheck / lint / repo / docs / agents-map 通过）；`pnpm build` 通过；`size:check` 通过（首屏 724 KB / gzip ~217 KB）。dev server 结构验收：策略首页（掌握度/搜索/术语）、搜索 92 课、认证未完成与变体门禁、课时题库 8 题、理论首页与章节（共享组件）均无 console error/warn；截图因 in-app browser viewport 0x0 不可用，移动端视觉未实机复核。

### 2026-11-04 理论学院标准课程全量整改

- **独立题库**：全部章末题迁入 `data/levels/variants/standard/quizBank/t1..t9.ts`（标准变体题库 354 题，每章 8–12 题），按章节 + 尝试次数种子抽 5/6 题；题库纯数据文件走 `QUIZ_BANK_ALLOWLIST` 逐文件行数棘轮。
- **尝试与掌握度**：首次成绩计掌握度/ELO，重考只做练习并进 SRS；theory store 升至 v4，新增 `chapterAttempts` / `checkpoints` / `placement` / 书签 / 笔记，v3→v4 用 `quizScores` 种子化尝试记录。
- **定位测评与 Level checkpoint**：16 题定位按分档免修 T1–T5（只写 `creditLevels`，不写完成态）；每级 12 题 checkpoint 仅完成核心章可进，首轮计 ELO、错题回 SRS，不解锁、不发证。
- **学习工具与富内容**：术语表（57 词）、参考书目（10 本）、全站搜索、章节书签/笔记、章节 lastReviewed 与纠错入口；正文新增只读表格 / 13×13 范围矩阵 / 决策树（追加式，不改既有索引）。
- **每日计划与反向桥接**：新增理论复习卡（→ `/theory/review`）与下一理论章卡（经 `theoryDataSourceRegistry`，progress 不 import theory）；首页按 ELO 五维推荐理论章节。
- **路由与加载**：新增 `/theory/placement`、`/theory/checkpoint/:levelId`、`/theory/glossary`、`/theory/search`、`/theory/bibliography`；术语/书目内容包由 `loadTheoryContentBundle('glossary')` 显式加载，避免 key 尾段回退。
- **验证**：`pnpm verify` 全绿（381 文件 / 2744 用例；typecheck / lint / repo / docs / agents-map 通过）。

### 2026-11-04 浅色主题「白天牌室」配色与牌桌控件重设计

- **大面黄铜填充**：新增 `--brass-fill` / `--brass-fill-ink` / `--brass-fill-border` / `--brass-fill-gradient*`；light 取柔和蜜金 + 墨色文字，`.btn-brass`、选中态、学院 CTA 与各训练器按钮统一切换，消除浅色下的深芥末色块；dark 沿用原金属渐变。
- **日间绿呢**：light 覆写 `--grad-felt-*` 与 `--poker-felt-center`，去掉近黑收边；新增 `--scene-vignette*` / `--scene-drop-*` / `--scene-rail*`，`felt-arena` / `mini-felt` 改用暖棕投影与胡桃木轨，dark 数值等价于原实现。
- **牌桌控件修正**：GTO All-In 改深胡桃墨底 + 象牙字；位置选中态在 light 改蜜金（dark 保留 sage）；`PositionBadge` 的 clay/sage 实底文字与 `GTOFeedback` 三色条文字改用 `--stable-ivory`；GTO 进度条去掉 brass→sage 的橄榄色渐变。
- **页面材质**：`.difficulty-ladder` / `.streak-dot.missed` / `.rec-item:hover` / 移动端 `.quick-path-node` 由字面深 rgba 改为 `var(--walnut*)` 混色；纸面/浅木 token 轻微去黄提亮，保持羊皮纸身份。
- **文档与门禁**：DESIGN.md 新增 §2.8.1；`lightThemeSurfaceGuard` 白名单与黑色 rgba 棘轮不变；更新 `SectionNav` / `PotSizeInput` 断言。

### 2026-11-04 文档指导体系精简

- **Current / Historical 分层**：`docs/README.md` 改为唯一索引并引入 Current / Generated / Historical 状态约定；新增 `docs/history/README.md` 归档索引。
- **遗留材料归档**：一次性报告、架构评审、补救计划、UI/UX 执行记录与部署诊断共 12 份移入 `docs/history/`；`docs/agents/behavior.md` 删除（摘要保留在 AGENTS.md，全文见 git 历史）。
- **代理文档去重**：`docs/agents/README.md` 删除与 AGENTS.md 重复的任务路由表，改为代理清单 / 命名 / 工具权限的单一位置；模板迁至 `docs/agents/TEMPLATE-dev.md`；`docs/agents-guide/` 移除。
- **AGENTS.md 精简**：429 → 199 行；编码/状态/i18n/UI 与跨模块复用契约下沉 `docs/AI_GUIDE.md`，代理命名/清单/工具权限下沉 `docs/agents/README.md`；AGENTS.md 只保留常驻路由、硬约束与质量门禁。
- **文档门禁**：新增 `scripts/check-doc-links.mjs` 与 `pnpm docs:check`（链接、Current/Historical 索引覆盖、状态声明），接入 `verify`、CI、pre-commit 与 `verify:parallel`。
- **ADR 与架构降级**：新增 `docs/adr/`（纯前端本地优先 / Feature-first 边界 / progress 单中枢）；`docs/architecture/` 从 Current 降级为 Snapshot，并定义刷新触发。
- **贡献者指南**：新增 `docs/how-to/`（新增模块 / 新增守卫 / 新增或修改测试）并接入任务导航。
- **过期指导修正**：`docs/AI_GUIDE.md` 更新 i18n 现状与 CORE_MODULES 清单；`docs/ops/DEPLOY_CHECKLIST.md` 重写为现行门禁 / 回滚手册；`docs/knowledge-guide.md` 明确 `.qoder/repowiki` 为本机缓存、不入库；根 README 对齐 Node 22 / pnpm 11.18.0 / 12 代理 / fail-closed hooks / ISC。
- **验证**：`pnpm verify` 全绿（typecheck / lint / repo:check / docs:check / agents:map:check / 352 文件 2538 用例；lint 0 error，2 条既有 warning）；本次无运行时代码变更。

### 2026-11-03 第二阶段纯前端 UI/UX 修复（白天牌室 / Hero / ActionTier）

承接同日前一轮整改的「未纳入」项，本轮**不含后端**；排行榜保持本地现状，不引入认证、云数据库、排行榜 SDK 或接口层。

- **浅色主题 token 化**：新增 `--room-*` semantic 层与 `--hero-surface-gradient` / `--question-card-gradient`；light 主题组件补丁从 37 处收敛到 16 处白名单；黄铜字面 rgba 清零（统一 `color-mix(var(--brass))`）；light `--ivory-muted` 调深到 `#665b43`，羊皮底 5.13:1、浅木侧栏 4.80:1；`feltContrast` 扩展 light 房间对比度，新增 `lightThemeSurfaceGuard`（补丁白名单 + 字面量棘轮）。
- **Hero 高度压缩**：FeltArena 的 `DailyGoalCard` 移出椭圆桌；压缩 FeltArena / PuzzleHero / HelpHero / RankPlaqueHero / AcademyResume / TheoryResume / SettingsHero 的 padding 与装饰尺寸；保留 h2、CTA 与签名元素；新增 DESIGN.md §6.6 高度契约。
- **Puzzle ActionTier 配色统一**：三档改为 `--tier-*` 单一来源；aggressive 从 clay 改为 terra，与答后 danger 反馈保持可辨差异；答前禁止 success/danger；新增 `actionTierPalette.guard.test.ts`；light 主题删除 7 条 action tile 专属补丁。
- **Emoji 白名单**：按 DESIGN.md §7 扩展内容层扫描面到 `features/**/data/**`、`shared/data/**`、`i18n/**`；仅允许成就 / 策略与理论正文 / i18n 既有文案；排版箭头 `↔` 单独豁免。
- **h2 决策**：内容区视觉标题保留 h2，允许与壳层 h1 同名/同义，不做文案去重；Dashboard / Puzzle / Help / Leaderboard 增加 h2 回归断言；DESIGN.md 登记例外。
- **排行榜后端**：按「纯前端」约束整体移出本阶段；`Leaderboard` 保持 19 位虚构角色 + 演示说明 + 我的排名，不改数据、文案与测试契约。
- **文档同步**：DESIGN.md v1.9.0（§2.8 / §5.5 / §5.7 / §6.6 / §7 / §10.1 / §10.6 / 附录 K）、TDD §14、AI_GUIDE UI/UX、guards README、architecture/docs 索引，以及 `ui-ux-dev` / `platform-dev` / `puzzle-trainer-dev` / `pot-odds-dev` 代理约束。
- **验证**：`pnpm verify` 全绿（typecheck / lint / repo:check / agents:map:check / 352 文件 2538 用例；lint 仅 2 条既有 import-pattern warning，0 error）；`build` + `size:check` 通过；headless Chrome 1440×900 / 390×844 双主题实测 7 个 Hero，桌面/移动高度分别为 Dashboard 297/240、Puzzle 259/225、Help 232/245、Progress 184/121、Academy 144/162、Theory 137/227、Settings 101/101；无横向滚动。正常 PowerShell 7 终端（加载 profile，`pnpm` → `F:\dev\bin\pnpm.exe` 11.18.0）可直接执行 `pnpm verify`；不带 profile 的工具 shell 需显式加入 `F:\dev\bin` 或使用 `corepack pnpm`。

### 2026-11-03 UI/UX 全链路整改（P0→P2）

以 1440×900 / 390×844 双视口实测 15+ 路由，按「止血 → 交互/响应式 → 视觉一致性 → 信息架构/产品内容」四阶段修复。

- **P0 i18n 原始 key**：`mentor` 升入 CORE_MODULES，`/onboarding` 补 `rangeTrainer`；`renderMentorFeedback` 增加缺失 key 兜底；新增 `src/i18n/routeGroupNamespace.test.ts` 静态契约守卫，锁定反馈组件与路由组命名空间覆盖。
- **P0 反馈闭环**：答对 1.5s 自动推进，答错/超时手动推进；移除 TrainingSession 对 QuizCard 的外部 key，移动 Sheet 常驻，关闭后可「查看反馈 / 再做一题 / 下一题」。
- **S1 交互/响应式**：移动端 RangeTrainer 头部堆叠、降级条换行、暂停遮罩改发牌员纸条、快捷键浮层打开时暂停计时；新增 `TRAINING_OVERLAY_EVENT` 跨布局/训练页契约。
- **S2 视觉一致性**：新增文本专用对比度 token（`--ivory-muted #b0a68c`、`--clay-text/--danger-text/--sage-text/--brass-text`）并完成 172 处文本色替换；19 个 AppLayout 页面内容 h1→h2；五级反馈/对手/段位/变体/谜题主题图标 Lucide 化；新增 `feltContrast` / `pageHeadingGuard` / `emojiWhitelist` 三条守卫；globals.css 行数棘轮 3421→3374。
- **S3 信息架构/产品内容**：移动底栏六项 + 训练快捷 Sheet + 顶栏设置齿轮；设置页单导航；进度页指标去重；排行榜虚构角色 + 演示数据说明 + 我的排名；学院零状态单入口；Basics 阅读列宽收窄；中文页名「牌局历史」统一为「牌局复盘」。
- **验证**：`pnpm verify` 全绿（350 测试文件 / 2497 用例）；双视口浏览器验收：每页唯一 h1、无原始 i18n key、答错 3s 不跳题、移动 Sheet 常驻、快捷键浮层计时冻结、Lucide 反馈图标生效。
- **未纳入**：浅色主题「白天牌室」重构、hero 高度压缩、Puzzle tier 配色统一（有意保留防答案暗示）、真实排行榜后端；内容/插画 emoji 白名单见 DESIGN.md §7。

### 2026-11-03 全仓测试补全与多智能体协同收官

以覆盖率审计驱动、按模块拆分给 feature 子智能体并行补测，最终 `pnpm verify` 全绿（345 个测试文件 / 2437 个用例）。合并 unit + component 覆盖率 **93% 行（10010/10710）**；10 个 feature 模块中 9 个 ≥91%（最低 progress 88%），shared 96% / i18n 92% / layouts 98% / app 98%。唯一 0% 源文件为启动入口 `src/main.tsx`，按规范登记为 L4/间接覆盖豁免。

- **补测范围**：pot-odds 12%→98%、strategy-academy 24%→95%、hand-history 42%→95%、progress 42%→88%、gto-simulator 45%→91%、puzzle-trainer 56%→96%、range-trainer 66%→95%，并补齐 onboarding（100%）、theory-academy（95%）、shared/app/layouts、help-center（98%）的剩余缺口；新增 `debugMode` / progress `indexedDB` / hand-history IDB / 路由注册与 `/help` 渲染等测试。
- **真实 bug 修复（均带回归锁）**：pot-odds 移动端反馈 Sheet 不随下一题关闭；GG 牌局 stakes 恒为 0/0；worker 崩溃后分析 promise 永久挂起；partypoker `collected` 方括号金额不解析导致 winner 丢失；RankUpCelebration 直接渲染 i18n 语义 key；Dashboard「最近训练」按写入序取最早记录；ConceptGraph L4A/L4B 重复 React key；EVCalculator 百分比胜率被当概率（30%→100%，EV 虚高）；FormulaDisplay `P(win)` 等带右括号变量无法高亮；`formatChipCount` 输出 `1000.0K`；`quizOrder` 对 i18n-key 数值选项误走洗牌；非交互 `PokerCard` 被 framer-motion 补成无名称 Tab 停靠点。
- **测试体系**：`vitest.config.ts` 增加 v8 覆盖率配置与 `test:coverage`（审计用，非门禁）；`testSystem.guard.test.ts` 新增「含 `describe`/`it` 的非测试文件不可被收集」检查，并清理一个未被收集的占位 guard-doc；`docs/testing/README.md` 新增 §13 多智能体补测协作流程；`docs/TDD.md` §11、`AGENTS.md`、`src/guards/README.md` 同步；`docs/agents/MODULE_MAP.md` 已重生成。
- **登记豁免/遗留**：Playwright E2E 不在本次目标内（路由测试只覆盖注册结构与 `/help` 静态渲染）；`main.tsx` / `App.tsx` 入口组合壳不做直接单测；真实滚动/动画/响应式/IDB quota/worker 运行时属 L4 手工验收；`detectVariant` 无消费方、`ActionSelector` minRaise > maxRaise 边界与 `ReviewSession` 答错解析回退待产品决策，未擅自改语义。

### 2026-11-02 测试体系补口：路由组合与 hand-history IndexedDB

- **路由冒烟**：`src/app/routes.tsx` 导出 `appRoutes`；新增 `src/app/routes.test.tsx` 锁定 AppLayout / BlankLayout 路径清单、路径唯一性、动态参数、LazyWrapper 包裹，并用 `/help` 渲染验证「壳层 + 新手门禁 + 懒加载页面」接线。
- **IDB 覆盖**：新增 devDependency `fake-indexeddb`，新增 `src/features/hand-history/store.indexeddb.test.ts`，覆盖空库加载、addHands 持久化 / 幂等、loadFromDB 回读、deleteHand、clearAll、批注持久化 / 空值删除、筛选排序与回放状态推进。
- **规范同步**：`docs/testing/README.md` 的 IndexedDB 规则改为 `fake-indexeddb`，已知缺口移除「路由组合」与「hand-history IDB」两项；路由增删须同步 `routes.test.tsx` 路径清单。

### 2026-11-02 测试体系规范与执行链路

把分散在 AGENTS.md / TDD §11 / src/guards/README.md 的测试约定收敛为单一规范，并补齐“测试体系自身”的可执行门禁。

- **规范单源**：新增 `docs/testing/README.md`，定义 L0–L4 分层、测试文件后缀 / 放置 / 命名、按变更类型的最小测试要求、确定性 / mock 规则、覆盖棘轮、执行矩阵、责任与 PR 自检；`docs/TDD.md` §11 收缩为运行拓扑与 E2E 规划并链接该规范。
- **执行入口**：`package.json` 增加 `test:unit` / `test:component` / `test:guards` / `test:watch`；`pnpm verify` 仍为全量门禁（typecheck → lint → repo:check → agents:map:check → test）。
- **PR 门禁**：新增 `.github/workflows/ci.yml`，对 PR 与非 main 分支执行 `pnpm verify` + `pnpm build` + `pnpm size:check`；main 仍由 deploy 工作流执行同序列后部署。
- **体系守卫**：新增 `src/guards/testSystem.guard.test.ts` 并登记 `src/guards/README.md`，零容忍 focused / skipped / todo / expected-failure 测试，校验测试文件后缀 / 位置、每个 feature 至少一个测试、persist store 的 shape / migrate 测试、守卫文件与 README 清单双向一致；扫描面自检防止路径失效空跑。
- **补齐 persist 覆盖**：新增 `src/shared/stores/debugMode.persist-shape.test.ts`，锁住调试解锁 store 的持久化形状；`testSystem.guard.test.ts` 的 persist store 检查从「feature `store.ts`」扩展为「任意含 `persist(` 的非测试源码」。
- **已知缺口**：E2E 未落地、`src/app` 无路由组合测试、hand-history IndexedDB 层无自动化测试、页面级组件覆盖不均、progress 测试仍有真实计时器等待；处理方向见规范 §11。

### 2026-11-02 理论学院 6-max 现金基准与位置命名对齐

理论正文的开池口径与 range-trainer 的 6-max 预设长期不一致（T1/T3/T4/T7 写 15% / 40–50% / 40%，训练器为 UTG 19 / HJ 22 / CO 32 / BTN 44 / SB 38），策略学院入门课仍用满员桌位置名。本批只对齐「基数值」与「教命名」的入口，不改训练器预设、不动短牌/单挑变体。

- **双列基准单源**：新增模块内 `data/sixMaxBenchmarks.ts`（`SIX_MAX_BENCHMARK_SCOPE` = 6 座 / 100bb / 无前注；`SIX_MAX_RFI_100BB_NO_ANTE` 标准列 19 / 22 / 32 / 44 / 38 与新手列 15 / 18 / 30 / 35 / 35）与全局守卫 `src/guards/sixMaxBenchmarkGuard.test.ts`（解析 range-trainer 预设名称的 `(~N%)` 逐位置比对 + 扫描面自检 + 新手列不宽于标准列、BTN 为标准列最宽），守卫登记进 `src/guards/README.md`。
- **理论正文（行内改写，行数不变）**：T3 的 RFI 段改双列口径（UTG 标准 19% / 新手 15%、HJ 22%、CO 32%、BTN 最宽 44%、SB 38%）并把「UTG+1 对 UTG」改为「HJ 对 UTG」；T4 的「前 15%」「约 40%」改为 19%（新手简化 15%）/ 44%（新手简化 35%）；T7 的 VPIP 改 6-max 现金参考 `<20 / 22-27 / >32`（标 28–32% 过渡带）、3-bet 改 `<4 / 6-9 / >11`（标经验参考线与过渡带），示例 `3-bet 6%` → `12%` 以保留「松且凶」对比；T1 的「满员桌」改「6-max 桌」；`standardQuantAudit.test.ts` 只同步口径注释，断言未动。
- **策略学院入口命名**：L1 位置分组改为前位 UTG / 中位 HJ / 后位 CO、BTN / 盲注 SB、BB，`player` / `heroPosition` / A5o 示例 / quiz 干扰项中的 MP 全改 HJ（quiz 正确项仍是 BTN，索引不变）；drill 副标题与目标统一为 UTG/HJ/CO/BTN/SB/BB；`positionQuestions.ts` 的 `SeatId` / `SEAT_LAYOUT` 与 q8 target 同步改 HJ；`shared/types/position.ts` 的 `UTG1` 注释更正为「9 人桌 UTG+1；6-max 无此座位，第二位为 HJ」。zh/en 镜像同批更新，`pnpm academy:manifest` 重生成策略课程摘要。
- **原子单元**：正文 / 选项 / 解析 / 双语 locale 同批改，`contentAlignment` 与 `contentI18n` 守卫保持绿。
- **未覆盖 / 遗留**：策略 L2–L7 牌例中的 MP 座位标签（内部牌例标签，全量替换属独立治理项）不在本批。

### 2026-11-02 理论学院 6-max 现金增补章与核心/增补进度拆分

在九级核心主线之外补齐 6-max 现金局主线，并用「核心章 / 增补章」二分把增补层与解锁、进度解耦——增补章不参与 Level 解锁与核心进度，已解锁的老用户不回锁。

- **数据模型**：`TheoryChapterSummary` 增 `supplemental?: boolean` 与 `pathTags?: TheoryPathTag[]`（six-max / cash / mtt / foundation / preflop / postflop），定义 core = !supplemental；完整章继承摘要。
- **章节组织**：7 个增补章（T1 6-max 牌桌与命名 / T3 盲注战 / T4 6-max 开池范围 / T6 单加注底池 SRP / T6 3-bet 底池 / T6 转河连续下注 / T9 现金综合收束）落在 `variants/standard/chapters/` 的独立单文件；`chapterMeta.ts` 集中维护 `SUPPLEMENTAL_CHAPTER_IDS` 与 `PATH_TAGS` 并幂等打标；`standard/index.ts` 与 `loaders.ts` 按 Level 拼接 core + 增补、`toSorted(order)` 后附实践推荐再打标，loader 新增二次 glob 合并（章节页仍只加载当前 Level 的 chunk）。
- **core/增补语义**：`theoryMeta.ts` 增 core/增补查询与计数（保留 `getTotalChapterCount` 原语义）；`isLevelUnlockedByCompleted` / `isLevelFullyCompleted` 只遍历 core；`getNextChapterSummary` 按「core→同变体下一 core、core→增补回退、增补→扁平下一章」三规则顺延；store 的 `getLevelProgress` / `getTotalProgress` 分子分母只取 core。**persist version 不变、无 migrate**：schema 未变，旧数据与回滚后残留的增补完成 id 均被 core 统计自动忽略。
- **UI**：首页主统计改 core 并新增「6-max 补强 x/y」卡（候选全部锁定则给提示而非死链），`avgScore` 与完成级数只看 core；理论阶梯的活跃 Level、分母、全完成与「下一级」判定全部 core-only，增补章渲染为带「可选」状态的 chip 并显示「6-max 补强 x/y（可选，不影响解锁）」；增补章副标题写明「6-max 现金局补强（可选，不影响解锁）」，`TheoryChapterView` 门禁逻辑不变。
- **摘要与守卫**：`pnpm theory:manifest` 的章节投影透传 `supplemental` / `pathTags`，`manifest.parity` 同步；`theoryIntegrity` 增「`chapters/` 下必须 `supplemental: true`」断言，`theoryProgress.test` 增「仅缺增补章仍解锁下一级」「增补未读仍算 Level 全完成」「下一章三规则」与 core/增补计数用例；新增 `theoryTitleKeys` 守卫（每章 zh/en 目录 key 齐备 + zh 与数据层逐字一致）。
- **i18n**：7 组 `chapterTitle` / `chapterSubtitle` 与 `theory-content` 的 `content` / `quiz` / `chapterObjectives` 双语同批落地（zh 逐字镜像数据原文、en 非空无汉字），并通过 `contentAlignment` / `contentI18n`。

### 2026-11-02 理论学院掌握度卡与学习路径

章末小测此前只有分数徽章，缺掌握度视图与按主题组织的路径。本批补两块**只展示、不门禁**的能力。

- **掌握度**：`utils/theoryMastery.ts` 以 `MASTERY_THRESHOLDS`（mastered 80 / passing 60）、`getMasteryState`、`summarizeMastery` 从既有 `quizScores` 派生已掌握 / 通过 / 待复习 / 未测四项计数与最低分章；`TheoryMasteryCard` 展示计数与「复习最弱一章」CTA（无分时改为继续学习）。
- **学习路径**：`data/theoryPaths.ts` 定义三条静态路径 `sixmax-cash-core` / `postflop-deep` / `mtt-bridge`，成员由 `pathTags` 聚合；`TheoryLearningPaths` 仅标准变体渲染，展示 x/y 进度，CTA 指向首个未完成且已解锁的成员章，下一章锁定显示锁定提示、全部完成显示已完成。
- **不门禁**：两者只读 `quizScores` / `completedChapters`，不新增解锁条件、不改变任何门禁判定（PRD §5.27.2）；`TheoryProgress` 形状不变，**persist version 不递增、不写 migrate**。
- **守卫**：`theoryMastery` 边界用例（79/80、59/60、无分、最低分同分 tie-break）、`theoryPaths` 完整性（路径 id 与成员不重复、成员都带对应 `pathTags`、标题与描述 key 双语齐备）、两个组件的 jsdom 冒烟。
- **门禁**：随 `pnpm verify` 全量执行（typecheck + lint + repo:check + agents:map:check + test），新增 i18n key 双语齐备。
