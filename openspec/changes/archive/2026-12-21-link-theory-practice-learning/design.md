# Design

## Context

动机与范围见 [proposal.md](./proposal.md)，行为要求见三份 specs。本设计只记录实现所依据的现状与硬约束。

**责任边界（当前）**

- 理论 → 实战：`src/features/theory-academy/data/levels/variants/<variant>/chapterPracticeMap.ts` 的 `CHAPTER_PRACTICE_MAP`，经 `theory-academy/utils/chapterCatalog.ts` 投影为 `TheoryChapterIndexEntry.practiceLessonIds`；`src/features/theory-academy/components/PracticeBridgeCard.tsx` 与章末推荐只消费这一条链，展示无关系类型、无「为什么」。
- 实战 → 理论：`src/features/strategy-academy/data/lessonMeta/{standard,shortDeck,headsUp}.ts` 的 `theoryAnchors`，经 `lessonMeta/index.ts` 的 `getLessonMeta(lessonId).theoryAnchors` 投影。`CourseStageCard.tsx:170-313` 取 `theoryAnchors[0]` 作为 chip subtitle；`CourseConceptRail.tsx`、`CourseDoneView` 也只取第一条。`useCourseHubModel.ts:237-242` 用 `practiceLessonIds[0]` 作 NextActionCard 的 `secondaryRoute`，无条件可点。
- 单向：标准变体 `chapterPracticeMap` 74 对、`theoryAnchors` 182 对，交集仅 37 对；short-deck 40/…、heads-up 41/…。两方向互相不知道对方声明，也无「主锚点」概念。`learningStages.test.ts:73-83`、`academyNextStepConsistency.guard.test.ts:123-127` 断言阶段 `theoryChapterIds` 必须等于其 `lessonIds` 的 `theoryAnchors` 去重并集 — 因此阶段理论章集合 MUST 继续只由 `theoryAnchors` 派生；`chapterPracticeMap` 独有的边只作「理论页推荐补充边」，不进入阶段理论章集合，并在体检中列为待复核的 legacy 单向边。
- 变体隔离：`PokerVariant = 'standard' | 'short-deck' | 'heads-up'`（`shared/types/elo.ts:65`）；三变体 lesson id 无交集，但关系表仍必须显式带 variant，读取入口必须传变体，禁止隐式默认 standard。
- 可访问性没有 lesson 级公开 API：`AcademyDataSource` 只有 `getLearningStagesSnapshot()`（stage 含 `level` / `prerequisiteStageIds` / `lessonIds` / `theoryChapterIds`）、`getAcademyProgressSnapshot()`（`completedLessons` / `creditLevels` / `basicsCompleted`）、`getActiveVariant?()`；`isLevelUnlocked(level)` 仅 strategy-academy store 内部有。理论页已可 import `@/features/progress/api` 与 `@/shared/stores/academyDataSourceRegistry`，故可由共享纯函数从上述快照推「可访问」。
- 下一步唯一算法：`strategy-academy/utils/hubNextAction.ts`（由 `useCourseHubModel` 调），`NextActionCard.tsx` 仅接 `action, secondaryRoute`。保留优先级与唯一入口，只替换次要动作的来源与显示条件。
- 命名：个性化概念节点 `strategy-academy/data/conceptNodes.ts` 使用 `concept-*` id，与理论 `t1-…` chapterId 是两套命名空间，`ConceptNode.relatedLessons` 只有 lesson id。无现成 concept→chapter 映射。
- 约束：不新增 store/registry/persist 字段；`shared/**` 只允许被 theory-academy 与 strategy-academy **两个生产 feature** 导入（`src/shared/admission-guard.test.ts` 按 prodConsumers ≥2；测试/脚本/工具不计）；`shared/components/**` 行数豁免，`shared/data|utils|types|stores` 单文件 >400 行失败（`src/guards/line-count-guard.test.ts`）；i18n 顶层 31 个 namespace 固定（`moduleRegistry.ts`），新增 key 进 `academy.json` / `theory.json`，静态 `t('…')` key 必须 zh/en 成对（`staticKeyGuard.test.ts`）；`content:fingerprint` 只扫 `academy-course` / `theory-content`，普通 academy/theory.json 不受影响；`pnpm content:check` 跑 `generate-academy-manifest --check` 与 `generate-theory-manifest --check`。

