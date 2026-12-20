# Tasks

> 实施前先读 [design.md](./design.md) 与三份 specs。每完成一项勾选对应复选框并留存验证输出。任务只动课程区规划涉及的范围，不触碰预存未跟踪的 `.design-qa/` 与 `design.qa.yaml`。

## 1. 关系模型与只读图（先立事实源）

- [x] 1.1 新建 `src/shared/types/courseRelation.ts`：定义 `CourseRelationType`、`CourseRelationTier`、`CourseRelation`（`variant` / `chapterId` / `lessonId` / `type` / `secondaryTypes?` / `tier` / `rationaleKey` / `source`）及 `LessonRelationView` / `ChapterRelationView`；验证：`pnpm typecheck` 通过，`grep` 确认无 `any`。
- [x] 1.2 新建 `src/shared/data/courseRelations/<variant>.ts` 三份显式变体数据（可再按层级分片以守 400 行）与 `index.ts` 读取入口：`getCourseRelationReader(variant)` 只返回该变体，缺失/空表不 fallback；验证：单元测试覆盖三变体互不串数据、空表返回 unavailable。
- [x] 1.3 新建 `src/shared/utils/courseRelationGraph.ts`：`getLessonRelations`、`getChapterRelations`、`selectPrimaryAnchor`、`hasPrimaryAnchor`、`isCourseRelationCovered` 与四态 `RelationRead`（`ok` / `empty` / `unavailable` / `not-found`）；重复 `(chapterId,lessonId)` 取表序首条并暴露诊断数据；验证：单测覆盖主锚点排最前、补充保序、未关联返回 `empty`、未知 id 返回 `not-found`、重复路径确定性。
- [x] 1.4 为 graph 写 `courseRelationGraph.test.ts`：同时验证双向读取同一 relation、`secondaryTypes` 不含 primary 类型、变体隔离、`unavailable` 文案键存在；验证：`pnpm test src/shared/utils/courseRelationGraph.test.ts` 通过，并断言扫描的测试样例数 > 0。

## 2. 既有映射迁移为关系表（内容事实须负责人确认）

- [x] 2.1 写一次性迁移脚本（`scripts/migrate-course-relations.mjs`，运行后保留只读复核说明；通过现有 Vite SSR 加载旧映射，不复制 TS 解析）：读三变体 `chapterPracticeMap` 与 `lessonMeta.theoryAnchors`，按并集生成候选关系表草案，`source` 标 `both` / `chapter-map` / `lesson-meta`；验证：对三变体输出的候选条数 = 两边并集去重数，脚本不写课程正文。
- [x] 2.2 逐变体人工复核主锚点（每门核心课至多 1 条 `tier: 'primary'`）、主关系类型（`prerequisite` / `application` / `extension`，冲突按表序唯一化）、`secondaryTypes` 与面向学员的 `rationaleKey` 后落最终数据；验证：`hasPrimaryAnchor` 无“应为未关联却静默空”的条目；对照清单由负责人确认签字记录在 `optimization-candidates.md`。
- [x] 2.3 在 `shared/utils/courseRelationLegacy.test.ts` 保留回归锁：对三变体每门课，关系表 `getLessonRelations(...).items` 的 `chapterId` 集合 ⊇ 既有 `getLessonMeta(lessonId).theoryAnchors`；每章 `getChapterRelations` 覆盖既有 `chapterPracticeMap` 边；并断言三变体关系条数下限 > 0 与总条数 > 0 防空跑；验证：`pnpm test src/shared/utils/courseRelationLegacy.test.ts` 通过。
- [x] 2.4 为每条 relation 的 `rationaleKey`、关系类型文案在 `src/i18n/locales/{zh,en}/academy.json` 与 `theory.json` 补 zh/en 文案（不新增 namespace，不修改 `content:fingerprint` 台账）；验证：`pnpm test src/guards/staticKeyGuard.test.ts`（与实际文件名一致）通过，并有测试枚举全部关系 `rationaleKey` 在 zh 与 en 都存在。
- [x] 2.5 验证阶段理论章集合未变：以现有 `buildLearningStages` 生成三变体 `theoryChapterIds` golden 常量写入新测试并断言逐变体、逐 stage 相等（不得改用新关系表算阶段集合），并确认 `academyNextStepConsistency.guard.test.ts` 原有断言仍通过；验证：`pnpm test src/guards/academyNextStepConsistency.guard.test.ts` 与新增测试通过。

## 3. 可访问性单源（两院共用）

