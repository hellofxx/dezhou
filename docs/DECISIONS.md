# 架构决策记录（DECISIONS）

> 状态：Current · 最后复核：2027-01-01
> 本文件合并自原 adr 目录（已归档到本地 .archive，历史见 git），是架构决策的唯一事实源。
> 规则：只追加，不改写历史；新决策加在末尾；取代旧决策时把旧条目标为 `Superseded` 并链接到新条目。

状态取值：`Proposed` / `Accepted` / `Superseded` / `Deprecated`。

## ADR-0001：纯前端、零后端、本地优先

- 状态：Accepted
- 日期：2026-11-04

### Context

PokerLab 是单人、长期使用的德州扑克训练工具，部署在 GitHub Pages 的 `/dezhou/` 子路径。核心价值是离线可用的训练与复盘，而不是账号、社交或多端同步；引入后端会带来运维、认证、隐私与成本负担，并破坏「打开即训练」的体验。

### Decision

- 不引入后端、数据库、认证或云同步；所有运行时逻辑在浏览器完成。
- 进度与偏好保存在 `localStorage`（zustand persist），牌局大数据保存在 IndexedDB。
- 通过 Service Worker 缓存静态资源，支持离线访问；构建产物是唯一交付物。
- 排行榜保持本地虚构角色 + 演示说明，真实排行榜后端不在当前范围。

### Consequences

- 无账号、无跨设备同步；用户数据只存在当前浏览器，清缓存会丢失本地进度（需通过导出/备份与 persist 错误可见化降低风险）。
- 所有功能必须离线可用，不能依赖服务端定时任务或远程配置。
- 首屏体积与缓存策略成为主要性能约束；新增依赖必须评估 bundle 影响。
- 若未来引入后端或云同步，必须新增 ADR 取代本决策，并同步 PRD / TDD / 部署文档。

### References

- `docs/PRD.md` — 产品定位与范围
- `docs/TDD.md` — 持久化与离线设计（§2 / §9 / §12）
- `README.md` — 部署形态

## ADR-0002：Feature-first + 单向跨模块边界

- 状态：Accepted
- 日期：2026-11-04

### Context

项目有 10 个业务模块，课程与题库内容量大，且由多个 AI 代理并行维护。若允许模块间自由引用，内容改动、状态写入与 UI 复用会迅速形成环形依赖，AI 也难以判断文件归属。

### Decision

- 每个 feature 自包含：`components/` / `hooks/` / `utils/` / `data/` / `store.ts` / `types.ts` / `index.ts`（纯静态模块可豁免 store）。
- `shared/` 只接收被 ≥2 个模块使用的代码；单模块代码留在模块内。
- 跨模块只允许 `shared/` 与 `progress` 公开 API；自 ADR-0005 起 `trainingEvents` 收敛为 progress 内部实现，不再作为外部模块通道。允许边清单以 `eslint.config.js` 的 `ALLOWED_CROSS_IMPORTS` 为唯一事实源，收紧时只删不加。
- 数据源采用注册表倒置（`academyDataSourceRegistry` / `achievementRegistry`），避免 progress 反向依赖学院模块。
- 每个 feature 与模块 `AGENTS.md`（或 `index.ts` 头注释）1:1 绑定职责说明；模块增删同步 `docs/agents/MODULE_MAP.md`。

> 注记（2026-11-23）：原「与 `.claude/agents/<module>-dev.md` 1:1 绑定」已废止——项目自带子代理退场，执行层改为全栈开发组插件代理 + 文件所有权；本 ADR 的模块边界结论不变。

### Consequences

- 模块边界清晰，AI 可按目录归属判断改动范围；`progress` 成为跨模块状态中枢。
- 新增跨模块边必须改白名单并更新守卫快照，成本高，能有效阻止随意耦合。
- `shared/` 的准入门槛需要持续守卫；单消费者组件应下沉回模块。
- 新增模块的完整步骤见 `AGENTS.md` §操作指南。

### References

- `AGENTS.md` — 代码组织、关键约束、Agent 协作（插件代理 + 文件所有权）
- `eslint.config.js` — `ALLOWED_CROSS_IMPORTS`
- `src/guards/eslintCrossImports.test.ts` / `src/features/eslint-guard-dependency-graph.test.ts`
- `docs/agents/MODULE_MAP.md`

