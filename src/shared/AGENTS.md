# src/shared AGENTS.md

本目录为跨模块共享层。以下为本地约束，与根 AGENTS.md 配套（根文件为总入口，本文件为就近增强）。

## 准入门槛（硬约束）

- 只有被 **≥2 个模块**使用的代码才允许放入 shared/；单模块使用的代码必须留在该模块内（口径：feature 模块与 shell 层各计一个消费者，shared→shared 边沿 import 图传递到不动点）
- **准入守卫**：`src/shared/admission-guard.test.ts`（分析器在 `src/test-utils/admissionGraph.ts`）—— 0 生产消费者直接失败；1 生产消费者失败，只有登记在「只降不升 baseline」时才允许存在（当前 baseline 为空，新增单消费者代码即红）；baseline 双向校验（文件消失但条目还在 → 失败）
- **`components/ui/**` 豁免 ≥2**（vendored shadcn 基础件按组件族整体使用），但仍禁止 0 消费
- **测试桩例外**：`utils/localStorageStub.ts`（Node 环境 persist 测试的 `window.localStorage` 桩）与 `utils/persistShape.ts`（persist 形状断言助手）按**测试消费者**计数豁免；两者不得被生产代码引用，也不得登记 baseline
- 模块间禁止直接引用：eslint no-restricted-imports 锁定，允许边清单以 `eslint.config.js` 的 `ALLOWED_CROSS_IMPORTS` 为唯一事实源（收紧时只删不加）；shared 禁止 import `@/features/*`
- 新增 / 回迁判定：已在 shared 的文件若被拆到单一消费方，一律回迁该模块（`shared` 不做「可能将来会用」的预留）

## 目录结构

```text
src/shared/
├─ components/
│  ├─ ui/            # vendored shadcn 基础件（button / card / dialog / input / textarea /
│  │                 # progress / select / toast / tooltip）+ focusRing 单源；豁免 ≥2，禁 0 消费
│  ├─ poker/         # Card / CardBack / CardSVG / Chip / HandDisplay / PositionBadge /
│  │                 # VariantGlyph / OpponentGlyph
│  ├─ quiz/          # QuizCard + quizCardModel（range-trainer / onboarding 专用）
│  ├─ feedback/      # DecisionAnalysis / GradeIcon / MobileFeedbackSheet /
│  │                 # RelatedLessonChip / TryAgainButton / EmptyState / LoadingState /
│  │                 # ComparisonView / ResultSlip / ResultHeader / ResultActions
│  ├─ academy/       # 学院共享组件（见下）+ ContentBlocks + index.ts（唯一 facade）
│  ├─ data-display/  # ProgressBar（ui/progress 薄包装）/ ProgressRing / StatCard
│  ├─ system/        # ErrorBoundary（全局错误兜底整页视图）
│  └─ layout/        # BackLink（返回入口统一）/ SectionLabel（section/panel 标题统一）
├─ constants/        # app / headsUpRules / icons / mentorStyles / poker
├─ data/             # opponentProfiles（对手画像，gto-simulator / strategy-academy 消费）
├─ hooks/            # useIsMobile / useRovingGridNav
├─ stores/           # debugMode（调试解锁）/ achievementRegistry /
│                    # academyDataSourceRegistry / theoryDataSourceRegistry / learningArchiveRegistry /
│                    # handHistoryDatabase（牌局 IDB 唯一契约）
├─ types/            # academy / academyDataSource / achievementDataSource / action / common /
│                    # decisionFeedback / elo / mentor / opponent / poker / position / quiz /
│                    # learningArchive / theoryDataSource / training / variantRules
└─ utils/            # 纯函数（见下）
```

### 关键文件

