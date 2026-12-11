# src/guards — 全局不变式守卫

本目录存放**跨模块 / 全仓范围**的不变式测试。判定对象是「整个 src 或全仓契约」，不属于任何单个 feature 模块，因此放在 feature 目录之外：

- 归属 feature 模块的数据完整性守卫（课程结构 / 题库 id / 选项排序分布等）留在各自模块内，不进本目录。
- i18n 相关全局守卫（`localeParity` / `staticKeyGuard` / `contentAlignment` 等）与 i18n 资源同处 `src/i18n/`，便于就近读取 locale 结构。
- 其他位置已存在的守卫（如 `src/shared/admission-guard.test.ts`）保持原位，不做迁移。该守卫基于 import 图 + 传递闭包执行 shared 准入：0 生产消费者失败；1 生产消费者失败（仅只降不升 baseline 内条目可临时存在，当前 baseline 已清空）；`components/ui/**` 豁免 ≥2 但禁止 0 消费；`utils/localStorageStub` / `utils/persistShape` 按测试消费者计数豁免（不得被生产代码引用）；baseline 双向校验（条目对应文件消失、或已达标未删条目同样变红）。

## 守卫清单

| 文件 | 保护的不变式 | 运行命令 |
|---|---|---|
| `dealerSlip.contrast.test.ts` | 发牌员纸条（`.dealer-slip`）文字的 WCAG AA 对比度：`--paper-ink` 于 `--paper` ≥ 7:1，次级/语义色 ≥ 4.5:1；暗色与 light 两套主题同样达标；`.dealer-slip` 把 canonical 与 alias token 重锚到 paper 深阶 | `pnpm test src/guards/dealerSlip.contrast.test.ts` |
| `feltContrast.test.ts` | 暗底房间与纸条文本的 WCAG AA 对比度（token 层）：`--ivory-muted` / `--clay-text` / `--danger-text` / `--sage-text` / `--brass-text` 于 `--felt`、`--felt-raised` ≥ 4.5:1；`--clay-text` 于 `--clay` 15% 复合底、`--danger-text` 于 `--danger-bg` 复合底 ≥ 4.5:1；paper 四色于 `--paper` ≥ 4.5:1 且 `.dealer-slip` 把四个文本语义 token 重锚到对应 paper 深阶；light 主题四个文本 token 于 light `--paper` / `--paper-raised` ≥ 4.5:1 | `pnpm test src/guards/feltContrast.test.ts` |
| `designTokenGuard.test.ts` | 全仓源码（`src/**/*.{ts,tsx}`）无 Tailwind 霓虹调色板类、无纯白/纯黑文字与实底类、无纯黑/纯白 hex 字面量（含任意值槽） | `pnpm test src/guards/designTokenGuard.test.ts` |
| `designTokenCssGuard.test.ts` | `src/styles/*.css` 的 `background` 声明无超阈白透面填充、无纯黑实底；豁免项必须成对登记 DESIGN.md 依据；help 段 44px 触摸目标与 transition 引用动效 token | `pnpm test src/guards/designTokenCssGuard.test.ts` |
| `pageHeadingGuard.test.ts` | 「一页一个 h1」：`src/layouts` / `src/features` / `src/shared` 非测试 `.ts(x)` 中含 `<h1` 的文件集合 === 4 个整页视图 allowlist（AppLayout / BlankLayout / ErrorBoundary / ResultHeader）；内嵌内容页必须用 h2，新增 h1 须显式登记 | `pnpm test src/guards/pageHeadingGuard.test.ts` |
| `actionTierPalette.guard.test.ts` | Puzzle ActionBoard 三档配色单一来源：pre-answer 的 passive / standard / aggressive 必须由 `--tier-*` 驱动且不得引用 success / danger / clay；aggressive 使用 terra；答后反馈才可用 success / danger；light 主题不得再写 action tile 组件补丁 | `pnpm test src/guards/actionTierPalette.guard.test.ts` |
| `lightThemeSurfaceGuard.test.ts` | 浅色主题只改 token 与物理物件白名单：light 组件级选择器 === 16 条 allowlist；黄铜字面 rgba 清零；黑色字面 rgba ≤ 41 条；semantic room token 与 hero 渐变在 `:root` / light 两侧均有定义 | `pnpm test src/guards/lightThemeSurfaceGuard.test.ts` |
| `emojiWhitelist.guard.test.ts` | 交互 UI 不用 emoji：`src/shared/components/**`、`src/features/**/components/**` 与 shared 类型 / 数据点名文件里命中 `\p{Extended_Pictographic}` 的文件集合 === 7 个庆祝 / 徽章插画 allowlist；花色与状态记号走 `TYPOGRAPHIC_GLYPHS` 豁免表。内容层扫描 `features/**/data/**`、`shared/data/**`、`i18n/**`，只允许成就数据 / 策略与理论正文 / i18n 既有文案，排版箭头 `↔` 单独豁免 | `pnpm test src/guards/emojiWhitelist.guard.test.ts` |
| `eslintCrossImports.test.ts` | `eslint.config.js` 的 `ALLOWED_CROSS_IMPORTS` 与精确快照一致（新增跨模块边必然变红，收紧时只删不加） | `pnpm test src/guards/eslintCrossImports.test.ts` |
| `progressPublicApi.guard.test.ts` | progress 公共入口收敛：生产代码（排除 `src/features/progress/**`、测试、`src/test-utils/**`）只允许 `@/features/progress`（index）/ `/api` / `/api.types` / `/ui`，深引 `store` / `components/*` / `utils/*` / `types` / `data/*` 一律失败；精确装配例外仅 `src/main.tsx` 的 `store.bootstrap` 与 `src/app/routes.tsx` 的 lazyPage 页面 import()（静态 import 仍红）；扫描面 ≥200 文件自检 + 合成用例自检判定逻辑 + 失败信息带 `file:line` | `pnpm test src/guards/progressPublicApi.guard.test.ts` |
| `learningCompletion.guard.test.ts` | 学习协议单源：外部逐题学习经 `recordLearningAnswer`、完成经 `completeLearning`；禁止直接 emit/recordTrainingDay/updateElo/recordAnswer/SRS 写命令；语义表覆盖首考、练习、复习边界 | `pnpm test src/guards/learningCompletion.guard.test.ts` |
| `progressContractBudget.guard.test.ts` | progress 公共导出、ReadModel、Commands 与实现 key 精确快照；AST 识别命名空间/类型导出，fan-in/out 与复杂度预算只减不增，新增契约必须显式评审 | `pnpm test src/guards/progressContractBudget.guard.test.ts` |
| `platformDependencyContracts.guard.test.ts` | shared 生产代码禁依赖 i18n/config；GTO 纯工具禁默认拉全局 i18n；hand-history DB/open 只在 shared 适配器；失效 STORAGE_KEYS 不得回流 | `pnpm test src/guards/platformDependencyContracts.guard.test.ts` |
| `variantStateOwnership.guard.test.ts` | 变体状态按课程 canonical、训练 canonical、会话本地三种作用域锁定 holder 与合法写入口；AST 扫描全部生产代码中的 holder action 引用，新增状态或同步路径必须显式登记 | `pnpm test src/guards/variantStateOwnership.guard.test.ts` |
| `huPositionOrderGuard.test.ts` | 单挑（heads-up）位置方向零容忍：以 `shared/constants/headsUpRules.ts` 为单源，四份 HU locale 与单源本身不得出现「谁先行动 / 谁有位置」倒置 | `pnpm test src/guards/huPositionOrderGuard.test.ts` |
| `variantRuleCopyGuard.test.ts` | 变体规则 UI 文案与单源一致：单挑描述/规则卡 key 为翻后 BB 先行动（`variant.json` / `elo.ts` / `variant.headsUpRules.*`，单源 `shared/constants/headsUpRules.ts`），短牌文案为三条 > 顺子（`variant.json` / `rangeTrainer.json`，单源 theory `variantRules.shortDeckRules`） | `pnpm test src/guards/variantRuleCopyGuard.test.ts` |
| `rangePresetGtoConsistency.test.ts` | range-trainer preset 与 gto-simulator `preflop-ranges.json` 频率 ≥ 0.5 的手牌完全一致；预设名称的 `(~N%)` 标注与组合占比偏差 ≤ 1pp | `pnpm test src/guards/rangePresetGtoConsistency.test.ts` |
| `sixMaxBenchmarkGuard.test.ts` | 理论学院 6-max 开池基准的双列口径：`standard` 列与 range-trainer 6-max open 预设名称的 `(~N%)` 逐位置一致；新手列不宽于标准列且 BTN 最宽 | `pnpm test src/guards/sixMaxBenchmarkGuard.test.ts` |
| `line-count-guard.test.ts` | 单文件行数硬约束：**课程内容数据文件不做行数限制**（策略 `lessons/variants` / `localLessons` / `basicsContent`；理论 `levels/variants` 的 Level / `chapters` / `quizBank` / `blocks` / 章节推荐）；**共享组件 `src/shared/components/**` 不做行数限制**；其余逻辑 / UI / 常量文件 >400 行失败，300–400 为 warning 灰区。非课程超大文件逐文件 allowlist 棘轮（只减不增）。课程 / 共享组件豁免按精确路径正则匹配，专属断言校验「大文件不进入违规清单」且 shared 工具 / 类型 / 常量不误匹配 | `pnpm test src/guards/line-count-guard.test.ts` |
| `sharedPrimitiveUsage.guard.test.ts` | shared 组件只使用 ui 基础件：除 allowlist 特化交互（扑克可视化、QuizCard 动作按钮、BackLink、RelatedLessonChip、ErrorBoundary、内容纠错原生 checkbox）外，无裸 `<button>/<input>/<textarea>/<select>`；扫描面 ≥30 文件自检，allowlist 条目失效即红 | `pnpm test src/guards/sharedPrimitiveUsage.guard.test.ts` |
| `duplicateLiteralRatchet.guard.test.ts` | 重复样式字面量只降不升：focus ring 2（`ui/focusRing.ts` 单源）、section label 1（`layout/SectionLabel.tsx` 单源）、平铺主 CTA 0、结果卡 stat box 1（pot-odds 性能评语块同 chrome，非统计卡）；低于基线必须同步下调常量，禁止放宽 | `pnpm test src/guards/duplicateLiteralRatchet.guard.test.ts` |
| `fontSizeFloor.guard.test.ts` | 功能微文字 ≥11px 只降不升棘轮（DESIGN.md §3.3 / §13.3.3）：src 非测试 `.tsx` 的 `text-[Npx]` / `!text-[Npx]`（N<11，含前缀与任意值槽）按文件实测计数登记 baseline；超基线或未登记新文件出现 sub-11px 即红；低于基线 / 清零 / 文件消失须同步下调或删除条目（双向校验）；CSS 9px 装饰类（`.section-number` / `.level-kicker` / `.last-training-badge`）不在 tsx 扫描面，守卫头注释登记 | `pnpm test src/guards/fontSizeFloor.guard.test.ts` |
| `cssLineCountGuard.test.ts` | `src/styles/*.css` 平铺扫描：单文件 ≤800 行；`globals.css` 为纯入口（≤120 行，只允许 `@import` + `@theme`，无本地规则）；入口 import 与分片双向一致；CSS 总行数自检防路径失效空跑 | `pnpm test src/guards/cssLineCountGuard.test.ts` |
| `swPrecache.guard.test.ts` | SW 全量预缓存契约（ADR-0004）：`public/sw.js` 模板两占位符各一次、无「跳过等待 / 立即接管」调用（部署竞态回归锁）、meta 缓存在清理排除条件、fetch 三规则与导航 `response.ok`、资产匹配 `ignoreVary`（Vary: Origin 兼容）；`renderSwSource` 注入无残留 / hash = sha256 前 8 位 / 乱序重复输入稳定；插件 generateBundle(post) 排除 .map / sw.js / 404.html、base 前缀、public 文件补入清单；vite.config 接线；扫描面自检（模板 ≥80 行 / 假 bundle ≥5 key / public ≥4 文件）；install 复用上一版缓存的哈希资产（ADR-0010）：只复用 /assets/，public 文件必须重拉、shell 强制 reload；vm 沙箱行为自检（复用 / 不复用 / 无上一版 / 复用失败退化） | `pnpm test src/guards/swPrecache.guard.test.ts` |
| `architectureBudget.guard.test.ts` | 生产 import 图扫描面、运行时入口存在性、未解析内部 import、运行时/全量 SCC、shared→feature 分层、跨 feature 边与热点 fan-in/out/行数/模块文件数预算；feature 集合与预算双向一致；余量告警（`evaluateHeadroom`，剩余余量不足 2% 时告警，只告警不失败，复用型 fan-in 不告警） | `pnpm test src/guards/architectureBudget.guard.test.ts` |
| `architectureBudgetRatchet.guard.test.ts` | 架构预算棘轮锁：`architecture-budget.json` 与独立台账 `architecture-budget.baseline.json` 必须逐项相等；放宽（预算 > 台账）失败——复杂度型须先记 ADR，复用型须登记新值 + reason + date；未同步收紧（预算 < 台账）同样失败；缺项 / 多项 / 指标未声明失败；合成用例自检 + 真实仓库扫描面下限 + arch:check 接线自检 | `pnpm test src/guards/architectureBudgetRatchet.guard.test.ts` |
| `contentDefaultValue.guard.test.ts` | 数据派生内容 key 的 `t()` 调用必须带 `defaultValue`（zh 镜像退场的前置证据）：按 key 构造器白名单（与 `src/test-utils/contentKeyEntries.ts` 消费集合同源）AST 扫描生产代码，不按前缀判定（`academy.drill.` / `theory.quiz.` 同时被 UI chrome key 占用）；白名单与调用点数量自检 | `pnpm test src/guards/contentDefaultValue.guard.test.ts` |
| `academyRuntimeGraph.guard.test.ts` | 两院运行时只消费 manifest/生成 registry；复用 AST 扫描静态/模板动态 import，全量内容 barrel、校验器与 content key 工具不得进入运行时可达图 | `pnpm test src/guards/academyRuntimeGraph.guard.test.ts` |
| `releasePipeline.guard.test.ts` | 本地与 CI 统一调用 verify:release；构建期 404 与 index 同源、SW 清单 hash 重算、预缓存排除 404、构建输入/全部 dist 制品内容指纹、cross 命令前置检查、浏览器安装与无重试门禁锁定 | `pnpm test src/guards/releasePipeline.guard.test.ts` |
| `testSystem.guard.test.ts` | 测试体系自身不变式：无 focused / skipped / todo / expected-failure 标记；测试文件只用 `.test.ts(x)` 且不在 `__tests__/`；含 `describe`/`it` 声明的非测试文件（不会被收集）为零；每个 feature 至少一个测试；每个 persist store 有 `<store>.persist-shape.test.ts`（version > 1 还需 `<store>.migrate.test.ts`）；`src/guards` 文件与 README 双向一致；根 `e2e/` 的 Playwright 用例：文件数下限（非空发现）、禁 `.only` / `.skip` / `.fixme` / `.fail`、每个文件至少一个 `test(`、`playwright.config.ts` 收集口径（`testDir` / `testMatch` / `forbidOnly` / `retries: 0`）、用例不直写 localStorage / IndexedDB 绕过 UI；扫描面自检 | `pnpm test src/guards/testSystem.guard.test.ts` |
| `overlayLayer.guard.test.ts` | 浮层契约：`src/{features,layouts,shared}` 非测试 `.tsx` 不得手写 `fixed inset-0` 裸遮罩（模态必须复用 shared Dialog 的焦点陷阱 / Escape / 纸条材质）；Dialog / Select / Tooltip 顶层统一 `z-[100]`，不得回落 `z-50`；allowlist 双向 + 失效检测 | `pnpm test src/guards/overlayLayer.guard.test.ts` |
| `linkIntegrity.guard.test.ts` | 静态链接完整性：扫描 `src/{features,layouts,shared,app}` 非测试源码中的 `to` / `href` / `navigate()` / `route:` / `modulePath:` 字面量，与 `src/app/routes.tsx` 单源比对；未注册路径失败，旧重定向源仅在迁移 allowlist 内允许且 allowlist 只减不增；redirect 目标必须已注册；扫描面 / 路由数 / 链接数自检 + 匹配器合成用例 | `pnpm test src/guards/linkIntegrity.guard.test.ts` |
| `reducedMotion.guard.test.ts` | 减少动效兜底双层在位：`app/providers.tsx` 必须以 `<MotionConfig reducedMotion="user">` 包住整棵子树（CSS kill switch 压不住 framer-motion 的 inline transform）且不得出现 `reducedMotion="never"`；`styles/base.css` 的 `@media (prefers-reduced-motion: reduce)` 块必须同时压 animation-duration / transition-duration / animation-iteration-count 且带 `!important`；两文件长度自检防路径失效空跑 | `pnpm test src/guards/reducedMotion.guard.test.ts` |
| `featurePrimitiveUsage.guard.test.ts` | feature 层裸控件棘轮（只降不升）：`src/features/**` 非测试 `.tsx` 的 `<button>/<input>/<textarea>/<select>` 逐文件计数冻结在 2026-12-11 实测基线（99 文件 / 221 处，其中课程区 111）；未登记新文件出现裸控件即红；实际计数超基线即回潮；低于基线 / 条目清零 / 文件消失须同步下调或删除（双向校验）；扫描面 ≥200 文件自检。**基线条目不代表这些控件合理，只代表「已存在、不许再增加」**，与 sharedPrimitiveUsage 的 allowlist 语义不同 | `pnpm test src/guards/featurePrimitiveUsage.guard.test.ts` |