## Goals / Non-Goals

**Goals:**

- 一份按变体隔离的静态关系表（`CourseRelation`）成为课程区两个方向唯一的关系事实；既有 `chapterPracticeMap` / `theoryAnchors` 仍保留（作为迁移来源与兼容字段），但学员可见的关系类型、主/补充、解释、下一步次要动作与推荐理由一律从新表派生。
- 关系表与原映射可逐条追溯（来源标注），可在不改写原数据的前提下验证「既有锚点集合不变」。
- 可视化闭环（枢纽阶段卡、课程页、完成页、下一步卡、理论阅读页实践推荐）与只读体检共用同一个派生纯函数与同一批 id。
- 补一份可提交评审的教育优化候选清单（文档），不批量改课程正文。

**Non-Goals:**

- 不重写概念图谱，不改 `ConceptNode` 数据；只新增显式 concept→chapter 对应标注与「未覆盖」诊断。
- 不把 `chapterPracticeMap` 独有的边并入 `LearningStage.theoryChapterIds`（会改变阶段理论章统计与守卫断言）；不删原映射、不改课程正文/题库/解锁/认证/SRS/persist。
- 不新增 UI「关系管理后台」、不做条件自动出题、不新建 store/registry、不新增依赖。
- 不把体检退出码接入 `pnpm verify`（spec 明确不阻塞门禁）；可作为 `pnpm relation:audit` 独立脚本存在。

## Decisions

### D1. 规范关系表：静态数据 + 关系记录（新 shared 模块，两院各一个消费者）

新增 `src/shared/types/courseRelation.ts`（类型）、`src/shared/data/courseRelations/{standard,short-deck,heads-up}.ts` + `index.ts`（数据与读者）、`src/shared/utils/courseRelationGraph.ts`（纯派生）、`src/shared/utils/courseRelationI18n.ts`（key 常量/翻译表 helper）。

```ts
export type CourseRelationType = 'prerequisite' | 'application' | 'extension';
export type CourseRelationTier = 'primary' | 'supplementary';
export interface CourseRelation {
  chapterId: string;
  lessonId: string;
  /** 主关系类型（唯一）；补充关系放 secondaryTypes，不含 primary */
  type: CourseRelationType;
  secondaryTypes?: readonly CourseRelationType[];
  /** 若为 primary：该课的主锚点；每课至多一条 primary */
  tier: CourseRelationTier;
  /** 学员可读的「为什么」；key 在 academy.relation.* / theory.relation.*，正文进 i18n */
  rationaleKey: string;
  /** 迁移追溯：来源之一或两者；审计据此判 legacy 单向 */
  source: 'both' | 'chapter-map' | 'lesson-meta';
}
```

