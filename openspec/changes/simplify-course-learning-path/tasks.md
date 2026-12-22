# Tasks

## 1. 单一推荐内核与先读建议

- [x] 1.1 在 `src/features/strategy-academy/utils/courseGuidance.ts` 实现确定性的 `buildCourseGuidance`：按 基础入门 → 理论到期复习 → 通用到期复习 → 阶段内理论弱概念 → 阶段内低分实战 → 当前阶段下一课 → 阶段内未读理论章 → 完成 的顺序返回同一个判别联合，并给出可选 `stageIndex` / `chapterId` / `targetId`、`reason` 与完成标准类型；没有 `current` 阶段时仍可在已解锁阶段收尾未读理论章。用 `courseGuidance.test.ts` 覆盖每类优先级的胜出、阶段无 current、done、blocked、同输入同输出，并断言弱分阈值引用 `ACADEMY_MASTERY_THRESHOLDS.passing`。验证：`pnpm test src/features/strategy-academy/utils/courseGuidance.test.ts` 与 `pnpm typecheck` 通过。
- [x] 1.2 在 `buildCourseGuidance` 的“下一门实战”分支实现先读建议：只有 `theoryReady`、规范主锚点章存在且可访问且未完成、同时 `lessonAttempts[lessonId]`、`quizScores[lessonId]`、`completedLessons` 均无该课证据时才返回“为下一课先读主章”；章已完成、课已有任何练习证据、章不可访问、关系 unavailable/empty/not-found 时直接推荐该课或保持原回退，不猜锚点。在 `courseGuidance.test.ts` 覆盖每种边界（尤其练过但章未读仍直接上课）并断言该规则不参与任何可访问性判定。验证：该测试文件通过且 `pnpm typecheck` 通过。
- [x] 1.3 让推荐理由只读同一个 `reason` 对象：到期复习携带真实 `count`，弱概念/弱实战携带触发时实际使用的 `score` 与 `threshold`，先读携带主章与目标课 id，普通下一课/章不带“薄弱”诊断；数量在非有限值时视为缺失。用 `courseGuidance.test.ts` 断言 reason 数值与输入成绩一致、无成绩时不出现薄弱依据，并在卡片测试（见 2.1）断言文案使用同一对象。验证：上述定向测试与 `pnpm typecheck` 通过。
- [x] 1.4 用 `buildCourseGuidance` 替换 `useCourseHubModel` 中的 `buildHubNextAction`，移除首页 `secondary` 计算及 `buildNextStepSecondary.ts`/其测试；删除旧的 `hubNextAction.ts`，把原优先级、可访问性、跨变体与稳定性的回归用例迁入 `courseGuidance.test.ts`。把 `src/guards/academyNextStepConsistency.guard.test.ts` 改为验证新内核不变量：推荐 route 目标可访问、先读必须是 primary 且可访问且未完成、有练习证据不得推荐同一章先读、无可用章推荐时直接上课。验证：`pnpm test src/features/strategy-academy/utils/courseGuidance.test.ts src/guards/academyNextStepConsistency.guard.test.ts src/features/strategy-academy/hooks` 与 `pnpm typecheck` 通过。

## 2. 首页单一学习任务与按需完整地图