## 约定

- **新增全局不变式应放在本目录**：判定对象跨模块或覆盖全仓时，新建 `src/guards/<不变量名>.guard.test.ts` 风格的文件（后缀 `.test.ts` → unit 项目，Node 环境）。
- **新增守卫必须登记本表**：`testSystem.guard.test.ts` 双向校验文件与清单；未登记或登记了不存在的文件都会变红。
- 守卫必须**自检扫描面**：路径解析或 glob 失效时以「扫描文件数 / 扫描字段数偏低」的断言变红，禁止空洞通过。移动本目录文件后须重跑对应守卫确认自检未失效。
- 目录层级变化时同步修正相对路径（守卫距 `src/` 为一层，故读 `src/styles` 用 `../styles`，读仓库根用 `../../`）。
- 守卫失败即 `pnpm test` 变红，禁止用跳过/放宽断言来"修复"；确需豁免时先在设计文档登记依据（白名单只删不加）。

## 设计层 UI 守卫的 allowlist 规则

`feltContrast.test.ts` / `pageHeadingGuard.test.ts` / `emojiWhitelist.guard.test.ts` / `actionTierPalette.guard.test.ts` / `lightThemeSurfaceGuard.test.ts` / `overlayLayer.guard.test.ts` 均按「扫描面 + 白名单/棘轮」判定，统一口径如下（失败信息一律带 `file:line`，可直接定位）：