- **为什么静态、按变体拆文件**：行数守卫要求数据文件每份 <400 行；三份变体文件各约 ≤100 条，可拆 `standard/{levels1to4,levels5to8}.ts`（任务里可按实际行数决定）；type 与 reader 必须被两院同时导入（见 D7）。**替代方案**：运行时合并两个旧映射生成关系（被否：无「关系类型/主锚点/理由」事实，会继续算不出主锚点；每次渲染做并集也会让界面随映射顺序漂移）。
- 关系表是显式数据，**不采用**在每个旧的 `chapterPracticeMap` 条目上直接加字段：该文件被 manifest 生成、内容指纹与多条守卫扫描，改其形状风险大且无法表达「仅 lesson-meta 有」的边。
- **主关系类型冲突的确定性规则（spec Scenario）**：若迁移时同一对 `(chapterId, lessonId)` 在两份旧映射都出现但意图不同，规范表只允许一条记录；`normalizeRelation` 以「`type` 优先级：`prerequisite` > `application` > `extension` 中表内声明**已确认**的那一个为准」并不自动推断——迁移任务里**人工逐对判定写入唯一 type**，其余冲突只出现在 **临时核对脚本输出**（`source: 'both'` 但类型矛盾在数据里无法存在，因为一条记录只有一个 type）。体检的「主类型冲突」定义为**数据中出现重复 `(chapterId, lessonId)` 记录且 type 不同**（由 `validateCourseRelations` 读取全表数组可直接发现），报告两条出处并要求删到一条；读取器对重复记录取**数组中第一条**并按 `chapterId+lessonId` 去重，保证 UI 不随机。
- **主锚点规则**：`tier === 'primary'` 且同课唯一；`selectPrimaryAnchor` 取 `primary`，若多条目（非法数据）则按表数组顺序首条并出诊断。`hasPrimaryAnchor(lessonId)` 为 false 时读侧返回 `status: 'unlinked'`（不是空列表）。
- **主类型与 tier 独立**：`type` 表学习含义（先修/应用/延伸），`tier` 表推荐主次。primary 可配任意 type（多数是 prerequisite/application）。每课至多 1 个 primary，其他全 supplementary。
- **稳定排序**：`getRelationsForLesson(variant, lessonId)` 先 primary 后 supplementary，各自按 **表文件声明顺序（显式人工排序）**，不按 id 字典序（课程顺序有意义）。同样 `getRelationsForChapter` 按表顺序。禁止运行时 sort 会打乱人工编排的词法序。

### D2. 变体隔离与缺失态：由「变体是否有表数据」决定，禁止硬编码 short-deck

`getCourseRelationReader(variant)` 对三变体都返回 reader；`isCourseRelationCovered(variant) = raw.length > 0`。三份数据都由内容任务按现有映射导出一版**初始关系表**（标准变体为主，短牌/单挑也先按并集迁移，是否确无资料由体检报告说话），但读侧协议对空表返回 `status: 'unavailable'` + `reason: 'no-relation-data'`。UI 文案 `academy.courseHub.relationUnavailable` / `theory.practiceBridge.relationUnavailable` 使用同一句「关系资料暂不可用」，只有 `covered === false` 才显示，不能假设 short-deck 恒无资料。`getRelationsForLesson` 永远只查当前 variant 的表，跨变体 id 直接 `status: 'not-found'`，不 fallback 到 standard。

### D3. 读取返回形状（`courseRelationGraph.ts`，纯函数、无 store 读、输入可测）

```ts
type RelationRead<T> =
  | { status: 'ok'; variant: PokerVariant; items: readonly T[]; primaryId?: string }
  | { status: 'empty'; variant: PokerVariant; items: readonly [] }     // 表有数据但该课/章无任何关系 → UI 显示「未关联」(课) / 无实践出口(章)
  | { status: 'unavailable'; variant: PokerVariant; items: readonly [] } // 表不存在/空 → 「关系资料暂不可用」
  | { status: 'not-found'; variant: PokerVariant; items: readonly [] };   // 该 id 不属于此 variant 目录
```

- `getLessonRelations(variant, lessonId, catalog?) → RelationRead<LessonRelationView>`；`LessonRelationView = CourseRelation & { isPrimary: boolean; typeKey: string }`（`typeKey` 为 i18n key，不用中文）。
- `getChapterRelations(variant, chapterId, catalog?) → RelationRead<ChapterRelationView>` 同理；`getChapterRelationView` 对每个 lesson 附加 `hasPrimaryAnchor` 不改变边。
- **与既有锚点集合一致**：`getLessonTheoryAnchors(variant, lessonId) = getLessonMeta(lessonId).theoryAnchors`（未改），阶段 `theoryChapterIds` 继续由它生成。理论页推荐 = `getChapterRelations`（并集）；要保证「既有理论锚点集合不丢」，迁移数据必须**包含两份旧映射的所有边**（并集），故关系表的理论 → 实战方向是旧映射的并集超集。**补充边**（`source: 'chapter-map'` 且不在 `theoryAnchors`）在理论页可推荐（是实践出口），但不计入阶段 `theoryChapterIds`；体检把这些边列 `legacy-one-way` 供复核。禁止把 `getChapterRelations` 用作阶段 chapter 集合来源。
- **不修改** `getLessonMeta` 返回形状（大量测试与守卫依赖）。给 UI 推导的「全部锚点」改走 `getLessonRelations(...).items.map(x=>x.chapterId)`；「所有锚点」包含 legacy lesson-meta 边。**实现落点**：课程页 `CourseConceptRail`、`CourseDoneView`、阶段卡 chip subtitle 的列表来源都切换到关系表；`getLessonMeta(lessonId).theoryAnchors[0]` 的旧用法删除（阶段章的 map 来源除外）。
- **既有锚点不变测试**（新增）：对三变体全部 lessonId 断言 `relation lesson items 的 chapterId 集合 ⊇ theoryAnchors 集合`；对 `buildLearningStages` 快照断言 `theoryChapterIds` 与改动前快照相等（golden 内联常量由当前代码生成，写在测试里不写快照文件）。
- `resolveNextLink` / `getChapterAccessible` 等放同一 graph 模块或两个 academy 的 `utils/`（见 D5）。