## ADR-0003：progress store 单中枢，不拆分持久化写路径

- 状态：Accepted
- 日期：2026-11-04

### Context

`src/features/progress/store.ts` 同时承载 Streak / ELO / SRS / Emotion / Mentor 五大系统、QuickDrill 状态、训练记录索引与成就判定。历史上曾讨论按行数拆分该 store；但它同时是多个模块的写入汇合点，拆分持久化写路径会引入跨 store 一致性与迁移风险。

### Decision

- 保留单个 progress persist store 作为跨模块状态中枢；允许拆分 selector、hook、纯函数与展示组件，但**不拆分持久化写路径**。
- 任何持久化 schema 变更必须递增 `version` + 编写 `migrate`，并更新 `store.persist-shape.test.ts` / `store.migrate.test.ts`。
- 行数守卫将 `progress/store.ts` 登记为长期豁免（而非「Phase 2 拆分待执行」）；文件继续增长仍受 `maxLines` 棘轮约束。
- 行数守卫注释与 allowlist 的 reason 以本 ADR 为准（长期豁免，非待拆分）。
- 若未来确需拆分 store，必须新增 ADR 取代本决策，并给出跨 store 一致性、迁移与回滚方案。

### Consequences

- 单文件较大，但一致性优先于行数；代码评审应关注写入路径是否仍唯一。
- 新增跨模块状态必须经 progress 公开 API，不得在 feature store 中复制。
- 「不拆分」是显式决策，不再与历史补救计划中的「待拆分」表述冲突。

### References

- `AGENTS.md` — 跨模块状态集中管理
- `docs/TDD.md` §16 — 状态管理与 persist version 规则
- `src/guards/line-count-guard.test.ts` — 长期豁免登记
- 早期补救计划的讨论见 git 历史

## ADR-0004：Service Worker 全量预缓存与「当前 + 上一版」保留策略

- 状态：Accepted
- 日期：2026-11-07

### Context

原 `public/sw.js` 只预缓存 shell 三件套（站点根 / index.html / manifest.json），课程与页面 chunk 须访问后才进缓存：SW 安装完成后离线访问未访问过的路由仍然白屏。同时旧实现在 install 阶段跳过等待、activate 阶段立即删除全部旧缓存并接管所有标签页：每次部署后，保持打开的旧标签页懒加载旧 chunk 时本地缓存已删、GitHub Pages 上旧文件已 404，训练中断。用户已批准全量预缓存（构建产物估算 ~7MB），换取「首次打开后全路由离线可用」。

### Decision

- **构建期注入**：新增自研 Vite 插件 `scripts/sw-precache-plugin.ts`（零新依赖），在 `generateBundle`（post 顺序，确保收齐 index.html / CSS）收集全部构建产物与 public 文件，去重排序后取清单 JSON 的 sha256 前 8 位为 hash，替换 `public/sw.js` 模板的两个占位符并 emitFile 覆盖产出 `dist/sw.js`。
- **全量预缓存**：install 时 shell 三件套以 `cache:'reload'` 强制拉新，其余清单按 32 条/批串行 `addAll`，失败重试一次后抛出使 install 失败、下次导航重试（不容忍 404，容忍缺资源等于复现离线白屏）。
- **消除部署竞态**：新 SW 不跳过等待、不立即接管；旧标签页全部关闭后新 SW 才激活，期间旧标签页始终由旧 SW + 旧缓存服务。
- **缓存保留**：缓存名为 `poker-training-<版本号>-<清单hash>`（同版本重部署也会换名）；activate 经 `poker-training-meta` 缓存记录上一版，仅保留当前 + 上一版 + meta，删除其余 `poker-training-*` 缓存。
- **导航回写门槛**：network-first 导航仅在 `response.ok` 时回写 shell 缓存，防止把 Pages 404 响应缓存成离线首页。
- **资产匹配 `ignoreVary`**：模块脚本请求带 `Origin` 头而 `addAll` 预缓存请求没有，服务器响应带 `Vary: Origin`（vite preview / Pages CDN）时按默认 Vary 匹配会离线 miss；本分支只缓存同源 immutable 哈希资产，忽略 Vary 安全（浏览器实测发现的回归，由守卫锁定）。

### Consequences