- [x] 3.1 读 `strategy-academy/store.ts` 的 `isLevelUnlocked` 现行判定，把判定逻辑抽为 `src/shared/utils/courseRelationAccess.ts` 的参数化纯函数，原 store 调用同一函数（仅改该判定实现，不改 state/persist 形状）；验证：现有 store 测试全绿，并新增「免修 / 基础入门未完成 / 前置 stage 未解锁」等价性用例。
- [x] 3.2 实现 `getAccessibleLessonIds(stages, progress, variant): ReadonlySet<string>` 与 `isLessonAccessibleInStageSnapshot` helper，供两院用 `getLearningStagesSnapshot` + `getAcademyProgressSnapshot` 快照推可访问；不得新增 store/registry；验证：单测覆盖已解锁阶段、锁定阶段、已完成课仍可访问、跨变体 lesson 不在集合。
- [x] 3.3 理论侧的适配 hook（`theory-academy/hooks/`）用 `useSyncExternalStore` + `academyDataSource.subscribe` 取快照（缺数据源时降级全不可访问? 以现有 hook 约定做）；验证：`pnpm test --project component` 下该 hook 的钩子测试通过，并 mock 锁定阶段断言返回不含该课。

## 4. 课程枢纽：阶段卡与概念泳道的关系展示

- [x] 4.1 `CourseStageCard.tsx` 的实战 chip 从 `theoryAnchors[0]` 改为从 `getLessonRelations` 渲染全部锚点：主锚点带主标识排最前，补充锚点可点，每条带关系类型与「为什么」；移动端可点击展开（非 hover only）；验证：`CourseStageCard` 组件测试新增「多锚点全展示 + 顺序 + 类型文案 + 键盘展开」用例。
- [x] 4.2 概念 chip 显示该章的实践出口（课名 + 关系类型 + 可点击 `/lesson/:id`）；没有出口不造假链接（无实践出口保持普通章链接）；关系资料空时显示统一「关系资料暂不可用」降级；验证：组件测试覆盖三种状态与 `hubFrom` 携带来源 state。
- [x] 4.3 在 `academy.json` 补阶段卡关系 UI 的 zh/en key，并运行 `pnpm test src/i18n/zhEnSymmetry.test.ts`（或现有双语守卫）；验证：zh/en key 成对、guard 报错列表为空。
- [x] 4.4 同步更新 `docs/TDD.md` §17 课程区信息架构中「阶段卡 / 概念泳道 / 关系事实」的段落，并跑 `pnpm docs:check`；验证：docs:check exit 0。

## 5. 实战课程页与完成页的概念回链

- [x] 5.1 `CourseConceptRail.tsx` 改用 `getLessonRelations` 展示本课全部概念（主锚点在前 + 类型 + 一句理由），点击理论章带上现有来源 state（不新建返回推断）；验证：组件测试覆盖两条以上锚点、未关联状态（`academy.relation.unlinked`）、`unavailable` 降级。
- [x] 5.2 完成页「查看理论推导」区使用同一关系数据并补「回看概念 / 检查点自测」入口：目标章可访问才可点；仅当 `isCheckpointUnlocked(levelId, completedChapters)` 为真（本级核心章全部完成）时给出 `/theory/checkpoint/:levelId` 链接，未解锁时只显示「回看概念」章链接与说明（不得绕过既有检查点门禁）；不写任何完成/SRS/认证记录；验证：完成页组件测试断言点击前后 progress store 快照不变、不可访问章不渲染 `<Link>`、检查点未解锁时不渲染检查点链接、解锁后渲染。
- [x] 5.3 更新 `academy.json` 中课程页/完成页关系条目文案（zh/en），并同步 `docs/TDD.md` §17 对应小段；验证：双语守卫 + `pnpm test` 对应组件测试通过。

## 6. 下一步卡的成对步骤

- [x] 6.1 在 `strategy-academy/utils/` 新纯函数 `buildNextStepSecondary({ action, ...accessible sets, completedLessonIds })`：概念后只取该章主关系实战（可访问且未完成才显示，否则 null）；实战后取主锚点章（可访问才显示），带类型 key；主判定不变；验证：单测覆盖「未解锁不显示」「已完成不重复」「有可访问主锚点→回看」「无主锚点→null」。
- [x] 6.2 `useCourseHubModel.ts` 删掉 `practiceLessonIds[0]` 的无条件 `secondaryRoute`，接 6.1；`NextActionCard.tsx` 扩 `secondary?: { to; labelKey; typeKey? }` 渲染，无 secondary 时只渲染主按钮；验证：`useCourseHubModel` 与 `NextActionCard` 既有测试更新通过，新增无次要动作时不显示次级 CTA 的断言。
- [x] 6.3 补下一步卡相关 zh/en i18n（含「回看概念」带类型），同步 `docs/TDD.md` §17「下一步」段；验证：双语守卫通过、`pnpm test` 对应测试全绿。
- [x] 6.4 更新受影响的 `academyNextStepConsistency.guard.test.ts` 等守卫中对旧 `practiceLessonIds[0]` 行为的断言（只改表达新语义，禁止放宽扫描面），并全跑 `pnpm test:guards`；验证：exit 0。

## 7. 理论阅读页实践推荐与不可访问降级