### D4. 可访问性投影（共享纯函数，不让理论 import strategy）

```ts
// shared/utils/courseRelationAccess.ts（两院都 import）
getAccessibleLessonIds(stages, progress, activeVariant, variant): ReadonlySet<string>
```

- 输入是 `AcademyDataSource.getLearningStagesSnapshot().stages` + `getAcademyProgressSnapshot()`（`completedLessons` / `creditLevels` / `basicsCompleted`）。算法：顺序遍历 stages，`level <= 1` 或免修（`creditLevels` 含该 stage level）或前提 stage 满足可解锁条件 → stage 可访问；模型照 `strategy-academy/store` 现 `isLevelUnlocked` 规则的**同一公式搬到纯函数**（进入实现时以 store 读到的公式为准并在两处保持单源：store 改为调用此函数则它不能 import feature → 公式必须留在 shared，store 可 import shared 公式）。**重要**：若 `isLevelUnlocked` 规则含 store 私有状态（如 `creditLevels` 语义/评估免修），实现时读 store 后把判断函数抽成纯函数参数化，store 调用它、理论使用快照同样调用；不得另写第二套近似规则导致「可访问」不一致。
- `stageAccessible` 与 `lesson` 的 `access`：`getAccessibleLessonIds` 只返回属于可访问 stage 的 `lessonIds`。已完成仍可访问（回看）。**没有** lesson 级细粒度禁用；实现若发现 store 有 level 内的额外门禁，必须在任务中以 `isLevelUnlocked` 为唯一事实源扩展 helper，否则不显示链接。
- 理论侧拿不到 strategy store，用 `getAcademyDataSource()?.getLearningStagesSnapshot()` + `getAcademyProgressSnapshot()`（通过 `useSyncExternalStore` + `subscribe` 适配现有 hook 模式，`useAcademyLessonAccess(variant)` 放在 `theory-academy/hooks/`，不新建注册表）。理论页对推荐链接逐条 `accessibleLessonIds.has(lessonId)`；否则不渲染 `Link`，渲染带 `aria-disabled` 说明（文案用 `unlockRequirement` 的 stage 文案? 现有 `stage.unlockRequirement` 为中文描述文本，可显示 `theory.practiceBridge.lockedHint`）。**测试可用 mock 数据源**。
- `theory.isChapterAccessible` 已用于枢纽概念 chip；实战→理论回看链接同理：目标 chapter 必须 `isChapterAccessible === true`（缺省视为 true，与现枢纽 fallback 一致）才可点。理论检查点入口 MUST 沿用现行门禁：`theory-academy/utils/checkpoint.ts:49` 的 `isCheckpointUnlocked(levelId, completedChapters)` 只在「本级核心章全部完成」后为真，且 `TheoryChapterView.tsx:243-251` / `TheoryChapterDone.tsx:105-115` 只在 `levelCompleted` 时渲染 `/theory/checkpoint/:levelId` 链接。因此完成页「检查点自测」入口 MUST 仅在 `isCheckpointUnlocked(levelId, completedChapters)` 为真时显示可点击链接；未解锁时只显示「回看概念」章链接与非链接说明，不得新增绕过既有检查点门禁的链接，也不得改门禁条件。理论章 `levelId` 来自 `TheoryChapterIndexEntry.levelId` → 路由 `/theory/checkpoint/:levelId`（不是 `/theory/checkpoint/:level`）。`/academy/checkpoint/:level` 是另一路由，勿混。