- 正面：首次打开完成后台预缓存后，任何课程 / 训练路由离线可用；部署后旧标签页不再因 chunk 失效而中断；注入后的 sw.js 字节差异本身触发浏览器 SW 更新检测。
- 已接受代价：
  - 安装期后台下载全量产物（估算 ~7MB），弱网下首次安装耗时变长；install 失败由浏览器在下次导航时重试。
  - 默认延迟生效：未确认更新的旧标签页继续使用旧缓存，新版本在该站点所有标签页关闭后重开时生效（无需硬刷新或清缓存）；用户也可在页面提示下确认后让本页提前更新（见 ADR-0012）。
  - 旧标签页在线刷新拿到新 HTML 后若断网，其懒加载 chunk 存在缺口（旧标签页不刷新、由旧缓存服务旧 HTML 时无此问题）；接受该残余窗口。
  - 当前 + 上一版双份缓存约占两倍空间（估算 ~14MB），CacheStorage 配额充足。
- 更新交互见 ADR-0012：有新版本时页面提示，用户确认后发送 `SKIP_WAITING`，仅确认的本页刷新；ADR-0012 细化本 ADR 的「不跳过等待」措辞，未整体取代本 ADR（本 ADR 仍为 Accepted）。
- 后续约束：模板不变式、注入确定性与插件钩子由 `src/guards/swPrecache.guard.test.ts` 守护；dev 直接服务模板时降级为空清单 + `dev` hash，不污染生产缓存。若未来 Vite 升级改变 public 拷贝时序导致 emitFile 覆盖失效，备选方案为 closeBundle 直接写 outDir。

### References

- `docs/PRD.md` §5.20.2 / §6.6 — 离线可用与可靠性规格
- `docs/TDD.md` §12.2 — 缓存策略实现口径
- `README.md` §部署与回滚 — 发布后验证
- `scripts/sw-precache-plugin.ts` / `public/sw.js` — 实现
- `src/guards/swPrecache.guard.test.ts` — 守卫

## ADR-0005：学习完成语义单源与统一完成入口

- 状态：Accepted
- 日期：2026-11-29

### Context

训练、课程小测、重考与 SRS 复习此前分别编排训练记录、ELO、Emotion、Streak 和成就副作用。完成、通过、首次尝试、练习与复习口径分散，新增训练模块容易漏写某个系统，也使进度指标难以追溯。

### Decision

- 外部逐题学习统一调用 `progressCommands.recordLearningAnswer`，完成统一调用 `progressCommands.completeLearning`；训练日由 action 推导，禁止 feature 直接 `trainingEvents.emit`、`recordTrainingDay`、`updateElo`、`recordAnswer` 或 SRS 写命令。
- 协调器放在 progress 内部独立模块，不扩充单 store 持久化写路径；`answerKey` 必须含每次挂载/会话唯一 token，在有界运行态集合内只去重 StrictMode/effect 重放；有效 `TrainingRecord` 才发布事件并携带 `learningAction`。
- `learningSemantics.ts` 定义首考、练习、复习的副作用矩阵；重考记录真实学习会话，但 ELO/掌握度仍只认首次成绩；理论 Checkpoint 首轮只写 ELO 与错题 SRS；复习逐题只推进已有 SRS，会话冻结题目快照，完成后按 PRD 计入当日 Streak。
- 学习完成守卫与表驱动测试锁定入口和语义边界。

### Consequences

- 新增训练模块只需实现自身判分/SRS 构造，再调用统一完成入口。
- 统计记录可追溯到明确的学习动作，但理论重考现在也会生成训练记录，历史趋势会体现更多真实练习量。
- 不改变 persist schema；若未来需要拆 store，仍需新 ADR 与迁移方案。

### References

- `src/features/progress/utils/completeLearning.ts`
- `src/features/progress/utils/learningSemantics.ts`
- `src/guards/learningCompletion.guard.test.ts`
- `docs/TDD.md` §5.9

## ADR-0006：唯一发布门禁与 Pages 404/SW 回退契约

- 状态：Accepted
- 日期：2026-11-29

### Context

本地 `verify:e2e` 与 CI 的 E2E 类型/Lint 步骤不一致，且 `404.html` 在构建与 E2E 之后才生成，导致本地制品、预缓存清单与 Pages 部署产物不完全同源。

### Decision