- [x] 2.1 新建 `CourseGuidanceCard` 取代 `NextActionCard`：只渲染一个指向 `guidance.route` 的 `<Link>` 主 CTA，显示目标名、依据（按 `reason` 取 i18n 参数）和“怎样算完成这一小步”，无 `secondary`/第二学习动作；done/blocked 不渲染假 CTA。在 zh/en academy locale 增加任务卡与理由文案（插值数字与课名），更新 `NextActionCard.test.tsx` 为 `CourseGuidanceCard.test.tsx`，覆盖各类 reason、数值显示、单 CTA 数量为 1。验证：`pnpm test src/features/strategy-academy/components/hub/CourseGuidanceCard.test.tsx` 与 `pnpm typecheck` 通过。
- [x] 2.2 将 `CourseHub.tsx` 分成默认任务视图与按需完整地图：默认只渲染精简页头（阶段标题、最小进度数字、既有 `VariantToggle`）、唯一 `CourseGuidanceCard`、显眼的地图按钮和 `/academy`、`/theory` 现有地图入口，不渲染阶段双泳道卡、掌握度、覆盖率、目录或第二个学习 CTA；打开地图后渲染现有 `CourseStageCard` 全套、`CourseLocalBranchCard`、`CourseMasteryDualCard`、`CourseCoverageCard`、`CourseHubCatalog`，不在顶部重复推荐卡。更新 `CourseHub.test.tsx` 断言默认内容和地图内容互斥、变体切换仍在、推荐目标不变。验证：该测试与 `pnpm typecheck` 通过。
- [x] 2.3 为 `/lesson` 实现 `?view=map` 与 hash 恢复：`location.search` 含 `view=map` 或 hash 为 `#hub-stage-N` 时首帧即为地图（不先渲染任务卡再切换），点击地图按钮修改查询参数、提供“回到当前任务”；地图中返回后 `/lesson#hub-stage-N` 自动打开地图并滚动到对应阶段，hash/查询清空则回任务视图。更新 `CourseHub.test.tsx`（hash 初值、按钮切换、滚动调用）并保留 `hubFrom`/`resolveCourseBack` 原测试通过；验证地图进入的既有点击 state 仍为 `{courseFrom:{source:'hub',stageIndex:N}}`。验证：定向 `CourseHub.test.tsx`、`src/shared/utils/courseBack.test.ts`、`pnpm typecheck` 通过。
- [x] 2.4 补齐 `/lesson` 的未就绪与不可推荐出口：阶段为空时保留骨架与 10 秒超时态，超时后显示说明、重试与 `/academy`、`/theory` 链接；done 和 blocked 显示如实说明与完整地图入口，不渲染空任务卡、不猜下一步；理论快照未就绪时不得推荐未读理论章或把缺分当弱项。用 `CourseHub.test.tsx` 的 fake timers 覆盖超时、done、blocked 与 theoryReady=false，并确认关系资料暂不可用时仍能直接推荐可访问课程。验证：该测试文件通过。
- [x] 2.5 同步本轮首页/地图行为文档：在 `docs/TDD.md` §17 记录单一推荐顺序、先读证据规则、同一 `/lesson` 两视图与 hash 恢复、理由同源和边界退路，更新 `docs/PRD.md` 相应课程枢纽条目与复核日期；运行 `pnpm docs:check`，并对照 `src/app/routes.tsx` 确认没有新增路由或第二套主线。验证：`pnpm docs:check` 与 `pnpm typecheck` exit 0。

## 3. 学习时刻的渐进关系披露

- [x] 3.1 改造实战阅读页 `CourseConceptRail`：默认只展示一条可访问的规范主锚点「建议先读」入口与一句与当前课相关的理由，并以原生 button 提供展开全部规范锚点（复用 `TheoryBridgeCard` 的完整列表）；主章被真实理论门禁锁定时只给说明不出链接，无主关系说明资料暂不可用或尚未建立关系。更新 `CourseConceptRail.test.tsx` 覆盖默认只 1 条、展开后全部锚点/类型/来源返回、不可访问、unavailable、无关系，验证没有把关系写成门禁。验证：该测试与 `pnpm typecheck` 通过。
- [x] 3.2 让实战完成页的「查看理论推导」也按先主后全渐进：默认给主锚点回看与理由并提供展开全部锚点，检查点入口只在现有 `isCheckpointUnlocked` 为真时渲染且点击只到 `/theory/checkpoint/:levelId`；不可访问锚点不出 clickable link、无关系不展示假入口。更新 `CourseDoneView.relations.test.tsx` 断言检查点被门禁保护、无新写入（序列化进度 store 前后相等）且点击前后状态不变。验证：`pnpm test src/features/strategy-academy/components/CourseDoneView.relations.test.tsx` 与 `pnpm typecheck` 通过。
- [x] 3.3 核对理论章完成后的 `PracticeBridgeCard` 继续只读规范关系：过滤当前变体及可访问实战、无可访问项不出链接并说明真实解锁条件，文案改为建议性学习用途/可核对理由，不出现主关联等内部词。更新 `PracticeBridgeCard.variant.test.tsx` 与本轮新增文案断言，保留既有四态/不可访问测试。验证：`pnpm test src/features/theory-academy/components/PracticeBridgeCard.variant.test.tsx`、相关组件测试与 `pnpm typecheck` 通过。
- [x] 3.4 同步渐进披露文档：在 `docs/TDD.md` §17 记录实战页/完成页/理论完成页各在什么学习时刻显示主关系与全部关系、检查点门禁仍只走 `isCheckpointUnlocked`，在 `docs/PRD.md` 课程学习闭环段落更新首次先读与完成回看表述。验证：`pnpm docs:check` 通过，并用 diff 确认没有修改 `src/shared/data/courseRelations/**`、store/persist。

## 4. 建议性关系文案与可访问性

- [x] 4.1 调整学员可见的关系措辞但不重命名数据键：zh/en 的 `academy.relation.*` 与 `theory.relation.*` 中 `types.prerequisite`、`primaryBadge`、出口/入口文案改为「建议先读」「主要对应」「读完后可练」等建议性说法，去掉界面中的「主关联」「先修概念」这类易被读成门槛的标签；保留 `relation.checkpointLocked`、理论章不可访问等真实门禁的解锁说明。用 `courseRelationGraph.test.ts` 的 i18n key 测试与新增文案断言覆盖 zh/en 对称、无内部英文 key 直出、未出现「主关联/primary」。验证：该测试、i18n 守卫与 `pnpm typecheck` 通过。
- [x] 4.2 为单一任务/地图入口与展开控件补齐键盘、焦点、触摸目标与双语文案：全部交互用现有 Button/Link，展开按钮保留原生 button 与 `aria-expanded`/可读标签且触控尺寸不小于 44px，不依赖悬停；新增文案 zh/en 都有且 key 走静态可扫描的 `t('字面量')`。以组件测试断言按钮 label/aria-expanded/同屏无重复 CTA，并在收尾的移动浏览器验证测 ≥44px 与 Enter/空格可操作。验证：定向组件测试与 `pnpm test:guards` 通过。