| 守卫 | 扫描面 | 白名单 / 豁免表 | 失败修复方式 |
|---|---|---|---|
| `feltContrast.test.ts` | `src/styles` 分片按入口 `globals.css` import 顺序拼接后的顶层块（`:root`、`html[data-theme="light"]`、`.dealer-slip`）；颜色值全部从 CSS 解析，守卫里不登记任何色值 | 无文件白名单；`TINTED_SURFACES` 登记语义色铺底的复合口径（`--clay` 15%、`--danger-bg` 自带透明度），`SLIP_REANCHOR` 登记纸条必须重锚的四个 token | 调深文本阶或调亮底色（styles 分片 token），禁止下调阈值；新增 `color-mix()` 值需先换成字面量否则解析报错（错误信息会指出 token 名与 `var()` 解析链） |
| `pageHeadingGuard.test.ts` | `src/layouts` / `src/features` / `src/shared` 非测试 `.ts(x)`（含 `.ts`：标题可能以 HTML 字符串形式留在数据文件里）；扫描面 ≥ 300 文件 | `H1_ALLOWLIST`：4 条整页视图（AppLayout / BlankLayout / ErrorBoundary / ResultHeader（`headingLevel="h1"` 分支）），每条附登记理由 | 内嵌内容页把 `<h1>` 降为 `<h2>`；确属整页视图则在 allowlist 显式登记理由。文件删 h1 后必须删除对应条目 |
| `emojiWhitelist.guard.test.ts` | 组件层：`src/shared/components/**`、`src/features/**/components/**`（非测试）＋ `shared/types/{elo,mentor,opponent,decisionFeedback}.ts`、`shared/data/opponentProfiles.ts`；内容层：`features/**/data/**`、`shared/data/**`、`i18n/**`（.ts/.tsx/.json）；扫描面 ≥ 150 组件文件 / ≥ 100 内容文件；判定字符集 `\p{Extended_Pictographic}` | `ILLUSTRATION_ALLOWLIST`：7 个庆祝/徽章/段位插画文件；`CONTENT_ALLOWED_PREFIXES`：成就数据 / 策略与理论正文 / i18n 既有文案；`TYPOGRAPHIC_GLYPHS`：花色与状态记号（♠♥♦♣ / ℹ / ⚠ / ⏱）；`CONTENT_TYPOGRAPHIC_GLYPHS`：排版箭头 ↔ | 交互 UI 改用 Lucide 图标；插画类在 allowlist 与 DESIGN.md 登记。豁免表条目在扫描面中消失后必须删除（否则变红） |
| `actionTierPalette.guard.test.ts` | `src/styles` 分片（按入口 import 顺序拼接）的 action-tile 规则 + `ActionBoard.tsx`；扫描面自检 CSS 与源码有效 | 三档 `data-tier` 必须定义完整 `--tier-*`；pre-answer 不得引用 success / danger / clay；aggressive 使用 terra；答后反馈才可用 success / danger；light 不得再写 action tile 补丁 | 把色值收回 `--tier-*`；tier 色与反馈色分离；新增 tier 先登记 DESIGN.md §5.5 |
| `lightThemeSurfaceGuard.test.ts` | `src/styles` 分片按入口 import 顺序拼接后的 `html[data-theme="light"]` 组件选择器与字面量 | `ALLOWED_LIGHT_SELECTORS` 16 条；黄铜字面 rgba 0；黑色字面 rgba ≤ 41 条；`:root`/light 双侧定义 `--hero-surface-gradient` / `--question-card-gradient` | 优先用 token/`color-mix` 消除补丁；新增 light 补丁须先登记 DESIGN.md §2.8 与本表 |
| `overlayLayer.guard.test.ts` | `src/{features,layouts,shared}` 非测试 `.tsx`；扫描面 ≥ 200 文件；另读 Dialog / Select / Tooltip 三个顶层层级单源文件 | `HANDWRITTEN_OVERLAY_ALLOWLIST`：2 条（`ui/dialog.tsx` 遮罩单源 / `BasicsIntro.tsx` 无交互 3s 完成态），每条附理由 | 模态改用 `@/shared/components/ui/dialog`；选择性遮罩先在设计文档登记理由再加 allowlist；文件移除遮罩后必须删条目；浮层层级回落 `z-50` 即红 |

- 文件白名单与补丁白名单都**只减不加**，且带**失效检测**：allowlist 里的文件若已无 h1 / emoji，守卫同样变红，强制删除条目——避免清单腐化成「历史豁免堆积」。
- 新增豁免的登记顺序：先在设计文档（DESIGN.md / PRD）写清依据，再改守卫白名单，最后在同一次提交里跑 `pnpm test src/guards`。