- 本地、PR CI 与 main 部署统一调用 `verify:release`，失败即中止，不使用重试变绿。
- Vite 构建期生成与 `index.html` 完全一致的 `404.html`；Service Worker 显式排除 404，导航离线回退唯一固定为缓存的 `index.html`。
- 新增制品检查与发布守卫，锁定 404 同源、SW 占位符、清单资产存在、无 404/map/sw 混入预缓存。
- 浏览器 E2E 只运行 Chromium 桌面 + 移动视口；Service Worker 离线与升级仍限定 Chromium。

### Consequences

- 本地构建即可得到可部署 Pages 制品，发布门禁与 CI 同序列。
- 404 不占用预缓存；在线深链由 Pages 404 shell 承接，离线深链由 index fallback 承接。
- Chromium 桌面 / 移动视口 E2E 覆盖关键交互，但 PWA 安装、配额与真机兼容仍需设备验收。
- 回滚继续依赖 SW 当前+上一版策略，不启用 `skipWaiting/clients.claim`。

### References

- `scripts/verify-release.mjs`
- `scripts/spa-fallback-plugin.ts`
- `scripts/check-release.mjs`
- `src/guards/releasePipeline.guard.test.ts`
- `docs/TDD.md` §12 / §18

## ADR-0007：架构预算棘轮的指标分类、余量带与放宽流程

- 状态：Accepted
- 日期：2026-12-12

### Context

`architecture-budget.json` 是架构门禁自身的事实源，可在同一个 commit 里被放宽。实测自创建 commit `1ab7509`（2026-11-29）以来 5 次变更全部是上调、0 次收紧，与文件自述的「只允许在评审后收紧」矛盾。同时棘轮余量已被吃满：10 个 feature 模块中 9 个文件数余量为 0；33 条文件预算中 19 条 fan-out 余量为 0、4 条行数余量为 0。任何新增 import 或新增文件都会撞门禁，结构性改动事实上只能靠改预算通过，棘轮从护栏退化成天花板。

### Decision

- 指标分两类：**复杂度型**（`files[].maxLines`、`files[].maxFanOut`、`modules[].maxFiles`）增长即负债；**复用型**（`files[].maxFanIn`）随共享件被更多模块消费而天然增长。
- 批准上限移到独立台账 `architecture-budget.baseline.json`，预算与台账必须逐项相等；棘轮锁由 `scripts/check-architecture.mjs` 的 `evaluateRatchet` 与 `src/guards/architectureBudgetRatchet.guard.test.ts` 强制。
- 复杂度型放宽须先在本文件记 ADR 并同步台账；复用型上调须在台账登记新值 + `reason` + `date`，**不绑 commit**（避免守卫依赖 git 历史深度，浅克隆 / CI 下失效）。
- 授予一次性余量带：单文件行数 +5%、fan-out +10%、模块文件数 +10%（按实际值向上取整），仅补齐余量不足的条目，不回收既有已批准余量。余量带**用完即止**，不自动续期；再次放宽须新 ADR。
- 行数硬约束仍由 `src/guards/line-count-guard.test.ts` 的 allowlist（只减不增）独立把关，本决策不放宽该守卫。

### Consequences

- 预算文件不再能被同一 commit 静默放宽：放宽必须同时改台账，复杂度型还必须有 ADR。
- 结构改动获得明确余量，不再每次撞门禁；但余量是上限而非目标，接近上限需评审。
- 台账与预算构成双文件，双向校验（未同步收紧、缺项、多项、指标未声明）保证不漂移。
- 复用型登记只记原因与日期，追溯依赖 git 历史而非台账本身。
- 回收既有已批准余量需逐条评审下调，不在本决策范围内。

### References

- `architecture-budget.json` / `architecture-budget.baseline.json`
- `scripts/check-architecture.mjs` — `evaluateRatchet` / `loadBaseline`
- `src/guards/architectureBudgetRatchet.guard.test.ts`
- `src/guards/architectureBudget.guard.test.ts`
- `src/guards/line-count-guard.test.ts`

## ADR-0008：零后端下的内容效果盲区（接受并明确边界）

- 状态：Accepted
- 日期：2026-12-12

### Context

ADR-0001 确立纯前端、零后端、本地优先：所有数据只存在当前浏览器，无账号、无同步、无遥测。代价是**产品侧没有内容效果数据**——无法知道哪节课通过率低、哪道题错误率高、用户在哪一级流失。内容新鲜度目前靠 `contentOps.lastReviewed` 手工维护日期，课程优化排序靠人工判断（ICE）。数据丢失风险已有导出/导入兜底（设置页「数据管理」）。