### D5. 下一步卡次要动作（纯函数从关系表选，保持唯一入口）

- `hubNextAction.ts` 的判定不变（唯一「下一步」）。`useCourseHubModel.ts` 在已有 `action` 外计算 `secondary` 的新结构 `{ to: string, labelKey, relationTypeKey? }`，**删掉** `secondaryRoute = practiceLessonIds[0]` 的无条件逻辑。
- 新纯函数（shared/utils/courseRelationGraph.ts 或 academy 私有，若 only one consumer 放 strategy utils）：`buildNextStepSecondary({ action, variant, completedLessonIds, accessibleLessonIds, accessibleChapterIds })`：
  - 若 action 指向理论章（concept）：取该章的 `getChapterRelations` 中 **tier=primary** 的 lesson（按表序第一条），若 `accessibleLessonIds.has` 且 `!completedLessonIds.includes` → 返回「练这一课」+ 关系类型；否则若不存在 → null（**不**退化为其他 lesson，避免绕开主关系）；若已完成 → 或提供「回看/重练」链接? spec: 「不重复显示已完成的实战，改为不显示该次要动作或明确呈现回看入口」→ 设计选**不显示**（等价于已会，保持简单）。
  - 若 action 指向实战课：取该课 `getLessonRelations` 的 primary 锚点（若未关联取第一条有 `isPrimary`? 没有则 null），若 `accessibleChapterIds` 含该 chapterId → 「回看概念」+ 类型；否则 null。已完成/未完成无关。
  - `secondaryRoute` 的 NextActionCard 渲染只接受上述返回的 to；无 secondary 时只渲染主按钮。`relationTypeKey` 标签追加进副 CTA 文案（i18n `academy.courseHub.next.reviewConceptWithType` etc.）。
- **为什么不直接给 action 对象加字段传遍组件**：NextActionCard 的 `secondaryRoute` 是单一字符串，其他调用（若有）也需保持形状；扩展为 `secondary?: { to; labelKey; typeKey? }` 即可，只有一个调用方（`useCourseHubModel`）改。
- `useCourseHubModel` 为得到 accessibleLessonIds，调用 D4 的 helper 与已有 `useAcademyStore` 的 `getState/isLevelUnlocked`（strategy 内直接可调）—— 实现时注意 helper 与 store 的单一公式，测试覆盖「下一概念→实战未解锁 → 无 secondary」。

### D6. UI 落点与文案（不新增 namespace）

| 位置 | 变化 | 文件（预估） |
|---|---|---|
| 阶段卡实战 chip | 显示主锚点 + 补充锚点数/列表、主关系标识、类型文字；移动端点击/展开（不是 hover） | `strategy-academy/components/hub/CourseStageCard.tsx` 及新增小面版组件 |
| 阶段卡概念 chip | 显示配套实战名 + 关系类型/可点入口；无出口不造假 | 同上或 `CourseConceptRail` |
| 实战课程页「本课概念」 | 全部锚点 + 类型 + 解释；`CourseConceptRail.tsx` | 该文件 |
| 完成页「查看理论推导」 | 全部锚点 + 类型 + 回看/检查点入口（只导航） | `CourseDoneView.tsx`（实际文件名以 glob 为准） |
| 下一步卡 | secondary 来自关系；带类型 | `components/hub/NextActionCard.tsx` + `hooks/useCourseHubModel.ts` |
| 理论章实践推荐 | 类型 + 理由；不可访问 → 非链接说明；`PracticeBridgeCard.tsx` / 章末推荐 | 该文件 |
| 关系不可用 | 统一降级文案 | 上述组件 |