## 5. 集成验证、文档与交付

- [x] 5.1 更新 `docs/TDD.md` §17 / `docs/PRD.md` 的相关最终描述与 `docs/CHANGELOG.md` Unreleased 本轮条目，写明不改 store/persist/解锁/认证/SRS 与课程内容，不把规划中的体检候选当作已实施。运行 `pnpm agents:map` 如有生成变化并 `git diff --check`；验证 `pnpm docs:check` 与生成物检查通过。
- [x] 5.2 执行 `pnpm verify`（包含 typecheck、lint、guards、docs、全量 test），修复回归直到 exit 0；再运行 `pnpm build`、`pnpm size:check`，确认没有新增依赖、路由或首屏异常膨胀。验证：三条命令均 exit 0，报告最终测试文件/用例数。
- [x] 5.3 真实浏览器验收 `/lesson` 默认（只有 1 主 CTA 与地图入口）→ 打开地图 → 非推荐路线进入课时并返回原 `#hub-stage-N` 自动展开定位；验证先读建议在读完/练过后消失、直接进入未读主锚点的实战课仍可完成并记录，完成后完成页主概念/全部锚点与检查点门禁符合契约。用 Playwright/Chromium 在桌面与 390px 移动视口检查无横向溢出、交互命中区 ≥44px、键盘可展开，并记录控制台/页面错误为空。验证：真实 UI 观察与断言通过。
- [x] 5.4 运行最终 OpenSpec 校验（`openspec validate simplify-course-learning-path --strict`，本仓库 CLI 可用绝对路径调用）并复核全部任务勾选后状态为 all_done；检查工作区 diff 仅包含本轮文件、预存 `.design-qa/`、`.design-qa.yaml`、`.dsh-super-code/` 未动，临时脚本/截图已清理且未自动提交。验证：校验 exit 0、status 全部 done、git 状态干净地列出预期变更。

## 6. 审查修复批次（2026-12-22）

- [x] 6.1 收敛理论章完成页桥接：`PracticeBridgeCard` 按当前变体完成集合过滤已完成实战（章 / Level 两粒度），全部已完成与原本无关联给不同说明；从章完成页进入实战带 `practiceBridgeFrom(chapterId)`，返回文案与目标精确回原理论章，非法 `returnTo` 回退主线。补组件状态测试与 `courseBack` 白名单测试。
- [x] 6.2 修正默认任务卡返回语义并补齐地图锁定：`CourseGuidanceCard` 的所有入口传 `hubFrom()` 返回任务视图，地图链路保留 `hubFrom(stageIndex)`；`StageLane` / `CourseStageCard` 对不可访问关系出口渲染非链接说明（含课时级先修），修 practice 泳道锁定文案与 i18n 回退，补 `StageLane` 测试。
- [x] 6.3 统一先读与可访问口径：`buildCourseGuidance` 弱项只取可访问、未完成、非免修目标，先读仅接受 `tier=primary` 且 `type=prerequisite` 的主锚点；`l1-basics` 改 application 主锚点并进入 `t1-combinatorics` 实践推荐，使学员先掌握规则牌型；shared 可访问性应用 `lessonPrerequisites`（`nonExemptLessonIds` / `accessibleLessonIds` 接线）；更新 `courseGuidance` / `courseRelationAccess` / `learningStages` / `hubStages` 测试。
- [x] 6.4 清理误报与死字段：无 primary 但有 items 时 `RelationBridgeDisclosure` / `CourseConceptRail` / `CourseDoneView`、地图 `StageLane` 的实践泳道关系出口与 `CourseHub` 引导卡关系提示展示全部补充关系、不显示未关联；删除 `lessonHasPrimaryAnchor` 与无引用 i18n key；重写 `academyNextStepConsistency` 守卫状态扫描，传入练习证据与可访问集合并断言先读仅 prerequisite、可访问、未完成。
- [x] 6.5 同步 design / 两份 delta spec / PRD / TDD §16–17 / CHANGELOG / 根 AGENTS 契约表；运行 `pnpm exec openspec validate simplify-course-learning-path --strict`、关系审计（error=0）、`pnpm verify` 与浏览器 / 发布门禁，确认无回归后勾选本批。

## Workflow follow-up

- 用户验收后执行 `/openspec-archive-change`，由归档流程同步 delta specs 到主规范并提交 Git。
- 本变更不实施任何课程正文、题库或规范关系数据改动；体检候选另立变更。