### Decision

- 维持零后端，**不引入任何遥测、统计上报或匿名分析 SDK**：离线优先与隐私优先是本产品的既定价值，不为「拿数据」破例。
- 明确接受盲区：无法跨用户统计课时通过率、题目错误率、留存与流失；内容迭代继续依赖人工校对与作者自身使用反馈。
- 若未来确需度量，方向性约束为「本地聚合 + 用户主动导出」，而非服务端遥测；本决策**不实现**任何度量功能，只锁定方向。
- 重新评估的触发条件：内容规模超出单人可维护阈值、需要按效果对课程排序、出现真实的多设备同步需求，或需要账号/付费体系。触发时必须新增 ADR 取代 ADR-0001，并同步评估隐私与离线退化。

### Consequences

- 不因「缺数据」而新增功能；课程排序与返修继续走人工评审。
- 内容质量的保障手段是守卫（内容对齐、翻译新鲜度、题库审计）与人工校对日期，而非线上指标。
- 引入后端将同时带来运维、认证、隐私与成本负担，并破坏「打开即训练」体验——这是本决策保留的边界。

### References

- `docs/DECISIONS.md` ADR-0001（纯前端、零后端、本地优先）
- `src/features/strategy-academy/data/contentOps.ts` — 内容校对日期与出处登记
- `src/features/progress/components/settings/sections/DataSection.tsx` — 导出 / 导入 / 清除
- `docs/PRD.md` — 产品定位与范围

## ADR-0009：内容与代码的边界（数据层 TS 为源，不外置内容）

- 状态：Accepted
- 日期：2026-12-12

### Context

课程内容以 TS 数据文件存在（策略 / 理论 / 题库三个 data 目录约 4.6 万行），zh locale 是它的逐字镜像，en 是翻译。改一次正文要同步「数据 + zh JSON + en JSON」三处；内容更新必须走完整构建、发布与 Service Worker 预缓存（当前 dist 约 9.3MB、548 个 JS chunk）。曾评估把内容外置为运行时数据文件（JSON/JSONL + 版本清单 + 按需拉取），让内容更新不再触发代码发布。

### Decision

- 数据层 TS 仍是内容唯一事实源，**不外置为运行时数据文件**：在离线优先与全量预缓存契约下，外置会引入版本协商、缓存失效与离线缺口，复杂度与风险大于收益；当前内容规模仍在单人可维护范围内。
- zh 镜像由命令生成（`pnpm content:zh`），不再手改；en 保持人工翻译，由翻译新鲜度台账检测陈旧。
- 内容更新的发布成本通过**预缓存复用**降低（见后续 ADR），而不是通过内容外置。
- 重新评估的触发条件：内容体积导致首屏或预缓存超预算、内容更新频率高于发布频率，或需要非开发者参与内容生产。

### Consequences

- 改内容的固定流程：改数据 → `pnpm content:zh` → 改 en → `pnpm content:fingerprint` → 发布。
- 新增条目仍需一次性落位到对应 zh 文件（生成器与 contentAlignment 都会报出未落位条目）。
- 内容仍受发布流水线约束；zh 渲染依赖数据派生 key 的 `defaultValue`（守卫强制），因此 zh 镜像在运行时是冗余副本——这是后续可考虑退场的前提，但本决策不做退场。

### References

- `scripts/write-zh-mirror.mjs` / `src/i18n/zhContentMirror.test.ts` — zh 镜像生成器
- `scripts/generate-content-fingerprint.mjs` / `src/i18n/contentTranslationFingerprint.json` — 翻译新鲜度台账
- `src/guards/contentDefaultValue.guard.test.ts` — 数据派生 key 必须带 defaultValue
- `src/i18n/contentAlignment.test.ts` — zh 逐字镜像与 en 健康度

## ADR-0010：预缓存复用上一版哈希资产（ADR-0004 契约不变）

- 状态：Accepted
- 日期：2026-12-12

### Context

ADR-0004 确立 Service Worker 全量预缓存与「当前 + 上一版」保留策略。实现上每次发版都用新的缓存名（清单 hash）并对整份清单 `addAll`，导致用户每次发版重下全部产物（实测 dist 约 9.3MB、548 个 JS chunk）。Vite 产物文件名带内容 hash，URL 不变即内容不变，全量重下是纯浪费；而 public 文件（图标、manifest.json、cards 等）没有 hash，不能复用。