- 关键 i18n key（在 `academy.json` / `theory.json` 各补 zh+en）：`academy.relation.types.prerequisite|application|extension`，`academy.relation.primaryBadge`，`academy.relation.unlinked`，`academy.relation.unavailable`，`academy.relation.rationale.<relationId>`（或每条关系的 rationaleKey 直接指向 `academy.relation.rationale.*`；**主数据 key 用 `academy.relation.rationale.<variant>.<chapter>.<lesson>`?** 见下），`academy.courseHub.next.reviewConceptWithType`，`theory.practiceBridge.relationTypeLabel`，`theory.practiceBridge.rationaleDefault` 等；实际 key 列表在实现任务中由新增 key 清单固定。
- **解释文案的存放**：每条关系的 `rationaleKey` 指向 `academy.relation.rationale.<slug>` 静态字面量 key。`staticKeyGuard` 需 zh/en 均存在 → 关系表新增/改动必须同时改两个 locale。为减少 key 字面量数量，允许按「关系类型 + 主题」有限文案复用（如 3 类通用说明 + 少量专属），但 spec「每条关系 MUST 有面向学员解释」→ 每条必须有非空 rationaleKey 且指向存在的 key。**体检`missing-rationale`** 检查 `!rationaleKey` 或 key 不在 locale（脚本可读 zh JSON）。英文 rationale 为中文人工对应，不要求机器翻译。
- 关系类型文案可被 `t(typeKey, {defaultValue})` 静态取用；新增 key 要跑 `pnpm test src/guards/staticKeyGuard.test.ts`（或实际名）与 `zh/en` 对称守卫。
- 理论检查点可用性：`practiceBridgeCard` 与完成页只对可访问章、且 `isCheckpointUnlocked(levelId, completedChapters)` 为真（本级核心章已全部完成）时显示「检查点自测」链接；否则只显示「回看理论章」链接，不改动既有检查点门禁。

### D7. shared 准入与文件布局

被 theory-academy 与 strategy-academy 都生产 import 的：

- `shared/types/courseRelation.ts`（两院 view 类型都用）。
- `shared/data/courseRelations/**`：通过 `courseRelationGraph.ts` 的统一 reader 给两院；理论院的 `PracticeBridgeCard` 与策略院 `CourseStageCard/CourseConceptRail` import 同一个 `@/shared/utils/courseRelationGraph`（其中 import 数据）→ 数据文件经传递闭包获得 ≥2 consumers（admission 用传递闭包）。
- `shared/utils/courseRelationGraph.ts`（查询/去重/排序）；`shared/utils/courseRelationAccess.ts`（可访问性，若不合规可放 strategy 院并由理论调用? 理论不能 import strategy → 必须 shared，两院 import）。`shared/utils/courseRelationTypes.ts` 可合并到 graph。
- `strategy-academy/data/conceptChapterLinks.ts`（concept node → chapterId 映射；只被关系体检与 strategy 概念图用，**不**进 shared 除非 ≥2 生产消费者）与体检脚本都在 feature 内或 `scripts/`（脚本不算生产者，所以若 shared 只有脚本消费会 red → 必须实际被两院某个 runtime 模块 import，或把体检放 `scripts/` + 其 pure helper 在 feature 只被同一 feature import——此时体检的 pure helper 可以放 `strategy-academy/utils/relationAudit.ts`，脚本通过 vite ssr import feature 文件，**不**把它放到 shared 以免准入失败。而两院共用的「读关系 + 可访问性」才放 shared）。
- 理论院 own：`theory-academy/utils/courseRelationTheory.ts`（把关系 view 投影成理论页卡片模型、按 i18n key 选择）；策略院 own：`strategy-academy/utils/courseRelationStrategy.ts`（阶段卡/下一步派生）。
- **不** 在 `shared/components/**` 新增通用组件（两院样式/文案不同）；确实要共用才建并要求两院都 import。

### D8. 体检入口与优化候选