- [x] 7.1 `PracticeBridgeCard.tsx`（及章末推荐入口）改为消费 `getChapterRelations`：每门配套实战显示课名链接 + 关系类型 + 一句「为什么」；不显示其他变体课；验证：`PracticeBridgeCard.variant.test.tsx` 与新增断言通过。
- [x] 7.2 推荐项逐条用第 3 组可访问性 helper 判定：不可访问时不渲染可点击链接、显示说明（用该章现有 `unlockRequirement` 或固定降级文案，避免误拼条件），并标明解锁条件；验证：组件测试 mock 锁定阶段断言无 `<a>`/无 `Link`、可见说明；可访问路径仍有链接。
- [x] 7.3 理论页 zh/en i18n 补齐（关系类型、理由、不可访问说明、资料不足）；必要处同步 `docs/TDD.md` §17 理论章推荐段落；验证：双语守卫 + 组件测试通过。

## 8. 概念命名空间对应标注

- [x] 8.1 新增 `strategy-academy/data/conceptChapterLinks.ts`：`ConceptNode.id → chapterId` 的显式只读标注（只登记同主题且 `relatedLessons` 与理论锚点有交的明确对应）；不改 `conceptNodes.ts` / `ConceptGraph`；验证：单测断言每个 chapterId 在当前理论目录存在、每个 conceptId 在 `CONCEPT_NODES` 存在。
- [x] 8.2 概念图指向理论章的入口（若存在）改走该标注；无标注的 concept 显示「未覆盖」提示而不是链到不相关章；验证：组件/纯函数测试覆盖有标注跳转与无标注不链接。
- [x] 8.3 同步 `docs/TDD.md` §17 中概念图谱与理论章节命名说明；验证：`pnpm docs:check` exit 0。

## 9. 只读关系体检与教育优化候选

- [x] 9.1 新增 `strategy-academy/utils/courseRelationAudit.ts` 纯函数 `buildCourseRelationAudit({ relations, chapters, lessons, stageTheoryChapterIds, conceptLinks, rationaleKeys })`：返回 `{ variant, summary, diagnostics }`，稳定按 `code, variant, chapterId, lessonId` 排序；诊断码覆盖 design D8 列出的 12 类；扫描计数入 summary；验证：单测覆盖干净样例、缺口样例、无资料变体样例，断言分类、定位字段、结果随输入变化、计数 > 0。
- [x] 9.2 新增 `scripts/audit-course-relations.mjs`（`pnpm relation:audit`）以 Vite SSR 读真实数据并输出人类可读分组清单 + `--json` 稳定输出；退出码 `0`=无诊断、`1`=有诊断、`2`=执行失败；不写任何文件、不接入 `pnpm verify`；验证：本地跑一次，人工检查分组字段含 variant/chapterId/lessonId/source，重复跑两次输出逐字节一致；伪造空输入时测试报错（下限）。
- [x] 9.3 运行体检并把真实输出整理为 `openspec/changes/link-theory-practice-learning/optimization-candidates.md`：每条候选含证据（诊断码 + source 文件/条目）、涉及条目、建议类型（补关系/改练习顺序/补解释/建议新内容）、预期教育收益；涉及新增内容事实的候选显式标注「待课程负责人确认 + 来源审校步骤」；验证：文档中每个数字与诊断码能回指 `relation:audit` 当次真实输出，不捏造数据。
- [x] 9.4 为体检入口写集成型单测或脚本测试，断言 `relation:audit` 在真实仓库数据下扫描计数 > 0（防路径失效空跑），并覆盖 `--json` 排序稳定；验证：`pnpm test` 对应测试通过。

## 10. 集成验证与文档收尾

- [x] 10.1 全量跑 `pnpm verify`（含 `arch:check` / `content:check` / `content:fingerprint:check` / `typecheck` / `lint` / `repo:check` / `docs:check` / `agents:map:check` / `test`）并记录退出码；若改动 `docs/agents/MODULE_MAP.md` 相关导入边须跑 `pnpm agents:map` 并一并复查；验证：exit 0。
- [x] 10.2 跑 `pnpm build` 与 `pnpm size:check`，确认新增 shared 数据分包后无体积超限；验证：两条命令 exit 0，记录相对基线的体积增量。
- [x] 10.3 浏览器/移动视口验证：`/lesson` 阶段卡关系入口可展开点开并返回原阶段（来源 state 保持）、概念后无次要动作/有次要动作两种情况正常、理论阅读页推荐与不可访问态正常、键盘焦点与触摸目标 ≥44px；验证：手动检查清单 + 截图记录（不入库）、或对应 Playwright 用例通过。
- [x] 10.4 同步 `docs/PRD.md` 课程区相关条目与 `docs/CHANGELOG.md`（按项目登记规则），跑 `pnpm docs:check`；验证：exit 0 且文档头「最后复核」日期不早于文件最后提交。
- [x] 10.5 复核最终 diff 仅包含本 change 范围，确认 `.design-qa/` 与 `design.qa.yaml` 未被修改；验证：`git status --short` 无意外改动，记录最终变更文件清单。

## Workflow follow-up

- 实施完毕并由评审确认后，按 OpenSpec 归档流程归档本 change（归档前先跑 openspec validate）。
- 关系表稳定后，如需处理旧 `chapterPracticeMap` / `theoryAnchors` 的重复事实源，另开独立 change 处理；本 change 不删旧映射。