### Decision

- install 阶段先从上一版缓存复用 `/assets/` 下的哈希资产（URL 相同即内容相同），只对缺失项执行分批 `addAll`，重试语义不变。
- public 文件与 App shell 三件套**不复用**：shell 继续强制 `cache: 'reload'`，public 文件始终重新拉取，避免无 hash 资源长期滞留旧内容。
- 复用失败、上一版缓存不存在或缓存名与当前相同，一律退化为全量拉取，不使 install 失败。
- ADR-0004 的契约不变：仍然全量预缓存、仍然保留当前 + 上一版、不引入跳过等待 / 立即接管。

### Consequences

- 发版流量从「全量重下」降为「仅变更资产 + shell」；首次安装仍需全量下载。
- 上一版缓存成为复用来源，保留上一版的策略必须维持；删除上一版只退化为全量拉取，不影响正确性。
- 行为由 vm 沙箱守卫覆盖（复用 / 不复用 / 无上一版 / 复用失败退化）；真实浏览器离线行为仍以 e2e 为准。

### References

- `public/sw.js` — `reuseFromPrevious` / `readPreviousCacheName`
- `src/guards/swPrecache.guard.test.ts` — 模板不变式 + vm 沙箱行为自检
- `docs/DECISIONS.md` ADR-0004 — 全量预缓存与当前 + 上一版保留

## ADR-0011：两院收敛边界（组件 / hooks 收敛完成，store 与 types 不合并）

- 状态：Accepted
- 日期：2026-12-12

### Context

strategy-academy 与 theory-academy 长期平行演进：store / bootstrap / manifest / loaders / types / components / utils 各自一套（两院生产文件数以代码为准，不在文档硬编码）。2026-11 至 12 的重构已把共享 UI 与流程抽到 `src/shared/components/academy/*` 与 `src/shared/utils/academy*`。需要明确收敛到哪里为止，避免「为了对称而合并」带来 persist 迁移风险。

### Decision

- **组件与 hooks 继续收敛到 shared**，两院只保留薄包装（文案、路由与来源状态各自注入）；共享件准入仍由 `src/shared/admission-guard.test.ts`（≥2 消费者）与架构预算把关。
- **store 与 types 不合并**：progress / strategy / theory 各自独立 persist store，版本号以各 store 的 `version` 为准；合并 store 意味着持久化迁移，本仓库先例是「只追加、不迁移已发布 id」，不为此破例。
- 收敛完成的判定口径：跨院 components / hooks / utils 的成对相似度扫描（按归一化行集合的 Jaccard 相似度）。决策时实测 7493 个组合中仅 2 对 ≥0.6，且均为按约定保留的薄包装（`quizShuffle` ⇄ `quizOrder` 委托 `shared/utils/optionOrder`；`StrategyContentIssueReport` ⇄ `ContentIssueReport` 委托 `shared/components/academy/ContentIssueReportDialog`）；同名文件对仅 1 对 ≥0.5（两院 manifest 入口，0.50）。该实测为 2026-12-12 决策时快照，当前规模与文件数以代码为准。
- 不新增「相似度棘轮」守卫：现有 shared 准入与架构预算已覆盖反向扩散，避免为偶发相似引入脆弱门禁。

### Consequences

- 新增共享 UI 一律进 `src/shared/components/academy/*`，两院不再各自实现同一交互。
- 两院 store / types 继续各自演进，跨院只经 progress 公共入口与 academy 数据源 registry。
- 若未来确需合并 store，必须先出迁移方案并新增 ADR 取代本条。

### References

- `src/shared/components/academy/*`、`src/shared/utils/academy*`
- `src/shared/admission-guard.test.ts`
- `architecture-budget.json` / `architecture-budget.baseline.json`（ADR-0007）
- `AGENTS.md` §跨模块复用契约 — 学院共享组件 / 选项排序单源

## ADR-0012：构建元数据可追溯与用户确认的 Service Worker 更新

- 状态：Accepted
- 日期：2026-12-18
- 相关：部分细化 ADR-0004 / ADR-0010 的「不跳过等待」措辞；缓存复用的其余契约继续有效