- 新脚本 `scripts/audit-course-relations.mjs`（ESM，Node 24），用法 `node scripts/audit-course-relations.mjs [--json] [--variant standard] [--out <file>]`；读源码通过现有 `vite.createServer({server:{middlewareMode:true}})` + `server.ssrLoadModule`（见 `scripts/generate-theory-manifest.mjs:318-326`），避免为脚本复制 TS 解析。**数据加载**：纯函数 `strategy-academy/utils/courseRelationAudit.ts`（或 `shared/utils/courseRelationAudit.ts` 只被两院+脚本 import；若 shared 只被脚本用会 red → 放 strategy utils，脚本 ssrLoad feature 路径）。`buildCourseRelationAudit({relations, chapters, lessons, stageTheoryChapterIds, conceptLinks})` 返回 `{ variant, summary, diagnostics: Diagnostic[] }`，`Diagnostic { code, severity, variant, chapterId?, lessonId?, source, suggestion? }`。**所有输入都是数组**，测试可喂干净样例/缺口样例/无资料变体。
- 诊断码（稳定字符串，写进测试）：`dangling-chapter`、`dangling-lesson`、`cross-variant-reference`、`legacy-one-way-chapter-only`、`legacy-one-way-lesson-only`、`duplicate-relation-type-conflict`、`missing-primary-anchor`（核心课无 primary）、`no-practice-exit`（核心章无出口）、`single-anchor-no-extension`（信息性）、`missing-rationale`、`concept-uncovered`（概念无章对应）、`relation-data-uncovered`（变体无关系表）。「核心」= 现有 lessonMeta/stages 中的非 drill、非 local17 分支（数据已有 `branch:'local'`、level 编号；以 `AcademyLearningStage.lessonIds` 与 `LessonMeta` 的现有分类为准，实施时读 `lessonMeta` 的字段判定，不为体检另造「核心」名单）。
- 退出码：`0` = 无诊断（或被警告 but no error?）→ 规范：**0 通过**、**1 存在诊断**、**2 执行失败**（参数错/加载失败）。脚本只印诊断不改文件；`--json` 输出 stable sort（code, variant, chapterId, lessonId）。`summary` 含扫描计数 `scannedChapters / scannedLessons / scannedRelations / scannedConcepts`，测试断言 > 0 防空跑。
- `package.json` 新 script `relation:audit` → `node scripts/audit-course-relations.mjs`。不接入 `verify`。
- **教育优化候选**：新文档 `docs/COURSE-RELATION-OPTIMIZATION.md`? **文档层规则要求 Current 文档带头状态/复核日期，docs:check 校验索引覆盖** → 更简单：写进 `openspec/changes/link-theory-practice-learning/optimization-candidates.md`（OpenSpec 变更目录，不做 Current 文档），或在 `design.md` 内章节列出「教育优化候选」。采用 change 内 `optimization-candidates.md`，从实际 audit 输出提炼（必须在数据迁移后真实运行后填写）。**不能靠这份文档阻塞实现**；tasks 里做「根据 audit 输出重写候选」。
- 候选类别：补关系/改练习顺序/补解释/建议新内容（需确认）；每条证据引用 audit 诊断 id 与 source 文件；不自动改数据。

### D9. 与现有守卫的兼容

- 新增关系数据不改 `contentLoaders.generated.ts`、不改 manifest 生成器；`pnpm content:check` 不受影响。若体检要读完整理论目录，用 `theoryDataSources` 的 `getChapterCatalog` 或 `chapterCatalog` 静态数据（实现时择一，不引入新 loader）。
- `line-count-guard`：shared data 每文件 <400 行；若标准关系超 400，拆 `standard/part1.ts`+`part2.ts`，`index.ts` 拼合并导出（拼接本身是数据文件也需 <400 → 只做 spread 的细文件不超）。新增纯函数文件保持 ≤300 行，超出拆 `courseRelationGraph.ts` / `courseRelationAccess.ts` / `courseRelationNext.ts`。
- `academyNextStepConsistency.guard.test.ts` 断言 totalChapters = union of theoryChapterIds → 不改其集合来源；新关系表 union 可以更大，不得用新表算 stage。其他守卫若断言 `practiceLessonIds[0]` 或 `secondaryRoute` 的旧行为（实现前用 grep 找），需先读断言再改，更新时只更新表达新语义并说明。
- 新依赖 0；新 persist/store/registry 0；不触碰 `.design-qa/` 与 `design.qa.yaml`（预存未跟踪，不动）。

## Risks / Trade-offs

