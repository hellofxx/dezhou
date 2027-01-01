# 变更日志（CHANGELOG）

> 状态：Historical · 最后复核：2027-01-01
> 本文件归档德州扑克训练平台的版本演进，仅保留当月（2027-01）变更。
> 历史月份按 `docs/changelog/` 目录下的 YYYY-MM.md 归档；本地 `.archive/` 仅作备份，不入库、不作事实源。
> PRD.md 与 TDD.md 仅保留当前规格，执行历史统一汇集于此。
> 已归档：2026-12、2026-11、2026-10、2026-09、2026-08、2026-07

---

## [Unreleased]

### 2027-01-01 变更日志恢复按月归档

- **归档**：`docs/CHANGELOG.md` 仅保留当月（2027-01）变更；2026-11、2026-12 条目按原顺序拆入 `docs/changelog/YYYY-MM.md`，并从 git 历史恢复 2026-07 至 2026-10 归档。
- **规则同步**：`docs/README.md`、`AGENTS.md`、`README.md`、`CONTRIBUTING.md`、`docs/PRD.md` 更新 Historical 索引、月度归档维护与状态头口径；`docs:check` 继续跳过历史归档的状态、新鲜度与断链阻断。

### 2027-01-01 关系体检 CLI 启动优化

- **超时修复**：`scripts/audit-course-relations.mjs` 创建只读 Vite SSR 服务时不再加载 `vite.config.ts` 的应用插件，并关闭 HMR / 文件监听（`configFile: false` + `server: { middlewareMode: true, hmr: false, watch: null }`，显式保留 `@` → `src` 别名）；单次 CLI 调用由约 8–14 秒降至约 1–1.5 秒，默认并发全量测试下 `courseRelationAudit.script.test.ts` 不再超过 20 秒测试超时，输出与优化前一致，测试断言与子进程超时未放宽。
- **验证**：`pnpm test src/features/strategy-academy/utils/courseRelationAudit.script.test.ts` 7/7 通过（约 8 秒）；`pnpm verify` 613 测试文件 / 4801 用例通过（exit 0）；`pnpm verify:release` 全链通过（verify → typecheck:e2e → lint:e2e → build → release:check → size:check → test:e2e，E2E 36 用例通过，exit 0）。

### 2027-01-01 文档与代码事实对齐 + 学习闭环补口

- **文档纠偏（文档随代码）**：README / AGENTS / PRD / CONTRIBUTING / SECURITY / docs/README / .git-hooks/README 与 PR 模板统一 `verify` 口径为 `package.json` 的 9 步（含 `content:fingerprint:check`）；404.html 改述为 Vite 构建期 `spa-fallback-plugin` 生成；pre-commit 只跑 ESLint / `docs:check` / `agents:map:check`；根文档补齐状态头，`docs:check` 增加根文件状态头与拒绝 Snapshot 校验；Current 表补 CONTRIBUTING / SECURITY；DECISIONS 模板移到文末、ADR-0004 ↔ ADR-0012 交叉引用、ADR-0011 去掉硬编码版本与文件数、ADR-0003 注明守卫长期豁免；`onboarding` / `help-center` 补 store 豁免头注释；`line-count-guard` 与 `globals.css` 注释卫生。
- **TDD / DESIGN / PRD 事实对齐**：TDD 修正 worker 直接 import 评级、hand-history 真实导出、删除虚构 `TrainingModule`、manualChunks 七分支、persist v9→v10 / v10→v11 迁移、浅色白名单 3 项、`@import` 顺序、token 与微文字、14 个公式函数 / 81 条 contentOps / 谜题 BB 24 + 3Bet 21、目录计数、`isPositionUnlocked` 第三参、progress 四个公共子入口、调试解锁按语义层列调用点而不写死 9 处、coverage 单一 v8 配置等。DESIGN 对齐真实 token 名、椭圆牌桌 50%/50% 与移动 50%/40%、六项扁平导航与 00–04 眉标、激活态 / 折叠态、圆角实映射、情绪三列卡，以及面板 / 横幅 / 冻结卡 / 微文字 / 组件路径。PRD 将未落地的训练营通关、行政卡兑换、情绪长期历史 / 导出、偏差报告导出、层级动态推荐改为真实能力，写明单日心情自评、冻结卡自动合成、5 步 Onboarding、5 题迁移速训、章节目标必填 3–5 条、计算演练分题型容差、8 个 Level（L4 = 13 核心 + 4 Drill）与 SW 更新确认流程。
- **GTO 偏差报告学习出口**：新增 `shared/utils/gtoStreetLesson.ts`，`getGtoLessonIdForStreet` 统一按最差偏差街给出一门关联课程（翻前 → GTO 基础入门、翻牌 → 持续下注、其余 → 多街计划），`gto-simulator` 反馈与 `GtoDeviationPanel` 共用；偏差面板仅在存在可用偏差、平均 EV 损失 > 0 且最差决策损失 > 0 时显示 quiet 课程链接与模拟器练习链接，每手只给一门、不提供导出。
- **设置内重看新手引导**：`TrainingSection` 在训练偏好新增「重看新手引导」`SettingRow` + 确认 `Dialog`，直接调用 progress store 既有 `resetOnboarding`，仅重置 `onboarding`（重新走 5 步并重选每日目标），保留训练记录、ELO、复习队列、学院进度、牌局复盘与设置；不扩充 progress 公共 API。
- **课后迁移速训**：策略 `CourseDoneView` 与理论 `TheoryChapterDone` 新增可选 `onTransferPractice`，仅在非 Drill、通过 / 已掌握时以 quiet 按钮给出「5 题速训：换个情境检验」；`strategy-academy/utils/transferPractice.ts` 单源决定模式（翻前 → `range`，其余 → `mixed`）与 `/quick?quick=true&mode=…` 路由，`CourseView` / `TheoryChapterView` 负责接线；待复习不显示。
- **视觉与预算**：`MoodTracker` 选中态改为 8% 透底 + 2px 同色环（1px 边框 + 1px ring）+ 同色图标，无外发光，删除无消费方的 `.mood-btn`；`architecture-budget.json` / 台账登记 `button.tsx` `maxFanIn` 142→144（复用型，GTO 与设置页新增 Button 消费）。
- **测试与文档**：新增 / 更新 `transferPractice.test.ts`、`CourseView.transferPractice.test.tsx`、`TheoryChapterView.transferPractice.test.tsx`、`TrainingSection.test.tsx`、`GtoDeviationPanel.test.tsx`、`CourseDoneView.mastery.test.tsx`、`TheoryChapterDone.test.tsx` 等；TDD §5.6 / §16 / §20、PRD 5.7 / 5.10 / 5.19 / 5.21 / 5.23 / 5.24 / 5.27、DESIGN、根 AGENTS 与 `shared/AGENTS.md` 同批同步。
- **验证**：`pnpm verify` 通过（613 测试文件 / 4801 用例，默认并发，exit 0）；`pnpm verify:release` 全链通过（verify → typecheck:e2e → lint:e2e → build → release:check → size:check → test:e2e，E2E 36 用例通过，exit 0）。