- `components/academy/`（学院共享组件 + 内容块）：`AcademyBridgeCard` / `AcademyMasteryCard` / `AcademyVariantRuleCard` / `AcademySearchShell` / `AcademyBookmarksPanel` / `AcademyNotesPanel` / `ContentIssueReportDialog` / `AcademyReadingPlane` / `FormulaDerivation`（公式推导单源，计算层 `formulaParse.ts`；非结构化保持 legacy DOM）/ `AcademyTakeawayCard`（章末要点卡，自动装配走 `utils/academyTakeaway`）/ `AcademyPeek`（quiz 原文折叠壳，label/children 消费者注入）/ `AcademyStickyCta`（移动 sticky CTA 单节点容器，包装 ui/Button）/ `ContentBlocks`（`LabeledBlock` / `AsciiMonoText`）/ `AcademyQuizOption`（四态答题选项，焦点环 / aria-label / 44px 触摸目标单源）/ `AcademyQuizExplanation`（答后解析框）/ `AcademyMistakeReview`（两院共用只读错题复盘：错题 id / 本轮题库 / resolver / labels 由消费者注入；`CourseMistakeReview` 与 `TheoryMistakeReview` 薄包装，无有效错题不渲染）/ `AcademyStudyRail`（学习导轨骨架，路由与文案由消费者注入）；`index.ts` 汇总全部公开导出
- `components/ui/`：`Button`（default/secondary 金属族 + quiet/link 结构变体）、`Input`、`Textarea`、`Progress`（Radix 单源）、`Dialog` / `Select` / `Toast` / `Tooltip`；`focusRing.ts` 导出 `FOCUS_RING` / `FOCUS_RING_VISIBLE`
- `components/data-display/`：`ProgressBar`（`ui/progress` 薄包装，值钳制 + `size` / `indicatorClassName`）、`ProgressRing`（环形进度，`valueMax` / `variant` / `center` / `ariaLabel`，具名导出）、`StatCard`（统计卡，`size`（含 `xl`）/ `layout` / `surface`（含 `solid`）/ `accent` / `className` / `contentClassName` / `label: ReactNode`）
- `components/feedback/`：`ResultSlip`（结果纸条：overlay Dialog / page dealer-slip，统一钢印、指标、徽章、导师语、详情槽与动作组；标题固定 h2）、`ResultHeader`（结果页标题，默认 h2，可挂 `ring` 槽）、`ResultActions`（结果页动作组，`row` / `stack`）、`DecisionAnalysis`（五级反馈渲染，相关课程路由由 `onRelatedLessonOpen` 注入）、`MobileFeedbackSheet`（移动端底部反馈 Sheet）、`RelatedLessonChip`（纯展示 chip，`onOpen(lessonId)`，shared 不拼路由）、`GradeIcon` / `ComparisonView` / `EmptyState` / `LoadingState` / `TryAgainButton`
- `components/poker/`：牌面与变体可视化（`VariantGlyph` / `OpponentGlyph` 等；`VariantToggle` 因单消费已回迁 `strategy-academy`）
- `components/layout/BackLink`：返回入口统一件（`to` / `historyBack` / 文本·胶囊·按钮三变体，icon-only 必填 `aria-label`，触摸目标 ≥44px）
- `components/layout/SectionLabel`：section / panel 标题统一件（`as` / `icon` / `count` / `id` / `className`，不产 h1）
- `components/system/ErrorBoundary`：全站错误兜底，脱离布局渲染（`<h1>` 在 `pageHeadingGuard` allowlist 登记）
- `utils/`：`cn` / `formatters` / `toLocalDateKey` / `handClassifier` / `rangeParser` / `deck` / `seededShuffle`（随机与数值判定底座）/ `optionOrder`（选项排序策略唯一实现）/ `academySrs`（两院题级 SRS + `isTheoryReviewItem`）/ `academyMasteryScale`（两院掌握度阈值与三态 `getMasteryState` 单源）/ `reviewResume`（到期复习回源续航的导航态快照校验与构造，progress 与 AppLayout 共用）/ `academyJourneyGroups` / `academyJourneyProgress`（四段旅程与下一课，progress + strategy 共用）/ `academyQuizBank` / `academyQuizDraw` / `academyTakeaway`（要点卡自动装配）/ `academyVariantRules` / `academyVariantRuleI18n`（变体规则 key 翻译表，接 `t` 的纯函数）/ `gtoStreetLesson`（GTO 街 → 关联课程 id 单源，gto-simulator 与 hand-history 共用）/ `contentIssueReport`（内容纠错报告文本与 mailto）/ `motion` / `spacedRepetition` / `learningArchiveSnapshot`（学习档案快照迁移/白名单校验）/ `localStorageStub` / `persistShape`
- `stores/`：`debugMode`（调试解锁，唯一独立 persist store）、`achievementRegistry` / `academyDataSourceRegistry` / `theoryDataSourceRegistry` / `learningArchiveRegistry`（注册表）、`handHistoryDatabase`（牌局 IndexedDB 唯一打开/事务契约，hand-history 与 progress 备份共同消费）

> 已迁出本层的常见误解项：`pokerMath` 在 `pot-odds/utils/`；`sanitizeReviewLabel` 在 `progress/utils/`；`academyMastery` 汇总工具在 `strategy-academy/utils/`（单消费回迁；阈值 / 三态已在 `shared/utils/academyMasteryScale.ts` 供两院结果反馈共用）；`ResultSummary` 在 `gto-simulator/components/`；`TableRail` 在 `src/layouts/`；`moduleLabels` / `useModuleLabel` / `useAcademyDataSource` / `ability` 在 `progress/`。本层不存在 `elo` / `handRanking` / `shareCard` / `soundManager` / `quizOrder` 工具与 `utils/index.ts` barrel。