- **迁移数据质量决定整个方案**：两份旧映射的并集会有 100+ 条无正确「类型/理由」的边，逐条标 type/tier/rationale 成本高 → 迁移任务分成「先按确定性规则生成候选表（script one-shot 不进仓）」+「人工/负责人复核 type/tier」+「测试断言无缺失有合理性」；体检报告天然把需复核项列出。不能为赶工假造 rationale。
- **阶段集合 vs 推荐超集不一致会让用户意外**：阶段卡 chip 列表（来自关系表）可能比阶段 `theoryChapterIds` 多 → 缓解：凡是阶段集合统计仍走原 `theoryAnchors` union（不改），阶段卡 chip 只把属于该 stage lessons 的关系表全部章列出（用户看到的是「课的概念」，而非阶段统计）；体检明确输出 legacy 单向边并列入优化候选，如需统一由后续变更确认。
- **可访问性公式重复**：第二个近似公式会导致「理论页显示入口，点了却锁着」→ 必须把 isLevelUnlocked 的公式抽到两院都可用的纯函数（shared），store 原来的判断改为调用它，且加等价性测试（原 store 逻辑数据驱动表 vs helper）。这是本变更唯一触碰 strategy store 计算的地方，不能改其 state/persist。
- **下一步语义回归**：改 `secondaryRoute` 可能让原本总能点到的「练这一课」消失（若关系表未定义主锚点/未解锁）→ 这是 spec 要求（不可访问不显示）；需在 tasks 里对现有「概念→实战」单测逐条更新期望并保证无 secondary 时布局不空。
- **i18n key 数量大**：每条 relation 一条 rationale → 几十个新 key（zh+en），必须跑 staticKeyGuard / zh-en symmetry；如果 key 动态拼，staticKeyGuard 不会查，要确保 key 用数据里字面量字符串（仍可动态取 t，但必须有测试枚举所有 rationaleKey ∈ locale）。
- **体检脚本容易空跑通过**：scanned counts >0 下限、干净+缺口+无资料样例测试、`--json` 稳定排序；不得用录制快照。
- **concept→chapter 对应无权威来源**：`conceptChapterLinks` 是人工维护，可能错配 → 只允许按主题明确对应（同概念名且 relatedLessons 与 theoryAnchors 有交），否则不入表并保留 concept-uncovered 诊断；同时测试 links 引用的 chapterId 都存在。

## Migration Plan

1. 写类型 + graph + 读取器 + 空数据骨架（覆盖降级态），导入两院并接入 UI 之前先写纯函数单测。
2. 写迁移脚本（临时，运行后不入库或放 `scripts/` 一次性）从 `chapterPracticeMap` + `lessonMeta.theoryAnchors` 生成三变体候选关系表：对边 `source: 'both' | 'chapter-map' | 'lesson-meta'`；初始 `type` 由确定性默认（按「lesson 是否在 stage 前几 level」等无法判定 → 全标 `application` 作候选，之后人工复核）——**这一步必须在 tasks 中标「人工复核关系类型/主锚点/理由后才可提交数据」**；不能把自动生成当最终。
3. 数据落 shared/data 后加覆盖/一致/不丢锚点测试（与旧数据比对）。
4. 逐个 UI 接入（阶段卡 → 课程页/完成页 → 下一步卡 → 理论页），每处补测试；再改 shared 可访问性 helper（抽离 store 公式）。
5. 体检纯函数 + 测试 + 脚本 + package.json script；运行体检，把真实输出写 `optimization-candidates.md`。
6. 更新 `docs/TDD.md` §17 / PRD / CHANGELOG（如变更记录规则要求）；`pnpm verify` + 关联浏览器验证（手机视口、键盘可达）。
7. **回滚**：所有新文件独立；各 UI 入口可 revert commit；不迁移持久化数据、不改旧映射 → 回滚无需数据迁移；保留旧映射直到迁移验证完成，稳定后可后续再删（本变更不删）。

## Open Questions

- 关系解释采用「每类型通用句 + 关系专属 key」还是全专属：实现时可随 key 数量决定，不改变方案与任务；体检只要求非空 key 存在且 zh/en 双语齐全。检查点门禁已在 D6 按现行 `isCheckpointUnlocked` 规则确定，不是开放问题。