### Context

旧版本逻辑直接把 `GITHUB_RUN_NUMBER` 当作部署序号，但它是每个 workflow 各自递增的运行号：PR CI 也读取它，同一提交的 CI 与部署构建版本不同，本地构建则永远保持基础版本，产物无法区分“本地开发”与“已部署”。`__APP_BUILD_INFO__` 只有 `version` / `builtAt`，问题报告无法定位对应提交和运行；e2e 夹具还重复实现了一份版本解析公式。另一方面，Service Worker 默认仅在全部旧标签页关闭后才激活，用户既不知道新版本已经就绪，也无法在当前页主动切换。

### Decision

- 部署序号只由 `.github/workflows/deploy.yml` 显式设置 `APP_BUILD_NUMBER: ${{ github.run_number }}`；`vite.config.ts` 统一调用 `src/shared/constants/app.ts` 的 `resolveBuildInfo()`。未设置的本地 / PR CI 构建带 `-dev` 后缀，稳定版序号累加 patch，预发布版序号追加在 prerelease 后，不回写 `package.json`；非法序号或基础版本让构建直接失败。`commitSha` / `runId` 取 GitHub 默认的 `GITHUB_SHA` / `GITHUB_RUN_ID`，`builtAt` 是构建开始时刻，三者只作诊断，不承担缓存失效或排序。
- Vite `define` 注入的 `__APP_BUILD_INFO__` 与 `build-info.json` 使用同一对象；`scripts/check-release.mjs` 校验产物的字段、semver、ISO 时间与 dev / 部署矛盾，e2e 升级夹具从产物读取版本并删除重复解析公式。`formatBuildDiagnostics()` 统一诊断文本：关于页展示 commit 短 SHA / run ID / 构建时间并可复制，内容纠错报告、备份导出与持久化失败下载载荷携带完整 `buildInfo`。
- Service Worker 继续不自动 `skipWaiting`、不 `clients.claim`：`src/app/serviceWorkerUpdate.ts` 在已有 controller 时对 waiting / installed 的新 worker 提示一次；用户点击「立即更新」才向 SW 发送 `SKIP_WAITING`，SW 的 message 监听仅收到该消息后调用 `self.skipWaiting()`，且仅确认的本页在 `controllerchange` 后刷新一次。在线或恢复可见时按 30 分钟节流调用 `registration.update()`；其他标签页不被强制刷新，保留旧标签页懒加载 chunk 的安全边界。
- ADR-0004 / ADR-0010 中“新 SW 不跳过等待 / 不立即接管”的语义细化为“不自动跳过等待”：仅用户确认后的显式消息可触发 `skipWaiting()`；全量预缓存、当前 + 上一版保留与哈希资产复用等条文不变。

### Consequences

- `-dev` 版本可横跨多次本地构建；部署序号与 run ID 只帮助定位，不驱动 SW 缓存名。同版本重部署的缓存失效仍依赖清单 hash。
- 更新不会静默打断正在学习或离线使用的页面，但需要用户点击才立即生效；未刷新的旧标签页仍可继续使用旧缓存，直到关闭或确认更新。
- 构建元数据成为可校验的发布制品；新增 i18n 文案与 toast 交互，相关守卫与单元测试覆盖非法构建参数、SW 消息协议、提示与节流行为。

### References

- `vite.config.ts`、`src/shared/constants/app.ts` — 版本与构建元数据单源
- `scripts/check-release.mjs`、`src/guards/releasePipeline.guard.test.ts` — 制品校验
- `e2e/fixtures/upgradeBuilds.ts` — 升级夹具读取产物版本
- `src/app/serviceWorkerUpdate.ts`、`public/sw.js`、`src/guards/swPrecache.guard.test.ts` — 受控更新与消息协议
- `docs/TDD.md` §12 — 静态构建输出与 PWA 缓存策略


## 新增决策模板

```md
## ADR-XXXX：<决策标题>

- 状态：Proposed | Accepted | Superseded | Deprecated
- 日期：YYYY-MM-DD
- 取代 / 被取代：<ADR 编号，可选>

### Context
为什么需要做这个决策？约束是什么？

### Decision
我们决定做什么？

### Consequences
正面 / 负面后果、后续约束、需要同步的文档与门禁。

### References
PRD / TDD / 代码 / 守卫 / 历史评审。
```