## 导入规则

- **深路径导入**：组件、工具、类型、常量一律写全路径（`@/shared/components/poker/Card`、`@/shared/utils/cn`、`@/shared/types/poker`）
- **唯一 facade 例外**：`@/shared/components/academy` 保留 barrel —— 理论 / 策略两院按组消费，行为与文案由各自薄包装保持；新增学院组件必须同时补 `index.ts` 导出
- 不新增其他目录级 barrel / `index.ts`（`utils/index.ts` 已删除，勿恢复）；`types` 也不做汇总 barrel
- shared 内部引用用相对路径（同层工具间），跨层用 `@/shared/*` 别名
- shared 生产代码禁止 import `@/i18n/**`；错误边界与纯函数需要翻译时由平台/调用方注入 `t`

## 组件基础件契约（2026-11）

- **Dogfooding**：`components/academy/**`、`data-display/**`、`layout/**`、`feedback/**` 的交互控件必须组合 `ui/Button` / `ui/Input` / `ui/Textarea` / `ui/Dialog` / `ui/Progress`；禁止手写 `<button>/<input>/<textarea>/<select>` 及等价样式。特化例外以 `src/guards/sharedPrimitiveUsage.guard.test.ts` 的逐文件 allowlist 为准（扑克可视化、QuizCard 动作按钮、BackLink、RelatedLessonChip、ErrorBoundary、内容纠错原生 checkbox）。
- **浮层单源**：模态只用 `ui/Dialog`（或反馈 `MobileFeedbackSheet`），下拉只用 `ui/Select`，提示只用 `ui/Tooltip`；feature / layouts 禁止手写 `fixed inset-0` 遮罩。Dialog / Select / Tooltip 顶层统一 `z-[100]`，toast / 移动底栏维持 `z-50`（DESIGN.md §6.4，守卫 `overlayLayer.guard.test.ts`）。
- **焦点环单源**：业务组件使用 `FOCUS_RING`（多数派）或 `FOCUS_RING_VISIBLE`（BackLink 等既有语义）；Button / Input / Select / Dialog 也统一使用 `FOCUS_RING`，不得再复制 `focus-visible:ring-2 ...` 字面量。
- **Button 变体**：`default` / `secondary` 保持金属族；`quiet` / `link` 为结构变体；V1 已完成 `ghost` → `.btn-quiet`、`outline` 透明胡桃描边、`destructive` danger 底/字收口。金属族 CSS 已入 `@layer components`，size 由 Button cva 管理。
- **SectionLabel**：section / panel 标题统一使用 `layout/SectionLabel`（`as` / `icon` / `count` / `id` / `className`）；10px eyebrow、tab、不同语义标题保留本地。
- **ProgressBar / StatCard**：`ProgressBar` 只做 `ui/progress` 薄包装（钳制 + size/indicatorClassName），不得另写进度 ARIA；`StatCard` 的 `xl` / `solid` / `className` / `contentClassName` 用于结果卡，不得在 feature 内复制 stat box 视觉。
- **动作按钮例外**：range QuizCard 的平权 Fold/Call/Raise、PracticeDrill 的 `.action-mini.act-*`、Puzzle ActionBoard 的 tier 三套语义保持特化，禁止合并为单一 ActionButton；新增第四套前先更新 `src/guards/actionTierPalette.guard.test.ts` 与本文。
- **重复字面量棘轮**：`src/guards/duplicateLiteralRatchet.guard.test.ts` 监控 focus ring / section label / flat CTA / stat box；只降不升，低于基线时必须同步下调常量。

## 修改规则

- 工具函数必须是纯函数（便于测试）；计算逻辑与渲染逻辑分离，副作用集中在 hook 或 store action
- **行数豁免**：`components/**`（跨模块装配体保持单文件内聚）不做行数限制；`utils` / `types` / `constants` / `stores` 仍受 ≤300 行目标、>400 行失败约束（口径见 `docs/TDD.md` §16「文件大小」与 `src/guards/line-count-guard.test.ts`）
- 修改 shared/ 影响所有模块：变更后必须运行 `pnpm verify`（含 `admission-guard.test.ts`），并同步检查受影响模块、事件总线接线与注册表
- 新增共享项的登记顺序：根 AGENTS.md §跨模块复用契约 + `docs/TDD.md` §16「跨模块复用契约」+ `docs/TDD.md` 对应章节，然后才落代码

> 组件级 a11y 测试工具在 `src/test-utils/`（不在 shared 运行时层）；全局不变式守卫在 `src/guards/`（清单见 `src/guards/README.md`）。
