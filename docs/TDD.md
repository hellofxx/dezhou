# 德州扑克训练平台 — 技术设计文档 (TDD)

> 状态：Current · 最后复核：2027-01-01

## 1. 文档信息

| 字段 | 内容 |
|------|------|
| 文档版本 | 不单独维护；以文件头最后复核日期与 git 历史为准 |
| 作者 | 开发团队 |
| 最后复核 | 2027-01-01 |
| 状态 | Current；承接 PRD 职责分离回归（从 PRD 迁入 Streak/ELO/SRS/反馈补救/Drill 题库等技术实现细节） |

> **文档职责**：本文件描述技术实现细节（How）。产品规格见 `PRD.md`，版本演进与执行历史见 `CHANGELOG.md`。

### 相关文档

- `package.json` — 依赖与脚本配置
- `vite.config.ts` — 构建与开发服务器配置
- `tsconfig.json` — TypeScript 编译选项
- `public/manifest.json` — PWA 清单
- `components.json` — shadcn/ui 组件配置

---

## 目录

- [1. 文档信息](#1-文档信息)
- [2. 系统架构概述](#2-系统架构概述)
- [3. 项目结构](#3-项目结构)
- [4. 核心数据模型](#4-核心数据模型)
- [5. 模块设计](#5-模块设计)
- [6. 状态管理架构](#6-状态管理架构)
- [7. 路由与代码分割](#7-路由与代码分割)
- [8. 性能策略](#8-性能策略)
- [9. 持久化策略](#9-持久化策略)
- [10. 安全与数据保护](#10-安全与数据保护)
- [11. 测试策略](#11-测试策略)
- [12. 部署方案](#12-部署方案)
- [13. 扩展性设计](#13-扩展性设计)
- [14. 样式系统与主题](#14-样式系统与主题)
- [15. 技术设计决策索引](#15-技术设计决策索引)
- [16. 工程规范](#16-工程规范)
- [17. 课程区信息架构](#17-课程区信息架构)
- [18. 测试体系](#18-测试体系)

---

## 2. 系统架构概述

### 2.1 架构风格

本项目采用 **纯前端 SPA + Feature-First 模块化** 架构。无后端服务，所有数据存储在浏览器端（localStorage / IndexedDB），所有计算在客户端完成。

### 2.2 架构图

```
┌──────────────────────────────────────────────────────────────┐
│                        Browser (PWA)                         │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌──────────┐   React Router v7   ┌──────────────────────┐  │
│  │ AppLayout│─────────────────────│  Lazy-loaded Pages   │  │
│  │ Sidebar  │   <Outlet/>         │  (code-split per     │  │
│  │ MobileNav│                     │   route)             │  │
│  └──────────┘                     └──────────────────────┘  │
│        │                                      │              │
│        ▼                                      ▼              │
│  ┌─────────────────────────────────────────────────────┐     │
│  │              Feature Modules                      │     │
│  │  ┌───────────┐ ┌──────────┐ ┌───────────────┐      │     │
│  │  │ Range     │ │ Pot Odds │ │ GTO Simulator │      │     │
│  │  │ Trainer   │ │ Calc     │ │               │      │     │
│  │  └───────────┘ └──────────┘ └───────────────┘      │     │
│  │  ┌───────────┐ ┌──────────────────────┐            │     │
│  │  │ Hand      │ │ Progress Tracking    │            │     │
│  │  │ History   │ │ (事件总线聚合)        │            │     │
│  │  └───────────┘ └──────────────────────┘            │     │
│  │  ┌───────────────┐ ┌────────────────┐              │     │
│  │  │ Strategy      │ │ Puzzle Trainer │              │     │
│  │  │ Academy       │ │                │              │     │
│  │  └───────────────┘ └────────────────┘              │     │
│  │  ┌───────────────┐ ┌────────────────┐              │     │
│  │  │ Theory        │ │ Onboarding     │              │     │
│  │  │ Academy       │ │                │              │     │
│  │  └───────────────┘ └────────────────┘              │     │
│  │  ┌───────────────┐                                 │     │
│  │  │ Help Center   │                                 │     │
│  │  │ (静态教程)    │                                 │     │
│  │  └───────────────┘                                 │     │
│  └─────────────────────────────────────────────────────┘     │
│        │                                                       │
│        ▼                                                       │
│  ┌─────────────────────────────────────────────────────┐     │
│  │         Cross-Module Systems (跨模块系统)            │     │
│  │   Streak / ELO / SRS / Emotion / Mentor             │     │
│  └─────────────────────────────────────────────────────┘     │
│        │                  │                  │               │
│        ▼                  ▼                  ▼               │
│  ┌──────────┐   ┌────────────────┐   ┌────────────┐         │
│  │  Zustand  │   │ completeLearning │   │ Web Worker │         │
│  │  Stores   │   │ (事件总线)     │   │ (GTO计算)  │         │
│  └──────────┘   └────────────────┘   └────────────┘         │
│        │                  │                                  │
│        ▼                  ▼                                  │
│  ┌──────────┐   ┌────────────┐                               │
│  │ localStorage│ │ IndexedDB │                               │
│  │ (设置/摘要) │ │ (手牌历史) │                               │
│  └──────────┘   └────────────┘                               │
└──────────────────────────────────────────────────────────────┘
```

### 2.3 技术栈选型

| 技术 | 版本 | 选型理由 |
|------|------|----------|
| React | ^19.2.7 | 最新 React 19，支持 Concurrent Features、use() hook |
| Vite | ^8.1.5 | 极速 ESM 开发服务器，HMR 即时生效 |
| TypeScript | ^7.0.2 | 严格类型检查，`noUncheckedIndexedAccess` 保障安全 |
| Zustand | ^5.0.14 | 轻量状态管理（<1KB），原生支持 selector 精确订阅和 persist 中间件 |
| Tailwind CSS | ^4.3.3 | 原子化 CSS，Vite 插件集成，零运行时开销 |
| shadcn/ui (Radix) | Radix 原语 | 无障碍组件基础，CVA 样式变体 |
| React Router | ^7.18.1 | v7 data router，支持 createBrowserRouter |
| Recharts | ^3.9.2 | 声明式 React 图表库，用于数据可视化 |
| Framer Motion | ^12.42.2 | 声明式动画库，页面切换动效 |
| i18next | ^26.3.6 | 国际化方案，支持中英文切换 |
| Lucide React | ^1.25.0 | 轻量图标库，tree-shakable |
| pnpm | 以 `package.json` 的 `packageManager` 字段为准 | 快速、磁盘友好的包管理器 |

---

## 3. 项目结构

```
src/
├── app/                          # 应用层
│   ├── providers.tsx             # 全局 Provider 组合
│   └── routes.tsx                # 路由配置（React Router v7）
│
├── features/                     # 功能模块（Feature-First）
│   ├── range-trainer/            # 范围训练模块
│   │   ├── components/           # UI 组件（RangeCell 不是组件，而是 types.ts 的 RangeCell 类型）
│   │   ├── hooks/                # useQuizEngine / useRangeVariantSync / useTimer
│   │   ├── utils/                # presetI18n / questionGenerator / quizResultDetails / rangeCombos（handClassifier 源码在 shared/utils，模块内仅保留测试）
│   │   ├── constants.ts          # 预设范围常量
│   │   ├── index.ts              # 公共导出
│   │   ├── store.ts              # Zustand store
│   │   └── types.ts              # 模块类型
│   │
│   ├── pot-odds/                 # 赔率计算模块
│   │   ├── components/           # UI 组件
│   │   ├── hooks/                # 计算 hooks（useOddsCalculation）
│   │   ├── utils/                # oddsMath / oddsSrs / pokerMath / quizOrder（薄包装 shared 选项排序）
│   │   ├── constants.ts          # 默认状态常量
│   │   ├── index.ts
│   │   ├── store.ts
│   │   └── types.ts
│   │
│   ├── gto-simulator/            # GTO 模拟器模块
│   │   ├── components/           # UI 组件
│   │   ├── hooks/                # 场景引擎 hooks（2个）
│   │   ├── utils/                # 策略比较工具
│   │   ├── data/                 # 预计算策略数据（JSON）
│   │   │   ├── preflop-ranges.json
│   │   │   └── postflop-ranges.json
│   │   ├── index.ts
│   │   ├── store.ts
│   │   └── types.ts
│   │
│   ├── hand-history/             # 手牌历史模块
│   │   ├── components/           # UI 组件
│   │   ├── hooks/                # 回放 hook
│   │   ├── parsers/              # 多格式解析器
│   │   │   ├── common.ts         # 公共解析工具（detectFormat / parseCardString）
│   │   │   ├── gg-poker.ts       # GGPoker 格式
│   │   │   ├── partypoker.ts     # PartyPoker 格式
│   │   │   └── pokerstars.ts     # PokerStars 格式
│   │   ├── utils/                # 手牌标记工具
│   │   ├── index.ts
│   │   ├── store.ts              # IndexedDB 持久化 store
│   │   └── types.ts
│   │
│   └── progress/                 # 进度追踪模块
│       ├── components/           # UI 组件（按功能分组；顶层有 PersistErrorNotice.tsx，无 Dashboard.tsx）
│       │   ├── dashboard/        # ModuleGrid / ModuleStatsPanel / ModuleStatsPage / AccuracyChart
│       │   ├── stats/            # GTOStatsPage / RangeStatsPage / WeaknessAnalysis / DifficultyIndicator
│       │   ├── streak/           # StreakTracker / StreakCelebration / StreakRail
│       │   ├── achievement/      # AchievementWall / DailyChallenge / Leaderboard
│       │   ├── gate/             # OnboardingGate / SessionLimitGuard / TiltWarning / DownswingAlert
│       │   ├── settings/         # SettingsPage / MoodTracker
│       │   ├── srs/              # SpacedRepetitionPanel / ReviewSession / ReviewSummaryStat
│       │   ├── celebration/      # MilestoneCelebrationHost / RankUpCelebration
│       │   ├── training/         # DailyTrainingPlan / FeltArena
│       │   └── replay/           # ProgressReplay / ProgressPage
│       ├── data/
│       │   ├── achievements.ts   # 成就定义数据
│       │   └── moduleLabels.ts   # 模块标签
│       ├── hooks/                # 统计与公共数据源 hooks（useProgress / useAcademyDataSource / useDirectReviewOpen / useModuleLabel / useReviewSessionResume / useTheoryPlanRevision）
│       ├── utils/                # 聚合/连击/每日计划/迁移等纯函数（25 个非测试文件；SM-2 调度在 shared/utils/spacedRepetition.ts，本模块无 spacedRepetition.ts）
│       │   ├── statsAggregator.ts
│       │   ├── streakCalc.ts
│       │   ├── dailyTrainingMix.ts   # 每日复习/新题混合
│       │   └── completeLearning.ts / learningSemantics.ts   # 学习完成协议与副作用语义单源
│       ├── index.ts
│       ├── store.ts              # persist（version 以 store.ts 配置为唯一事实源）
│       └── types.ts
│
│   ├── onboarding/                # 新手引导模块
│   │   ├── components/            # 引导步骤组件
│   │   ├── data/                  # 定位测试题库
│   │   ├── index.ts
│   │   └── types.ts
│   │
│   ├── puzzle-trainer/            # 扑克谜题模块
│   │   ├── components/            # 谜题界面组件
│   │   ├── data/                  # 题库（dailyPuzzles / puzzleBank / rushQuestions）
│   │   ├── hooks/                 # usePuzzleEngine
│   │   ├── utils/                 # dateSeed / optionOrder
│   │   ├── index.ts
│   │   ├── store.ts               # persist（version 以 store.ts 配置为唯一事实源）
│   │   └── types.ts
│   │
│   ├── strategy-academy/          # 策略学院模块
│   │   ├── components/            # 课程组件 + drills/（含 ChoiceDrillRenderer.tsx）
│   │   ├── data/                  # courses.ts（re-export 兼容层）/ learningTracks / levels/ / localLessons/ / opponentProfiles
│   │   │                          # lessons/ 目录：variants/standard/standardLevel1.ts ~ standardLevel8.ts（L4 即 standardLevel4.ts，17 门 = 13 门核心课 l4-* + 4 门 drill：drill-l4-range-id / drill-l4-ev / drill-l4-gto / drill-l4b-frequency）
│   │   ├── hooks/
│   │   ├── utils/
│   │   ├── index.ts
│   │   ├── store.ts               # persist（version 以 store.ts 配置为唯一事实源）
│   │   └── types.ts
│   │
│   ├── theory-academy/            # 理论学院模块（2026-07 新增，设计见 5.8b）
│   │   ├── components/            # TheoryHome / TheoryChapterView / TheoryQuiz / TheoryLadder / PracticeBridgeCard 等
│   │   ├── data/                  # levels/（index.ts 兼容层 + variants/ 三变体子目录 + theoryIntegrity.test.ts）
│   │   ├── hooks/                 # useTheory
│   │   ├── utils/                 # theoryProgress（纯函数）/ quizOrder（选项排序薄包装，委托 shared/utils/optionOrder）/ getLevelTargetChapter
│   │   ├── index.ts
│   │   ├── store.ts               # persist（version 以 store.ts 配置为唯一事实源）
│   │   └── types.ts
│
│   ├── help-center/               # 帮助中心模块（静态教程页，无 store）
│   │   ├── components/            # HelpHome / HelpArticle / QuickStartPath / FaqAccordion / ModuleEntryCard
│   │   ├── data/                  # helpContent.ts（纯 i18n key 数据）+ helpContent.integrity.test.ts
│   │   ├── index.ts
│   │   └── types.ts
│
├── shared/                       # 共享层（准入守卫 src/shared/admission-guard.test.ts：0 消费失败 / 1 消费须 baseline）
│   ├── components/               # 通用组件（按语义域分层；本目录豁免行数限制）
│   │   ├── ui/                   # vendored shadcn 基础件（button / card / dialog / input / textarea / progress / select / toast / tooltip）+ focusRing 单源；豁免 ≥2 但仍禁 0 消费
│   │   ├── poker/                # 扑克领域组件（Card / CardBack / CardSVG / Chip / HandDisplay / PositionBadge / VariantGlyph / OpponentGlyph）
│   │   ├── quiz/                 # QuizCard + quizCardModel（range-trainer / onboarding 专用）
│   │   ├── feedback/             # 决策反馈与结果页（DecisionAnalysis / GradeIcon / MobileFeedbackSheet / RelatedLessonChip（onOpen 注入路由）/ TryAgainButton / EmptyState / LoadingState / ComparisonView / ResultSlip / ResultHeader / ResultActions）
│   │   ├── academy/              # 学院共享组件（AcademyBridgeCard / AcademyMasteryCard / AcademyVariantRuleCard / AcademySearchShell / AcademyBookmarksPanel / AcademyNotesPanel / ContentIssueReportDialog / AcademyReadingPlane / FormulaDerivation / AcademyTakeawayCard / AcademyPeek / AcademyMistakeReview / AcademyStickyCta）+ ContentBlocks + index.ts（唯一 facade）
│   │   ├── data-display/         # 数据展示（ProgressBar 为 ui/progress 薄包装 / ProgressRing 具名导出 / StatCard 含 xl/solid）
│   │   ├── system/               # ErrorBoundary（全局错误兜底整页视图）
│   │   └── layout/               # BackLink（返回入口统一）/ SectionLabel（section/panel 标题统一；TableRail 等应用外壳在 src/layouts/）
│   ├── data/
│   │   └── opponentProfiles.ts   # 跨模块对手画像数据（gto-simulator / strategy-academy 消费）
│   ├── constants/
│   │   ├── app.ts                # 应用常量
│   │   ├── headsUpRules.ts       # 单挑翻前/翻后行动方向单源
│   │   ├── mentorStyles.ts       # 导师文案模板（MENTOR_FEEDBACK_TEMPLATES / renderMentorFeedback）
│   │   └── poker.ts              # 扑克常量（花色/牌面/总数）
│   ├── stores/
│   │   ├── debugMode.ts          # 调试解锁 store（persist name=poker-debug-mode）
│   │   ├── handHistoryDatabase.ts # 牌局 IndexedDB 唯一契约
│   │   └── achievementRegistry.ts / academyDataSourceRegistry.ts / theoryDataSourceRegistry.ts
│   ├── hooks/
│   │   ├── useIsMobile.ts
│   │   └── useRovingGridNav.ts
│   ├── types/                    # 跨模块类型（无汇总 barrel，统一深路径导入）
│   │   ├── action.ts / common.ts / poker.ts / position.ts
│   │   ├── decisionFeedback.ts   # 五级反馈类型与辅助函数
│   │   ├── elo.ts / mentor.ts / opponent.ts / quiz.ts / training.ts
│   │   ├── academy.ts / academyDataSource.ts / achievementDataSource.ts
│   │   ├── theoryDataSource.ts
│   │   └── variantRules.ts
│   └── utils/                    # 纯函数（无 index.ts barrel，统一深路径导入）
│       ├── cn.ts / formatters.ts / toLocalDateKey.ts
│       ├── deck.ts / handClassifier.ts / rangeParser.ts
│       ├── seededShuffle.ts      # 种子洗牌与数值判定底座（Mulberry32 / FNV-1a / isNumericOptionSet / isDigitBearingOptionSet）
│       ├── optionOrder.ts        # 选项排序策略唯一实现（numeric / shuffle / action / conditional）
│       ├── academyQuizBank.ts / academyQuizDraw.ts / academySrs.ts / academyVariantRules.ts
│       ├── motion.ts             # MOTION_DURATION / MOTION_EASE / 预置 variants
│       ├── spacedRepetition.ts   # SM-2 间隔重复调度
│       ├── localStorageStub.ts   # 测试桩（按测试消费者计数豁免）
│       └── persistShape.ts       # 测试桩（同上）
│
├── i18n/                         # 国际化
│   ├── config.ts                 # i18next 配置
│   ├── moduleRegistry.ts         # 模块注册表（I18nModuleKey / ALL_MODULES / loadModule 唯一契约源）
│   ├── preload.ts                # core 模块预加载
│   └── locales/
│       ├── zh/<module>.json      # 中文翻译（按模块拆分）
│       └── en/<module>.json      # 英文翻译（按模块拆分）
│
├── layouts/                      # 布局组件
│   ├── AppLayout.tsx             # 主布局（侧边栏 + 内容区）
│   ├── BlankLayout.tsx           # 空白布局（全屏训练）
│   └── MobileNav.tsx             # 移动端底部导航
│
├── fonts/                        # 自托管字体源（woff2，经 globals.css @font-face 引入）
│
├── guards/                       # 全局不变式测试（跨模块 / 全仓范围）
│   ├── README.md                 # 守卫清单与新增全局守卫的约定
│   ├── designTokenGuard.test.ts  # 源码层反霓虹 / 纯黑白
│   ├── designTokenCssGuard.test.ts # CSS 面填充合规
│   ├── dealerSlip.contrast.test.ts # 纸条 WCAG AA 对比度
│   ├── eslintCrossImports.test.ts  # 跨模块导入白名单快照
│   ├── huPositionOrderGuard.test.ts # 单挑位置方向零容忍
│   ├── rangePresetGtoConsistency.test.ts # preset 与 GTO JSON 一致性
│   └── line-count-guard.test.ts  # 单文件行数硬约束
│
├── test-utils/                   # 测试专用工具（不进运行时 bundle）
│   └── a11y.ts                   # 组件级 axe harness（jsdom）
│
├── styles/
│   ├── globals.css               # 样式入口：@import tailwindcss + 顺序分片 import + @theme
│   ├── tokens.css                # :root 暗色 token（色彩实现权威）
│   ├── base.css                  # 基础层 / focus / reduced-motion
│   ├── components-*.css          # 组件类分片（按级联顺序）
│   ├── light-theme.css           # 浅色主题 token 与物理物件
│   ├── responsive.css            # 全局移动端覆盖
│   └── fonts.css                 # @font-face 自托管字体
│
├── App.tsx                       # 根组件
├── main.tsx                      # 入口文件
└── vite-env.d.ts                 # Vite 类型声明
```

### 3.1 目录职责

| 目录 | 职责 |
|------|------|
| `app/` | 应用级配置：路由定义、全局 Provider |
| `features/` | 按功能拆分的独立模块，每个模块包含完整的 components/hooks/utils/store/types |
| `shared/` | 跨模块共享的类型、组件、工具函数、常量、事件总线 |
| `i18n/` | 国际化资源与配置 |
| `layouts/` | 页面级布局组件 |
| `styles/` | 全局样式、CSS 自定义属性 |
| `guards/` | 全局不变式测试（跨模块 / 全仓范围）；新增全局守卫放此处，清单见 `src/guards/README.md` |
| `test-utils/` | 测试专用工具（a11y harness 等），仅被测试文件引用，不进运行时 bundle |
| `fonts/` | 自托管字体源（woff2），由 `styles/fonts.css` 的 `@font-face` 引入（入口 `globals.css` 引入该分片） |

### 3.2 模块间依赖规则

1. **Feature 模块间不直接依赖** — 通过 `features/progress/utils/completeLearning.ts` 内部事件总线与 `completeLearning` 公共命令通信
2. **Feature → Shared** — 所有 feature 模块可引用 shared 中的类型、组件、工具
3. **Shared 不依赖 Feature** — shared 层不引入任何 feature 模块代码
4. **Layouts 仅依赖 Shared** — 布局组件不直接引用 feature 内部
5. **App 层** — 通过 `React.lazy` 动态导入 feature 页面组件

### 3.3 共享层材质与交互基础设施

- **移动端反馈 Sheet**：`MobileFeedbackSheet` 由 Radix Dialog 承载（焦点陷阱 / Escape 关闭 / 关闭后焦点归还 / 背景滚动锁），内容面为 `.dealer-slip` 纸张（DESIGN.md §1.5 材质契约 / §5.23 / §13.7.2），入场 300ms、退场 200ms 由 `components-core.css` 的 `[data-state]` keyframes 驱动（未启用 tailwindcss-animate，`animate-in` 系列类属空操作）。
- **网格键盘导航**：`shared/hooks/useRovingGridNav` 取代已删除的 `useGridKeyboardNav`——整张网格只有一个 Tab 停靠点（13×13 网格 169 → 1，三处消费方合计 3），方向键按 `columns` 跨行移动、Home / End 到首尾，Enter / Space 触发 `onSelect`；消费方为 RangeGrid / StrategyMatrix / ConceptGraph，兼容 SVG 项。
- **纸张作用域**：`.dealer-slip` 在自身作用域内把 ink / brass / 语义 / 表面 token 重锚为 §2.6 的 paper 值（canonical 与 globals.css alias、Tailwind `@theme` 颜色别名一并覆盖），纸面内禁止沿用暗色房间的亮阶色；层级取 z-index 100（§6.4），与弹窗 / Modal / 下拉菜单同层。

---

## 4. 核心数据模型

### 4.1 扑克领域模型

```typescript
// 花色枚举
export enum Suit {
  Hearts = 'hearts',
  Diamonds = 'diamonds',
  Clubs = 'clubs',
  Spades = 'spades',
}

// 牌面值枚举（2-14，14=Ace）
export enum Rank {
  Two = 2, Three = 3, Four = 4, Five = 5, Six = 6,
  Seven = 7, Eight = 8, Nine = 9, Ten = 10,
  Jack = 11, Queen = 12, King = 13, Ace = 14,
}

// 一张扑克牌
export interface Card {
  suit: Suit;
  rank: Rank;
}

// 公共牌（翻牌3张 + 转牌1张 + 河牌1张）
export interface Board {
  flop: [Card, Card, Card];
  turn: Card | null;
  river: Card | null;
}

// 手牌（2张）
export type HoleCards = [Card, Card];

// 手牌类型分类
export type HandCategory = 'pair' | 'suited' | 'offsuit';

// 规范手牌表示（169种之一）如 "AKs", "QQ", "JTo"
export type HandNotation = string;

// 牌型等级
export enum HandRank {
  HighCard = 1, OnePair = 2, TwoPair = 3, ThreeOfAKind = 4,
  Straight = 5, Flush = 6, FullHouse = 7, FourOfAKind = 8,
  StraightFlush = 9, RoyalFlush = 10,
}

// 牌型判定结果
export interface HandResult {
  rank: HandRank;
  name: string;
  cards: Card[];
  score: number;
}

// 范围动作
export type RangeAction = 'raise' | 'call' | 'fold';

// 范围条目
export interface RangeEntry {
  hand: HandNotation;
  action: RangeAction;
  frequency?: number;
}
```

### 4.2 动作模型

```typescript
// 玩家动作类型
export enum ActionType {
  Fold = 'fold',
  Check = 'check',
  Call = 'call',
  Raise = 'raise',
  AllIn = 'all-in',
}

// 一个完整的动作
export interface PlayerAction {
  type: ActionType;
  amount?: number;       // **to 金额**（该动作后玩家在本街的累计投入），非增量
  playerIndex: number;   // 玩家座位索引
  timestamp?: number;    // 时间戳（用于回放）
}

// 金额口径契约（hand-history，事实源：src/features/hand-history/types.ts + parsers/common.ts）：
// - 解析层：各平台解析结果必须经 `normalizeToAmounts(actions)` 归一——Call 累加至 to、
//   Raise / AllIn 取历史最大投入、Fold / Check 原样透传；强制盲注（posts）归为 Call
// - 归一按街调用（每街起始 invested 归零），禁止跨街累计
// - 回放层：筹码扣减用 `delta = max(0, to - 已投入)`、底池累加同一 delta，街级投入取 max(已投入, to)
// - UI 层：Call 动作显示**增量**（to - 该玩家街内已投入），避免 "call $6" 实为补 $2 的误导

// 下注尺寸类型
export type BetSizing = 'min' | 'half-pot' | 'pot' | 'custom';

// 决策（用户在训练中的选择）
export interface Decision {
  action: ActionType;
  amount?: number;
}

// 决策评级（五级分类，对标 GTO Wizard）
export type DecisionGrade = 'best' | 'correct' | 'inaccuracy' | 'wrong' | 'blunder';

// 决策反馈（对比结果）
export interface DecisionFeedback {
  grade: DecisionGrade;        // 五级评级
  evLoss: number;              // EV 损失（BB/100）
  correctAction: Decision;     // GTO 最优动作
  explanation: string;         // 反馈文案
  relatedLessonId?: string;    // 关联课程 ID（wrong / blunder 级别建议填写）
}

// 说明：DecisionFeedback 与 DecisionGrade 定义在 src/shared/types/decisionFeedback.ts
// 配套辅助函数：
// - GRADE_THRESHOLDS：best=0 / correct=0.5 / inaccuracy=2 / wrong=5 / blunder=Infinity（BB/100）
// - calculateGrade(evLoss)：根据 EV 损失返回对应 DecisionGrade；边界归入更严重等级（v2.1 修正）
//     · evLoss <= 0 → 'best'
//     · evLoss < 0.5 → 'correct'
//     · evLoss <= 2 → 'inaccuracy'   （旧版 <2 已修正为 ≤2）
//     · evLoss <= 5 → 'wrong'         （旧版 <5 已修正为 ≤5）
//     · evLoss > 5 → 'blunder'
// - GRADE_DISPLAY_CONFIG：五级显示配置（color / textColor / 图标 / i18n titleKey）
//     · v1.3.2 牌室化：color 字段引用 components-core.css（globals.css 的 @import 分片）的 `.grade-best`~`.grade-blunder` 类（样式唯一事实源，
//       苔藓绿/黄铜/陶土红低透底 + 左侧色条），textColor 为 --poker-* token 文字色；
//       禁止 Tailwind 霓虹调色板类（§14.4 反 SaaS 饱和色禁令）与纯白文字
// - migrateGrade(oldGrade)：将旧三级值（optimal/acceptable/error）映射为新五级值
// - buildDecisionFeedback({ isCorrect, evLoss?, correctAction, explanation?, relatedLessonId? })：构造助手
//     · v2.1 修正：内部统一调用 calculateGrade(evLoss) 分级，避免 isCorrect 掩盖真实 EV 损失
```

### 4.3 训练模型

```typescript
// 训练会话状态
export type SessionStatus = 'idle' | 'running' | 'paused' | 'completed';

// 训练模式
export type TrainingMode = 'learn' | 'quiz' | 'practice';

// 难度级别
export type Difficulty = 'beginner' | 'intermediate' | 'advanced';

// 训练结果
export interface TrainingResult {
  sessionId: string;
  module: string;
  totalQuestions: number;
  correctAnswers: number;
  accuracy: number;
  averageTime: number;   // 平均每题用时（秒）
  timestamp: number;
  details: QuestionResult[];
}

// 单题结果
export interface QuestionResult {
  question: string;
  isCorrect: boolean;
  timeTaken: number;     // 用时（毫秒）
  userAnswer: string;
  correctAnswer: string;
  topic?: string;            // 可选主题标识，用于跨模块弱项派生
  relatedLessonId?: string;  // 可选关联课程，供训练→课程推荐
}

// 训练记录（持久化）
export interface TrainingRecord {
  id: string;
  module: 'range-trainer' | 'pot-odds' | 'gto-simulator' | 'strategy-academy' | 'puzzle-trainer' | 'hand-history' | 'theory-academy';
  mode: string;
  result: TrainingResult;
  createdAt: number;
}
```

### 4.4 场景模型

```typescript
// GTO 场景定义
export interface Scenario {
  id: string;
  name: string;
  description: string;
  gameType: GameType;
  stakes: Stakes;
  effectiveStack: number;       // 有效筹码（BB）
  position: Position;
  playerCount: number;
  street: 'preflop' | 'flop' | 'turn' | 'river';
  board?: Board;
  potSize: number;
  previousActions: PreviousAction[];
  heroHand: [Card, Card];
  difficulty: Difficulty;
}

// GTO 策略数据（预计算）
export interface GTOSpot {
  scenarioKey: string;
  handStrategies: Record<HandNotation, HandStrategy>;
}

// 手牌策略（频率分布）
export interface HandStrategy {
  fold: number;                 // 0-1 频率
  call: number;
  raise: number;
  raiseAmount?: number;         // 加注大小（BB）
}

// GTO 决策记录
export interface GTODecision {
  scenarioId: string;
  userAction: Decision;
  gtoStrategy: HandStrategy;
  evLoss: number;               // EV损失（BB/100）
  isOptimal: boolean;
  timeTaken: number;
}
```

### 4.5 牌局模型

```typescript
// 玩家信息
export interface Player {
  id: number;
  name: string;
  position: Position;
  seatNumber: number;
  stack: number;
  holeCards?: HoleCards;
}

// 完整牌局历史
export interface HandHistory {
  id: string;
  site: 'pokerstars' | 'ggpoker' | 'partypoker' | 'manual';
  handNumber: string;
  timestamp: number;
  gameType: string;
  stakes: Stakes;
  players: Player[];
  board: Card[];
  streets: {
    preflop: PlayerAction[];
    flop: StreetActions;
    turn: StreetActions;
    river: StreetActions;
  };
  pot: number;
  winner?: { playerId: number; amount: number; hand?: string };
  annotations: Record<string, string>;
}

// 回放状态
export interface ReplayState {
  currentStreet: 'preflop' | 'flop' | 'turn' | 'river' | 'showdown';
  currentActionIndex: number;
  isPlaying: boolean;
  playbackSpeed: number;
  visibleCards: Card[];
  playerStacks: number[];
  currentPot: number;
}
```

### 4.6 对手形象与游戏上下文

```typescript
// 对手形象
interface OpponentProfile {
  id: string;
  name: string;
  type: 'TAG' | 'LAG' | 'NIT' | 'CALLING_STATION' | 'MANIAC' | 'UNKNOWN';
  vpip: number;
  pfr: number;
  aggressionFactor: number;
  tendencies: string[];
  counterStrategy: string[];
}

// 游戏上下文（筹码量与下注尺度）
interface GameContext {
  effectiveStack: number; // BB
  potSize: number;
  betSizes: BetSize[];
}

type BetSize = '1/3' | '1/2' | '3/4' | 'pot' | 'overbet';
```

### 4.7 复习与推荐

```typescript
// 间隔复习项
interface ReviewItem {
  id: string;
  module: string;
  content: string;
  interval: number; // 天
  easeFactor: number;
  nextReviewDate: string;
  repetitions: number;
}

// 每日推荐
interface DailyRecommendation {
  id: string;
  type: 'training' | 'review' | 'lesson';
  title: string;
  description: string;
  module: string;
  priority: number;
  route: string;
}
```

---

## 5. 模块设计

### 5.1 Range Trainer（范围训练）

**模块职责**：帮助玩家记忆不同位置的标准起手牌范围，通过学习和测验两种模式巩固知识。

**内部结构**：
| 层 | 文件 | 职责 |
|----|------|------|
| components | RangeTrainerHome, RangeGrid, RangeSelector, TrainingSession 等（`RangeCell` 是 `types.ts` 的数据类型，不是组件） | 13×13 网格渲染、学习/测验界面 |
| hooks | useQuizEngine / useRangeVariantSync / useTimer 3 个 | 测验引擎 / 变体同步 / 计时器 |
| utils | presetI18n / questionGenerator / quizResultDetails / rangeCombos 4 个（handClassifier 源码在 shared/utils，模块内仅保留测试） | 预设文案 i18n、出题、结果明细、范围组合与占比换算 |
| store | store.ts | 学习状态 + 测验状态管理 |
| constants | constants.ts | `PRESET_RANGES` 预设范围数据（数据源定性见下方「预置范围数据源」） |

**预置范围数据源（2026-07-31 跨模块专批 C，P1A-06/P1A-08 定性）**：

- **open / call 类 preset**（utg/hj/co/btn/sb-open、bb-call-vs-btn）与 **bb-3bet-vs-btn**（BB 面对 BTN open 时 raise 即发起 3-bet，JSON 有覆盖）：以 gto-simulator `data/preflop-ranges.json`（6max_100bb_preflop）为权威源，按「频率 ≥ 0.5」离散化生成；一致性由 `src/guards/rangePresetGtoConsistency.test.ts`（平台级跨模块守卫，同 eslintCrossImports 先例）锁定
- **发起 3-bet 类 preset**（btn-3bet-vs-co / co-3bet-vs-hj）与 **4bet-range**：JSON **无**对应频率表（JSON 的 `btn_vs_co_3bet` / `co_vs_hj_3bet` 语义为「Hero open 后面对 3-bet 的响应」，与「发起 3-bet」是不同 spot），这三个 preset 以 range-trainer 模块自身为权威源，**不参与** JSON 一致性校验；严禁为对齐而臆造求解器频率数据
- **变体 preset**（短牌 / HU / 4-Max）：JSON 口径仅 6-max 100bb，无对应表，模块自身权威源
- **百分比标注**：preset 名称中的 `(~N%)` 按组合数加权占比（P1A-07 口径，`getRangeComboPercentage`）标注，守卫断言偏差 ≤ 1 个百分点

**关键算法**：

1. **13×13 网格渲染策略**：行=第一张牌 Rank（A→2），列=第二张牌 Rank（A→2）。对角线=对子（如 AA），上三角=同花（suited），下三角=非同花（offsuit）。每个格子根据 `RangeAction` 着色（raise=绿色、call=蓝色、fold=灰色）。

2. **范围解析器**：`PRESET_RANGES` 以 `{position, actionType, hands[]}` 格式存储标准范围。`getAllHandNotations()` 生成全部 169 种规范手牌，通过集合交集判断某手牌是否在范围内。

3. **间隔重复算法（Spaced Repetition）**：
   - 维护 `handWeights: Record<string, number>`，初始权重=1
   - 答错：`weight = min(weight + 1, 3)`，提高该手牌再次出现的概率
   - 答对：`weight = 1`，恢复正常
   - 题目生成使用加权随机抽样（`weightedPick`），约 50% 范围内 + 50% 范围外

4. **测验引擎状态机**：
   ```
   idle → startQuiz → running → answerQuestion → (running | completed)
                                 ↕ pause/resume
                              paused
   ```

5. **位置渐进解锁**（v2.1 新增）：
   - 常量 `POSITION_UNLOCK_THRESHOLDS: Partial<Record<Position, number>>` 定义于 `constants.ts`：UTG=0 / HJ=800 / CO=1000 / BTN=1200 / SB=1500 / BB=1800
   - 工具函数 `isPositionUnlocked(position, preflopElo, playerCount?): boolean` 判断位置是否已解锁；`playerCount` 已配置且 ≤2（极简人数桌）时直接返回 true，绕过位置渐进解锁
   - 未配置阈值的位置（如 MP/UTG1）默认解锁
   - `RangeSelector` 组件渲染时调用 `isPositionUnlocked` 过滤锁定位置，悬停提示解锁所需 ELO
   - 阈值设计原则：UTG 始终解锁（最简单），BB 最后解锁（防御最复杂）

6. **反馈闭环接入**（v2.1 新增）：
   - `useQuizEngine` 新增 `inferRelatedLessonId(position, actionType)` 工具函数，由 position+actionType 推导 `relatedLessonId`
   - `buildRangeFeedback` 调用时传入 `relatedLessonId`，wrong/blunder 级别在 QuizCard 显示"去复习"链接
   - 自适应难度：`useQuizEngine` 读取 `progress.shouldDownshiftDifficulty()` 判断是否降级，连续答错 ≥3 次时 `TrainingSession` 显示降级提示 banner

### 5.2 Pot Odds Calculator（赔率计算器）

**模块职责**：实时计算底池赔率、所需权益、EV，帮助玩家理解跟注决策的数学基础。

**内部结构**：
| 层 | 文件 | 职责 |
|----|------|------|
| components | PotOddsPage, OddsCalculator, EVCalculator, EquityChart 等 | 计算器 UI、图表展示 |
| hooks | useOddsCalculation | 计算逻辑封装（useEquityEstimate 已于 2026-07-31 P1-B 作为死代码删除） |
| store | store.ts | 输入状态管理（非持久化） |

**关键算法**：

1. **赔率计算公式**：
   ```
   potOdds = betSize / (potSize + betSize)
   ```
   隐含赔率修正：
   ```
   impliedOdds = potOdds - impliedGain / (potSize + betSize)
   ```

2. **Rule of 2 and 4（权益估算）**：
   ```typescript
   function estimateEquity(outs: number, street: 'flop' | 'turn'): number {
     if (street === 'flop') return outs * 4 / 100;   // 翻牌到河牌
     return outs * 2 / 100;                           // 转牌到河牌
   }
   ```

3. **EV 计算模型**：
   ```
   EV = equity × (potSize + betSize) - (1 - equity) × betSize
   ```
   当 `estimatedEquity > requiredEquity` 时，跟注有利可图。

4. **Recharts 图表集成**：`EquityChart` 组件使用 Recharts 绘制赔率 vs 权益对比图，柱状图展示不同 outs 数下的盈亏分界。

5. **Quiz 五级反馈与自适应难度**（v2.1 新增）：
   - `PotOddsQuizPage` 接入 `buildOddsFeedback`，输出 `DecisionFeedback`，按五级评级渲染（best/correct/inaccuracy/wrong/blunder）
   - 连续答错 ≥3 次时调用 `progress.shouldDownshiftDifficulty()`，显示降级提示 banner

6. **学习完成合规**（2026-11 更新）：
   - `PotOddsQuizPage` 完成测验后调用 `progressCommands.completeLearning({ action: 'training', record })`，由 progress 统一收集训练记录并计训练日
   - `relatedLessonId` 反馈闭环已确认合规（`useOddsCalculation.ts` 调用 `buildOddsFeedback` 时携带 `relatedLessonId`）

### 5.3 GTO Simulator（GTO 模拟器）

**模块职责**：模拟真实牌局场景，将玩家决策与 GTO 最优策略比较，计算 EV 损失。

**内部结构**：
| 层 | 文件 | 职责 |
|----|------|------|
| components | GTOSimulatorHome, SpotTrainer, ScenarioSetup 等 | 场景配置、训练界面、结果展示 |
| hooks | useScenarioEngine, useGTOComparison | 场景生成、策略比较 |
| utils | strategyCompare.ts | 核心比较算法 |
| data | preflop-ranges.json | 预计算 GTO 策略频率数据 |
| store | store.ts | 会话管理、反馈状态 |

**当前变体边界**：`ScenarioSetup` 只开放标准与短牌入口，Heads-Up 尚未开放；`preflop-ranges.json` 的真实策略表只覆盖标准 6-max 100bb NLHE。短牌场景不得宣称与标准 NLHE 同等的真实求解覆盖，未覆盖 spot 必须走既有回退与诚实反馈口径。

**关键算法**：

1. **预计算数据存储格式**：JSON 结构为 `gameType → spotKey → handNotation → HandStrategy`：
   ```json
   {
     "6max_100bb_preflop": {
       "btn_open": {
         "AKs": { "fold": 0, "call": 0.1, "raise": 0.9, "raiseAmount": 2.5 }
       }
     }
   }
   ```

2. **策略比较算法** (`compareDecision`)：
   ```typescript
   function compareDecision(userAction, gtoStrategy, potSize) {
     const evLoss = calculateEVLoss(userAction, gtoStrategy, potSize);
     const isOptimal = evLoss <= 0.5; // 容差 0.5 BB/100
     return { isOptimal, evLoss, explanation };
   }
   ```

3. **EV 损失计算**：
   ```typescript
   // 频率差越大 → 损失越大
   freqDeficit = 1 - optimalFreq
   potFactor = max(1, potSize / 10)
   evLoss = freqDeficit × potFactor × 2  // 缩放因子
   ```

4. **场景生成引擎**（`useScenarioEngine` → `utils/scenarioGenerator.ts` + `utils/decisionNodes.ts`）：
   - 根据 `ScenarioConfig`（位置、人数、难度、筹码深度）批量生成场景；`generateScenarios(config)` 启动训练会话
   - **翻前生成域受策略表约束**（不再按「前方 fold 概率 70%」自由生成动作）：非 BB 位置一律前面全 fold → `{pos}_open`；BB → opener ∈ {HJ, CO, BTN} → `bb_vs_{hj,co,btn}_open`。等效把生成空间收缩到 `preflop-ranges.json` 的 11 个真实 spot key
   - **出口过滤**：`generateScenario` 对 preflop 且 `resolveSpotKey(...)` 返回 `null` 的场景，强制回退到必然命中的 open 场景，并在 DEV 下打一次性 `console.warn`（`loggedPreflopFallback` 防刷屏）暴露缺口
   - `PREFLOP_FALLBACK` 常量仅作理论不可达路径的最后兜底，**禁止**作为常规判分来源（产品规格见 PRD §5.3.6）
   - **确定性生成**：传入 `seed` 时以 `seed + index` 派生 `shared/utils/seededShuffle` 的 `seededRandom`（mulberry32），驱动全部随机分支；未传 `seed` 时用 `Math.random`。决策节点 id 使用街道语义键，不依赖系统时间；模块内禁止再实现第二份 PRNG
   - 决策树构造逻辑位于 `utils/decisionNodes.ts`（自 `scenarioGenerator.ts` 拆出，满足单文件 ≤300 行硬约束）

5. **EV 计算标准化**（v2.1 新增）：
   - `calculateEVFromAction(action, heroEquity, potSize, callAmount, raiseAmount?)` 使用标准 EV 公式：
     - fold: `0`
     - call: `eq × (pot + call) - (1 - eq) × call`
     - raise: `eq × (pot + rA) - (1 - eq) × rA`（rA 默认 `callAmount × 3`）
   - 移除旧版硬编码 `foldEquity = 0.3`，回归 GTO 标准
   - `PREFLOP_EQUITY` 表从 58 手扩展至 169 手全覆盖（PokerStove/Equilab 公开数据），消除 `fallback 0.50` 误算
   - `adjustForOpponent` Calling Station 剥削逻辑：fold -0.05, raise +0.15, call 归一化（原 fold 不变与策略矛盾）

6. **手牌难度分类全覆盖**（v2.1 新增）：
   - `useScenarioEngine` 的手牌难度分类从 56 手扩展至 169 手，三类互斥无重复：
     - `STRONG`：15 手（AA/KK/QQ/JJ/AKs/AKo 等顶端牌）
     - `INTERMEDIATE`：54 手（中等对子 + 强同花/非同花）
     - `ADVANCED`：100 手（边缘手 + 小同花/非同花 + 阻隔牌）
   - 配合 `difficulty` 字段（1/2/3）映射到训练场景配置

7. **resolveSpotKey 重构**（v2.1 新增）：
   - `useGTOComparison.resolveSpotKey` 在未覆盖场景返回 `null`，避免错误降级为 `open`
   - 调用方对 `null` 走 fallback 路径，不再误用 `open` 数据

8. **反馈闭环接入**（v2.1 新增）：
   - `GTOSessionPage` 根据 `scenario.street` 推导 `relatedLessonId`：preflop→`l4-gto-basics`, flop→`l3-cbet`, turn/river→`l3-multistreet`
   - 调用 `buildGtoFeedback` 时传入第三参数 `relatedLessonId`，wrong/blunder 显示"去复习"链接
   - 连续答错 ≥3 次时调用 `progress.shouldDownshiftDifficulty()`，显示降级提示 banner

9. **动作术语单一来源**（`utils/actionTerms.ts`）：
   - `ACTION_TERMS` 为 Fold / Check / Call / Raise / All-In 等动作术语的**唯一**常量出口，`actionTerm(action)` 与 `actionLabel(action, amount?)` 为渲染入口，模块内禁止再散落硬编码字面量
   - 术语**刻意不做 i18n 本地化**（属产品决策，见 PRD §5.20.5），因此该文件不接 `t()`；文件头注释记录此决策，防止后续被当作 i18n 遗漏「修复」

10. **会话交互与状态不变量**：
    - `submitDecision` / `continueNext` 返回是否受理；同一决策节点只允许一次提交，`continueNext` 仅在反馈态推进，页面 ELO / SRS / Emotion / 训练事件副作用只在受理后执行
    - 移动端首页为固定底栏预留安全高度；反馈 Sheet 关闭后保留「查看反馈 / 继续」入口，不把关闭反馈误判为可重新提交
    - Exploit 模式必须显式选择对手；反馈同时保留原始 GTO 策略与剥削策略，判分使用剥削策略
    - `worstSpots` 只收录 `evLoss > 0` 的决策

11. **翻前金额口径**：`PreviousAction.amount` 对 raise 表示 raise-to 总额；`computeCallAmount` 扣除 hero 已投入（BB 1BB / SB 0.5BB / 既有 call 或 raise 金额）。无加注时 BB 为 0，其他位置补足到 1BB

12. **策略可信度与动作合法性**（`utils/calibration.ts` / `utils/legalActions.ts`）：
    - `getDecisionCalibration` 只把标准 6-max / 100BB 翻前策略表标为 `calibrated`；其他人数、筹码、短牌与全部翻后策略为 `heuristic`；翻前 spot 未覆盖为 `unavailable`
    - 表内未列出的手牌按 100% fold 处理并补齐 169 手；禁止把缺项回退成 `40/30/30`
    - 非标定场景不展示精确 EV / 五级评级，会话页与结果页改用「参考策略」口径；结果汇总只在全部决策标定时展示 EV 与 worstSpots
    - 混合策略中任一正频率动作（raise 尺寸不超过建议尺寸）视为最优；零频率或超注动作至少记 0.5BB 损失
    - 翻后故事线必须把本街对手下注写入 `previousActions`（必要时 Hero 先 Check）；`callAmount` 从本街实际下注减去 Hero 投入，不得用 pot×cbet 虚构跟注额
    - `getLegalActionContext` 统一给出 callAmount / 可过牌 / 最小与最大加注；翻后最小加注只统计本街下注，ActionSelector 据此渲染 Check / Call，并在最小加注超过筹码时禁用 Raise
    - 支持频率内动作的 `optimalEV` 与 `userEV` 对齐，避免 Loss 0 但 EV 不同的展示矛盾
    - 结果路由校验 `:sessionId` 与内存结果一致；结果矩阵为只读，移动端使用 11px 字号与横向滚动；非标定结果环标签使用「参考一致率」

### 5.4 Hand History（手牌历史）

**模块职责**：导入、存储、回放和分析历史手牌数据。

**内部结构**：
| 层 | 文件 | 职责 |
|----|------|------|
| components | HandHistoryList, HandReplayer, AnnotationPanel 等 | 列表、回放、标注 UI |
| hooks | useHandReplay | 回放控制 hook |
| parsers | common.ts, pokerstars.ts, gg-poker.ts, partypoker.ts | 多格式解析器 |
| store | store.ts | IndexedDB 持久化（经 `shared/stores/handHistoryDatabase.ts` 唯一适配器，连接由 `openHandHistoryDatabase` 单例复用） + 回放状态 + dbError 错误状态 |

**关键算法**：

1. **多格式解析器架构（策略模式）**：
   ```
   用户粘贴文本 → detectFormat(text) → 路由到对应 parser
                    │
                    ├─ PokerStars parser
                    ├─ GGPoker parser
                    ├─ PartyPoker parser
                    └─ 'unknown' → 提示不支持
   ```
   - `common.ts` 提供 `parseCardString("Ah")` → `{suit: Hearts, rank: Ace}`
   - `detectFormat()` 使用正则匹配区分平台格式

2. **IndexedDB 持久化方案**（适配器收敛在 `src/shared/stores/handHistoryDatabase.ts`，连接生命周期与事务语义在此单源）：
   ```typescript
   // DB: HAND_HISTORY_DB = { name: 'hand-history-db', version: 1, storeName: 'hands', cursorBatchSize: 200 }，keyPath: id
   export const HAND_HISTORY_DB
   export function openHandHistoryDatabase(): Promise<IDBDatabase>   // 并发复用同一 open promise；close / versionchange 后允许重连
   export function readAllHandHistoryRecords<T>(): Promise<T[]>      // 游标读取，每 200 条让出一个 microtask
   export function putHandHistoryRecords<T>(hands: readonly T[]): Promise<void>
   export function deleteHandHistoryRecord(id: string): Promise<void>
   export function clearHandHistoryRecords(): Promise<void>
   export function replaceHandHistoryRecords<T>(hands: readonly T[]): Promise<void>  // 同一 readwrite 事务内 clear + put，失败 abort 保留旧数据
   ```
   - **事务语义**：写操作经同一 `writeTransaction` 封装，以事务提交为成功边界；`replaceHandHistoryRecords` 原子替换全部牌局。store（`hand-history/store.ts`）只调用上述导出函数，不自行管理连接或事务。
   - **错误处理**：`classifyDBError(err)` 分类 IndexedDB 异常（QuotaExceededError → 配额超限 / 连接失败 → 不可用 / 其他 → 通用错误），store 持有 `dbError: string | null` 字段，错误消息通过 i18n 国际化（`handHistory.dbError.quotaExceeded` / `.unavailable` / `.generic`）

3. **回放引擎状态机**：
   ```
   preflop(action 0..N) → flop(action 0..N) → turn(action 0..N) → river(action 0..N) → showdown
   ```
   - `computeReplayState(hand, street, actionIdx)` 逐步重放动作，计算筹码/底池变化
   - 支持 next/prev/jumpToStreet/play/pause/setPlaybackSpeed

4. **标注系统设计**：
   - `annotations: Record<string, string>` — 键为 `"{street}_{actionIndex}"` 或自定义标识
   - 标注随 HandHistory 一起持久化到 IndexedDB
   - 在回放任意时刻可添加/查看标注

5. **策略偏差分析（启发式）**：Worker 仅按手牌与位置估算，board / pot / amount 未参与；UI 标题与说明明确为启发式参考，不宣称求解器 GTO。每条结果携带 `available`；Worker 不可用、崩溃、超时或回传不足时为 false，`getDeviationSummary` 只对可用项计算最优率与平均损失，失败路径禁止补成 best。全不可用结果不写入缓存，Worker 恢复后重新挂载可自动重试

### 5.5 Progress Tracking（进度追踪）

**模块职责**：聚合所有训练模块的数据，提供统计分析和可视化。

**内部结构**：
| 层 | 文件 | 职责 |
|----|------|------|
| components | JourneyHome, ProgressPage, AccuracyChart, AchievementWall, SessionLimitGuard, OnboardingGate 等（按 dashboard / stats / streak / achievement / gate / settings / srs / celebration / training / replay 分组，无 Dashboard.tsx） | 学习路径、仪表盘、图表、成就、门禁 |
| hooks | useProgress | 数据查询 hook |
| utils | statsAggregator.ts, streakCalc.ts, learningWeakness.ts, moduleWeakness.ts | 统计聚合、连击计算、近 30 天主题弱项与四训练模块弱项派生 |
| store | store.ts | localStorage persist（跨模块状态）+ IndexedDB 训练记录 + 事件订阅 |

**关键算法**：

1. **学习完成协议**（跨模块通信）：
   - 外部逐题学习调用 `progressCommands.recordLearningAnswer`，会话完成调用 `progressCommands.completeLearning({ action, record, reviewItems })`。
   - `completeLearning` 位于 progress 内部，按 `learningSemantics.ts` 编排训练记录、SRS、训练日与成就；有效记录才通过内部 `trainingEvents` 广播。
   - progress bootstrap 订阅内部事件后 `addRecord`，按记录 id 去重；外部模块不得直接 emit 或写 Streak/ELO/Emotion/SRS。
   - 首考动作（ELO / Emotion 为 first-attempt）的 `answerKey` 必须对同一作答事实跨挂载 / 刷新稳定；`recordLearningAnswerTask` 在结算前经 store 持久账本 `claimFirstAttemptAnswer` 记录 `processedFirstAttemptKeys`，重复键不重复计 ELO / 情绪，重考仍按 practice 处理；其余动作保留运行态去重。

2. **统计聚合算法** (`statsAggregator.ts`)：
   - `aggregateStats(records)` → 总会话数、总题数、总正确率、平均用时、连续天数
   - `aggregateByDay(records, days)` → 按日聚合（图表用）
   - `aggregateByModule(records)` → 按模块聚合
   - `getWeakHands(records, module)` → 找出答错最多的手牌
   - 平均用时计算：排除 `module === 'theory-academy'` 的记录（章末小测不记录耗时，averageTime 恒为 0，参与计算会拉低整体值）；三处聚合函数（`aggregateStats` / `aggregateByDay` / `aggregateByModule`）均执行此过滤

3. **Zustand persist 与训练记录分层**：
   - `poker-training-progress` 只持久化 `partialize` 后的跨模块状态与偏好；`records` 排除在 localStorage 之外，避免无上限数组每次全量 JSON 序列化。
   - 训练记录写入独立 IndexedDB `poker-training-records` / `records`，内存保留 `records[]` 供实时统计；启动时异步回填，不阻塞首屏。
   - 保存结果以 `RecordPersistResult.ok === true` 为准，失败记录进入运行态 pending 队列；重试只重写存储，不重新 emit 或评分。重复导入内存同 ID 时重新确认落库结果，pending / 在途记录不得误报为 `exists`。
   - 同 ID 的在途写入按逐条写入代次 token 区分：删除 / 清空 / 裁剪只让旧代次失效，同 ID 的新写入建新 token、不复用旧 Promise；迟到的旧写仅在仍为最新代次时补偿删除，不得误删新写入。`removedIds` / `loadPrunedIds` 只用于延迟加载过滤，不参与写入取消判定。
   - `recordsLoaded` 是运行态加载屏障（不进 persist）：IndexedDB 恢复期间为 false，成功或降级结束后为 true；进度中心在恢复期间显示骨架，不先渲染 0 / 空态。加载失败时复位初始化闸门，提示条重试会真正重新读库；每次新 init 递增 generation，旧 attempt 不得合并快照或覆盖新加载态。
   - IndexedDB 仅保留最近 1000 条记录，cleanup 返回被删 ID 并同步裁剪内存镜像；被裁 ID 写入墓碑，记录加载期间完整保留本批被裁 ID，延迟快照不得回填。内存与库内统计口径一致，刷新不会因单侧裁剪漂移。

4. **雷达图/成就/难度系统**：
   - 雷达图展示当前变体的五维 ELO（Recharts RadarChart），与模块训练正确率是两种显式口径，不互相替代
   - 成就徽章基于里程碑触发（如连续 7 天训练、100% 正确率）
   - 难度递进：beginner → intermediate → advanced

5. **自适应难度 API**（v2.1 新增）：
   - `shouldDownshiftDifficulty(): boolean` 定义于 progress store（无参调用）
   - 判定逻辑：`emotion.consecutiveWrongCount >= 3` 时返回 true，否则 false
   - 调用方（range-trainer / pot-odds / gto-simulator / puzzle-trainer / strategy-academy）根据返回值显示降级提示 banner，或自动降级难度（QuickDrill 不低于 beginner）
   - 数据源：`emotion.consecutiveWrongCount`（全局计数，由 `recordAnswer(isCorrect)` 维护：答错 +1，答对归零）
   - 该 API 是自适应难度的**唯一入口**，禁止各模块自行判定

6. **`recordTrainingDay()` / `recordQuickDrillCompletion()` / `markDailyCompleted()` 幂等性**：
   - 同一日重复调用不重复计数
   - 实现方式：内部检查 `lastTrainingDate === today` 或 `dailyCompleted[dateKey] === true`

7. **成就系统**（v2.1 新增，2026-07 理论学院扩充）：
   - 成就分为学习 / 连续 / 技能 / 里程碑四类，具体条目与判定条件以 `progress/data/achievements.ts` 为唯一事实源
   - 每个成就归属四档等级体系（bronze / silver / gold / diamond）中的一档
   - 成就定义数据存储在 `progress/data/achievements.ts`
   - `AchievementWall` 组件展示成就墙，已解锁成就高亮，未解锁显示解锁条件
   - Store 字段：`unlockedAchievements: string[]`、`achievementUnlockDates: Record<string, number>`

8. **冻结卡碎片系统**（v2.1 新增）：
   - `freezeCardFragments: number` 记录当前碎片数量，5 片碎片可合成 1 张冻结卡
   - 碎片掉落概率：训练模式 30%、速训模式 20%；每日最多获得 2 片（`tryEarnFragment` 内部限制，跨日自动重置计数）
   - `lastFragmentDate: string` 记录上次掉落日期，`fragmentsEarnedToday: number` 记录今日已获碎片数
   - 合成时调用 `synthesizeFreezeCard()` 扣减 5 碎片、增加 1 张冻结卡

9. **进步回放**（v2.1 新增）：
   - `ProgressReplay` 组件对比用户首次尝试与最近一次的表现，数据源为策略学院 `AcademyDataSource.getLessonAttemptsSnapshot()`（`lessonAttempts` 快照，经 shared `useAcademyLessonAttemptsSnapshot` 消费；progress 不 import feature）
   - 按绝对变化幅度降序取前 5 门课程，同时展示进步（`--poker-success`）与退步（`--poker-danger`），可视化成长轨迹

10. **存量理论复习项 key 化迁移**：理论学院早期实现把章末题目的**中文原文**写进复习项的 `label` / `metadata.front` / `metadata.back`，而复习项随 persist 长期存活、渲染层按 i18n key 解析（契约见 §5.8b 第 10 条与 §5.9 SRS 语言契约），故英文界面会显示中文题干/解析。progress store 因此在 persist `version` 递增的同时新增一个 migrate 步骤（版本号以 `store.ts` persist 配置为唯一事实源，本文档不维护数值副本，见 §9.4），调用纯函数 `features/progress/utils/migrateTheoryReviewKeys.ts`：
    - **无损反解**：按复习项 id 的 `theory:` 前缀反解出 questionId 并重建 key，不读题库数据、不猜测原文、不需要用户重考
    - **幂等与防御**：已是 key 的条目不再变更（未变更项连对象引用都保持原样）；非对象 / 缺字段的脏数据安全跳过；老存档完全没有 `reviewItems` 键时只回写数组，避免 hydration merge 覆盖默认 `[]`
    - **调度零丢失**：`interval` / `easeFactor` / `repetitions` / `nextReviewDate` / `lastReviewedAt` / `category` / `metadata.route` 等其余字段原样保留
    - **跨模块镜像约束**：`eslint.config.js` 的 `ALLOWED_CROSS_IMPORTS` 中 `progress: []`（且只删不加），故 id 前缀与 theory quiz key 生成函数只能在本文件内以镜像拷贝存在，一致性由 `migrateTheoryReviewKeys.test.ts` 的「key 镜像守卫」用例锁死（该用例经 `@/i18n/contentKeyEntries` 取 theory-academy 侧单源生成结果比对）；把「理论复习项 id 前缀 + quiz key 生成」上收 shared 层以消除拷贝属待平台层评估项

11. **跨模块公共入口**（2026-11 新增）：
    - `index.ts`：模块对外聚合（再导出 `api` / `api.types` + 复习项工具 + 每日训练推荐 + 主题弱项 `getLearningWeakness` + 模块弱项 `getModuleWeakness` + 成就数据 + QuickDrill 混合工具）；`api.ts` + `api.types.ts`：读写契约（`useProgressState(selector)` 只暴露 `ProgressReadModel` 白名单字段，含运行态 `recordsLoaded`；`progressCommands` 只委托既有 action，业务规则仍由 progress 持有）；`ui.ts`：壳层 / 训练页共用的展示件（`OnboardingGate` / `TiltWarning` / `MilestoneCelebrationHost` / `ProgressPersistErrorNotice` / `SettingsSlip`）；`sessionLimit.ts`：独立公共子入口（`SessionLimitGuard` / `useSessionLimitReached` / `useSessionLimitStatus`），与 `ui.ts` 分开以保证训练页按需加载、不把止损守卫拖入首屏壳层依赖图，8 个训练页消费方从 `@/features/progress/sessionLimit` 导入。
    - 内部面明确边界：`store.ts` / `store.bootstrap.ts` / `components/**` / `utils/**` / `types.ts` / `data/**` 属模块内部，跨模块禁止深引；装配例外仅 `src/main.tsx` 的 `store.bootstrap`（启动引导）与 `src/app/routes.tsx` 的页面 lazy import（`components/**` 只允许出现在 lazyPage 的 `import()` 中）。
    - 守卫 `src/guards/progressPublicApi.guard.test.ts`：复用 `@/test-utils/admissionGraph` 的去注释与路径解析（`@/` 别名 / 相对路径 / index barrel），失败信息给出 `file:line → 目标文件`；扫描面自检 + 合成用例自检判定逻辑，避免正则或路径失效后空洞通过。
12. **保存语义与分源持久化状态**（2026-11 新增）：
    - 内存优先：`addRecord` 先写内存再落库。`persistRecord` 永不 reject，返回 `RecordPersistResult`（`ok: true` 的 `inserted` / `exists`，或 `ok: false` 的 `invalid` / `cancelled` / `failed` + `retainedInMemory`）——**只有 `ok: true` 才算已保存**，其余呈现为「仅本次可见 / 待重试」，不得当作成功。
    - 待重试队列：失败记录进入运行态 pending 队列；`retryPendingRecords()` 只重写 IndexedDB，不重新 emit 训练事件、不重新评分 / 计数；`deleteRecord` / `clearAllRecords` 先取消在途与待写任务（`cancelPendingRecord` / `cancelAllPendingRecords`）并补偿删除，避免旧任务把已删记录写回。
    - 分源状态：`persistenceStatus.ts` 以 `localStorage` / `records` / `cleanup` 三源分治（运行态、不进 persist），用「代次」保证迟到的成功不会抹掉更新的失败；`ProgressPersistErrorNotice`（`ui` 入口）在 `AppLayout` 与 `BlankLayout` 各挂一次（两类布局互斥出现，不重复渲染），按源呈现「未保存 / 仅本次可见 / 历史加载失败 / 维护清理失败」，并提供重试、前往设置与「下载当前数据（明示不含尚未加载的历史，属部分备份）」。
    - legacy 桥接保护：`store.bootstrap` 的 `migrateLegacyRecordsToDatabase()` 以 put 幂等迁移 v13 前遗留在 localStorage 的 records（persist `partialize` 已排除 records）；`loadRecordsFromDatabase()` 用 `epoch` 屏障 + `removedIds` 过滤，保证延迟加载不会复活期间被删除 / 清空的记录；localStorage 重试动作由 store 向 `persistenceStatus` 注册回调（`setLocalStorageRetryHandler`），避免反向 import 造成循环依赖。
    - 写入合并：`persistStorage.runInProgressPersistBatch` 让一次同步业务动作（如 recordLearningAnswer / completeLearning）内同一 key 的多次 persist set 只保留最后一版，动作结束（包括异常）时同步 flush；不把写延迟到异步队列，单次直接 set 仍立即写。records cleanup 每次新增后先 `store.count()`，未超 1000 条直接早退，不读取 / 排序全量记录。超限的旧记录带 `archivedAt` 迁入同库 `records-archive`（DB_VERSION=2）；cleanup 的归档 + 删除在同一事务内，任一失败整体回滚。`clear` / `replaceAll` 同时清空 archive，备份导出合并 archive + active（id 去重、active 优先、createdAt 升序），archive 读取失败标记 records 缺失为部分备份。

13. **今日优先补强与进度中心闭环**（2026-11）：
    - `getModuleWeakness(records, now?)` 是模块弱项唯一事实源：近 30 天、至少 10 题、仅 range / odds / GTO / puzzle 四训练模块，按正确率升序、题量降序、最近训练时间降序、固定模块顺序稳定决胜。
    - DrillHub 在 `recordsLoaded=false` 时显示加载态，无足量数据时隐藏 CTA；有弱项时跳 `/progress?tab=overview&focus=<module>#module-stats`，并携带可选 `fromMode`。
    - 进度中心解析 `focus` / `fromMode`，未知值回退；聚焦卡使用同一近 30 天口径，提供“去补弱项”直达训练台与“返回训练场”来源返回。主 Tab 支持 APG 方向键，时间筛选使用 `aria-pressed`。
    - 普通概览首屏渲染 `TodayTrainingFocus`：复用同一 `getModuleWeakness` 快照，主行动直达对应训练台，次级行动回到带 `focus` 的弱项分析；无记录与无足量样本使用不同引导文案，不另造推荐阈值。
    - 空态可信度：无训练记录时 Hero 的正确率与平均用时显示 `—`，未训练变体 ELO 显示待校准；最近训练空态提供范围训练入口；新用户排行榜只展示个人基准空态，不参与虚构对手排名。
    - 口径说明：ELO 是决策能力评分，模块弱项是近 30 天正确率；趋势图标注近 14 天，模块统计标注全部记录，课程进步回放与训练记录分区不混用。
    - 布局与可访问性：进度中心、模块统计与排行榜由 `AppLayout.main` 单一滚动；核心指标/日历功能文字最低 11px，排行榜筛选使用 `aria-pressed` 且触摸高度≥44px。

### 5.6 Onboarding（新手引导）

**模块职责**：引导新用户完成定位测试与首次微训练，设定训练目标，启动 Streak 计数。

**内部结构**：
| 层 | 文件 | 职责 |
|----|------|------|
| components | 6 个步骤组件 | Welcome / PlacementTest / FirstDrill / Celebration / GoalSetting 等 |
| data | 定位测试题库 | 5 道定位题覆盖 handRanking / position / odds / range 四个维度 |
| index.ts | 公共导出 | — |
| types.ts | 类型定义 | OnboardingState |

**关键设计**：

1. **流程编排**：`OnboardingFlow` 组件按顺序渲染 5 步流程（Welcome → PlacementTest → FirstDrill → Celebration → GoalSetting），步骤组件各自管理局部状态，完成后回调推进下一步。

2. **OnboardingGate 守卫**：`OnboardingGate` 同时包裹 `AppLayout` 与 `BlankLayout` 的 `<Outlet />`，读取 `progress.onboarding` 状态，未完成时重定向到 `/onboarding`，确保新用户必经引导流程（覆盖 5 条全屏训练路由：范围测验/赔率测验/GTO 会话/Puzzle/牌局复盘）。

3. **定位测试**：5 道题覆盖 handRanking / position / odds / range 四个维度，根据答题结果推断用户初始能力等级。

4. **首次微训练**：最后一题强制从简单题库抽取，答错时追加补救题，确保首胜体验；首胜庆祝调用 `recordTrainingDay` 启动 Day 1 Streak。

5. **状态持久化**：`progress.onboarding: OnboardingState` 记录完成状态与定位结果，通过 persist 持久化，避免重复引导。

6. **设置内重看引导（2027-01）**：`TrainingSection`（设置 → 训练偏好）直接经 `useProgressStore` 取 `resetOnboarding`，新增 `SettingRow` 与确认 `Dialog`；取消不改状态，确认后 `resetOnboarding` 仅把 `onboarding` 重置为 `{ ...DEFAULT_ONBOARDING, startedAt: Date.now() }`（`completed: false`、`currentStep: 0`、定位能力与每日目标回到默认值），随即由 `OnboardingGate` 进入 `/onboarding` 重走 5 步；训练记录、ELO 段位、复习队列、学院进度、牌局复盘与个人设置不受影响。不扩充 progress 公共 `api.ts`，不改 persist 版本与 migrate；文案 `settings.onboardingReset.*`（zh/en 对称）如实说明重置范围。回归由 `TrainingSection.test.tsx` 覆盖（确认 / 取消 / 仅重置引导状态），`SettingsPage` 装配测试锁定入口可见。

### 5.7 Puzzle Trainer（扑克谜题）

**模块职责**：提供 Puzzle Rush / Daily Puzzle / Theme Drill 三种谜题模式，通过限时挑战、每日题目、主题专练增强决策直觉。

**内部结构**：
| 层 | 文件 | 职责 |
|----|------|------|
| components | 6 个组件 | PuzzleHome / PuzzleCard / PuzzleResult 等 |
| data | 3 个题库 | rushQuestions / dailyPuzzles / puzzleBank（主题题库） |
| hooks | usePuzzleEngine | 统一管理三种模式的题目流 / 计时 / 命 / 连对奖励 |
| utils | dateSeed | 日期种子算法（Mulberry32 + Fisher–Yates） |
| store | store.ts | persist（version 以 store.ts 配置为唯一事实源；rushBest / dailyBest / themeBest / dailyCompleted / history） |
| types.ts | 类型定义 | PuzzleTheme / PuzzleResult / PuzzleBestRecord 等 |

**三种模式**：

| 模式 | 路由 | 时长/题量 | 结束条件 |
|------|------|----------|---------|
| Puzzle Rush | `/puzzle/rush?duration=3\|5` | 3 或 5 分钟 | 3 条命耗尽或时间到 |
| Daily Puzzle | `/puzzle/daily` | 8 题（日期种子） | 全部答完 |
| Theme Drill | `/puzzle/theme/:themeId` | 单主题 15-30 题 | 全部答完 |

**关键算法**：

1. **日期种子算法**（`utils/dateSeed.ts`）：
   - `getDateSeed(date)` — 将 `Date` 转为 YYYYMMDD 数字（例：2026-07-25 → 20260725）
   - `seededRandom(seed)`（Mulberry32）/ `shuffleBySeed(arr, seed)`（Fisher–Yates）/ `hashStringToSeed(str)`（FNV-1a）已上移至 `shared/utils/seededShuffle.ts`（供多模块复用），本文件 re-export 保持模块内 import 路径不变
   - `pickBySeed<T>(arr, count, seed)` — 基于种子抽取 N 个不重复元素
   - `getDailyCompletionCount(date)` — 基于种子生成 100-999 之间整数（本地模拟完成人数）
   - `getDailyKey(date)` — 返回 YYYY-MM-DD 字符串，作为 `dailyCompleted` map 的 key

2. **Rush 核心规则**：
   - 3 条命，连对 5 题奖励 +10 秒（`RUSH_STREAK_BONUS = 10000ms`）
   - 难度递增：前 5 题 difficulty=1，中间 difficulty=2，后面 difficulty=3
   - 分数公式：`correctCount × 100 + floor(timeRemaining/1000) × 10 + lives × 200`

3. **Daily 模式**：基于日期种子从全题库抽取 8 题，所有人当天看到相同题目；完成状态 `dailyCompleted[dateKey] = true` 幂等持久化。

4. **Theme 模式**：10 主题共 205 题（翻前 RFI 30 / 大盲防守 24 / 3Bet 策略 21 / C-Bet 持续下注 20 / 同花听牌 20 / 河牌价值下注 20 / 诈唬时机 15 / 短筹码策略 20 / ICM 基础 15 / 多人底池 20），按 4 类分组（翻前 / 翻后 / 河牌 / 锦标赛）。

5. **Puzzle 引擎**（`hooks/usePuzzleEngine.ts`）：
   - 接口：`state` / `currentQuestion` / `answer(optionId)` / `next()` / `end()` / `reset()` / `buildResult()` / `isCurrentAnswered` / `currentAnswer` / `lastBonus` / `clearBonus`
   - `buildResult()` 返回 `PuzzleResult`（含 sessionId / mode / theme / totalQuestions / correctCount / wrongCount / accuracy / duration / averageTime / score / timestamp / answers / questions / status）

6. **反馈系统**：五级反馈复用 `DecisionFeedback` 与 `GRADE_DISPLAY_CONFIG`，根据 EV 损失自动评级（best/correct/inaccuracy/wrong/blunder）。

7. **独立 Store**：独立 zustand store（不触碰 progress store 的 elo 字段），persist name: `puzzle-trainer-store`；任一模式完成时调用 `progressCommands.completeLearning({ action: 'puzzle', record })`，由 progress 统一计 Streak 并发布记录。

8. **选项语义排序**（`utils/optionOrder.ts`）：`parseOptionSortKey(text)` 从选项文本解析（动作类别, 尺度），类别优先级 Fold < Check < Call < Limp < Bet/C-bet < Raise/3bet/4bet/5bet < 全下类，同类按 BB 数值升序；`sortOptionsCanonically(options)` 稳定排序。题库出口 `getAllPuzzles()` / `getPuzzlesByTheme()` 逐题应用（源题库静态数据不重排），详见 5.9 选项排序治理系统。

9. **课程联动反馈**（v2.1 新增）：
   - `usePuzzleEngine` 的 `inferPuzzleLessonId(theme)` 将主题映射到课程 ID（如 `preflop-rfi` → `l1-hand-selection`）
   - `PuzzleAnswerRecord` 类型新增 `relatedLessonId?: string` 字段
   - `PuzzleCard` 在 wrong/blunder 级别显示"去复习"链接，跳转对应课程

10. **学习完成合规**（2026-11 更新）：
   - `PuzzleRush` / `DailyPuzzle` / `ThemeDrill` 三种模式完成后均经 `usePuzzleSession` 调用 `progressCommands.completeLearning({ action: 'puzzle', record })`，progress 统一收集训练记录
   - 记录携带 `learningAction: 'puzzle'`，`record.module` 为 `'puzzle-trainer'`
   - 每条 `result.details[]` 写入 `topic = question.theme` 与 `relatedLessonId = answer.relatedLessonId`，作为速训弱项回流的数据源；不直接更新 ELO / SRS

11. **自适应难度接入**（v2.0 新增）：
    - 三种模式（Rush / Daily / ThemeDrill）均调用 `progress.shouldDownshiftDifficulty()` 检查是否需要降级
    - 连续答错 ≥3 次时显示降级提示 banner（i18n key: `puzzle.common.downshiftHint`）

### 5.8 Strategy Academy（策略学院）

**模块职责**：提供结构化课程、知识图谱、学习路径、实践 Drill 与等级认证，构建从零基础到进阶的系统学习体系。

**内部结构**：
| 层 | 文件 | 职责 |
|----|------|------|
| components | 课程组件 + drills/ | AcademyHome / BasicsIntro / CourseView / LessonContent / SectionNav / LessonIntroCard / PredictionPrompt / ConceptGraphView / PracticeDrill + 4 个 Drill + ChoiceDrillRenderer.tsx |
| data | courses.ts / learningTracks / levels/ / localLessons/ / opponentProfiles | 课程数据（courses.ts 现为 re-export 兼容层）、学习路径、分级课程数据、本地课程、对手形象 |
| hooks | useAcademy | 学院进度 hook |
| utils | lessonUnits | 课程小节派生（显式 units 优先 → heading 分节 → 兜底单 unit → examples 分配 → 综合示例尾节标识符，`resolveUnitTitle` 渲染层翻译） |
| store | store.ts | Zustand store（lessonAttempts / placement / checkpoints / bookmarkedLessons / lessonNotes；v8 起无 abilityAssessment 与首末次得分镜像；v9 删除 dailyPlan） |
| types.ts | 类型定义 | Course / Lesson / LearningTrack / OpponentProfile 等 |

**关键设计**：

1. **课程结构**：课程数据原存储在 `courses.ts`，现已拆分到 `data/lessons/variants/standard/` 目录（`index.ts` 聚合 + `standardLevel1.ts` ~ `standardLevel8.ts`，L4 为单一 `standardLevel4.ts`）；`data/levels/index.ts` 与 `data/courses.ts` 保留为 re-export 兼容层。每级包含多个课时（lesson）；lesson 类型包括理论课、Drill 实践课、概念课。`CourseView` 阅读阶段采用**小节锚点式微观闭环**（2026-08 P1 重构，替代原三段式 Tabs）：课程页 = 先行组织者卡（LessonIntroCard 路线图）→ 小节序列（SectionNav sticky 锚点导航 + 概念块与内嵌牌例同屏 + 顺序推进 CTA「进入下一节 / 进入实战练习 / 完成学习」）→ 综合实战（PracticeDrill）→ 课后测验（LessonQuiz）。小节由 `utils/lessonUnits.ts` 的 `deriveLessonUnits` 派生（显式 `lesson.units` 字段优先，否则按 content 的 heading 分节、examples 按语义配对 exampleId）；`location.hash`（`#uN`）支持直达小节，`handleRestart` 以 `history.replaceState` 清理 hash 残留。

   **L4 说明**：原 Level 4 曾拆分为 L4A（范围与 EV 思维：翻前范围构造、EV 计算与应用）与 L4B（GTO 与博弈论：Nash 均衡、MDF、最小防御频率等）；现已合并为单一 L4 条目（`id: l4`，`standardLevel4.ts` 共 17 门课 = 13 门核心课（`l4-*`）+ 4 门 drill（`drill-l4-range-id` / `drill-l4-ev` / `drill-l4-gto` / `drill-l4b-frequency`）），原 L4A/L4B 条目不再存在。

2. **基础 Drill 集合**（`components/drills/`）：
   | Drill | 题量 | 题库文件 | 覆盖维度 |
   |------|------|------|--------|
   | HandRankingDrill | 10 题 | `handRankingQuestions.ts` | 牌型识别（末 2 题简单起手牌比较） |
   | PositionDrill | 8 题 | `positionQuestions.ts` | 位置意识（6-max 牌桌点击） |
   | OutsDrill | 8 题 | `outsQuestions.ts` | 听牌计数（同花/OESD/Gutshot/二四法则） |
   | PotOddsDrill | 6 题 | `potOddsQuestions.ts` | 赔率计算（含图形化可视化） |

   统一 `DrillProps` 接口：`onComplete(result)` / `onExit()`，复用现有 CardSVG / HandDisplay 组件。题库均以 `promptKey` / `optionsKeys` / `explanationKey` 引用 i18n key（多语言驱动）。

   **ChoiceDrillRenderer 通用组件**（`components/drills/ChoiceDrillRenderer.tsx`）：通用选择题 Drill 渲染器，接受题库数据与配置参数，支持自定义题目数量、随机抽取、五级反馈接入，L2-L8 每级新增的 2 个 Drill 均通过此组件渲染。

   **DrillComponentName 类型**：`'HandRankingDrill' | 'PositionDrill' | 'OutsDrill' | 'PotOddsDrill' | 'ChoiceDrill'`（共 5 个值），其中 `'ChoiceDrill'` 对应 ChoiceDrillRenderer 通用渲染器。

3. **学习路径**（`learningTracks.ts`）：零基础快速入门 track 按顺序插入基础 Drill，引导新手完成入门训练。

   **学习路径横向推荐**：每个 LearningTrack 新增 `relatedTrackIds?: string[]` 字段，完成当前课程路径后推荐关联路径，形成学习网络。

   **前置条件**：`LevelInfo` 类型新增 `id?: string` 和 `prerequisiteLevelIds?: string[]` 字段，支持跨等级解锁规则：
   - L7（现金桌专项）需完成 L3 + L5
   - L8（高级剥削策略）需完成 L4
   - 本土低级别盈利路径需完成 L1-L3

   **等级解锁判定（按 Level 条目 id）**：store 提供两个方法——`isLevelUnlocked(level: number)`（按 level 数字，同 level 数字任一条目满足即解锁，用于兼容旧调用）与 `isLevelEntryUnlocked(levelId: string)`（按 `LevelInfo.id` 精确判定，如 `l4`/`l7`）。UI 门禁（`CourseView` / `ConceptGraph` / `AcademyHome`）统一使用 `isLevelEntryUnlocked`。标准 L4 已合并为单一 `l4` 条目、变体 L4 同为 `l4`，原 L4A/L4B 双条目门禁被旁路的问题不再存在。`CourseView` 对本土课按 `LOCAL_TRACK.prerequisiteLevelIds` 单独判定。级别认证（`LevelCertification`）题池按 `LEVELS.filter(l.level === level)` 合并同 level 全部条目，`submitCertificationAttempt` 的 questionCount 以组件实考抽题结果传入，题池上限为 `min(合并题池, 20)`（legacy `attemptCertification` 已于 v8 移除）。

4. **知识图谱**（ConceptGraphView）：
   - 使用 SVG + framer-motion 渲染节点和边
   - 节点状态：已掌握（绿色）、学习中（金色）、未解锁（灰色）
   - 支持点击节点跳转到对应课程
   - 数据源：课程依赖关系图（DAG）

5. **对手形象系统**（`data/opponentProfiles`）：`OpponentProfile` 类型定义对手分类（TAG / LAG / NIT / CALLING_STATION），含 VPIP / PFR / aggressionFactor 统计与应对策略。

6. **能力评估（v8 收敛）**：用户可见能力画像以 `progress.eloByVariant` 为单一事实源；策略侧自适应难度只读 `recentPracticeResults`（由 `recordPracticeResult` 维护，cap 50）。`abilityAssessment` 随 v8 移除，不再有第二套能力值。

7. **快速训练入口**：`QuickDrill` 组件接收 `quick=true` 参数进入快速模式（固定 5 题、自适应难度），`?quick=false` 为 8 题完整练习。5 题速训从策略学院课程新题池抽取并按学习状态混入到期 SRS；8 题完整练习只从课程新题池按手选难度抽取，不混 SRS。模式语义为翻前 / 数学 / 混合。完成时调用 `recordTrainingDay` 计入 Streak，XP 计算（每题 +10 / 全对 +20 奖励），训练记录 mode 为 `quick-drill`（课程练习保持 `practice`）；进度统计与最近训练标签将速训独立展示，不与课程练习合并。

7b. **谜题弱项回流**：`progress/utils/learningWeakness.ts` 从训练明细的 `topic` / `relatedLessonId` 派生近 30 天、至少 3 次、正确率低于 70% 的前 3 个弱项；按正确率升序、样本量降序、最近训练时间降序稳定排序。`QuickDrill` 经 progress 公共入口读取弱项课程 ID，并在难度匹配前提下优先抽取对应课程题；无弱项时回退 ELO 维度。谜题成绩只作为弱项信号，不直接折算 ELO。

8. **课程双层门禁**（v2.1 新增）：
   - `CourseView` 在挂载时检查两道门禁：
     - **Level 门禁**：用户当前 `level` 必须 ≥ 课程所在等级
     - **Prerequisite 门禁**：课程 `prerequisites?: string[]` 中所有课程 ID 必须已完成
   - 任一门禁不通过时显示锁定提示卡片，不渲染课程内容（防止 URL 绕过）
   - **例外**：`local-mental-tilt-recognition` 课程无前置依赖，跳过 prerequisite 检查（情绪管理可随时访问）
   - `Lesson` 类型新增 `prerequisites?: string[]` 字段（定义于 `strategy-academy/types.ts`）
   - 当前已声明 prerequisite 的课程：`l2-4bet-strategy` / `l2-squeeze`（均依赖 `l2-3bet-basics`）

9. **QuickDrill 自动降级**（v2.1 新增）：
   - 连续答错 ≥3 次时调用 `progress.shouldDownshiftDifficulty()`，自动降级难度（不低于 beginner）
   - 降级后的题目从更低难度池抽取

10. **每日计划生成**：
    - `progress/utils/dailyTrainingPlan.ts` 的 `generateCrossModuleDailyPlan` 是唯一每日计划生成入口，返回跨模块推荐列表 `DailyRecommendation[]`，覆盖训练模块与理论复习/下一章。
    - 原 strategy-academy 的 `dailyPlan.ts` / `generateDailyPlan` 已删除，禁止在学院侧新增第二套每日计划。

10b. **课程内容渲染层 key 覆盖**（2026-08 全量迁移）：
    - **背景**：课程正文/题库/例题/实战数据（data/** 约 1.5MB 中文）保持硬编码中文原文，全量重写数据层成本极高且破坏引用完整性。
    - **方案**：渲染层 key 覆盖——模块级 `utils/contentKeys.ts`（strategy-academy 与 theory-academy 各一份，命名空间隔离）提供 key 生成函数，消费组件统一 `t(key, { defaultValue: <数据层中文> })`；英文界面命中 i18n key，中文界面回退数据层原文（行为零变化）。
    - **key 命名**：正文段落（section 无稳定 id）用 `lessonId + content 数组索引` 派生（`academy.lessonContent.<lessonId>.<i>` / `theory.content.<chapterId>.<i>`）；quiz/example/practice/drill 均有稳定 id 直接用 id 派生（`academy.lessonQuiz|lessonExample|lessonPractice|drill|opponentDrill.<id>.*` / `theory.quiz.<id>.*`）；术语 `academy.term.<id>.*`；对手档案 `academy.opponent.<id>.*`（跨模块共享）；Basics `academy.basicsContent.<stepId>.<i>`；unit 标题 `academy.unitTitle.<lessonId>.<unitId>`；theory 学习目标 `theory.chapterObjectives.<chapterId>.<i>`。
    - **命名空间冲突规避**：`academy.content/quiz/practice` 已被 UI chrome 占用，课程内容统一用 `lesson*` 前缀（`lessonContent/lessonQuiz/lessonPractice`）；`theory.objectives` 被 UI 标签占用，改用 `chapterObjectives`；quiz 题库并入现有 UI `quiz` 对象（UI 标签 + 题目共存）。
    - **翻译文件组织**：`locales/{zh,en}/academy-course/` 子目录按课程代码文件拆分（`level1~8.json` + `short-deck.json` + `heads-up-l3~l8.json` + `local-lessons.json` + 专题文件），由 `i18n/academyCourse.ts` 按文件懒加载并 deep 合并注入 `academy` 命名空间，`t()` 路径不变；academy.json 瘦身为 UI chrome。路由入口不再整批加载（详见第 12 条）。
    - **选项排序治理**：quiz/practice/drill 的 resolve 函数先 `t()` 解析（option 用原始索引派生 key），再由调用方走既有排序出口（`orderQuizQuestion` / `orderPracticeOptions` / `orderTheoryQuizQuestion` / `orderDrillOptions`）重排；种子只依赖 id，zh/en 顺序一致，correctIndex 同步重映射。
    - **守卫**：`src/i18n/contentI18n.test.ts` 强化为全量遍历断言——从数据模块（`ALL_VARIANT_LESSONS` / `LOCAL_LESSONS` / `BASICS_STEPS` / `GLOSSARY_TERMS` / `OPPONENT_PROFILES` / `OPPONENT_DRILL_QUESTIONS` / `ALL_VARIANT_THEORY_LEVELS`）遍历生成全部渲染消费点 key（expectedCount ≈ 12948），断言 zh/en 双语 JSON 均存在；localeParity / curriculumIntegrity / theoryIntegrity / 排序分布守卫保持绿。存在性检查**不覆盖**"文案已改而译文陈旧 / 下标错位"，对齐由 `src/i18n/contentAlignment.test.ts` 逐字镜像断言（见本节第 17 条）

12. **加载分层（2026-10）**：与理论学院同构的三层懒载，禁止任一层回退为全量静态依赖——
    - **数据**：`data/lessons/manifest/` 是由完整课程生成的目录摘要（`pnpm academy:manifest`），Home/store/成就检查/轨道/图谱/每日计划只读它（`utils/academyMeta.ts` + `utils/trackMeta.ts`）。完整课程由 `data/lessons/loaders.ts` 按「课程 → 所属 Level」动态 import（标准 L4 即 `standardLevel4.ts`；变体走各自 index；本土课走 localLessons）；`CourseView`/`LevelCertification`/`QuickDrill` 经 `useAcademyLessons` 消费。vite `manualChunks` 只拆有限分支（摘要 `academy-manifest`、轨道 / 基础 / 概念数据与 `puzzle-data`、`vendor-framer` / `vendor-react-dom`，完整清单见 §8.3 与 `vite.config.ts`），不逐 Level / 变体建 chunk；摘要 import 不得拖入课程正文
    - **内容语言包**：`i18n/academyCourse.ts` 按文件加载（课程页 = `levelN|变体|local` + `term/opponent/opponentDrill`；Basics = `basics`；认证 = `levelN` + 专题；速训 = 标准全级别），成功才入缓存、失败可重试、并发共享 in-flight；语言切换只补已访问文件。en 下页面经 `useAcademyCourseI18n` 等待目标文件，zh 直接渲染数据层原文
    - **意图预取**：首页课程阶梯/继续学习卡在 hover/focus 时预取目标课程所属 Level 的完整数据；点击后直接命中缓存
    - **守卫**：`data/lessons/manifest.parity.test.ts`（摘要 ↔ 完整数据）、`data/lessons/loaders.test.ts`（Level/变体映射与速训全量）、`i18n/academyCourse.test.ts`（课程 id → 文件映射、定向加载、语言切换补载）

11. **新增课程**（v2.1 新增）：
    - `l3-3bet-postflop`：3Bet 翻后策略
    - `l7-hu`：单挑（Heads-Up）策略
    - `l5-tools`：扑克工具使用指南
    - `l5-online-vs-live`：线上 vs 线下差异与调整

12. **互动示例预测暂停（checkpoint）**（2026-08 P2 新增）：含 exampleId 且有 practice 的小节默认开启 `checkpoint`（含显式声明），`HandExampleComponent` 以 `interactive` prop 切换到 `PredictionPrompt` 互动模式——先猜后揭示（生成效应 + 自我解释效应）：预测区三动作按钮（正确决策 / 常见错误 / 干扰项，由现有数据派生零新字段）+ 五级反馈徽章（复用 `GRADE_DISPLAY_CONFIG`，evLoss 由 `commonMistake.evLoss` 解析兜底 3）。**设计豁免登记**：checkpoint 为脚手架性质，纯本地 state（`LessonContent.checkpointAnswered`），不接 ELO / 不 emit trainingEvents / 不调用 progress store（与 theory-academy 章末小测豁免同类）。

13. **降级复习闭环（P3 新增）**：`PracticeDrill` 自适应降级且 `shouldRecommendReview` 命中时，以常驻提示条替代 4 秒 toast，点击「返回复习」经 `onReviewRequest(topics)` 回跳——topic 与 unit.title 双向包含匹配（无匹配回退第 1 节），跳转后经末节 CTA 重新进入实战（drill 重开，P4 后小节完成状态持久化但 drill 中途状态不持久化）。完成页新增「重新实战」入口（`CourseDoneView.hasPractice` + `onRestart('practice')` → `restartTarget` 经 phase 重挂载直达实战视图）。

14. **反馈三态诚实渲染（呈现层）**：`PracticeDrill` 的反馈渲染逻辑下沉 `utils/practiceFeedbackView.ts`，按 `PracticeOption.evLoss` 是否有真实标定分三态——有有限数值 → `calibrated`（`calculateGrade(evLoss)` + `GRADE_DISPLAY_CONFIG` 等级与 EV 损失）；无 evLoss 且答对 → `correct`；无 evLoss 且答错 → `incorrect`（仅对/错 + 正确项提示）。取代旧实现 `calculateGrade(evLoss ?? (isCorrect ? 0 : 3))` 的兜底伪造档位（产品口径见 PRD §5.3.6 / §6.7.1 EV 标定诚实性）。`evImpact` 自由文本着色判定下沉 `utils/evImpactTone.ts`：仅在字符串**起始位置**可解析出数值时着色（严格为负 → danger，≥0 → success），解析不出一律中性（叙述型文案夹带的数字不猜方向）。标定覆盖率由 `utils/evCalibration.test.ts` 固化为**只能上升的棘轮**（数据源经 `import.meta.glob(..., '?raw')` 扫描课时源码统计携带数值型 `evLoss` 的选项数，不引入整个题库模块，也不依赖 Node fs/类型）。**未变更**：对错 / 连击 / SRS / ELO 的判分输入，以及 `shared/types/decisionFeedback.ts` 的 `GRADE_THRESHOLDS` / `calculateGrade` / `buildDecisionFeedback` 契约完全保持原样。

15. **理论支撑引用完整性守卫（反向死链）**：`data/theoryReferenceIntegrity.test.ts` 扫描策略课时中 `type: 'theory-reference'` 段落，断言其 `data.theoryChapterId` 指向的理论章节真实存在，且**每个** theory-reference 段落都带可跳转 id（无 id 者只能渲染为纯文本标签）。目标 id 全集经 Vite 原生 `import.meta.glob(..., '?raw')` 读取 theory-academy 数据源码正则扫描得出——两模块互相 import 被 `eslint.config.js` 的 `ALLOWED_CROSS_IMPORTS` 禁止，引用只能是 ID 字符串，故目标存在性必须由守卫保证；不维护手工镜像清单，章节增删不引入漂移。与 §5.8b 的 `CROSS_MODULE_LESSON_IDS`（理论→实践方向）互补，两个方向的悬空引用各有断言。

16. **理论桥接可点化**：`components/content/TheoryReferenceBlock.tsx` 的跳转解析优先 `data.theoryChapterId` → `/theory/chapter/:id`，回退旧形态 `data.lessonId`（`data.target === 'theory'` 走理论章节路径，否则 `/lesson/:id`），二者皆无时渲染纯文本标签，不生成死链。

17. **内容与测验的原子变更守卫**（落在 `src/i18n/`，两学院共享）：新增单源生成器 `contentKeyEntries.ts`（遍历课程数据产出 key ↔ 原文映射），由 `contentI18n.test.ts`（key **是否存在**）与新增 `contentAlignment.test.ts`（key ↔ 原文**是否对齐**）共同消费，消除两处重复遍历。对齐守卫断言分三层——① 索引族长度对齐与 orphan（locale 残留的下标条目即错位信号）② zh 逐字镜像（locale 值 === 数据层原文）③ en 非空且不含汉字（术语卡 `chinese` 字段例外）。历史漂移冻结在独立文件 `contentAlignment.baseline.ts` 的**棘轮基线**：只允许减少、修复一条删一条，守卫内置「基线卫生」断言禁止为跑绿新增条目。规则口径见 PRD §6.7.4 / §10 R11。

18. **题库分层与评估抽取（2026-11）**：标准课题库从 level/local 文件迁入 `data/lessons/variants/standard/quizBank/level1..8.ts` + `local.ts`（`Record<lessonId, QuizQuestion[]>`）；单挑课题库在 `data/lessons/variants/heads-up/quizBank/l3hu..l8hu.ts`（每课 10 题，q1–q5 由原 level 文件逐字迁入、题号与选项顺序不变）。`utils/applyQuizBank.ts` 薄包装 shared `mergeQuizBank`，在静态聚合与 `loaders.ts` 按 Level 注入；单挑 `heads-up/index.ts` 统一注入后，`ALL_VARIANT_LESSONS` 与运行时 loader 消费同一结果。每门非 Drill 标准课 8–12 题、单挑课 10 题；课时测验经 shared `drawByAttempt` 按 `lessonId#attemptNumber` 抽 5 题；Level 认证从该级全题库抽 20 题（`certificationExam.ts`，仍仅标准变体），不再复用固定课时卷。课程内容数据文件不做行数限制（策略 `lessons/variants` / `localLessons` / `basicsContent`；理论 `levels/variants` 的 Level / chapters / quizBank / blocks）；逻辑文件（loaders / 组合器 / index）仍受 ≤300 目标与 >400 硬失败约束。

19. **Store 评估状态（v8 收敛）**：`lessonAttempts: Record<lessonId, { attempts; firstScore; firstCorrect; firstTotal; bestScore; lastScore; lastAt }>` + `recordLessonAttempt` 是课后尝试的**唯一事实源**（首次成绩计掌握度/ELO，重考只更新 best/last 并进题级 SRS）。v8 已移除 `firstAttemptScores` / `lastAttemptScores` 镜像与 legacy `attemptCertification`；进步回放与掌握度改读同一份数据（`AcademyDataSource.getLessonAttemptsSnapshot()`）。认证记录含 `variant:'standard'` / `totalQuestions` / `poolSize` / `questionIds?`；`getCertificationState` 与 `submitCertificationAttempt` 为唯一认证入口（完成门禁、标准变体、有效期内不可重考、失败 24h 冷却、过期续期）。

20. **ELO 统一写入**：课时测验首考逐题 `progress.updateElo(lessonMeta.eloDimension, correct, difficulty)` + `recordAnswer`；重考不写 ELO/情绪计数。`PracticeDrill` 每答写 ELO（维度取 `relatedLessonId` → `lessonMeta`，兜底 postflop），并以 `recordPracticeResult` 只维护 `recentPracticeResults`（cap 50）作为自适应难度窗口——v8 起不再维护 `abilityAssessment`。基础 Drill 完成时按正确率写一次；认证不写 ELO（凭证不是学习）；Level Checkpoint 首轮写 ELO、重考不写（见第 27 条）。`store.bootstrap` 改调 progress store 的 `seedEloFromOnboardingAbility(onboarding.initialAbility)`（仅 `gamesPlayed === 0` 时播种），`syncEloFromAcademyAbility` 已随 v8 移除。用户可见能力画像以 `eloByVariant` 为单一事实源。

21. **题级 SRS**：`utils/strategySrs.ts` 薄包装 shared `buildQuestionReviewItems`；id 前缀 `strategy:`（与 theory 的 `theory:`、旧 lessonId 裸键隔离），label/front/back 存 `academy.lessonQuiz.<qid>.question/.explanation`，metadata 带 `/lesson/<lessonId>`。`completeCourse` 在每次尝试都 emit + `recordTrainingDay`，**仅按 `wrongQuestionIds` 写题级 SRS**；满分或 Drill 不再新建课时级整课复习项（存量旧项保留，不迁移、不删除，仍按同一 SRS v2 调度并可在达到掌握条件后退出）。`PracticeDrill` / `QuickDrill` 新题答错由 `utils/practiceDrillSrs.ts` 写入题级项（`strategy:<questionId>`、`academy.practice.srsFront/srsLabel` + `academy.lessonPractice.*` 选项 key；复习题 `review-*` 不走新建，只按 QuickDrill 回写路径推进）。`useEnsureReviewSourceI18n` 从 canonical `/lesson/<lessonId>`（兼容旧 `/academy/lesson/...`）与 `academy.lesson(Quiz|Practice).*` key 反解 lessonId，按需加载 `academy-course` 文件。

22. **lessonMeta 与双向桥接**：`data/lessonMeta/` 覆盖 92 门标准课（含 Drill/本土课）与 12 门单挑课（`headsUp.ts`），每课 `eloDimension` + `theoryAnchors`（≥1 理论章 id）。标准与单挑分表导出、运行时合并查询：标准锚点只允许 `t<n>-*`，单挑锚点只允许 `t<n>hu-*`；`lessonMeta.integrity.test.ts` 用 raw glob 分别扫描理论标准/单挑数据断言锚点存在且不跨变体，`theoryReferenceIntegrity.test.ts` 同时校验 inline `theory-reference` 与 lessonMeta 锚点（按课时 id 前缀分流）。策略首页/课程完成页/认证失败页用 `TheoryBridgeCard`（薄包装 shared `AcademyBridgeCard`）链到 `/theory/chapter/<id>`；理论 Checkpoint 完成后提供 `/academy/certification/<mappedLevel>` CTA。跨模块只传路由/ID 字符串。

23. **两院共享层（2026-11）**：`shared/types/academy.ts` 统一 `AcademyQuizQuestion` / `AcademyBridgeItem` / `AcademySearchItem` / `MasterySummary`；`shared/utils/academyQuizBank.ts`（`mergeQuizBank`）、`academyQuizDraw.ts`（`drawByAttempt`）、`academySrs.ts`（`buildQuestionReviewItems`）、`academyMasteryScale.ts`（`ACADEMY_MASTERY_THRESHOLDS` / `getMasteryState`，两院阈值与三态单源）；掌握度汇总 `academyMastery.ts`（`summarizeMastery` / `resolveFirstScore`）因单消费位于 `strategy-academy/utils/`，只 re-export 旧阈值入口、不再自持阈值；`shared/components/academy/` 提供 `AcademyBridgeCard` / `AcademyMasteryCard` / `AcademySearchShell` / `AcademyBookmarksPanel`（strip / panel 两形态）/ `AcademyNotesPanel`（受控草稿 + 字数上限 + 显式保存）/ `ContentIssueReportDialog`（mailto / 剪贴板降级）/ `AcademyReadingPlane`（阅读页双栏骨架：主列 768 + xl 学习导轨，导轨内容由两院注入）。理论 S2、策略 T3/T4 与 P2 工具均以薄包装消费，shared 层只接收 items / labels / callbacks，禁止读 store、查目录、拼路由或 import feature；理论原有 ARIA/文案/视觉保持不变。

24. **persist v5 → v11**（`migrateStrategyAcademyState` 纯函数，按 `fromVersion` 逐版顺序执行；当前 version 数值以 `store.ts` 为准）：**v6** 由 `firstAttemptScores` / `lastAttemptScores` / `quizScores` / `completedLessons` 反推 `lessonAttempts`（过滤 `practice-*` 非课时键），已完成但无分数的课时补 `attempts=1`（避免重考被误判首次），已有 `lessonAttempts` 不覆盖；**v7** 注入 P2 字段默认值（`placement: null` / `checkpoints: {}` / `bookmarkedLessons: []` / `lessonNotes: {}`）；**v8** 删除 `abilityAssessment`、`firstAttemptScores` / `lastAttemptScores` 镜像与 legacy `attemptCertification`（只删字段，不动 `progress` / `certifications` / `lessonAttempts`）；**v9** 删除无消费方的 `dailyPlan` 字段；**v10** 标准 L4A/L4B 合并为单一 L4 条目——`placement.recommendedLevelId` 经 `normalizeLegacyRecommendedLevelId` 归一为 `l4`，`placement.creditLevels` 中的旧 `l4a` / `l4b` 按部分免修直接丢弃（不映射为 `l4`）；**v11** 清除 `placement.creditLevels` 中由带缺陷的 v9→v10 迁移落盘或异常残留的 `'l4'` 与旧 `l4a` / `l4b`（新版口径下 `creditLevels` 只包含推荐起点之前的 L1–L3，正常流程不会写入 `l4`）。v10 / v11 迁移明细与定位测评口径见第 26 条。迁移为原地合并，进度 / 认证 / lessonAttempts / P2 字段全程保留；老存档零丢失，回滚只丢失新增字段。

25. **变体认证 de-scope**：本批 `getCertificationState` / `submitCertificationAttempt` 在非 standard 变体返回 `wrong-variant`；`LevelCard` / `LevelLadder` 仅在标准变体展示认证入口；PRD §5.16.8 / §5.17.3 同步声明“标准变体认证已上线、变体认证规划中”。变体认证接入时需新增 variant 维度键并提升 persist version。

26. **策略定位测评（16 题，只放宽解锁）**：题库 `data/placementQuestions.ts`（16 题，`PLACEMENT_TOPICS` 覆盖牌型 / 位置 / 赔率 / 翻前范围 / C-bet / EV / GTO / ICM；选项渲染前经 `orderResolvedOptions` 重排，判分以重排后对象为准）；`utils/placement.ts` 提供 `scoreToRecommendedLevel`（0–4 → L1、5–8 → L2、9–11 → L3、12–16 → L4，非有限值按 0 分钳制）、`creditLevelsForLevel`（推荐起点之前的 Level 单调前缀）与 `PLACEMENT_MAX_CREDIT_LEVEL = 'l4'`；persist v10 的迁移把旧存档推荐起点中的 `l4a` / `l4b` 归一为 `l4`，旧 `creditLevels` 中的 `l4a` / `l4b` 属于对原 L4A / L4B 的部分免修，**直接丢弃而不映射为 `l4`**（避免旧 15–16 分用户的 L4A 免修被扩大为整个合并后 L4 的免修，与新版 15–16 分仅免修 L1–L3 的口径对齐）；persist v11 的迁移进一步清除 v10 存档 `creditLevels` 中由上述缺陷或异常残留产生的 `l4`（新版口径下 `creditLevels` 只包含推荐起点之前的 L1–L3，正常流程不会写入 `l4`），使曾运行过缺陷版本并已落盘的存档也恢复为仅 L1–L3 免修；`utils/p2State.mergePlacement` 负责 creditLevels 并集与「重测不降级」（取更高起点，未知 id 按低档）。`store.recordPlacement` 只写 `placement`，**绝不写 `completedLessons`**；`isLevelEntryUnlocked` 把 `placement.creditLevels` 作为额外放行条件，**L5+ 条目不接受 credit**。`PlacementTestPage` 负责逐题 / 结果 / 重测，不写 ELO、不写 SRS、不 emit trainingEvents。
27. **Level Checkpoint（形成性，12 题）**：`utils/checkpoint.ts` 从该 Level 已应用题库抽 `CHECKPOINT_QUESTION_COUNT = 12` 题（题池不足时全量），每题带来源 `lessonId` 与 `eloDimension`；抽题键 `checkpoint-level-<n>`（`getCheckpointDrawKey`），`recordCheckpointAttempt` 只持久化 `checkpoints[level]`（attempts / firstScore / bestScore / lastScore / questionIds / lastAt）。`LevelCheckpointPage` 以 `isLevelLessonsCompleted(level)` 为入口门禁（URL 直达只渲染锁定原因与完成进度）；首轮逐题 `updateElo(sourceDimension, correct, difficulty)` + `recordAnswer`，`utils/checkpointSrs.ts` 按来源课生成 `checkpoint:l<level>:<qid>` 复习项（首轮与重考一致）；重考只更新成绩与 SRS，不写 ELO。**不发证、不解锁下一级、无冷却**，与认证（§5.16.8）分开入口。
28. **课时工具与内容运营（P2）**：
    - **书签 / 笔记**：store 字段 `bookmarkedLessons: string[]` / `lessonNotes: Record<lessonId, { text; updatedAt }>`；`toggleLessonBookmark` 幂等，`saveLessonNote` 只存纯文本、trim 后按 `MAX_LESSON_NOTE_LENGTH = 2000` 截断、空文本即删除。UI 由 shared `AcademyBookmarksPanel`（strip / panel 两形态）与 `AcademyNotesPanel`（受控草稿 + 显式保存）承载，策略侧薄包装 `StrategyBookmarksPanel` / `StrategyNotesPanel`，课时页入口 `LessonBookmarkButton` + `/academy/bookmarks` 收藏页。二者均为阅读辅助，不参与门禁、不写进度。
    - **内容运营**：`data/contentOps.ts` 的 `getLessonContentMeta(lessonId)` 提供 92 门标准课 + 12 门单挑课的 `lastReviewed`（`YYYY-MM-DD`）与可选 `sources`（引用 bibliography 条目 id），未知课时回退不渲染；`LessonReviewMeta` 展示「最近校对」并挂 shared `ContentIssueReportDialog` 的策略适配 `StrategyContentIssueReport`（mailto / 剪贴板降级，无后端、不记录用户身份）。`data/bibliography.ts` 按 Level 聚合 11 本策略教材（L1–L8 每级至少 1 本），`StrategyBibliographyPage` 只读，不复制理论学院书目数据。
    - **全文搜索**：`utils/searchIndex.ts` 首次查询 ≥2 字符（`SEARCH_MIN_QUERY_LENGTH`）才经 `loadAcademyLessonsForSearch(variant)` 懒加载当前变体课时并**按变体缓存**索引（standard = 速训全量，short-deck / heads-up = 变体专属课；并发共享 in-flight、失败清空可重试、`resetLessonSearchIndexCache` 仅测试用）；命中标题 / 副标题 / objectives / 正文 / 小测题干，结果去重、上限 `SEARCH_MAX_RESULTS = 20`、带 `SEARCH_SNIPPET_LENGTH = 80` 片段。`StrategySearchPage` 保留标题/副标题即时结果，正文结果异步补全，加载失败降级为标题搜索，不阻塞首页；UI 复用 shared `AcademySearchShell`。
29. **v8 技术债清理**：删除 `abilityAssessment`、`firstAttemptScores` / `lastAttemptScores` 镜像与 legacy `attemptCertification`（组件只走 `submitCertificationAttempt`）；`recordPracticeResult` 只维护 `recentPracticeResults`，自适应难度行为不变。`AcademyDataSource` 新增 `getLessonAttemptsSnapshot()`（由 `strategy-academy/store.bootstrap.ts` 注册，shared `useAcademyDataSource` 暴露 `useAcademyLessonAttemptsSnapshot`），progress `ProgressReplay` 改读该快照而不 import feature。progress store 新增 `seedEloFromOnboardingAbility(ability)` 取代 `syncEloFromAcademyAbility`（`store.bootstrap` 直接调用，仅 `gamesPlayed === 0` 播种；`emotionalControl` 固定 50）。回归由 `store.migrate.test.ts` / `store.persist-shape.test.ts` / `store.p2.test.ts` / `ProgressReplay.test.tsx` 锁定。
30. **路由（P2）**：新增 `/academy/placement`（PlacementTestPage）、`/academy/checkpoint/:level`（LevelCheckpointPage）、`/academy/bookmarks`（StrategyBookmarksPage）、`/academy/bibliography`（StrategyBibliographyPage）；`/academy/search` 原地升级为全文搜索（组件 `StrategySearchPage`，按当前变体加载标准全量 / 单挑 12 课索引，UI 复用 shared `AcademySearchShell`）。全部经 `React.lazy` + `<LazyWrapper>` 注册，i18n 走 `/academy` 路由分组（`academy.*`）。

31. **单挑策略全量对齐（2026-11）**：单挑 12 课从「每课 5 题内联 + 1 牌例」对齐到标准课深度，契约由 `data/lessons/variants/heads-up/headsUpVariantParity.test.ts` 固化——12 课 / L3–L8 全覆盖 / level 内 order 连续 / 每课 10 题（q1–q5 保留，SRS 不断链）/ ≥3 个 HandExample / ≥4 个 practice（l7 保持 5）/ ≥10 段正文 / ≥2 条 theory-reference / ≥2 个 units / `anteStructure='sb_ante'`。`quizShuffle` 分布守卫纳入全部变体课时；`curriculumIntegrity` 对变体 quiz / practice / units 做同一套断言，变体卡牌（含短牌）全量校验。数值由各 Level `quantAudit.l3hu..l8hu.test.ts` 复算。i18n 按 Level 拆为 `academy-course/heads-up-l3..l8.json`（zh 逐字镜像数据、en 人工译文），`deriveAcademyCourseFilesForLesson` 对 `l<n>hu-` 映射到对应文件；`huPositionOrderGuard` 扫描六份新 locale。单挑文案与题库不改变持久化 schema，认证仍 de-scope。变体阶梯门禁按 `activeVariant` 的 Level 序列解析：`isLevelEntryUnlockedByCompleted` 新增可选 `levels` 参数，store 优先在变体序列中查找条目并解析 `prerequisiteLevelIds` / 上一级；变体 L4 在 manifest 中合并为单一条目（id `l4b`），单挑按 L3→L4→L5 推进，L8 仍只依赖 L4b，L1/L2 共享基础层回退标准序列。

32. **课程阅读页共享件（2026-11）**：`shared/components/academy/` 新增四件，消费者为 strategy-academy 与 theory-academy 两院阅读/测验链路，全经 shared、无新增跨模块边。
    - **FormulaDerivation**（公式推导单源）：计算层 `formulaParse.ts` 纯函数 `parseFormulaContent`——尾部引文剥离（`（概念源自：…）`→ sourceNote 注脚）、空行切 group、行分类启发式（标题行 / `Step N:` 前缀强制开步 / 公式符号行且非长中文散文 / 散文），编号跨 group 连续 ①–⑳（超出回退 `n.`），`numbered = 总步数≥3 || 组数≥2`；非结构化模式与策略原 `FormulaDisplay` 逐 DOM 等价（单/双行简单公式零迁移）。VARIABLE_RE 变量高亮单源迁自策略侧（追加 `Outs` / `P(胜)` / `P(负)`，前导边界改负向后顾兼容 CJK），高亮 span 类名不变。消费：策略 `content/FormulaDisplay.tsx` 薄 shim、理论 `TheorySectionRenderer` formula case。
    - **AcademyTakeawayCard**（章末要点卡）：DOM 与两院原 `LessonTakeawayBlock` 逐字一致（`.lesson-takeaway` + 标题 p + brass 圆点 ul/li），空 items 不渲染；`shared/utils/academyTakeaway.ts` 的 `assembleTakeawayItems(objectives, keyPointTexts)` 负责自动装配（objectives 在前 + key-point 按换行拆分在后，trim/折叠空白/去尾句号归一化去重，上限 6 条）。有显式 takeaway 的章节短路不双卡；objectives 必须走两院既有 i18n 解析单源。
    - **AcademyPeek**（quiz 原文 peek 折叠壳）：ui/Button quiet + ChevronDown/Up，aria-expanded/aria-controls，展开区 `max-h-80 overflow-y-auto`；label 与 children 由 feature 薄件注入（只读正文 map），shared 不 import feature、不新增 shared i18n key。
    - **AcademyStickyCta**（移动 sticky CTA）：包装 ui/Button 的**单 DOM 节点**响应式容器——移动 `fixed inset-x-4 bottom-[calc(3.5rem+env(safe-area-inset-bottom)+0.5rem)] z-40`（walnut 底 + 边框，z-40 低于 MobileNav z-50），`md:static` 还原内联右对齐；单节点避免移动/桌面双渲染。消费：策略 LessonContent、理论 TheoryChapterBody。
    - 本批零课程内容数据改动、零 persist schema 变更（渐进披露为组件本地 state）；旧 shared `FormulaBlock` 在两院消费迁移完成后删除合并进单源。

### 5.8b Theory Academy（理论学院，2026-07 新增）

与 strategy-academy 并列的独立理论学习模块（产品规格见 PRD 5.27）：理论学院负责知识构建，策略学院负责实践应用，两者形成“理论→实践”闭环。架构完全复刻 strategy-academy 成熟模式。

1. **数据模型**（`theory-academy/types.ts`）：
   - `TheoryChapterSummary` / `TheoryLevelSummary`：目录层字段（id / order / title / duration / chapters 等，**无 content / quiz / objectives**）；完整类型继承摘要，首页/store 只读摘要
   - **核心 / 增补标记**（产品规格见 PRD §5.27.11）：`TheoryChapterSummary` 增 `supplemental?: boolean` 与 `pathTags?: TheoryPathTag[]`；`TheoryPathTag = 'six-max' | 'cash' | 'mtt' | 'foundation' | 'preflop' | 'postflop'`（`pathTags` 只供静态学习路径聚合，**不参与解锁**）。**定义 `core = !supplemental`**——Level 解锁、Level 全完成、Level 进度、总进度、活跃 Level、续学建议、核心统计与掌握度一律只对 core 计算；`TheoryChapter` 继承摘要，故完整章同带这两字段，`supplemental` 缺省即 core（存量章节零改动）
   - `TheoryLevelInfo`：id（'t1'-'t9'）/ level / tier（`basic` T1-T3 | `intermediate` T4-T6 | `advanced` T7-T9）/ chapters / unlockRequirement / practiceRecommendations
   - `TheoryChapter`：id（全局唯一，前缀 `t<level>-`，与 strategy-academy 的 `l<level>-` 隔离）/ level / order / title / subtitle / duration / **eloDimension**（五维之一）/ `objectives?`（**类型可选、守卫必填**：完整性测试要求每章 3–5 条非空，类型保持可选是因为标准与变体共用该接口且旧数据缺字段不影响反序列化；渲染侧 `resolveTheoryObjectives` 按下标取 `theory.chapterObjectives.<id>.<i>`，defaultValue 回退数据原文）/ content（`TheorySection[]`）/ quiz（`TheoryQuizQuestion[]`，独立 quizBank 合并后的完整题库 8–12 题；抽题与尝试语义见 §5.8b 第 19 条）/ `practiceRecommendations?`（章节粒度桥接，**数据层字段、不进持久化**，由 `standard/index.ts` 聚合时从 `chapterPracticeMap` 附加，章节文件本身不书写）
   - `TheorySection`：type（text/heading/highlight/example/**formula**/pro-tip/key-point/takeaway，8 类，以 `types.ts` 的 `TheorySectionType` 为准）+ content（内联中文，与策略学院课程正文口径一致，渲染层 key 覆盖——`utils/contentKeys.ts` 的 `theoryContentKey(chapterId, sectionIndex)` 派生 key，消费组件 `t(key, { defaultValue: content })` 解析，数据层保持中文原文）。**段落无稳定 id，key 仅按下标**：在已有章节中间插段会让 zh/en 数组静默错位，补段只能追加到 `content` 数组末尾并同步平移两份 locale
   - `PracticeRecommendation`：lessons（{ id, title }[]，引用 strategy-academy 课程）+ trackId?（轨道）——仅字符串引用，不产生模块 import

2. **内容体系**：章节数据按 Level 拆分为 `data/levels/variants/standard/standardLevel1.ts ~ standardLevel9.ts`（课程内容数据文件属行数守卫豁免类别，阈值与豁免清单以 `src/guards/line-count-guard.test.ts` 与 §16 为唯一事实源），`data/levels/variants/standard/index.ts` 聚合为 `standardLevels`（兼容层 `data/levels/index.ts` 再导出 `THEORY_LEVELS`）。变体课程位于 `data/levels/variants/{short-deck,heads-up}/`。
   - **章数与题量不在本文档维护副本**：以 `data/levels/variants/**` 与理论结构守卫测试（`theoryIntegrity.test.ts`）为唯一事实源
   - **内容编辑准则（段落类型覆盖、公式须含推导、牌例数量下限、误区显式化、解析须解释错误选项）见 `docs/PRD.md` §6.7.1**，本文件只记录其判定落点：段落类型枚举以 `types.ts` 的 `TheorySectionType` 为准，题量区间与内容非空由 `theoryIntegrity.test.ts` 断言
   - **教材对照基线与版权合规边界见 `docs/PRD.md` §5.27.4 / §6.7.2**；实现侧仅约定标注落点：出处以内联「（概念源自：教材名 章节）」写在 `content` 段落文本中（无独立结构化字段），如需按教材聚合统计请对 `data/levels/variants/**` 做文本检索
   - **目录摘要与完整数据分层**：`data/levels/manifest/`（`pnpm content:generate` 生成）提供 Level/章节目录，`utils/theoryMeta.ts` 供 Home/store/成就检查；完整章节数据经 `data/levels/loaders.ts` 消费生成的 `contentLoaders.generated.ts` 按 Level 动态 import，运行时禁止静态引用完整 `variants/**`。`manifest.parity.test.ts` / `contentLoaders.parity.test.ts` 守卫映射一致
   - **增补章独立单文件**：6-max 现金增补章位于 `data/levels/variants/standard/chapters/t<level>-<topic>.ts`（每文件单章、单数组导出），与 `standardLevelN.ts` 的 core 章分离——Level 文件已触到单文件行数约束，且增补章可整批增删而不改动 core 文件。`standard/index.ts` 按 Level 拼接 `[...core, ...supplemental]`，`toSorted(order)` 后再统一打标，`standardLevels` 与摘要生成因此同源
   - **集中打标 `chapterMeta.ts`**（位于 `chapters/` 同级的 `variants/standard/` 下，避免被 loader 的 glob 命中）：维护 `SUPPLEMENTAL_CHAPTER_IDS`（据此置 `supplemental: true`）与 `PATH_TAGS`（章节 → 路径标签），导出幂等 `applyStandardChapterMeta(chapters)`。`standard/index.ts` 与 `loaders.ts` 都在「拼接 → 排序 → 附实践推荐」之后调它，故章节文件本身不书写这两个字段
   - **生成 loader registry**：`contentLoaders.generated.ts` 由 `pnpm content:generate` 从源数据与 locale 原子生成，`content:check` 拒绝手工漂移；新增 Level/变体/增补章只改内容与双语文案，不手改 loader 或 Vite 分包表
   - **目录摘要透传**：`pnpm theory:manifest` 的章节投影增加条件字段 `supplemental` / `pathTags`（无值不写键），`manifest.parity.test.ts` 同步断言，故摘要层足以支撑 core/增补进度、掌握度与路径展示；数据层改动后必须重跑

3. **Store**（`store.ts`，persist name `theory-academy-progress`，version 以该文件 persist 配置为唯一事实源）：
   - 状态（v5）：`progress: { completedChapters / quizScores / chapterAttempts / checkpoints / placement / bookmarkedChapters / chapterNotes / currentChapter / startedAt / flaggedQuestions / activeVariant / variantMetadata / legacyUnlockedLevels }`
   - `recordChapterAttempt(id, score, total, correct)`：总是记录 attempts/best/last；首次写 `completedChapters`、`firstScore` 与 `quizScores`；重考只做练习（不更新 ELO/Emotion/掌握度，仍可进 SRS）。章节完成由 `TheoryChapterView` 经 `progressCommands.completeLearning` 发布真实学习会话，`completeChapter` 已移除
   - `recordPlacement` / `recordCheckpointAttempt` / `toggleBookmark` / `saveChapterNote`：分别写定位免修（creditLevels 并集）、checkpoint 成绩、书签、笔记（上限 2000 字）
   - `isTheoryLevelUnlocked(levelId)`：首行 `isDebugUnlockActive()` 短路；T1 默认解锁，Tn 需 T(n-1) 全部**核心**章节完成，或前一 Level 在 `placement.creditLevels` 内（增补章不参与判定，完成增补章不回锁）
   - `getLevelProgress` / `getTotalProgress`：分子与分母都只取 core（增补章完成不改变百分比）；总进度仍按 `activeVariant` 序列自洽统计；免修不写完成态，故不计入进度
   - `resetProgress`

4. **ELO 集成**：`TheoryQuiz` **仅首次作答**调用 `progressCommands.recordLearningAnswer({ action: 'theory-first', ... })` 写入 ELO 与情绪；重考走 `'theory-practice'`，跳过 ELO/Emotion。章节完成经 `progressCommands.completeLearning` 记真实学习日（首次与重考都记）。`TheoryCheckpoint` 首轮使用 `'checkpoint-first'`，只写 ELO 与错题 SRS，不写 Emotion、训练记录或训练日。

5. **选项排序治理**：`utils/quizOrder.ts` 的 `orderTheoryQuizQuestion` 与 `utils/placement.ts` 的 `orderPlacementOptions` 为薄包装，策略（数值升序 / id 哈希种子洗牌 + correctIndex 重映射）由 `shared/utils/optionOrder.ts` 编排，接入 5.9 选项排序治理。

6. **成就集成**：`achievements.ts` 新增 `theoryChapters` / `theoryLevel` 两个 condition type 与 4 项成就；progress store `checkCondition` 通过动态 import `getTheoryStore()`（复刻 `getAcademyStore` 缓存模式）读取进度。

7. **路由**：`/theory`（TheoryHome，含 ErrorBoundary）/ `/theory/chapter/:chapterId`（TheoryChapterView，URL 直达门禁）/ `/theory/review`（疑难清单），以及 2026-11 新增的 `/theory/placement`、`/theory/checkpoint/:levelId`、`/theory/glossary`、`/theory/search`、`/theory/bibliography`；均 lazy + LazyWrapper，复用 `/theory` i18n 分组；章节页按 chapterId 所属 Level 动态加载该 Level 完整数据，Home 只载摘要；主导航「课程」覆盖 `/lesson`、`/academy`、`/theory` 三个前缀，桌面与移动端共用 `isCourseSectionPath`；`/theory` 页名为「理论地图」。

8. **数据守卫**：`data/theoryIntegrity.test.ts`（ID 唯一与前缀、小测合法性、eloDimension、实践推荐结构）/ `utils/quizOrder.test.ts`（重映射 + 分布守卫 <50%）/ `store.persist-shape.test.ts`；实践推荐课程 ID 悬空由 strategy-academy `curriculumIntegrity.test.ts` 的 `CROSS_MODULE_LESSON_IDS` 守卫，反方向（策略课时 `theory-reference` → 理论章节）由 strategy-academy `data/theoryReferenceIntegrity.test.ts` 守卫（见 §5.8 第 15 条）。

9. **理论→实践桥接**：两级粒度并存——Level 粒度在各 Level 的 `practiceRecommendations` 声明、`PracticeBridgeCard` 于本级全部章节完成时展示（定向推荐仅指向 track-beginner / track-gto / track-cash-game）；章节粒度集中在 `data/levels/variants/standard/chapterPracticeMap.ts`，由 `standard/index.ts` 的 `withChapterPractice()` 在聚合时附加到章节对象，`TheoryChapterView` 优先展示章节卡、当章节推荐被 Level 推荐覆盖且本级已完成时不重复渲染。2026-12-24 历史单向关系复核后，章节级推荐与课时 `theoryAnchors` 双向对齐（补 149 个章节课时），不再只复用 Level 的原始短名单；`theoryIntegrity.test.ts` 的 `EXPECTED_PRACTICE_LESSON_IDS` 扩为 Level + 章节实践引用的统一白名单（92 个标准课时），对 Level + 章节合集做等值断言并对章节断言非空。**白名单扩容须三处同一 commit 同步**：理论实践推荐数据、`theoryIntegrity.test.ts` 的 `EXPECTED_PRACTICE_LESSON_IDS`、strategy-academy `curriculumIntegrity.test.ts` 的 `CROSS_MODULE_LESSON_IDS`（对面断言每个登记 id 真实存在于 `LEVELS`）。课时 id 命名空间有两种——`l<level>-*` 与本土课 `local-*`（后者已由「LOCAL_LESSONS 全部并入 LEVELS」断言保证可解析，路由同为 `/lesson/:id`）；变体课时 id 两种清单都不得登记。strategy-academy `learningTracks.ts` 的 `track-theory-bridge`（“理论到实践”轨道）为经 `/academy/tracks` 泛浏览发现的通用衔接入口（按理论支柱顺序串联实战课程），不是各 Level 的定向推荐目标（P1F-05 定性，专批 A 2026-07-31）。**变体章节同样逐章桥接**：`data/levels/variants/{heads-up,short-deck}/chapterPracticeMap.ts` 各覆盖本变体全部章节，由同名 `variants/<v>/index.ts` 的 `withChapterPractice(levels)`（浅拷贝 Level 与章节后附加字段）接入，视图层与标准侧共用 `PracticeBridgeCard` 的 done 阶段分支、无变体分支。因变体课时进不了任何白名单，这一层的守卫结构换成两条替代断言（见第 15 条）。

10. **章末错题接入 SRS**：`utils/theorySrs.ts` 纯函数 `buildTheoryReviewItems(chapter, wrongQuestionIds)` 把章末错题转为复习项，由 `TheoryChapterView` 在小测完成回调里逐项 `progress.addReviewItem`。三条实现约束：
    - **id 命名空间**：复习项 id 一律 `theory:<questionId>`（`addReviewItem` 按 id 整体 upsert，裸 questionId 会与策略学院以 lessonId 为键的复习项互相吞并）
    - **载荷语言中立**：`label` / `metadata.front` / `metadata.back` 存 `theory.quiz.<questionId>.question` / `.explanation` i18n key（复用 `utils/contentKeys.ts` 单源生成函数），禁止写入任何语言的原文或译文；双语齐备性由 `contentI18n.test.ts` 与 `contentAlignment.test.ts` 断言，渲染层 `t()` 解析（见 §5.9 SRS 段）
    - **重测可入队**：SRS 记录写在首次完成早退之外（视图层），故首次答错与重测答错均可入队；`metadata.route` 指向所属章节页，`metadata.options` 刻意不传，使复习走自评模式而非多选
    - **本模块 persist version 未变更**：SRS 状态归 progress store 持有，理论侧只在视图层写入，不新增持久化字段

11. **量化口径单源**（`utils/theoryFormulas.ts`，模块内自持）：`calculateAlpha` / `calculateMDF` / `requiredEquity` / `kellyFraction`（+ `halfKellyFraction`）/ `requiredHandsForEdge` / `riskOfRuin` / 多人三式（`multiwayAllFold` / `perDefenderRequiredDefense` / `multiwayBluffEv`）/ 演练回填四式（`outsToEquity` / `pairTierCombos` / `aggressionFactor` / `vpipPercent`）共 14 个纯函数，是正文公式段与 `standardQuantAudit.test.ts` 复算块的共同口径源（锚点断言见 `utils/theoryFormulas.test.ts`）。**不下沉 shared**：shared 层不设通用扑克数学模块（`pokerMath` 归 `pot-odds/utils/pokerMath.ts`，仅赔率模块消费），本模块公式口径自持；若策略学院（`MDFVisualizer` 等）将来复用，先评估与 pot-odds 版合并再上收。参数语义须与审计口径一致——`betSize` 指该街下注总额，跟注类门槛一律用「需补入额 ÷ 跟注后底池」，死钱（前注 / Straddle）一律计入 `potBeforeBet` 而不计入 `betSize`。**牌堆参数显式化**：`outsToEquity(outs, cardsToCome, unknownCards = [47, 46])` 的第三个参数承载未知牌数，标准主线三处调用点依赖默认值零改动，短牌传导出的常量 `SHORT_DECK_UNKNOWN_CARDS = [31, 30]`（= 36 − 2 手牌 − 3 公共牌，再减转牌）；`utils/theoryFormulas.test.ts` 用「outs 1-20 逐位等于旧硬编码式」锁死默认口径不被参数化改动，`variantQuantAudit.test.ts` 的短牌 outs 复算一律调函数而非重写分数，非法上界随牌堆下移（32 outs 在 31 张口径下即 NaN）。
12. **零基础先修引导**：`TheoryHome` 侧栏私有组件 `BasicsPrerequisiteCard`，仅在当前变体 `completedChapters` 为空时渲染，以 `<Link to="/academy/basics">` 对接策略学院入门向导。因 `ALLOWED_CROSS_IMPORTS` 禁止 theory→strategy 边，该卡片**不读取**对方 `basicsProgress` 完成态、不构成门禁、不新增本模块持久化字段（jsdom 冒烟见 `components/TheoryHome.basicsGuide.test.tsx`）。
13. **章内即时计算演练**：题源 `utils/theoryCalcDrills.ts`（`CHAPTER_DRILL_SLOTS` 声明哪些章节有哪些公式槽位；`buildCalcDrill(chapterId, slotIndex, attempt)` 从离散参数网格出题、期望值一律调 `theoryFormulas` 现算、`gradeCalcDrill` 按单位容差判分），组件 `components/TheoryCalcDrill.tsx` 挂在 reading 阶段正文之后（读→算→测微闭环，不新增 phase 状态）。四条实现约束：
    - **seed 只由「章节 + 槽位 + 换题次数」决定**，不掺日期与用户——§5.26.4 的"同题同序"契约只约束每日谜题，掺日期会让回访时题面漂移
    - **零持久**（PRD §5.27.10 的产品决策落地）：组件不调 `recordAnswer` / `updateElo` / `completeChapter` / `addReviewItem` / `recordTrainingDay` / `trainingEvents.emit`，因为 `recordAnswer` 无幂等且直连全局连错计数（自适应难度唯一入口）与每日题量预算。双向守卫：组件测试断言五类持久状态快照在混合作答后逐字节不变，`theoryCalcDrills.test.ts` 用 `import.meta.glob('?raw')` 从源码层面禁用上述 token
    - **id 空间隔离**：`drillId` 形如 `${chapterId}#d${slot}`，刻意不用 `-qN` 后缀——`flaggedReviewModel` 与 SRS 按 `-q\d+$` 反解章节 id，撞名会把演练题误当小测题处理
    - **不属选项排序治理面**：纯数值填空无 `correctIndex`，故不经 `shared/utils/optionOrder.ts` 与模块薄包装出口（依据 AGENTS.md 选项排序治理与 PRD §5.26.2 的适用范围），此判断写在该组件与生成器文件头，防后来者误判为漏接
    - 演练卡为**零持久、无 EV 标定**，反馈按 §5.9 登记豁免采二态呈现，不复用五级反馈徽章（`GradeIcon` / `DecisionAnalysis`，二者 grade 必填且会渲染 EV 数值）
    - **单位与动态 key**：`DrillUnit = percent / hands / ratio / count`，容差按单位分档且只在生成器内定义（percent 绝对 0.5 个百分点、ratio 绝对 0.05、count 绝对 0、hands 相对 5%）。模板 `theory.drill.template.<formula>`、提示 `theory.drill.hint.<formula>` 与单位 `theory.drill.unit.<unit>` 三族 key 都是 `t()` 动态拼接，`staticKeyGuard.test.ts` 对动态 key 是已知盲区——由 `theoryCalcDrills.test.ts` 补两条守卫：模板内 `{{占位符}}` 集合 ⊆ 该 drill 的 `params` 键集、每个在用单位的双语标签存在且非空（缺 key 会把判分行渲染成键面字）
    - **覆盖是部分章节**：`CHAPTER_DRILL_SLOTS` 只登记确有可口算对象的章节，未登记章节 `buildCalcDrill` 返回 null、演练区整体不渲染（组件测试断言该缺席分支）。刻意不挂槽的理由写在题源文件头（如锦标赛 ICM 递归需多步带小数的分数运算，越出"参数取自友好网格、答案可口算复核"纪律）
14. **量化口径单源归属**：`utils/theoryFormulas.ts`（含多人 `multiwayAllFold` / `perDefenderRequiredDefense` / `multiwayBluffEv`）与 `utils/theoryCalcDrills.ts` 均留在模块内，**不下沉 shared**：当前仅 theory-academy 消费，未达 shared 层 ≥2 模块准入门槛；策略学院（`MDFVisualizer` 等）复用后再上收。

15. **变体桥接的双层守卫（无白名单可用时的替代结构）**：标准侧靠"白名单等值 + 子集"两断言约束跨模块引用面，变体课时（`l<n>hu|sd-*`）与三变体共享地基课（`l<n>-*`）都进不了那两个清单——前者因不在 `LEVELS` 内会使对面的存在性断言必红，后者因本就不是变体专属课。故改由一内一外两层保证：
    - **内层（理论侧，覆盖率）** `data/levels/variants/theoryIntegrity.test.ts`：断言每个变体章节都带非空 `practiceRecommendations.lessons`（漏章或聚合链 `withChapterPractice` 被误删即红），并断言引用 id 只属两种命名空间之一，防止把标准 Level 白名单里的 id 误抄进变体表
    - **外层（策略侧，存在性）** strategy-academy `data/theoryVariantBridgeIntegrity.test.ts`：经 `import.meta.glob(..., '?raw')` 扫描变体 Level 文件与 chapterPracticeMap 的引用点，变体专属 id 断言存在于 `ALL_VARIANT_LESSONS` 且**不在** `LEVELS`（这条正是"它们为何不能进 `CROSS_MODULE_LESSON_IDS`"的事实化），共享地基课 id 断言**在** `LEVELS` 内可解析；引用点自带的回退标题与 `academy.lessonTitle.*` 权威值比对（剥掉尾部消歧括号后取等），定位统一为 `目录/文件:行号`（两变体的 chapterPracticeMap.ts 同名，只留 basename 会歧义）
    - 渲染面另有一条组件级证据：`components/PracticeBridgeCard.variant.test.tsx` 逐个挂载全部变体章节推荐，断言课时卡数量、标题实际取到 i18n 权威值（回退字面量静默生效 = key 缺失，两侧数据守卫都看不见）、跳转拼装为 `/lesson/:id`，en 侧无汉字与键面字泄漏
    - **新增变体章节必须同批登记桥接**：内层覆盖率断言会立刻拦住未登记的章节；`theoryVariantBridgeIntegrity` 的按来源分档断言（章节级 map 与 Level 级各 ≥ 下限）防止整张 map 失配

16. **变体规则性事实的方向守卫**：`src/guards/huPositionOrderGuard.test.ts`（全局不变式目录 `src/guards/`，与 `designTokenGuard` 同级）。防的缺陷类型是**规则性事实写反**而非数值近似——单挑的「翻后谁先行动 / 谁持有位置」曾在两学院正文里同时存在正反两种陈述（实测 152 处含 locale），读者看到的是自相矛盾。实现要点：
    - **判据单源**是 `shared/constants/headsUpRules.ts` 的 `headsUpRules`（SB 即按钮位、翻前 SB 先行动、翻后 BB 先行动；理论 `variants/variantRules.ts` 只做重导出，短牌 `shortDeckRules` 仍留在理论侧）；守卫除扫正文外还断言该区块自身保留 `sbFirstActionPreflop: true` / `bbFirstActionPostflop: true` 与散文一致，防止单源自己被改反而让正文"对着错的参照修"
    - **子句级三元组判定**（盲注主语 + 街道 + 方向谓语）而非全文正则：跨子句匹配会把「翻前 SB 先行动、BB 最后行动」这类正确句误判；子句无街道标记时继承段落，段落同时含翻前与翻后标记则判为不可判（不产生假绿）。谓语正则覆盖中英双语
    - **两处刻意豁免**：小测 `options` 字段（干扰项按设计就是假命题，扫它会禁止出题）与**子句自身**点名满员桌/6-max 的对比句（满员桌 SB 确实翻后先行动且 OOP，跨子句不豁免）
    - **扫描面为 4 份 HU locale**（theory zh/en + academy-course/heads-up zh/en）而非数据源码：zh locale 与数据层由 `contentAlignment` 逐字镜像锁定，故覆盖数据层且能拿到结构化字段以做上述豁免；内置"扫描字符串数 > 700"自检，locale 路径解析失效时不得空洞通过（教训见 2026-09-25 守卫路径修复）
    - **判定器自检用例**锁强度：7 条已知倒置必须判红、6 条已知正确句必须判绿，否则后续放宽正则会把守卫悄悄变成空操作

17. **加载分层（2026-10）**：理论学院是三处独立懒加载面，禁止任何一处回退为全量静态依赖——
    - **数据**：`data/levels/manifest/` 是由完整数据生成的目录摘要（`pnpm theory:manifest`），Home/store/成就检查只读它；完整数据由 `data/levels/loaders.ts` 按 Level 动态 import（每个 Level 单文件产出独立 chunk），章节页经 `useTheoryLevel` 只取当前 Level，疑难清单经 `useTheoryLevels` 逐 Level 组合。首页 chunk 不得静态引用 `data/levels/variants/**`；首页预取也只允许预取目标 Level
    - **内容语言包**：`theory.json` 只保留目录/UI 文案；正文、题目对象与 objectives 按 level 拆到 `locales/<lng>/theory-content/<levelId>.json`，由 `i18n/theoryContent.ts` 幂等加载（成功才入缓存、失败可重试、并发共享句柄）。章节页和疑难清单在 en 下等待对应 level 内容包后再渲染（zh 数据层原文即中文，直接渲染）；Dashboard 复习项由 `useEnsureReviewSourceI18n` 从 `theory.quiz.*` key 反解题 id 后补加载
    - **语言切换**：`preloadTouched` 对已访问 level 补加载目标语言内容包；核心包与内容包是同一 `theory.*` 命名空间，注入经 `addResourceBundle` deep merge
    - **意图预取**：章节阶梯与「继续学习」卡在 hover/focus 时预取当前变体完整数据，点击章节后直接命中缓存
    - **守卫**：`manifest.parity.test.ts`（摘要 ↔ 完整数据）、`levels/loaders.test.ts`（逐 Level 映射 ↔ 摘要，含未知 Level 缺省）、`contentI18n.test.ts`（theory-content 双语文件集 + 核心包不得残留正文）、`preload.test.ts`（核心包不含正文 / level 注入 / 语言切换补载）

18. **6-max 现金基准双列单源**（产品规格见 PRD §5.27.11）：
    - 数据落在模块内 `data/sixMaxBenchmarks.ts`：`SIX_MAX_BENCHMARK_SCOPE`（6 座 / 100bb / 无前注）与 `SIX_MAX_RFI_100BB_NO_ANTE` 双列（`standard` / `beginner`，键为 UTG / HJ / CO / BTN / SB）。**不下沉 `shared/`**：仅理论正文与增补章消费，未达 ≥2 模块准入门槛
    - 单源方向：`standard` 列 = range-trainer `PRESET_RANGES` 中 6-max open 预设名称的 `(~N%)` 标注（守卫逐位置解析比对）；`beginner` 列是入门简化，只受方向约束（不宽于标准列、BTN 仍为标准列最宽）
    - 守卫 `src/guards/sixMaxBenchmarkGuard.test.ts`（跨模块不变式，登记于 `src/guards/README.md`）：自带扫描面自检（解析到的预设数必须等于位置数），名称格式或预设集合被改动时不得空洞通过；增补章落地后同批断言 T4 章正文的双列行
    - 正文引用点（T3 / T4 / T7 的 RFI、VPIP、3-bet 口径）一律投影同一基准表，禁止正文自建第二套数字；新手列保留在策略入门课与旧正文作为简化教学

19. **核心 / 增补语义（`core = !supplemental`，产品规格见 PRD §5.27.2）**：
    | 计算项 | 口径 |
    |---|---|
    | Level 解锁（Tn → T(n+1)） | 只看前一级 core 章是否全部完成；仅余增补章未读时下一级**已解锁** |
    | Level 全完成 / Level 进度 / 总进度 | 分子与分母都只取 core |
    | 活跃 Level / 续学建议 / 首页统计 / 掌握度 | 只由 core 决定；增补章经理论阶梯或学习路径进入 |
    | 「6-max 补强」计数 | 增补章完成的独立计数（可选、界面标注不影响解锁） |
    | 完成记录 / 小测成绩 / ELO / SRS / 学习事件 | 增补章照常写入（学习行为真实发生），只是不计入核心进度 |

    - `utils/theoryMeta.ts` 增 `isSupplementalChapter` / `getCoreChaptersOfLevel` / `getSupplementalChaptersOfLevel` / `getCoreChapterCount` / `getSupplementalChapterCount`；保留 `getTotalChapterCount` 原语义（总章数）以免影响既有调用方
    - `isLevelUnlockedByCompleted` / `isLevelFullyCompleted` 的 `.every()` 只遍历 core；`getNextChapterSummary`：当前章为 core 时优先同变体下一个 core、无 core 则回退到下一个增补章；当前章为增补章时按扁平顺序取下一章
    - **不回锁**：core 过滤是纯读取计算，`completedChapters` 里的增补 id 不改变任何判定——老用户数据无需迁移，回滚增补章后残留的增补完成 id 只是孤立数据，core 统计自动忽略
    - 增补章语义由副标题承载（「6-max 现金局补强（可选，不影响解锁）」），`TheoryChapterView` 的门禁逻辑不变（Level 解锁即可读），避免在已到行数上限的视图里加分支

20. **掌握度与学习路径**（产品规格见 PRD §5.27.12，展示层不门禁）：
    - 阈值单源 `shared/utils/academyMasteryScale.ts`：`ACADEMY_MASTERY_THRESHOLDS = { mastered: 80, passing: 60 }`、`MasteryThresholds` 与 `getMasteryState(score, thresholds?)`；未测（undefined）→ `untested`，≥80 `mastered`，≥60 `passing`，否则 `needsReview`。`strategy-academy/utils/academyMastery.ts` 保留并 re-export 旧阈值入口，另提供 `resolveFirstScore` 与 `summarizeMastery(coreChapters, quizScores, chapterAttempts?)`；**优先读首次成绩 `firstScore`，无记录回退 `quizScores`**，练习最佳分另列展示。该汇总工具因单消费回迁策略学院，shared 不保留 `theoryMastery` 汇总第二实现，但阈值与三态被两院结果反馈共用
    - `data/theoryPaths.ts`：三条静态路径 `sixmax-cash-core` / `postflop-deep` / `mtt-bridge`（id + 主题标签 + 成员章节 id），成员由 `pathTags` 聚合，**不新增解锁条件**，也不扩大跨模块引用面
    - 组件：两院掌握度统一由课程枢纽 `CourseMasteryDualCard` 展示（含双泳道最弱项导航），理论地图不再保留独立掌握度卡；`TheoryLearningPaths` 仅标准变体渲染，展示 `x/y` 进度与下一章入口，不参与路由门禁
    - 守卫：路径完整性（路径 id 唯一、单路径成员不重复、成员都带对应 `pathTags`、标题与描述 key 双语齐备）+ 掌握度边界用例（79 / 80、59 / 60、无分、weakest 同分 tie-break）
    - **结果反馈（2026-12）**：`CourseDoneView` / `CourseDoneSlip` / `TheoryChapterDone` 均以 shared `getMasteryState(firstScore ?? 当前分)` 显示三态标题、图标 / tone、提示与「掌握度：…」徽章（只有无首考记录才回退本次）；`attemptCount > 1` 时并列本次与首考并写明掌握度仍按首次正式成绩，重考高分不改写掌握度。**三档 CTA**：待复习（needsReview）时「重练小测 / 重新挑战小测」为主 CTA、重学为金属次级、下一课 / 下一章 outline 仍可点；通过（passing）时指名下一课 / 下一章为主 CTA、重考为金属次级；已掌握（mastered）时下一课 / 下一章为主、重考降为描边；下一课 / 下一章不存在或未解锁时通过档改由重考升为主 CTA。视觉顺序统一为 主 → 次级 → 描边。策略侧「重练小测」由 `CourseView.handleRetryQuiz` 接线（清空本轮成绩 / 错题 / 回执并进入 quiz 阶段），未接线时回退为「重学本课」主 CTA，不渲染重练按钮；结果纸条 `CourseDoneSlip.onRetryQuiz` 缺省同样不渲染。反馈只读，不改完成 / 解锁 / ELO / SRS / persist，也不能因完成态显示已掌握。Drill 不调用 `getMasteryState`、不显示掌握度徽章，标题为「训练完成！」。
    - **完成回执只在一处**：`LessonQuiz` 只负责答题并一次性调用 `onComplete`（`completionSentRef` + `if (finished) return null`），答完直接交父层 `CourseDoneView` / `CourseDoneSlip`；删除 `score >= 70` 的第二结果屏、本地 `handleRetry` 与其图标 / 文案，避免与首次成绩掌握度口径冲突。`CourseView` 的完成分支为互斥三元 `doneSlipOpen ? <CourseDoneSlip open .../> : <CourseDoneView .../>`：纸条打开时完成页不在 DOM 中，全页只有一份回执与一份动作组；返回按钮统一 `ArrowLeft` 返回图标与 `min-h-11`（不用 `py-2.5` 小动作）；返回跳转经 `stateForBackTarget(back)` 携带合法 `courseFrom`，轨道跳转携带 `academyMapFrom()`。掌握度通过档提示写明「达到 {{passing}} 分通过线、未到 {{mastered}} 分掌握线；重考只作练习，掌握度仍按首次成绩」；理论掌握卡分母标签为 `academy.mastery.totalCoreChapters`（核心章）、弱项 CTA 为 `academy.mastery.weakestCtaChapter`；`resume.allLessonsDoneEyebrow` 与完成态同义（所有课程已学完），不再写「已掌握」。
    - **本轮错题复盘（2026-12）**：两院完成态共用 shared 纯展示组件 `AcademyMistakeReview`（`labels` / `resolveQuestion` 均由消费者注入，不读 i18n / store）：策略 `CourseMistakeReview` 注入 `academy.courseView.mistakeReview*` 与 `resolveQuizQuestion`，理论 `TheoryMistakeReview` 注入 `theory.chapterView.mistakeReview*` 与 `resolveTheoryQuizQuestion`。按 `wrongQuestionIds` 顺序去重、Map 匹配本轮题库并跳过未知 id，经各自 resolver 还原本轮语言的题干、正确选项与解析；`AcademyPeek` 默认折叠，展开用 `AcademyQuizExplanation tone="neutral"` 显示正确答案与解析；无有效错题返回 null。`CourseView` 只在测验完成时保存 `LessonQuizResult.wrongQuestionIds` 并传给 `CourseDoneView` / `CourseDoneSlip`，重学 / Drill 完成 / 新测验清空；两个策略结果面仅 `!isDrill` 且有题时渲染，`CourseDoneSlip` 将其与重考说明同放在 `ResultSlip.detail` 滚动区。理论 `TheoryChapterView` 仅完成时保存本轮 id（并入本地 result state），重考、返回阅读与切换章节时 `setResult(null)` 清空，`TheoryChapterDone` 仅在 result 存在且有 id 时按 `chapter.quiz` 渲染 `TheoryMistakeReview`。不改掌握度 / 完成 / 解锁 / ELO / SRS / persist。回归由 `CourseMistakeReview.test.tsx`、`CourseView.mistakeReview.test.tsx`、两个结果面 mastery 测试、`TheoryMistakeReview.test.tsx`、`TheoryChapterDone.test.tsx` 与 `TheoryChapterView.srs.test.tsx` 锁定顺序 / 去重 / 双语 / 折叠、全对 / Drill / 无效 id 不显示、重学与重考清空并更新当轮错题。
    - **课后迁移速训入口（2027-01）**：课程 → 训练的唯一桥接，不替代主 CTA。策略 `CourseView` 向 `CourseDoneView` 注入 `onTransferPractice`（`transferPracticeRoute(lesson.id)`，`CourseDoneSlip` 未接线）；完成页 `CourseDoneView` 仅在 `!isDrill`、`lessonId` 存在、回调存在且掌握度三态为 `passing` / `mastered` 时，在主按钮组之后另起一行渲染 `Button variant="quiet"`（`min-h-11 max-w-full whitespace-normal`，文案 `academy.courseView.transferPractice`）；`needsReview`、Drill 与未接线不渲染。理论 `TheoryChapterView` 向 `TheoryChapterDone` 注入 `onTransferPractice`（固定混合速训）；`TheoryChapterDone` 仅在 `result` 存在、回调存在且 `passing` / `mastered` 时，在主导航面板之后、检查点入口之前渲染同样规格的 quiet 按钮。模式单源为 `strategy-academy/utils/transferPractice.ts`：`transferPracticeMode(lessonId)` 取 `getLessonMeta(lessonId).eloDimension`，`'preflop'` → `'range'`，其余 → `'mixed'`；`transferPracticeRoute(lessonId)` 生成 `/quick?quick=true&mode=<mode>`，由 QuickDrill 承接 5 题速训（`isQuickMode` 判 `quick !== 'false'`，`mode` 接受 `range` / `odds` / `mixed`）。不读 store、不改完成态 / 掌握度 / 解锁 / SRS / persist。回归：`transferPractice.test.ts`、`CourseDoneView.mastery.test.tsx`、`CourseView.transferPractice.test.tsx`、`TheoryChapterDone.test.tsx`、`TheoryChapterView.transferPractice.test.tsx` 锁定非 Drill 且通过 / 已掌握才显示、翻前 → range 其余 → mixed、待复习不显示、点击导航到 `/quick?quick=true&mode=…`。
21. **新增守卫与持久化边界**：
    - `src/guards/sixMaxBenchmarkGuard.test.ts`：6-max 基准跨模块单源（见第 18 条）
    - 模块内 `theoryTitleKeys` 守卫：每个标准章节在 zh/en `theory.json` 均有非空 `chapterTitle` / `chapterSubtitle`，且 zh 与数据层 `title` / `subtitle` 逐字一致——`staticKeyGuard` 只覆盖静态字面量，动态拼接的目录 key 由它兜底
    - `data/theoryIntegrity.test.ts` 增「`chapters/` 下的章节必须 `supplemental: true`」断言，防增补章混入 core 造成回锁；`utils/theoryProgress.test.ts` 增「仅缺增补章仍解锁下一级」「增补未读时 `isLevelFullyCompleted` 为真」「`getNextChapterSummary` 三条规则」与 core / 增补计数用例
    - **persist migration**：`supplemental` / `pathTags` 仍属数据层字段；2026-11 整改新增 `chapterAttempts` / `checkpoints` / `placement` / `bookmarkedChapters` / `chapterNotes`，theory store version 3→4（见第 22 条与下方迁移设计）

22. **2026-11 标准课程整改（题库独立 / 尝试语义 / 定位与工具）**：
    - **题库独立与行数豁免**：全部 quiz 从 `standardLevelN.ts` / `chapters/t*.ts` 迁入 `data/levels/variants/standard/quizBank/t1..t9.ts`（每文件 `Record<chapterId, TheoryQuizQuestion[]>`）；`applyStandardQuizBank` 按 chapterId 注入、按题号排序、去重并校验 `<chapterId>-q<n>`。运行时 `loaders.ts` 用 `import.meta.glob('./variants/standard/quizBank/t*.ts')` 按 Level 懒加载；静态聚合 `variants/standard/index.ts` 直接 import 全部 9 个文件（仅测试/静态路径）。level/chapter 文件保留 `quiz: []` 占位。quizBank 为课程内容数据文件，按 §16 的课程内容豁免不做行数限制（逻辑文件仍受 ≤300 / >400 约束）
    - **抽题**：`utils/quizDraw.ts` 以 `hash(chapterId#attemptNumber)` 为种子，从完整题库抽 5 题（T1–T3）/6 题（T4–T9）；attemptNumber = 已持久化 attempts + 1，刷新稳定、重考换题；选项重排仍走 `quizOrder.ts`
    - **尝试与掌握度**：`TheoryProgress` v4 增 `chapterAttempts`（attempts/firstScore/firstCorrect/firstTotal/bestScore/lastScore/lastAt）、`checkpoints`、`placement`、`bookmarkedChapters`、`chapterNotes`。`recordChapterAttempt` 总是记录尝试；首次写 `completedChapters`/`firstScore`/`quizScores` 并 emit；重考只更新 best/last 与 SRS，不更新 ELO/recordAnswer/掌握度。`academyMastery` 优先读 firstScore，老数据回退 quizScores
    - **定位测评**：`data/placementQuestions.ts`（16 题）+ `utils/placement.ts`；分档 0–5/6–10/11–13/14–16 → T1/T2/T4/T6；`placement.creditLevels` 为推荐起点之前的 Level 并集，只放宽解锁、不写 completedChapters；解锁唯一入口 `isLevelUnlockedByCompleted(levelId, completed, creditLevels)`
    - **Level checkpoint**：`utils/checkpoint.ts` 从该级核心章抽 12 题并标注来源章/维度；仅 `isLevelFullyCompleted` 可进；`recordCheckpointAttempt` 持久化 score/questionIds；首轮按题更新 ELO，重考不更新；错题按来源章进 SRS；不解锁、不发证
    - **跨模块数据源**：`shared/types/theoryDataSource.ts` + `shared/stores/theoryDataSourceRegistry.ts`；`theory-academy/store.bootstrap.ts` 注册 `findNextChapter` / `getRecommendedChapter` / `subscribe`。理论 store 的完成态是权威，调用方传入列表仅作补充（progress 传的是策略课时 id）；progress 每日计划消费 registry，不 import theory
    - **学习工具与内容运营**：`data/glossary.ts`（57 词）、`data/bibliography.ts`（10 本）、`data/contentOps.ts`（81 条章节 lastReviewed，以该文件实际条目为准）；术语/书目的文案在 `locales/<lng>/theory-content/glossary.json`，由 `i18n/theoryContent.ts` 的 `loadTheoryContentBundle('glossary')` 显式加载（`useTheoryContentBundle` hook），路由与首页工具弹层都等待就绪后再渲染；`TheorySearch` 目录+术语+书目同步检索，正文按需 `loadTheoryLevelsForVariant(activeVariant)` 并缓存（目录与全文均跟随理论 store 当前变体）
    - **富内容块**：`TheorySection.data` 增 table / range-matrix / decision-tree；数据放 `data/levels/variants/standard/blocks/t*.ts`，由 `applyContentBlocks` 追加到正文尾部（不改既有索引）；结构化数据只放语言中立 token/数字，说明文字走既有 content key
    - **每日计划**：progress `dailyTrainingPlan.ts` 的 `theory-review`（到期理论 SRS → `/?review=theory`）、通用 `review`（`/?review=generic`）与 `theory-chapter`（registry 下一章）；通用 review 卡排除 theory 项，5 槽上限与 late registration 订阅由 `useTheoryPlanRevision` 处理；`academy-lesson` 下一课由 shared `resolveNextLessonId` 经学院数据源快照求解。
    - **路由**：新增 `/theory/placement`、`/theory/checkpoint/:levelId`、`/theory/glossary`、`/theory/search`、`/theory/bibliography`，均 lazy + LazyWrapper，复用 `/theory` i18n 分组

23. **单挑变体全量对齐（2026-11）**：变体内容不再延期，标准与单挑共用同一条「章节组合 → 题库注入 → 富文本块追加」链路；短牌内容不在本批范围。
    - **章节与文件布局**：单挑核心章 37 章（T4 / T5 各 5、T6 / T7 / T8 各 4、T9 6），新增章一律独立单文件 `data/levels/variants/heads-up/chapters/t<level>hu-<topic>.ts`（单元素数组导出 `HEADS_UP_CHAPTERS`），Level 文件只保留存量核心章；`chapters/` 目录只放数据文件（禁测试文件，否则 eager glob 误匹配），`id` 前缀 `t<level>hu-` 是 Level 归属的事实源
    - **组合单源** `data/levels/variants/composeVariantChapters.ts`：顺序固定为「core + 额外章按 order 排序 → 附加 `chapterPracticeMap` 实践推荐 → 变体元数据打标（仅 standard）→ 追加富文本块 → 替换题库」。静态聚合 `heads-up/index.ts` 用 eager `import.meta.glob` 吸收 `chapters/t*hu-*.ts` / `quizBank/t*hu.ts` / `blocks/t*hu.ts`（内容轨新增文件无需改聚合清单，消除单写者冲突），运行时 `loaders.ts` 把原 standard 专属 glob 泛化为按 `PokerVariant` 查表（short-deck 为空映射，去掉了「非 standard 提前 return」分支），两路径共用同一函数。一致性由 `headsUpStaticRuntimeParity.test.ts` 深比较章节 id / order / content / quiz 兜底
    - **独立题库与富文本块**：题库 `heads-up/quizBank/t1hu..t9hu.ts`（`Record<chapterId, TheoryQuizQuestion[]>`，每章 8–12 题，题 id `<chapterId>-q<n>` 全局唯一，旧题逐字迁移、题号与选项顺序不变）；块 `heads-up/blocks/t2hu.ts`、`t4hu..t9hu.ts`（table / decision-tree / range-matrix，只追加到 `content` 尾部以保住下标型 i18n key）。注入器泛化为 `variants/applyQuizBank.ts` 的 `applyTheoryQuizBank`（`strict: true` 时题库出现未知章节键即抛错，单挑启用）与 `variants/applyContentBlocks.ts` 的 `applyTheoryContentBlocks`；`standard/quizBank/applyQuizBank.ts` / `standard/blocks/applyContentBlocks.ts` 改为别名再导出，既有 import 与测试不动。合并与抽题仍复用 shared `mergeQuizBank` / `drawByAttempt`
    - **行数豁免边界（2026-11 起）**：课程内容数据文件不做行数限制——理论 `levels/variants` 的 Level / `chapters/` / `quizBank/` / `blocks/` 与策略 `lessons/variants` / `localLessons` / `basicsContent` 均豁免；逻辑文件（`composeVariantChapters` / `loaders` / `index`）仍受 ≤300 行目标 / >400 行硬失败约束
    - **共享变体规则卡**：类型 `shared/types/variantRules.ts`、单挑规则单源 `shared/constants/headsUpRules.ts`、行构造纯函数 `shared/utils/academyVariantRules.ts`、展示组件 `shared/components/academy/AcademyVariantRuleCard`（纯 props、空 items 不渲染）；理论 `TheoryVariantRuleCard` 与策略 `StrategyVariantRuleCard` 只做变体判定 + 字面量 key 翻译，文案落 `locales/<lng>/variant.json` 的 `headsUpRules.*`。理论 `types.ts` 与 `variants/variantRules.ts` 改为 shared 重导出，短牌 `shortDeckRules` 仍留理论侧；`huPositionOrderGuard` / `variantRuleCopyGuard` 的单源路径同批改到 shared
    - **存量宽限（persist v5）**：新增核心章会重锁存量用户，故 `TheoryProgress` 增 `legacyUnlockedLevels`；`isLevelUnlockedByCompleted` 增第 4 个参数，命中即解锁（只放宽门禁、不写 `completedChapters`），`findNextTheoryChapter` / `store.isTheoryLevelUnlocked` 透传。宽限名单由历史快照常量逐级推导，新用户为空（见下方迁移设计）
    - 守卫面：`variants/theoryIntegrity.test.ts` 按变体分支题量（单挑 8–12 题 / 四选一，短牌保持原口径）、`heads-up/headsUpStaticRuntimeParity.test.ts`（静态聚合与 loader 深比较）、`heads-up/quizBank/quantAudit.t<n>hu.test.ts`（新增数字题逐题复算）、`variants/variantQuantAudit.test.ts`；strategy-academy `data/theoryVariantBridgeIntegrity.test.ts` 的章节引用下限随 37 章收紧，`data/discoveryData.test.ts` 覆盖单挑章节的 `contentOps.lastReviewed`

**理论学院 persist 迁移设计**（演进版本号以 store.ts 配置为唯一事实源）：
- **2026-11 v3→v4**：新增 `chapterAttempts` / `checkpoints` / `placement` / `bookmarkedChapters` / `chapterNotes`；迁移用 `quizScores` 种子化 `chapterAttempts`（attempts=1、firstScore=score、bestScore=score），其余补默认值；老用户 `completedChapters` / `quizScores` 零丢失，迁移后的已完成章不会被判为首次而重复 emit
- **2026-11 v4→v5**：单挑新增核心章落地前已解锁的存量用户不重锁。新增 `legacyUnlockedLevels`（默认 `[]`），迁移用历史快照常量（对齐前的 22 个单挑核心章 id，冻结、不随数据演进回填）逐级判断：前一 Level 的旧核心章全部完成则把当前 Level id 加入名单；已定义则原样保留。**只写宽限名单、绝不写 `completedChapters`**（新章仍需真正读完才计入完成度），新用户为空；宽限只放宽门禁，不参与完成度 / 掌握度 / 下一章口径
- `TheoryProgress` 已含 `flaggedQuestions: string[]` 与变体上下文（`activeVariant` / `variantMetadata`）字段，各版本 migrate 幂等合并默认值
- 新增幂等 action `toggleFlagQuestion(questionId)` / `switchVariant(variant)`
- 迁移版本演进历史见 `docs/CHANGELOG.md`
- 章节级桥接（`TheoryChapter.practiceRecommendations`）与章内计算演练**均未新增持久化字段**：前者是数据层字段、后者只有组件内 `useState`，`TheoryProgress` 形状不变（`store.persist-shape.test.ts` 快照未动即为证据），故 persist version 不递增
- 6-max 增补层（`supplemental` / `pathTags`）、掌握度卡与学习路径**均未新增持久化字段**：前者是数据层标记，后两者从既有 `quizScores` / `completedChapters` 派生，`TheoryProgress` 形状不变，故 persist version 不递增、不写 migrate

**章节难度标签阈值**（2026-08 定义）：
- `getChapterDifficulty(level)` 返回值 < 0.35 → 基础（success 色）
- 0.35 ≤ 值 < 0.6 → 进阶（warning 色）
- ≥ 0.6 → 高级（danger 色）

**目标章节推导**：
- 口径：「首个未完成章节，全完成则回到第一章」；`TheoryLadder` 的展开直达按该口径**内联实现**
- `utils/theoryProgress.ts` 保留同口径纯函数 `getLevelTargetChapter(level, completedChapters)`，当前无生产消费方（THY-006 删除 TheoryLearningMap / TheoryLevelCard 后遗留），登记为待收敛/死代码候选

**章节切换骨架屏**（2026-08）：
- TheoryChapterView 的 trackedChapterId 渲染期重置时同步置位 isTransitioning
- 150ms 后恢复渲染新章节内容（ComponentSkeleton 过渡）

**变体课程体系**（P2 变体支持，2026-08）：
- 数据位置：`data/levels/variants/`（`variantRules.ts` + `standard/`、`short-deck/`、`heads-up/` 三变体平级子目录 + `index.ts` + `theoryIntegrity.test.ts`）；三变体均按「每 Level 单文件」组织（如 `short-deck/shortDeckLevel1.ts` ~ `shortDeckLevel9.ts`），各 `index.ts` 聚合导出 `standardLevels` / `shortDeckLevels` / `headsUpLevels`
- 索引：`variants/index.ts` 导出 `ALL_VARIANT_THEORY_LEVELS`（标准 + 短牌 + 单挑总索引）与 `getTheoryLevelsByVariant(variant)` 查询函数（TheoryHome 按 activeVariant 过滤 Level 列表）
- ID 命名：Level `t{level}{suffix}`、章节 `t{level}{suffix}-{topic}`（短牌 suffix=sd、单挑 suffix=hu），与标准系列 `t{level}` 隔离；变体完整性守卫（`variants/theoryIntegrity.test.ts`，8 用例：ID 全局唯一/前缀格式/T1-T9 全覆盖/order 连续/eloDimension 合法/tier 归属）
- 内容标准与标准系列同构：每章 content 覆盖全部 7 类段落、公式含推导、实战案例含具体牌面/位置/底池、教材引用采用「（概念源自：《教材名》作者 Ch.XX）」脚注式标注
- 内容填充进度（2026-08-06，2026-11-05 更新）：单挑 T1-T3（t1hu 概率基础 / t2hu 赔率策略 / t3hu 位置与起手牌）已填充完整内容与章末小测，practiceRecommendations 对接单挑实践课程（l7hu-stakes / l4hu-ev-adjustments / l4hu-bn-opening / l3hu-bb-defense）；单挑 T4-T9 存量章已扩到独立题库 8–12 题/章并配富文本块，15 个新章落地后共 37 章（见第 23 条）；短牌内容不在该批范围（扩章与变体认证为后续批次）
- 变体实践推荐引用的课程 ID 不纳入标准系列 `CROSS_MODULE_LESSON_IDS` 白名单（该白名单仅对照标准 LEVELS 校验），悬空风险由变体课程自身存在性保证
- **变体解锁门禁适配**：变体 Level 的解锁链在变体自己的 Level 序列内独立判定（序列内 idx=0 恒解锁，Tn 需前一 Level 全部核心章节完成；变体章节均为核心章，增补章仅存在于标准变体，见第 19 条），`isLevelUnlockedByCompleted` 通过 `ALL_VARIANT_THEORY_LEVELS` 查找 levelId 所属变体再取该变体序列，标准系列行为完全不变；章节查找（`findChapterById`/`findLevelByChapterId`/`getNextChapter`）均支持变体章节，`getNextChapter` 顺延在同一变体序列内（不跨变体）；进度计算（`getLevelProgress`/`getTotalProgress`）按当前 `activeVariant` 的序列自洽统计

### 5.8c 课程枢纽与双泳道（2026-11）

- `/lesson` 由 `CourseHub` 渲染：任务视图为单列（`grid gap-3`）精简头部 + 单一 `CourseGuidanceCard` + 卡片下方单一「自由浏览」`quiet` 链接组（`data-hub-explore`，实战地图 / 理论地图，`min-h-11`），无 `2xl` 右侧 300px 面板、`mapHint` 仅在完整地图展示；`chapter` / `lesson` 完成标准下任务卡另只读展示掌握目标（阈值 `ACADEMY_MASTERY_THRESHOLDS`），`xl` 起 220px「所处环节」侧栏仅 `basics` / `concept` / `practice` 显示（review 与 done / blocked 隐藏且不保留两栏 grid），紧凑进度行带 `data-hub-progress-line` 与课程完成度 `aria-label`；`?view=map` 展开四段双泳道与目录入口；`/lesson/:id`、`theory:` 前缀和 `/academy/lesson/:id` 旧深链保持兼容。
- 阶段投影：`AcademyLearningStage.theoryChapterIds` 由 strategy `learningStages.ts` 从 `lessonMeta.theoryAnchors` 生成；四段归并/阶段状态/下一课纯函数统一位于 `shared/utils/academyJourneyGroups.ts`，由 progress 与 strategy 两个消费者复用。
- 理论只读：`TheoryDataSource.getLearningSnapshot()` 与 `getChapterCatalog(variant)` 由 theory bootstrap 注册；目录条目带 `tier`，未锚定的 `basic` 章进入「基础必读」常驻区，其余进折叠「补充阅读」；未注册时消费方降级为未知，不阻塞实战/下一步。
- 变体上下文（批次 2）：`TheoryDataSource` 增加可选 `getActiveVariant()` / `switchVariant(variant)`；枢纽顶部为变体 canonical 切换入口，调用切换命令后由两院各自既有 action 落地（标准 / 短牌 / 单挑），地图与执行页只读当前变体。registry 机制不变（仍由 theory bootstrap 注册，progress 只经接口消费）；未实现该可选方法的实现方下，消费方降级为只读展示（地图不提供切换、枢纽保留策略侧既有入口）。不新增 store / registry，不改两院 persist schema / version / migrate。
- nextAction：统一由 `shared/utils/courseNext.ts` 的 `resolveCourseNext` 解析：基础入门 → 到期复习合并（理论 + 通用，`/?review=all`）→ 先读主锚点（无练习证据且 primary prerequisite 可访问未读）→ 下一实战 → 当前阶段可访问未读理论章 → done / blocked；当前不提供跳过 / dismiss 后的推荐轮换，也不新增持久字段。学习首页 `JourneyTrack` 不再用 `findNextLesson` 自算下一步 / 「继续学习」，只显示固定「现在学什么？」入口（`data-home-entry`）指向 `/lesson`；`findNextLesson` 仅用于阶段卡 `nextLessonId` 当前高亮，未锁课时 chip 仍直达 `/lesson/:id`。
- 来源感知返回（2026-11，IA 基线见 §17）：纯函数 `shared/utils/courseBack.ts` 持有 `COURSE_FROM_KEY`（`courseFrom`）、`hubFrom(stageIndex?)` / `theoryMapFrom()` / `academyMapFrom()`、`resolveCourseBack(state)` 与 `stateForBackTarget(target)`。枢纽前进链接（阶段卡概念 / 实战 chip）携带来源 state；执行页（`CourseView` / `TheoryChapterView` 及 Drill 退出）统一经 `resolveCourseBack` 取得 `{ to, labelKey }`：主线来源回 `/lesson`（带阶段序号时回 `/lesson#hub-stage-N`，文案 `nav.backToStageInCourseHub`），理论 / 实战地图来源分别回 `/theory` / `/academy`，缺失、非法 state 与深链刷新兜底 `/lesson`。返回落点经 `stateForBackTarget` 反推合法 `courseFrom` state（阶段锚点 → `hubFrom(N)`、理论章/理论地图 → `theoryMapFrom()`、`/academy` → `academyMapFrom()`，其余 → `hubFrom()`），保证返回后「再来」仍携带来源；`CourseView` 完成回执、理论章完成回执与锁定页返回均携带该 state。文案键复用 core `nav.backToCourseHub` / `nav.backToTheoryMap` / `nav.backToAcademyMap` / `nav.backToStageInCourseHub`，跨院只传 state 与 id 字符串。
- 来源覆盖（2026-12-24）：枢纽阶段卡、`LevelLadder`、地图工具页、概念图谱、`LearningTracksView`、`CourseStudyRail` / `TheoryChapterRail` 与 `TheorySearch` 均已携带 `courseFrom`。基础入门的 `/academy/basics` 入口（`AcademyHome` 零状态 / 工具、`TheoryHome` 先修卡、`TheoryPlacementTest`、激活轨道的「去学习」）带相应来源 helper；`LessonRoute` 的未完成基础入门门禁重定向通过 `Navigate state={location.state}` 透传，`BasicsIntro` 用 `resolveCourseBack(location.state)` 解析返回目标与文案，完成后进入 `/lesson/l1-basics` 继续携带同一 `location.state`。缺失 / 非法来源仍兜底 `/lesson`，不引入 referrer 猜测。
- 锚点回位：`CourseHub` 在带 hash 时对 `#hub-stage-N` 调 `scrollIntoView`，`prefers-reduced-motion: reduce` 降级为 `auto`，短延迟等待阶段卡挂载；阶段卡以 `id=hub-stage-N` + `data-hub-stage` 暴露锚点，不引入新路由。
- 地图角色：`/academy` 与 `/theory` 在壳层页名与目录入口中统一为「实战地图 / 理论地图」（`nav.academy` / `nav.theory`），地图根只提供返回课程主线，不承担下一步语义。
- 覆盖报告与评估区（批次 3）：`CourseCoverageCard` 只读汇总理论↔实战映射（`hubStages` + `lessonMeta.theoryAnchors`，短牌降级「概念关联待补充」）；两张地图的「评估」区聚合检查点 / 认证 / 定位入口，不改变门禁与评估行为；地图不再重复续学 Hero / 每日计划。
- 学习闭环化与地图瘦身（批次 4，2026-11）：阶段卡按 `01 概念 / 02 实战 / 03 自查` 排序，步骤③仅标准变体渲染，链接 `/academy#assessment`（`AcademyHome` 对 `#assessment` 做 hash 滚动，`prefers-reduced-motion` 降级为 `auto`；评估区 `id=assessment`）；阶段头部以理论 / 实战两个迷你 `ProgressRing` 各自播报完成度（理论未就绪 / 短牌无锚点占位，`complete` 与解锁语义不变）；实战 chip 副标题取 `lessonMeta.theoryAnchors[0]`，Drill / 无锚点降级不显示。地图瘦身：两张地图移除掌握度卡（单源为枢纽 `CourseMasteryDualCard`，含双泳道最弱项导航），实战工具与理论阅读统计收进原生 `details`（默认折叠；理论统计 `flaggedQuestions > 0` 时自动展开以保住 SRS 入口）。删除 0 消费者组件 `StrategyMasteryCard` / `TheoryMasteryCard` 与 `theoryMastery`；`academyMastery` 因单消费回迁 `strategy-academy/utils/`（准入守卫强制），shared 保留 `academySrs`。
- 不改两院 store/persist schema；短牌无 `theoryChapterIds` 时显示「概念关联待补充」。

### 5.9 跨模块系统设计

> 本节汇总 Streak / ELO / SRS / Emotion / Mentor 五大跨模块系统，以及 v2.1 新增的反馈闭环 / 位置渐进解锁 / 自适应难度三大系统、选项排序治理系统的技术设计。这些系统横切多个 feature 模块，状态统一收敛在 `progress` store，通过 persist 持久化。

**学习完成协议**（2026-11 架构治理）

- 外部逐题学习统一调用 `progressCommands.recordLearningAnswer`，完成统一调用 `progressCommands.completeLearning`；判别联合要求 record-bearing action 必须带有效 `record`，`review` / `onboarding-drill` / `checkpoint-first` 不得带 record。训练日由 `action` 推导，禁止调用方自传布尔开关。禁止直接 `trainingEvents.emit`、`recordTrainingDay`、`updateElo`、`recordAnswer` 或 SRS 写命令。
- 协调器位于 `features/progress/utils/completeLearning.ts`，不扩充单 store 写路径；`answerKey` 必须包含每次挂载/会话唯一 token，并在有界运行态集合内去重，只拦截 StrictMode/effect 重放，不吞合法重答。
- 有效 `TrainingRecord` 才发布事件；空会话不发布、不计训练日。新记录携带 `learningAction`，旧记录缺省视为 legacy-unknown，不从 `mode` 猜测。事件仍由 `trainingEvents` 同步广播，progress bootstrap 订阅后 `addRecord` 并 debounce 检查成就。
- `features/progress/utils/learningSemantics.ts` 是副作用语义单源：普通训练按题更新 ELO/Emotion，**仅未达 correct 的题写题级 SRS**（答对不新建、不推进题级复习项），完成时写 record/训练日；课程首考更新 ELO/Emotion，重考只写练习记录、SRS 与训练日；理论 Checkpoint 首轮只写 ELO 与错题 SRS，不写 Emotion/record/训练日；复习逐题只推进已有 SRS（答对升级、答错回退），会话打开时冻结队列，完成后计入当日 Streak，但不写 record/ELO/Emotion。
- 零作答的 Basics 阅读完成不计训练日；`onboarding-drill` 仅用于 onboarding 的真实微训练。课程首考/重考标签由 `recordLessonAttempt` 返回的 `isFirstAttempt` 推导，不再由调用方重复传布尔值。
- 策略与理论重考都记录真实学习会话，但首次成绩仍是掌握度与 ELO 的唯一来源；“完成”不等于“通过”。
- 守卫：`src/guards/learningCompletion.guard.test.ts` 锁定完成入口与复习边界。

**选项排序治理系统**（2026-07 新增，2026-11 收口为共享策略；产品规格见 PRD 5.26）

消除题库静态数据"正确答案位置固定"的可作弊模式，选项顺序处理全部在出口/渲染前由纯函数完成，源题库数据零重排。

共享基础设施（判定规则以文件实现为事实源，模块内禁止另写排序 / 洗牌）：
- `shared/utils/optionOrder.ts` — 策略编排层：`computeOptionOrder(items, getText, strategy)` 产出「原索引置换数组」，`applyOptionOrder` 按置换重排，`remapCorrectIndex` 重映射正确答案。四类策略：`numeric`（`detect: strict | digit`，`direction: asc | seedParity`）/ `shuffle`（种子 number 直用或 string 经哈希，可加 `salt` 隔离种子空间）/ `action`（`vocab: puzzle | practice`，`requireAllParsed` 为真时用 `fallback`）/ `conditional`（`numericStrict` / `numericDigit` / `actionAll` 判定后选分支）。动作激进度词表（Fold → Check → Call → Limp → Bet → Raise → All-in/全下）与 `UNKNOWN_ACTION_CATEGORY = 99` 也在此单源。
- `shared/utils/seededShuffle.ts` — 随机与数值判定底座：`seededRandom`（Mulberry32）/ `shuffleBySeed`（Fisher–Yates，不修改原数组）/ `hashStringToSeed`（FNV-1a，uint32）/ `isNumericOptionSet` / `isDigitBearingOptionSet` / `sortByNumericValue`。

分流规则：动作类选项语义固定排序（消极→激进）；纯数值选项单调排列；文字陈述类按 `hash(题目id)` 种子洗牌（跨会话稳定）；认证考试用会话随机种子。

各模块只保留薄包装（导出名与原实现一致，内部仅描述策略）：

| 模块 | 薄包装出口 | 策略 |
|---|---|---|
| puzzle-trainer | `utils/optionOrder.ts`（`sortOptionsCanonically`） | `action` + `puzzle` 词表，`requireAllParsed: false`（未知类别 99 排最后、稳定排序）；接入题库出口 getter（`withCanonicalOptions`），barrel 不再导出原始 `PUZZLE_BANK` |
| strategy-academy | `utils/quizShuffle.ts`（`orderQuizQuestion` / `orderDrillOptions` / `orderResolvedOptions`） | 数值 `strict` 升序（显式 seed 覆盖，会话随机用于认证）/ `digit` + `seedParity`（salt `@v2`）；接入 LessonQuiz / LevelCertification / ChoiceDrillRenderer / OutsDrill 等 4 个 i18n-key Drill（`t()` 解析后 useMemo 重排） |
| strategy-academy | `utils/practiceOptionOrder.ts`（`orderPracticeOptions`） | `conditional`：`actionAll`（practice 词表）→ 数值 `strict` 升序 → `shuffle`（salt `@practice-v1`） |
| pot-odds | `utils/quizOrder.ts`（`orderQuizOptions`） | 无 `resolvedTexts` → 仅 `shuffle`；有 → 数值 `digit` 判定，否则 `shuffle`；接入 `data/quizQuestions.ts` 模块顶层 map + `getEasyOddsQuestion` |
| theory-academy | `utils/quizOrder.ts`（`orderTheoryQuizQuestion`）/ `utils/placement.ts`（`orderPlacementOptions`） | `conditional`：数值 `strict` 升序 / `hash(id)` 洗牌 + correctIndex remap |
| onboarding | `utils/optionOrder.ts`（`orderPlacementOptions`） | 同理论定位题（`originalIndex === correctIndex`），`isCorrect` 随对象移动 |

设计要点：
- i18n-key 型题库（outs / potOdds / handRanking / opponent Drill）须在 `t()` 解析后重排；数值判定在模块内放宽为"文本含数字"（`isDigitBearingOptionSet`）以兼容 zh/en 文案；洗牌种子只依赖题目 id，双语顺序天然一致
- Drill 数值题源数据本已升序，"一律升序"无治理效果，采用"数值单调 + 升/降序方向由 `hash(id)` 奇偶决定"（决策记录于 CHANGELOG 2026-07-28）；课后测验的数值题仍一律升序
- 重排同步重映射 `correctIndex`，判分与 ELO/SRS/训练事件链路以重排后对象为唯一事实源
- 各模块测试内置分布守卫（正确答案索引占比上限断言），防未来题库扩充时偏差回归
- 收口期先为五个消费模块各补黄金断言（固定样本的 `id → order + correctIndex` 摘要），迁移前后必须逐字节一致；`shared/utils/seededShuffle.ts` 的 `shuffleBySeed` / `hashStringToSeed` / `isNumericOptionSet` / `sortByNumericValue` 保持不动，仅新增策略编排层

**反馈闭环系统**（v2.1 新增）

正向反馈（训练→课程）：
- 所有训练模块（range-trainer / pot-odds / gto-simulator / puzzle-trainer）的答题反馈必须携带 `relatedLessonId`（v2.0 确认 pot-odds 已合规）
- 工具函数：
  - `inferRelatedLessonId(position, actionType)` — range-trainer 用
  - GTO `GTOSessionPage` 根据 `scenario.street` 推导：preflop→`l4-gto-basics`, flop→`l3-cbet`, turn/river→`l3-multistreet`
  - `inferPuzzleLessonId(theme)` — puzzle-trainer 用，10 主题映射到课程 ID
- 渲染：`QuizCard` / `GTOFeedback` / `PuzzleCard` 在 wrong/blunder 级别显示"去复习"链接
- 设计豁免（2026-07-31 P0-B 定性）：theory-academy 章末小测为概念判断题、无 EV 语义，暂不接入五级判分体系（沿用二元对错 + 解析渲染，见 TheoryQuiz.tsx 头注），与 hand-history 不 emit 训练事件的豁免同为登记在案的设计豁免

反向反馈（数据→难度）：
- `progress.shouldDownshiftDifficulty(): boolean`（无参调用）是自适应难度的**唯一入口**
- 数据源：`emotion.consecutiveWrongCount`（全局计数，由 `recordAnswer(isCorrect)` 维护）
- 调用方：所有训练模块的会话页面（range-trainer / pot-odds / gto-simulator / puzzle-trainer / strategy-academy）（v2.0 确认 puzzle-trainer 已接入）
- 行为：连续答错 ≥3 次显示降级提示 banner；QuickDrill 自动降级难度（不低于 beginner）
- 模块边界（2026-08 定性）：strategy-academy 课程内 PracticeDrill 的自适应降级建议（`shouldRecommendReview`）为模块内闭环，经 `onReviewRequest` 本地回跳小节锚点，**不消费也不修改** `progress.shouldDownshiftDifficulty`（后者仅 QuickDrill 只读消费）

“最后一题简单 + 补救机制”实现（从 PRD 5.9 迁入）：

| 模块 | 最后一题简单辅助函数 | 调用方 |
|---|---|---|
| range-trainer | `utils/questionGenerator.getEasyQuestion()` → QuizQuestion（AA raise） | `useQuizEngine` / `store.ts` 的 `startQuiz` + `nextQuestion`；纯工具位置避免 store ↔ hook 文件环 |
| pot-odds | `getEasyOddsQuestion()` → PotOddsQuizQuestion（底池 100 / 下注 0 / 跟注 +EV） | `PotOddsQuizPage` 的 `effectiveQuestions` memo + `handleNext` |
| gto-simulator | `getEasyGTOScenario(index)` → Scenario（BTN AA open，GTO 100% raise） | `useScenarioEngine.generateScenarios` + store `nextScenario` |

- 末题答错且未用过补救时追加一道简单题，以 `rescueUsed: boolean` 状态避免无限循环；`TrainingResult.lastQuestionCorrect` 记录最终题（含补救题）是否答对
- 五级反馈类型与阈值事实源：`shared/types/decisionFeedback.ts`（`GRADE_THRESHOLDS` / `calculateGrade` / `GRADE_DISPLAY_CONFIG` / `migrateGrade` / `buildDecisionFeedback`，详见 §4.2）

**位置渐进解锁系统**（v2.1 新增）

- 常量 `POSITION_UNLOCK_THRESHOLDS: Partial<Record<Position, number>>` 定义于 `range-trainer/constants.ts`
- 阈值表：UTG=0 / HJ=800 / CO=1000 / BTN=1200 / SB=1500 / BB=1800
- 工具函数 `isPositionUnlocked(position, preflopElo, playerCount?): boolean`：
  - `playerCount` 已配置且 ≤2（极简人数桌）时直接返回 true，绕过位置渐进解锁
  - 未配置阈值的位置（如 MP/UTG1）默认解锁（返回 true）
  - 已配置阈值的位置：`preflopElo >= threshold` 时解锁
- 调用方：`RangeSelector` 组件渲染时过滤锁定位置，悬停提示解锁所需 ELO
- 阈值变更规则：调整阈值时必须同步更新 `docs/CHANGELOG.md` 与 `src/features/range-trainer/constants.ts` 的对应注释

**调试解锁系统（开发者选项）**（2026-07 新增，产品规格见 PRD）

面向开发与演示的全局门禁旁路，激活后一次性解除所有功能锁。

- 独立 store `shared/stores/debugMode.ts`（persist name=`poker-debug-mode`，version 1，不并入 progress store 以免连带 persist 形状/版本变更）：`unlockAll` 状态 + `activateWithCode(code)` + `deactivate()`；激活码常量 `DEBUG_UNLOCK_CODE` 以该文件为唯一事实源（本文档不维护数值副本）；导出非响应式 `isDebugUnlockActive()` 供 store 方法/纯逻辑短路，组件内响应式门禁改用 `useDebugModeStore((s) => s.unlockAll)`
- 解锁点短路按语义层接入（不维护数量快照，实际调用点以代码 grep `isDebugUnlockActive` / `useDebugModeStore` 为准）：
  - **存储读写 / 纯逻辑判定**（`isDebugUnlockActive()`）：strategy-academy store 的 `isLevelUnlocked` / `isLevelEntryUnlocked`、strategy-academy `store.bootstrap` 的 `findNextLesson`（快照 `debugUnlocked`）、theory-academy store 的 `isTheoryLevelUnlocked`、progress `dailyTrainingPlan` 的 `findNextLesson`（每日计划下一步课程）
  - **解锁判定 / UI 门禁**（组件响应式 `useDebugModeStore((s) => s.unlockAll)`）：strategy-academy `ConceptGraph`（本土课节点）、`CourseHub`（课程枢纽任务与阶段可访问性）、`CourseLockedView`（锁定页门禁）、`LearningTracksView`（轨道前置）、`hooks/useLessonAccess`（可访问课时集合）、`store.bootstrap` 经 `isDebugUnlockActive()` 注入；theory-academy `TheoryChapterView`（章节 URL 直达）、`TheoryLearningPaths`（学习路径）、`hooks/useAcademyLessonAccess`（可访问课时集合）；range-trainer `RangeSelector` / `QuizConfig`（位置渐进解锁）；progress `SessionLimitGuard`（`useSessionLimitReached` 每日题量上限）
  - **开关 UI**（非门禁点）：`progress/components/settings/sections/DeveloperSection` 仅调 `activateWithCode` / `deactivate`
  - 课程区 `CourseView` 已不直接引用 `debugMode`（其课程级门禁经 `CourseLockedView` / `CourseHub` / `hooks/useLessonAccess` 等接入调试旁路）；onboarding 不纳入解锁范围（见 §5.9）
- UI 入口：`SettingsPage`「开发者选项」分区（数字输入框 + 激活/关闭）
- 范围边界：onboarding 不纳入（未完成引导无法进入设置页，纳入无意义）；成就与统计数据不受影响

**Streak 系统（连击与冻结卡）**

状态字段（`progress.streak: StreakState`）：`currentStreak` / `longestStreak` / `lastTrainingDate`(YYYY-MM-DD) / `streakFreezes` / `streakFreezeUsedToday` / `milestones` / `lastMilestoneCelebrated` / `streakStartDate` / `streakBrokenAt`。

核心机制：
- **冻结卡唯一消耗路径 = 手动请假**：当天尚未训练时主动用 1 张卡为今天"补出勤"（`useStreakFreeze()` → 纯函数 `applyManualFreeze`，同日仅一次、无卡/已训练/已断连 ≥3 天均返回 null）；新用户初始赠送 2 张
- **自动恢复不扣卡**：`gap = 2`（漏训 1 天）时 `updateStreak` 直接免费续接 streak +1，**不再因持有冻结卡而扣减**（历史上"有卡者反被扣卡、无卡者免费恢复"的负价值设计已废除，产品口径见 PRD §5.8.2）
- **里程碑奖励**：达成 3 / 7 / 30 / 100 / 365 天分别奖励 1 / 2 / 3 / 5 / 10 张冻结卡
- **断连口径**：漏训 1 天内自动恢复（免费）；≥2 天无窗口可救，连续天数重置并记录 `streakBrokenAt`
- **提醒动效**：`StreakTracker` 在 20:00 后未训练时火焰变红闪烁
- **庆典与分享**：`StreakCelebration.tsx` 全屏 Dialog（CSS keyframes 彩屑 / 烟花 / 光晕）；30 天及以上显示"分享"按钮，调用 `generateStreakShareCanvas` 生成 1080×1080 PNG

核心 Actions（从 PRD 5.8 迁入）：

| Action | 描述 |
|---|---|
| `completeLearning()` | 外部学习完成唯一入口：发布有效训练记录并按语义计入训练日；底层调用 `recordTrainingDay()` |
| `recordTrainingDay()` | progress 内部动作：更新 streak（含 gap=2 免费自动恢复），今日成功记录时触发 `checkMilestone`（幂等）。计入口径：各训练模块会话结算、theory 章节首考/重考、strategy 课程测验/Drill、QuickDrill 快速/普通模式 |
| `useStreakFreeze()` | 手动使用一张冻结卡为今天请假，返回布尔值（判定与状态变更收敛在 `streakCalc.applyManualFreeze`） |
| `checkMilestone()` | 检查并标记新达成的里程碑，返回里程碑天数或 null |
| `awardStreakFreeze(count?)` | 奖励指定数量冻结卡（默认 1） |

**ELO 能力分级（五维评分 / 六段位 / 动态 K 因子）**

类型定义（`shared/types/elo.ts`）：
- `EloRating`：`overall` / `preflop` / `postflop` / `math` / `handReading` / `mental` / `kFactor` / `gamesPlayed` / `lastUpdated` / 可选 `variant?`（P2 新增：所属变体标识，用于多变体 ELO 分离）
- `RANKS` 六段位：新手 🌱 (0-500) / 入门 🎯 (500-800) / 进阶 ♠️ (800-1200) / 中级 ♥️ (1200-1600) / 高级 ♦️ (1600-2000) / 专家 ♣️ (2000-3000)
- `DEFAULT_ELO`：起始 500 分 / kFactor 32 / gamesPlayed 0

核心算法（`features/progress/utils/elo.ts`，跨模块状态中枢持有）：
- `calculateEloChange(currentRating, isCorrect, difficulty, kFactor)` — 简化 ELO 公式：`E = 1/(1+10^((diff*800-rating+400)/400))`，`delta = K*(S-E)`
- `getDynamicKFactor(gamesPlayed, overall)` — 动态 K 因子：新手 48 / 默认 32 / 高分 24
- `abilityToElo(ability)` — 0-100 → 300-1500 线性映射（`progress/utils/elo.ts`；用于 onboarding 定位能力播种与 strategy-academy 能力评估到 ELO 维度的换算）
- `applyEloChange(current, dimension, isCorrect, difficulty)` — 钳制 + 重算 overall / kFactor / gamesPlayed

Progress Store Actions（从 PRD 5.13 迁入）：
- `updateElo(dimension, isCorrect, difficulty)` — 应用 ELO 变化到指定维度，重算 overall/kFactor/gamesPlayed，自动检测段位升级并设 `eloRankUp`
- `resetElo()` — 重置 ELO 为默认值（用于设置页“重置能力评分”）
- `clearEloRankUp()` — 关闭升段庆祝后清空 `eloRankUp`
- `seedEloFromOnboardingAbility(ability)` — 用 onboarding 定位能力（rangeKnowledge / oddsCalculation / positionalPlay / gtoUnderstanding，emotionalControl 固定 50）播种 standard 变体初始 ELO，仅 `gamesPlayed===0` 且存在非默认能力时生效（取代已移除的 `syncEloFromAcademyAbility`；调用方为 strategy-academy `store.bootstrap`）

训练模块维度映射：

| 模块 | hook | 维度 | 触发时机 |
|---|---|---|---|
| range-trainer | `useQuizEngine` 的 `recordEloForAnswer` | preflop | 答题后 / 超时 |
| pot-odds | `useOddsEloRecorder` | math | 答题后 |
| gto-simulator | `useGtoEloRecorder` | postflop | 决策提交后 |
| theory-academy | `TheoryQuiz` 直接调用 `updateElo` | 按章节 `eloDimension` 声明（五维之一） | 章末小测每题作答后 |

UI 组件：`Dashboard` 段位徽章按钮、`WeaknessAnalysis` 五维雷达图（数据源为 ELO 五维分数 0-3000）、`RankUpCelebration` 全屏升段 Dialog。

**SRS 间隔重复（SM-2 算法 / 每日混合比例）**

算法（`shared/utils/spacedRepetition.ts`，基于 SM-2）：
- `ReviewItemMetadata`：元数据接口（`front` / `back` / `options` / `source`（`range` | `odds` | `gto` | `strategy` | `theory`）/ `scenario` / `route`（复习项点击跳转的目标路由，可选）/ `params`（`t()` 插值参数）/ `lastReviewedOn`（到期复习作答的本地日期，供每日上限），全部可选）
- `ReviewItem` 接口扩展：新增 `metadata?: ReviewItemMetadata`
- 核心函数：`processReview` / `getTodayReviewItems` / `getReviewStats` / `getDaysSinceLastReview` / `isReviewItemGraduated` / `markReviewItemReviewedToday` / `DAILY_REVIEW_LIMIT`
- **队列 v2（2026-12）**：`getTodayReviewItems` 过滤掌握退出的项（`isReviewItemGraduated`：repetitions ≥ 5 且 interval ≥ 30 天档），按 `nextReviewDate` 升序 → `easeFactor` 升序 → `repetitions` 升序 → id 兜底排序，并执行每日 `DAILY_REVIEW_LIMIT=20` 上限（按 `metadata.lastReviewedOn === 今天` 的项数扣减）。仅到期复习作答由 `ReviewSession` 或 QuickDrill 回写 `markReviewItemReviewedToday`；普通训练错题不写该字段、不占每日复习额度。旧课时级项保留、不迁移、不删除，沿用同一调度并在达到掌握条件后退出；再次答错会自然回到学习中。
- 训练模块记录器（**仅在未达 correct 时**注册/推进题级复习项；答对不新建、不推进；`review` 行动的到期复习仍按答对升级 / 答错回退）：range-trainer `useQuizEngine.recordSrsForAnswer` / pot-odds `useOddsSrsRecorder` / gto-simulator `useGtoSrsRecorder` / theory-academy `TheoryChapterView` 经 `utils/theorySrs.ts`（见 §5.8b 第 10 条）；题目 ID 规范 `range:{position}:{hand}` / `odds:{questionId}` / `gto:{variant}:{players}p:{stack}bb:{spotOrStreetBoardPot}:{hand}` / `theory:{questionId}`；标准 6-max/100BB 翻前保留既有 `gto:{spot}:{hand}` id，避免存量复习项孤儿化，其余 GTO id 必须包含变体、人数、筹码、街道与板面
- **复习项载荷的语言契约**：`label` 与 `metadata.front|back|options[].text` 存的是 **i18n key**（语言中立，随 localStorage 长期存活），渲染层 `t()` 解析；禁止写入任何语言的原文（英文环境会直接回显中文）。产品口径见 PRD §12.4.3
- **来源包按需补加载**（与上一条配对，只做其一比原状更糟）：复习队列 / 复习会话渲染于 Dashboard 与 progress 路由，而 `i18n/moduleRegistry.ts` 为控制首屏体积刻意不把 theory / rangeTrainer / potOdds / gto 归入这些分组，冷启动直达首页时 `t(key)` 原样回显 key 字面量。故 `features/progress/components/srs/useEnsureReviewSourceI18n.ts` 按当前复习项的 `metadata.source` 收集来源模块并调 `preloadI18n`（幂等，注入后经 `config.ts` 的 `bindI18nStore: 'added'` 自动重渲染，无需本地 loading 态；`strategy` 的 academy UI chrome 属 CORE_MODULES 故不列出，但策略题级项仍按 canonical `/lesson/<lessonId>`（兼容旧 `/academy/lesson/...`）与 `academy.lesson(Quiz|Practice).*` key 解析 route 后加载对应 `academy-course` 内容包）。缓存语义遵循 §9.1 的「成功才入缓存、失败可重试、并发共享句柄」
- **跳转路由解析**：`features/progress/utils/reviewRoute.ts` 的 `getReviewRoute(item)` 为纯函数（自 `SpacedRepetitionPanel` 内联 switch 提取以便单测）：`metadata.route` 以 `/` 开头时优先，其后按 `category` 映射；`theory` 缺 route 时回退 `/theory` 主页（禁止落到 default 拼出 `/academy/lesson/theory:...` 死链），default 落 `/lesson/<id>`，任何分支不得抛错（存量复习项可能没有 `metadata.route`）。消费方除列表外还有 `ReviewSession` 答错反馈（multiple-choice 与 self-eval，仅错误答案后出现，作答前 / 答对不出现）：点击经 `onReviewSource(route, snapshot)` 携带本轮快照并导航，不调用 `processReview` 或新增 SRS 写路径
- **回源续航（2026-12）**：`shared/utils/reviewResume.ts` 定义只随 `location.state.reviewResume` 存活的本轮快照（按原顺序的 items、已答 answers[{itemId,isCorrect,timeTakenMs}]、currentIndex、selectedOption、showAnswer、elapsedMs）；`createReviewResumeSnapshot` 复制 items / answers，`readReviewResume(state)` 校验快照形状、索引范围与 answers 逐项对齐，空队列 / 越界 / 错位 id / 负时长或非有限数一律忽略。快照不写 store / persist，也不改变 SRS 调度。`ReviewSession` 新增 `resume`、`onReviewSource`、`onReviewComplete`：从快照恢复同一题、已答记录、选择 / 显示答案态与 elapsedMs，用 `openedRef` 防止完成时清导航态导致总结被重置；仍仅由原结算分支调用一次 `completeLearning({ action: 'review' })`。`useReviewSessionResume` 在首页接续：首次回源 push，从续轮首页再次回源 replace；关闭或完成清 `location.state`。来源页顶部的 `src/layouts/ReviewResumeBanner.tsx`（仅非 `/` 且有有效快照时显示，`common.reviewResume.*` 为 CORE_MODULES 文案）显示已答 / 总数，点击 `继续本轮复习` 以 replace 回 `/`，由 hook 自动打开同一轮，不丢已答题。`isReviewResumeSnapshot` 拒绝 `answers.length < currentIndex`（跳题空洞）；`selectedOption` 非空时须为非负整数、小于当前题 `metadata.options.length` 且 `answers.length === currentIndex + 1`（已作答才有选中项），保留下一题尚未作答的空选中态。
- puzzle-trainer 不注册 SRS（2026-07-31 专批 C 定性，P1D-11）：题库短 id（如 `rfi-001`）仅为模块内部标识（全库唯一由 `data/puzzleBank.ids.test.ts` 守卫），不进入 SRS 键空间，无跨模块碰撞风险；若未来接入 SRS，在**注册处**拼接 `puzzle:{theme}:{questionId}` 作为 key，题库静态数据不改 id、存量 ReviewItem 零迁移。当前仅通过训练明细的 `topic` / `relatedLessonId` 向 progress 提供弱项信号，不写 SRS / ELO
- QuickDrill 复习题回写闭环（专批 B，P1E-05）：快速训练混入的 `review-*` 复习题答完后，由 `strategy-academy/utils/quickDrillSrs.ts` 纯函数（`computeReviewWriteBacks`）按逐题作答明细（`PracticeResult.answers`，不入 persist）调用 `processReview` 并标记 `markReviewItemReviewedToday` 推进 ReviewItem，再逐项 `updateReviewItem` 回写 progress store（quality 映射同下表；非 review-* 忽略，复习项已清理静默跳过）

Quality 评分映射：答对 + 用时 < 5 秒 → 5；答对 → 4；答错 → 1（自评"记得" → 5；"不记得" → 1）。

每日训练题目混合（`features/progress/utils/dailyTrainingMix.ts`）：

```typescript
composeDailyMix<T extends { id: string }>(
  newQuestions: T[],
  reviewItems: ReviewItem[],
  totalCount: number,
  userAccuracy: number
): DailyMixResult<T>
```

- 默认复习占比 30%（`DEFAULT_REVIEW_RATIO`）
- 正确率 < 0.6 → 50%（`LOW_ACCURACY_REVIEW_RATIO`）
- 正确率 < 0.4 → 70%（`VERY_LOW_ACCURACY_REVIEW_RATIO`）
- 今日复习队列为空 → 全部用新题

UI 组件：`SpacedRepetitionPanel`（主 CTA + 进度条 + 统计）、`ReviewSession`（Dialog-based，三种渲染模式：multiple-choice / self-eval / minimal；答错后的逐题反馈显示 `review.wrongFeedback` 并按 `metadata.route` / `getReviewRoute` 提供 `review.reviewSource` 回源按钮；带 `resume` 时可恢复同题反馈）、`ReviewResumeBanner`（`src/layouts/ReviewResumeBanner.tsx`，来源页顶部续轮提示，点击带回快照回首页）、`ReviewSummaryStat`（复习总结统计格，拆分以保持 ReviewSession 行数预算）。

**Emotion 情绪管理（Tilt 识别 / Session 止损 / 下风期检测）**

类型定义（`features/progress/types.ts`）：`EmotionState` 接口含 `todayMood` / `moodDate` / `consecutiveWrongCount` / `dailyQuestionLimit` / `dailyQuestionsAnswered` / `dailyQuestionsDate` / `accuracyHistory` / `isDownswing` / `dailyCorrect` / `dailyTotal` 共 10 个字段。

Progress Store Actions：
- `setTodayMood(mood)` — 写入今日情绪
- `recordAnswer(isCorrect)` — 跨日重置 → 更新计数器 → 更新 consecutiveWrongCount → 更新 accuracyHistory（保留最近 7 天） → 自动调用 `checkDownswing`
- `checkDownswing()` — 取最近 3 天 accuracyHistory，严格递减则 `isDownswing = true`
- `setDailyQuestionLimit(limit)` / `resetDailyCounters()`

UI 组件：
- `TiltWarning.tsx` — 监听 `consecutiveWrongCount`，仅在"从 < 3 跨越到 >= 3"时弹出 Dialog 一次
- `SessionLimitGuard.tsx` — 每日题量上限守卫，导出 `useSessionLimitReached()` / `useSessionLimitStatus()` hook。`useSessionLimitReached` 采用**开局判定**口径（专批 B，P1D-06/P1F-01）：挂载时一次性快照额度并用 ref 冻结——开局已达上限拦在开始前，会话进行中额度耗尽不中途拦断（避免卸载进行中会话导致无结算丢弃）；调试解锁旁路保留响应式（激活期间不冻结快照）；调用点：puzzle 三模式 / QuickDrill / TheoryChapterView。`useSessionLimitStatus` 保持响应式（仅展示用）
- `DownswingAlert.tsx` — 仅当 `isDownswing === true` 时渲染，展示 3 天正确率下降趋势
- `MoodTracker.tsx` — 三档情绪按钮（Smile/Meh/Frown）+ 今日正确率 + 4 种情绪关联文案
- `SettingsPage.tsx` — "每日题量上限"设置（0 无限 / 50 / 100 / 200）

**Mentor 导师人格化（三种风格 / 文案模板）**

导师风格（`progress.mentorStyle`，类型定义于 `shared/types/mentor.ts`）：
- **严谨数学派**（`strict-math`）— GTO/EV 导向，数据驱动客观陈述
- **老派牌手**（`old-school`）— 经验导向，犀利直接指出问题
- **鼓励型教练**（`encouraging`）— 正向强化，关注进步

文案模板：模板存储在 `shared/constants/mentorStyles.ts`（`MENTOR_FEEDBACK_TEMPLATES`，三种风格 × 五个评级），由 `renderMentorFeedback(mentorStyle, grade, params, t)` 渲染——模板值改为 i18n key 引用，实际文案在 `zh.json` / `en.json` 的 `mentor.feedback.*` 下，由 `t` 函数解析后替换占位符；QuizCard / GTOFeedback 优先调用，模板缺省时降级到通用 i18n 文案；反馈颜色与图标不随风格变化（统一由 `GRADE_DISPLAY_CONFIG` 控制）。

### 5.10 Help Center（帮助中心，2026-11）

- **模块边界**：`features/help-center` 是纯静态教程与检索模块，无 store、无 persist、无 `trainingEvents`；仅经路由字符串跳转其他 feature，不引入跨模块状态。
- **内容单源**：`data/helpContent.ts` 持有教程、快速上手、概念与 FAQ 清单；`zh/en/help.json` 持有全部用户文案。Hero 数量承诺由清单长度经 i18n 插值生成，完整性测试同时校验双语 key、段落结构与数量占位符。
- **全文检索**：`utils/helpSearch.ts` 对查询与语料执行 NFKC、trim、小写归一化；空白分词后要求所有词命中。检索范围包含快速上手步骤、教程标题、简介、正文、步骤、概念标题/正文与 FAQ 问答；空查询返回全量，组件按命中结果分区渲染并播报数量。
- **交互与可访问性**：搜索框使用共享 `Input`，提供清除按钮与 Escape 清空；Hero 使用真实 hash 链接，点击后按 reduced-motion 选择滚动行为并把焦点移入 `tabIndex=-1` 的目标 section。FAQ 以 `questionKey` 作为展开状态与 ARIA id 的稳定键，折叠态保留 `aria-controls`，筛选后编号仍取原清单顺序。
- **文章导航**：`HelpArticle` 使用 `article` 语义与 `aria-labelledby`，按清单顺序提供上一篇/下一篇真实链接；未知 id 复用共享 `EmptyState`。
- **内容边界**：每日谜题描述为本地日期种子的固定题库，不宣称真实联网排名；手牌偏差描述为规则化参考，不宣称求解器级精确分析；数据清除区分训练记录与浏览器站点数据。
- **验证**：检索纯函数、内容完整性、Hero/FAQ/文章/首页组件测试覆盖正常、空态、筛选、键盘与 ARIA；Playwright 覆盖检索到文章、锚点焦点、FAQ 展开、Escape 与移动端横向溢出。

---

## 6. 状态管理架构

### 6.1 Zustand Store 设计模式

每个 feature 模块拥有独立的 Zustand store，遵循以下模式：

```typescript
interface FeatureStore {
  // 状态字段
  state: FeatureState;
  // 同步 Actions
  doSomething: (param: string) => void;
  // 异步 Actions（如 IndexedDB）
  loadAsync: () => Promise<void>;
  // 计算属性（通过 get() 实现）
  getDerived: () => DerivedData;
}

export const useFeatureStore = create<FeatureStore>((set, get) => ({
  state: initialState,
  doSomething: (param) => set((s) => ({ state: { ...s.state, field: param } })),
  loadAsync: async () => { const data = await fetch(); set({ data }); },
  getDerived: () => computeFrom(get().state),
}));
```

### 6.2 persist 中间件使用

5 个 store 使用 Zustand persist：progress、puzzle-trainer、strategy-academy、theory-academy、debugMode。localStorage 保存跨模块状态、偏好与学院进度；progress 的 `records` 经 `partialize` 排除后独立写入 IndexedDB，hand-history 也使用独立 IndexedDB。range-trainer / pot-odds / gto-simulator 为纯内存 store。

```typescript
persist(
  (set, get) => ({
    settings: { theme: 'dark', language: 'zh', ... },
    // records 不进入 localStorage
  }),
  {
    name: 'poker-training-progress',
    // version 与 migrate 以 store.ts 配置为唯一事实源
    partialize: (state) => {
      const { records, ...rest } = state;
      return rest;
    },
  }
)
```

### 6.3 跨模块通信方案

```
┌────────────────┐  recordLearningAnswer / completeLearning  ┌─────────────────────┐
│ Range Trainer  │──────────────────────────────────────────▶│ progress public API │
│ Pot Odds       │──────────────────────────────────────────▶│ + learningSemantics │
│ GTO Simulator  │──────────────────────────────────────────▶│                     │
│ Puzzle Trainer │──────────────────────────────────────────▶│                     │
│ Strategy Acad  │──────────────────────────────────────────▶│                     │
│ Theory Academy │──────────────────────────────────────────▶│                     │
└────────────────┘                                           └──────────┬──────────┘
                                                                       │ valid record
                                                                       ▼
                                                            ┌─────────────────────┐
                                                            │ internal events     │
                                                            │ → progress bootstrap│
                                                            │ → addRecord / Streak│
                                                            └─────────────────────┘
```

- **发布方**：各训练/课程模块经 `progressCommands.recordLearningAnswer` 逐题记账，会话结束经 `progressCommands.completeLearning` 提交；action 与语义表决定 ELO/SRS/Emotion/训练日。hand-history 为复盘工具，合理豁免。
- **订阅方**：progress bootstrap 订阅内部 `trainingEvents`，仅接收有效 `TrainingRecord` 并 `addRecord`（按 id 去重）；外部模块不得直接访问事件总线。

### 6.4 各 Store 数据结构

| Store | 状态 | 持久化 |
|-------|------|--------|
| `useRangeTrainerStore` | `learnState` + `quizState` + `presets` | 否（内存） |
| `usePotOddsStore` | `oddsState` + `evState` | 否（内存） |
| `useGTOSimulatorStore` | `config` + `session` + `feedback` + `lastResult` | 否（内存） |
| `useHandHistoryStore` | `hands[]` + `currentHand` + `replayState` + `filter` | IndexedDB |
| `useProgressStore` | `records[]`（内存）+ `settings` + `onboarding` + `streak` + `eloByVariant` + `activeVariant` + `quickDrillStreak` + `lastQuickDrillDate` + `quickDrillBest` + `mentorStyle` + `emotion` + `unlockedAchievements` + `achievementUnlockDates` + `freezeCardFragments` + `focusModule` + `reviewItems` | localStorage 保存 `partialize` 后的跨模块状态；IndexedDB `poker-training-records` 保存 records（版本以 store.ts 为唯一事实源） |
| `usePuzzleTrainerStore` | `rushBest` + `dailyBest` + `themeBest` + `dailyCompleted` + `history` | localStorage（persist version 以 store.ts 配置为唯一事实源，见 §9.4） |
| `useStrategyAcademyStore` | `progress` + `practiceResults`（cap 200） + `basicsProgress` + `adaptiveConfig` + `recentPracticeResults` + `certifications` + `lessonAttempts` + `placement` + `checkpoints` + `bookmarkedLessons` + `lessonNotes` + `activeTrackId` + `activeVariant`（v9 已移除 `dailyPlan`；v8 起无 `abilityAssessment` / `firstAttemptScores` / `lastAttemptScores`） | localStorage（persist version 以 store.ts 配置为唯一事实源，见 §9.4） |
| `useTheoryAcademyStore` | `progress`（completedChapters / quizScores / chapterAttempts / checkpoints / placement / bookmarkedChapters / chapterNotes / currentChapter / startedAt / flaggedQuestions / activeVariant / variantMetadata / legacyUnlockedLevels） | localStorage（persist version 以 store.ts 配置为唯一事实源，见 §9.4） |
| `useDebugModeStore` | `unlockAll` | localStorage（persist version 以 store.ts 配置为唯一事实源，见 §9.4） |

---

## 7. 路由与代码分割

### 7.1 React Router v7 配置

使用 `createBrowserRouter` 创建路由，支持嵌套布局和数据加载；`basename` 取 `import.meta.env.BASE_URL`，使路由与静态资源适配 GitHub Pages 子路径部署。

### 7.2 路由表

| 路径 | 组件 | 布局 |
|------|------|------|
| `/` | JourneyHome | AppLayout |
| `/lesson/:lessonId` | LessonRoute（`theory:` 前缀转理论章节，其余 CourseView） | AppLayout |
| `/lesson` | CourseHub（课程枢纽：双泳道阶段路径 + 下一步） | AppLayout |
| `/drill` | DrillHub | AppLayout |
| `/drill/range` | RangeTrainerHome（范围站首页） | AppLayout |
| `/drill/odds` | PotOddsPage（赔率站首页） | AppLayout |
| `/drill/puzzle` | PuzzleHome（谜题站首页） | AppLayout |
| `/quick` | QuickDrill（缺省 5 题；`?quick=false` = 8 题） | AppLayout |
| `/progress` | ProgressPage（overview / replay / leaderboard） | AppLayout |
| `/progress/range` | RangeStatsPage | AppLayout |
| `/progress/gto` | GTOStatsPage | AppLayout |
| `/leaderboard` | Leaderboard | AppLayout |
| `/settings` | SettingsRoute → SettingsSlip | AppLayout |
| `/help` | HelpHome | AppLayout |
| `/help/article/:articleId` | HelpArticle | AppLayout |
| `/academy` | AcademyHome（实战地图；地图根只回课程主线） | AppLayout |
| `/academy/basics` | BasicsIntro | AppLayout |
| `/academy/tracks` | LearningTracksView（消费 `?track=`） | AppLayout |
| `/academy/concept-graph` | ConceptGraphView | AppLayout |
| `/academy/search` | StrategySearchPage | AppLayout |
| `/academy/placement` | PlacementTestPage | AppLayout |
| `/academy/checkpoint/:level` | LevelCheckpointPage | AppLayout |
| `/academy/certification/:level` | LevelCertification | AppLayout |
| `/academy/bookmarks` | StrategyBookmarksPage | AppLayout |
| `/academy/bibliography` | StrategyBibliographyPage | AppLayout |
| `/gto-simulator` | GTOSimulatorHome（GTO 站首页） | AppLayout |
| `/gto-simulator/result/:sessionId` | GTOResultPage | AppLayout |
| `/hand-history` | HandHistoryList | AppLayout |
| `/hand-history/import` | HandImportPage | AppLayout |
| `/theory` | TheoryHome（理论地图；地图根只回课程主线） | AppLayout |
| `/theory/chapter/:chapterId` | TheoryChapterView | AppLayout |
| `/theory/review` | TheoryFlaggedReview | AppLayout |
| `/theory/placement` | TheoryPlacementPage | AppLayout |
| `/theory/checkpoint/:levelId` | TheoryCheckpointPage | AppLayout |
| `/theory/glossary` | TheoryGlossaryPage | AppLayout |
| `/theory/search` | TheorySearchPage | AppLayout |
| `/theory/bibliography` | TheoryBibliographyPage | AppLayout |
| `/puzzle/rush` | PuzzleRush | AppLayout |
| `/puzzle/daily` | DailyPuzzle | AppLayout |
| `/puzzle/theme/:themeId` | ThemeDrill | AppLayout |
| `/academy/lesson/:lessonId` | LegacyLessonRedirect → `/lesson/:lessonId` | AppLayout |
| `/academy/quick-drill` | LegacyRedirect → `/quick` | AppLayout |
| `/range-trainer` | LegacyRedirect → `/drill/range` | AppLayout |
| `/pot-odds` | LegacyRedirect → `/drill/odds` | AppLayout |
| `/puzzle` | LegacyRedirect → `/drill/puzzle` | AppLayout |
| `/onboarding` | OnboardingFlow | **BlankLayout** |
| `/range-trainer/learn` | RangeLearnPage | **BlankLayout** |
| `/range-trainer/quiz` | RangeQuizPage | **BlankLayout** |
| `/pot-odds/quiz` | PotOddsQuizPage | **BlankLayout** |
| `/gto-simulator/session/:scenarioId` | GTOSessionPage | **BlankLayout** |
| `/hand-history/:handId` | HandReplayPage | **BlankLayout** |

### 7.3 React.lazy + Suspense 懒加载策略

所有页面组件均使用 `React.lazy(() => import(...))` 动态导入，包裹在 `LazyWrapper` 组件中：

```tsx
function LazyWrapper({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div>加载中...</div>}>
      {children}
    </Suspense>
  );
}
```

- Vite 自动按路由边界生成独立的 chunk 文件
- `BlankLayout` 用于全屏训练/回放页面，无侧边栏干扰
- `AppLayout` 提供标准侧边栏 + 顶部标题 + 内容区

---

## 8. 性能策略

### 8.1 Web Worker（GTO 计算卸载）

`gtoWorker.ts` 在独立线程中运行，避免策略查找和 EV 计算阻塞 UI。Worker **不复制**评级阈值：文件开头直接 `import { calculateGrade } from '@/shared/types/decisionFeedback'`，五级阈值唯一源为 `shared/types/decisionFeedback.ts` 的 `GRADE_THRESHOLDS`（本文档不复制数值，见 §4.2），阈值调整只改该文件即对 Worker 生效，不存在第二份等级常量。`gradeDecision` 通过确定性启发式 `estimateEvLoss(diff, handStrength)` 计算 EV 损失（无 `Math.random()`）再调用 `calculateGrade(evLoss)`，替代原四级评级（optimal/minor_mistake/mistake/blunder）的伪造 EV 损失。当前唯一消费方为 hand-history 的 `utils/gtoDeviation.ts`（模块级单例 Worker + 消息 id 映射 + 10 秒超时降级 fallback）；原 `useGTOWorker.ts` hook 封装（健康检查 / 一次性重建）为零调用方死代码，已于 2026-07-31 专批 A 删除。

**消息契约**（以 `gtoWorker.ts` 与 `utils/gtoDeviation.ts` 为准）：

```typescript
// 主线程：请求统一为 { type, payload, id }
worker.postMessage({ type: 'batchAnalyze', payload: batch, id });
// Worker：按 type 分派后统一回传 { type, result, id }
case 'lookupStrategy': result = lookupStrategy(payload as StrategyPayload); break;
case 'calculateEV':   result = calculateEV(payload as EVPayload); break;
case 'batchAnalyze':  result = batchAnalyze(payload as BatchAnalyzeHand[]); break;
_self.postMessage({ type, result, id });
```

- 带 10 秒超时保护；Worker 不可用（构造抛错 / 崩溃 / 超时 / 未回传）时自动降级到主线程 `fallbackAnalyze`，整批标记 `available: false`

**`batchAnalyze` 消息类型**（v2.1 新增）：

- 请求 `payload` **直接是 `BatchAnalyzeHand[]` 数组**（不包 `{ hands }`）；调用方 `gtoDeviation.ts` 为 `sendToWorker<WorkerAnalyzeResult[]>('batchAnalyze', batch)`。每项含 id / hand / position / board? / action / street / handStrength?
- 响应 `result` 为 `BatchAnalyzeResult[]`：每项 `{ id, gtoAction, evLoss, grade, available: boolean }`（worker 成功估算时 `available: true`）；消费方 `WorkerAnalyzeResult` 将 `available` 视为可选，只有明确 `available === true` 才采纳结论，缺失 / false 按不可用处理（`DEVIATION_UNAVAILABLE` 哨兵，禁止补成 best 或计入评级统计）；全不可用结果不写入缓存以便 Worker 恢复后重试
- 适用场景：手牌复盘模块的偏差检测（`hand-history/utils/gtoDeviation.ts`）一次性分析多决策点

### 8.2 React.memo + Zustand selector 精确订阅

```typescript
// 组件仅订阅所需字段，避免无关更新
const oddsState = usePotOddsStore((s) => s.oddsState);
const status = useRangeTrainerStore((s) => s.quizState.status);
```

Zustand v5 内置 selector 机制，仅当选中字段变化时触发组件重渲染。

### 8.3 路由级代码分割

每个路由页面为独立 chunk，首屏仅加载当前页面代码（路由清单以 `src/app/routes.tsx` 为准，Vite 自动按路由边界生成独立 JS chunk）。

**`manualChunks` 分包策略**（v2.1 新增）：

分包规则以 `vite.config.ts` 的 `rollupOptions.output.manualChunks` 为唯一事实源；当前（2027-01 复核）为 7 个分支，按「摘要 → 数据 → vendor」顺序匹配：

```typescript
manualChunks(id) {
  if (id.includes('/strategy-academy/data/lessons/manifest/')) return 'academy-manifest';
  if (id.includes('/strategy-academy/data/learningTracks') || id.includes('/strategy-academy/data/localTrack')) return 'academy-tracks-data';
  if (id.includes('/strategy-academy/data/basicsContent')) return 'academy-basics-data';
  if (id.includes('/strategy-academy/data/conceptNodes')) return 'academy-concepts-data';
  if (id.includes('/puzzle-trainer/data/puzzleBank')) return 'puzzle-data';
  if (isPackage(id, 'framer-motion')) return 'vendor-framer';
  if (isPackage(id, 'react-dom')) return 'vendor-react-dom';
}
```

- `academy-manifest` 承载课程摘要（启动 / 首页只读摘要）；课程正文由 `data/lessons/loaders.ts` 按「课程 → 所属 Level」动态 import，**不设**逐 Level / 逐变体 / local 的手动课程 chunk（摘要与正文分离靠动态 import 边界与上述泛化 chunk 禁令保证）
- 禁止为 `strategy-academy/data/` 建泛化 `strategy-academy-data` chunk：Vite 的动态 import 预载 helper / mapDeps 会被 Rolldown 并入该 chunk，启动层 import `academyCourse` 时会连带整条学院摘要链；剩余 data 模块交由自动归置
- 禁止为 recharts 建手动 chunk：其依赖 clsx / use-sync-external-store 被 cn() 与 react-i18next 共享，手动 chunk 会把共享依赖并入图表库，导致整个 recharts 被首屏静态图引用；交由 Rolldown 自动拆分，图表库只出现在使用图表的路由 chunk；`check-bundle-size.mjs` 断言首屏静态图不得包含 recharts
- `isPackage(id, name)` 只匹配最后一个 `/node_modules/` 之后的真实包名（防止同名子路径误判）
- 具体体积以 `pnpm size:check` 与构建产物为唯一事实源

### 8.4 IndexedDB 大容量存储

训练记录与手牌历史使用 IndexedDB：records 避免无上限数组拖慢 localStorage 全量序列化，手牌历史避免完整动作序列占满小额存储。两者使用独立数据库，支持异步批量读写与原生事务：
- `poker-training-records` / `records`：训练记录，progress store 持有内存镜像并异步回填；仅保留最近 1000 条，cleanup 的被删 ID 同步裁剪内存
- `hand-history-db` / `hands`：牌局与批注
- 写操作以事务提交为成功边界；失败进入可见错误或 pending 重试，不静默丢弃

### 8.5 启动非阻塞与图表懒载（2026-10）

- **首屏闸门**：`main.tsx` 只等待 progress store 的 persist hydration（localStorage 同步层，3s 超时兜底）；`initProgressStore()`（IndexedDB records 回填 + 训练事件订阅）与三学院 `store.bootstrap`（成就/课程数据源注册）在后台并行执行。records 更新经 zustand selector 触发重渲染，数据源经 `useAcademyDataSource` 的 late-registration 自愈接续，无需阻塞首屏。依赖 records 的页面在 `recordsLoaded=false` 时显示骨架，避免把恢复中的空数组误报为 0 / 无数据。
- **图表懒载**：使用 recharts 的组件（AccuracyChart / WeaknessAnalysis / ModuleStatsPage / HandStatsPanel / EquityChart / pot-odds EVCalculator）统一 `React.lazy` + `Suspense`；图表页首包从 114–118KB 降至 8.5–9.8KB gzip，recharts 在骨架绘制后按需下载。
- **framer-motion 保留**：`MotionConfig reducedMotion="user"` 是全站 80 个 framer 组件的统一 reduced-motion 接管点，移除会使动画不再遵循用户偏好（WCAG 2.1 AA 回归）；因此首屏保留 vendor-framer（约 42.2KB gzip），作为有意预算项。
- **体积守卫**：`check-bundle-size.mjs` 除首屏总预算外，额外断言首屏静态图不得包含 recharts；入口 `<script>` 已纳入统计。
- **实浏览器验证（2026-10）**：Playwright 对生产构建预览验证桌面 1440×900 与移动 390×844 关键页；理论章节页只请求单个 Level 数据包，图表页 recharts 在骨架后加载，无控制台错误与横向溢出。`document.title` 的应用名改用 `nav.appSubtitle`，英文界面不再残留中文平台名。

---

## 9. 持久化策略

### 9.1 localStorage

| 存储 Key | 内容 | 来源 |
|-----------|------|------|
| `poker-training-progress` | 用户设置 + Streak/ELO/SRS/Emotion/Mentor + QuickDrill + 成就等跨模块状态（不含 records） | Zustand persist（progress store `partialize`） |
| `puzzle-trainer-store` | 谜题 Best Record / 每日完成态 / 历史记录 | Zustand persist（puzzle-trainer store） |
| `strategy-academy-progress` | 课程进度 / lessonAttempts / 定位与 Checkpoint / 书签笔记 / 认证记录 / 变体上下文 | Zustand persist（strategy-academy store） |
| `theory-academy-progress` | 理论章节完成态 / 小测得分 | Zustand persist（theory-academy store） |
| `poker-debug-mode` | 调试解锁状态 | Zustand persist（debugMode store） |

> 语言切换通过顶部导航的 `i18n.changeLanguage` 实现（未接入 LanguageDetector，默认 zh）；用户语言偏好字段 `settings.language` 随 progress store 持久化。
>
> 语言切换重渲染机制：core 模块（zh/en 静态同置内存）经 `languageChanged` 事件即时切换；feature 懒加载模块由 `preload.ts` 的 `languageChanged` 监听器异步补加载目标语言资源，`config.ts` 配置 `react.bindI18nStore: 'added removed'`，使 `addResourceBundle` 注入完成后触发所有 `useTranslation` 组件重渲染（默认值不订阅 store 事件会导致文案滞留 fallback 语言直至下次任意渲染）。
>
> **模块资源加载缓存语义**（事实源：`src/i18n/preload.ts` 的 `loadOne`）：`loadedKeys`（已完成集合）与 `loadPromises`（in-flight Map）双表协作——① 同一模块 key 的并发请求共享 `loadPromises` 中的同一个 Promise，不重复 `import()`；② `loadedKeys.add` **只在** `addResourceBundle` 成功之后执行，加载失败时 `.catch` 仅告警并允许下次重试（失败即标记会使该模块文案在会话余下时间永久滞留 fallback 语言）；③ `.finally` 清除 in-flight 条目。新增任何"加载 + 缓存"型工具须遵循同一顺序（成功才入缓存、失败可重试、并发共享句柄）。
>
> **theory 内容包**（`src/i18n/theoryContent.ts`）：同一缓存语义的第二实例——按 level 独立缓存、独立 in-flight；`touchedLevels` 记录已访问 level 供语言切换补载。`useTheoryContentI18n` 以 `isTheoryContentLoaded` 做渲染期同步判断（已缓存不闪骨架），en 未就绪时返回 false 触发骨架；zh 直接渲染数据层中文。
>
> **academy-course 课程文案**（`src/i18n/academyCourse.ts`）：同一缓存语义的第三实例——按文件（levelN / 变体 / local / basics / 专题）独立缓存与 in-flight；`touchedFiles` 记录已访问文件，语言切换只补目标语言的这些文件。`useAcademyCourseI18n` 负责 en 就绪门禁；zh 直接渲染数据层原文。

### 9.2 IndexedDB

| 数据库 | 版本 | Object Store | keyPath | 内容 |
|--------|------|-------------|---------|------|
| `poker-training-records` | 1 | `records` | `id` | TrainingRecord；progress store 内存镜像 + pending 重试 |
| `hand-history-db` | 1 | `hands` | `id` | 完整 HandHistory 对象与批注 |

records 操作以事务提交为成功边界，`addIfAbsent` 在同一 readwrite 事务内判重与插入；删除/清空先取消在途与 pending 写入并补偿删除，防止旧任务复活。hand-history 的 IndexedDB 适配单源在 `src/shared/stores/handHistoryDatabase.ts`，导出 `HAND_HISTORY_DB` / `openHandHistoryDatabase` / `readAllHandHistoryRecords` / `putHandHistoryRecords` / `deleteHandHistoryRecord` / `clearHandHistoryRecords` / `replaceHandHistoryRecords`（同事务 clear + put 原子替换）；`openHandHistoryDatabase` 以缓存的 open promise 复用单例连接，close / versionchange 后允许重连；store 侧另提供 `classifyDBError` 与 `dbError` 状态。

### 9.3 Zustand persist 中间件配置

```typescript
persist(
  (set, get) => ({ /* store body */ }),
  {
    name: 'poker-training-progress', // localStorage key
    // version / migrate 以 store.ts 为唯一事实源
    partialize: (state) => {
      const { records, recordsLoaded, ...rest } = state;
      return rest; // records 独立写入 IndexedDB；recordsLoaded 为运行态
    },
  }
)
```

### 9.4 Persist 版本历史

各持久化 store 通过 `version` 字段管理 schema 迁移，`migrate` 函数负责跨版本数据结构升级。

| Store | persist name | version | 关键字段 |
|---|---|---|---|
| progress | `poker-training-progress` | 以 `store.ts` persist 配置为唯一事实源 | settings / onboarding / streak / eloByVariant / activeVariant / quickDrillStreak / lastQuickDrillDate / quickDrillBest / mentorStyle / emotion / unlockedAchievements / achievementUnlockDates / freezeCardFragments / focusModule / reviewItems（records 不进 localStorage） |
| puzzle-trainer | `puzzle-trainer-store` | 以 `store.ts`persist 配置为唯一事实源 | rushBest / dailyBest / themeBest / dailyCompleted / history（上限 50 条）|
| strategy-academy | `strategy-academy-progress` | 以 `store.ts`persist 配置为唯一事实源 | progress（completedLessons / quizScores / currentLesson / startedAt / **completedUnits**）/ practiceResults（cap 200） / basicsProgress / adaptiveConfig / recentPracticeResults（cap 50） / certifications（含 variant/totalQuestions/poolSize/questionIds）/ **lessonAttempts** / **placement**（recommendedLevelId / creditLevels / correct / total / takenAt）/ **checkpoints**（attempts / firstScore / bestScore / lastScore / questionIds / lastAt）/ **bookmarkedLessons** / **lessonNotes**（text / updatedAt，2000 字上限）/ activeTrackId / activeVariant。v9 已移除 dailyPlan；v8 已移除 abilityAssessment、firstAttemptScores / lastAttemptScores 镜像与 legacy attemptCertification |
| theory-academy | `theory-academy-progress` | 以 `store.ts` persist 配置为唯一事实源 | progress（completedChapters / quizScores / chapterAttempts / checkpoints / placement / bookmarkedChapters / chapterNotes / currentChapter / startedAt / flaggedQuestions / activeVariant / variantMetadata / legacyUnlockedLevels） |
| debugMode | `poker-debug-mode` | 以 `store.ts`persist 配置为唯一事实源 | unlockAll |

> records 外迁 IndexedDB 不属于 localStorage persist version 迁移：`store.bootstrap` 通过 legacy bridge 幂等迁移 v13 前遗留在 localStorage 的 records，迁移确认前保留旧字段，成功后删除；延迟加载用 `epoch` + `removedIds` 防止清空/删除后被旧快照回填。
>
> version 数值与字段清单以各 store.ts 实现为唯一事实源，本表仅作结构示意，不维护数值副本（避免漂移）。

> 自适应难度的连续答错计数使用 `emotion.consecutiveWrongCount`（v6 情绪系统字段，全局计数），不存在按模块拆分的计数字段。

---

### 9.5 游戏变体架构

#### 变体扩展统一模式

任意 feature 模块如需增加游戏变体支持（短牌/单挑/Max 等），应复用 `variants/` 子目录模式，遵循以下规范：

**1. 数据层结构**
- 在模块 data 目录下创建 `variants/` 子目录
- 每个变体对应一个 `<variant>/` 子目录，内含「每 Level 单文件」+ `index.ts` 聚合（如 theory-academy 的 `variants/standard/`、`short-deck/`、`heads-up/`，分别含 `standardLevel1.ts`~`standardLevel9.ts` 等；导出统一为 `<VARIANT>_LEVEL_<N>_CHAPTERS` / `<VARIANT>_LEVEL_<N>_LESSONS`）
- 变体间共享规则抽离到 `variants/variantRules.ts`（如 theory-academy 的 `shortDeckRules` / `headsUpRules`）
- 新增 `variants/index.ts` 汇总导出全部变体集合与辅助函数

**共享基础层契约（strategy-academy）**：策略变体的 L1/L2（规则/位置/加注大小/起手牌等变体无关的通用地基）不重复存储，由标准变体承担；`getLessonsByVariantAndLevel(variant, level)` 在查询变体 L1/L2 时自动回退引用标准共享基础层，保证变体学习路径贯通 L1-L8 且零内容重复。变体差异（牌型重排 / Ante 结构 / 位置动态）从 L3 起由变体专属课程覆盖。理论学院因各变体概率/范围/赔率均不同，其变体全覆盖 T1-T9 不适用该回退。契约由 `curriculumIntegrity.test.ts` 守卫固化。

**2. ID 命名规范**
- Level ID：`t{level}<suffix>`（标准系列无 suffix，短牌 suffix=`sd`，单挑 suffix=`hu`）
- Chapter ID：`t{level}<suffix>-<topic>`（如 `t1sd-概率基础` / `t1hu-位置意识`）
- **隔离原则**：变体系列 ID 必须与标准系列完全隔离，禁止混用

**3. 跨模块集成点**
- `progress/store.ts`：注册对该 variant 的成就判定函数入口（如有）
- `theory-progress.ts`：调用 `getTheoryLevelsByVariant(variant)` 获取对应进度
- 其他模块按实际需求注册该 variant 的数据消费点

**4. 完整性守卫**
- 变体目录内包含 `theoryIntegrity.test.ts`（或其他同名的 integrity test）
- 守护内容：ID 唯一性、前缀合规、小测合法性、实践推荐结构等

**5. 索引导出**
- `variants/index.ts` 必须导出：
  - `ALL_VARIANT_THEORY_LEVELS`：标准 + 所有变体的总索引数组
  - `getTheoryLevelsByVariant(variant: TheoryVariant): TheoryLevelInfo[]`：按 variant 过滤的查询函数

#### 最佳实践与反模式

✅ **推荐做法**：新变体 Level 添加时一次性完成数据创建 + index 汇总 + 跨模块集成点注册 + integrity 测试编写
❌ **反模式**：仅添加变体数据文件而未更新 variants/index.ts 或遗漏跨模块集成点

> 参考实现：theory-academy/data/levels/variants/（short-deck/heads-up 双变体系列，L7-L9 已深度集成至 progress 成就系统）。

**Persist 版本迁移记录**：

| 迁移 | 描述 |
|------|------|
| progress v1 → v6 | 历次防御性注入：v1 onboarding / v2 streak（补发 2 张冻结卡） / v3 elo / v4 quickDrill 字段 / v5 mentorStyle / v6 emotion |
| v6 → v7 | 成就系统迁移：注入 `unlockedAchievements: []` 和 `achievementUnlockDates: {}` 默认值 |
| v7 → v8 | 冻结卡碎片系统迁移：注入 `freezeCardFragments: 0`、`lastFragmentDate: ''`、`fragmentsEarnedToday: 0` 默认值 |
| progress v8 → v9 | 注入 `pendingMilestone: null`，全局里程碑庆典改为运行态消费 |
| progress v9 → v10 | ELO 按变体分离：`elo` 迁入 `eloByVariant.standard`，短牌/单挑使用独立初始评级 |
| progress v10 → v11 | 清洗 GTO 复习项 label 尾部硬编码中文「决策」 |
| progress v11 → v12 | 注入 `quickDrillBest: null`，速训最佳记录归 progress |
| progress v12 → v14 | 删除顶层 `elo` 兼容字段并再次清理可能回写的镜像，统一 `eloByVariant` |
| progress v14 → v15 | 注入 `focusModule: null`，支持速训模式维度筛选 |
| progress v15 → v18 | 理论 / 策略 / 赔率复习项载荷依次归一为完整 i18n key，保留 SRS 调度字段 |
| progress v18 → v19 | 注入 `processedFirstAttemptKeys: []` 首考已结算键账本，跨挂载 / 刷新去重 ELO / 情绪 |
| puzzle-trainer v1 → v2 | 快速训练 Best Record：注入 `quickDrillBest: null` 默认值 |
| puzzle-trainer v2 → v3 | quickDrillBest 迁至 progress store：清理本模块存量字段 |
| strategy-academy v0 → v1 | 进步回放得分记录迁移：注入 `firstAttemptScores: {}` 和 `lastAttemptScores: {}` 默认值（两镜像已于 v8 删除，事实源改为 `lessonAttempts`） |
| strategy-academy v1 → v2 | practiceResults 裁剪：对超过 200 条的老数据执行 `.slice(-200)` 保留最近记录 |
| strategy-academy v2 → v3 | 认证系统升级：certifications 逐条注入 `cooldownPeriod: 24` 与 `lastAttemptAt` 默认值（validUntil 保持可选） |
| strategy-academy v3 → v4 | 小节完成状态持久化：防御性合并 progress（`{ ...initialProgress, ...progress, completedUnits: progress.completedUnits ?? {} }`），注入 `completedUnits: {}`，已有值不覆盖 |
| strategy-academy v4 → v5 | 变体上下文：注入 `activeVariant` 默认值（standard） |
| strategy-academy v5 → v6 | 课后尝试记录：由 `firstAttemptScores` / `lastAttemptScores` / `quizScores` / `completedLessons` 反推 `lessonAttempts`（仅真实课时，`practice-*` 键不入内），已完成但无分课时补 `attempts=1` |
| strategy-academy v6 → v7 | P2 字段：注入 `placement: null` / `checkpoints: {}` / `bookmarkedLessons: []` / `lessonNotes: {}`（保留 lessonAttempts 与认证） |
| strategy-academy v7 → v8 | 技术债清理：删除 `abilityAssessment`、`firstAttemptScores` / `lastAttemptScores` 镜像与 legacy `attemptCertification`；progress / certifications / lessonAttempts / P2 字段原样保留 |
| strategy-academy v8 → v9 | 删除无消费方的 `dailyPlan` 字段；其余状态原样保留 |
| strategy-academy v9 → v10 | 标准 L4A/L4B 合并为单一 L4：`placement.recommendedLevelId` 经 `normalizeLegacyRecommendedLevelId` 归一为 `l4`；`placement.creditLevels` 中的旧 `l4a` / `l4b` 按部分免修直接丢弃（不映射为 `l4`，避免扩大为整级 L4 免修） |
| strategy-academy v10 → v11 | 修复带缺陷的 v9→v10 迁移：清除 `placement.creditLevels` 中由旧 `l4a` / `l4b` 误归一或异常残留产生的 `'l4'`（及旧 `l4a` / `l4b`），使已落盘存档恢复为仅 L1–L3 免修 |
| theory-academy v0 → v1 | 首版兜底：防御性合并 progress 默认值（新 store，无存量迁移负担） |
| theory-academy v1 → v2 | 注入 `flaggedQuestions` 等缺失进度字段 |
| theory-academy v2 → v3 | 注入 `activeVariant` / `variantMetadata` 变体上下文 |
| theory-academy v3 → v4 | 新增 `chapterAttempts` / `checkpoints` / `placement` / 书签 / 笔记；用 `quizScores` 种子化首次尝试 |
| theory-academy v4 → v5 | 新增 `legacyUnlockedLevels`，按历史快照宽限单挑存量用户，不写 `completedChapters` |

---

## 10. 安全与数据保护

### 10.1 纯前端架构的安全优势

- **零网络传输**：所有数据存储在浏览器本地，不经过任何服务器
- **无用户账户系统**：不涉及身份认证和敏感信息传输
- **无第三方 API 调用**：消除中间人攻击和数据泄露风险
- **CSP 友好**：静态部署可配置严格的内容安全策略

### 10.2 数据导出/导入机制

- 备份 v4（`dataVersion: 4`）顶层含 `records`、`settings`、`preferences`、`hands`、`stores`、`partial`、`missingSections`；`stores` 按 `progress` / `strategy-academy` / `theory-academy` / `puzzle-trainer` 四 partition 保存 `{ schemaVersion, state }`。`schemaVersion` 必须取 store `persist.getOptions().version`，`state` 为该 store partialize 后的 JSON 数据面。
- 学习档案经注册表采集：feature 在自身 `store.bootstrap.ts` 注册 `LearningArchiveProvider`（`capture` / `prepareRestore`），progress 设置页只消费 `learningArchiveRegistry`，不直接 import 其它 feature；应用入口注入 provider loader，避免设置页深链竞态。
- 导出：progress 快照直接从 `partialize` 取；其余三 store 经 `ensureLearningArchiveProviders` 后取。`records` 仍在 IDB、`hands` 仍在独立 IDB；`recordsLoaded:false` / `hands` 读取失败 / provider 缺失或加载失败分别写入 `missingSections` 并置 `partial: true`，不用空数组冒充完整。
- 导入 v4：解析 `dataVersion <= 4`，拒绝未来版本与未知 / 畸形 store；先对全部快照执行 `migrate(state, schemaVersion)` 并校验顶层键集合与数据类型（允许 nullable 字段在 null 与对象之间切换），全部 prepare 通过后显示确认弹窗（版本、档案分区数、记录 / 牌局数、无效记录与 partial 标记），用户选择「仅合并记录与牌局」或「完整恢复」或取消；任一校验失败不写入任何 store。
- 学习档案应用后，progress 的 `recordsLoaded` 与 IDB `records` 保持运行态。仅合并路径：`records` 与 `hands` 按 ID 幂等合并，不改学习状态；旧 v1–v3 备份沿用 records/settings/preferences/hands 合并路径（不显示 v4 档案确认）。完整恢复路径：要求备份完整、四个 store 齐全、`recordsLoaded` 为 true、无无效或重复 ID 的训练记录；先 prepare 全部快照，再以单个 IndexedDB 事务原子替换训练记录、以单个事务原子替换牌局；训练记录待写 / 在途时拒绝，任一写入失败尽量回滚训练记录与牌局，不冒充成功。四个 store 统一 apply 只 `setState`，不经过 `completeLearning`，不重评 ELO/SRS、不发训练事件。若 `stores.progress` 已恢复，顶层 `settings` / `preferences` 仅作为旧端兼容投影，不再二次 patch；语言切换同步 i18n。
- 仅合并路径逐条校验训练记录；内存同 ID 通过 `submitRecord` 重新确认落库结果，已保存返回 `exists`，pending / 在途记录继续写入并按真实结果计数；非法记录与落库失败分别统计。完整恢复在写入前拒绝无效记录，并用完整校验后的列表替换。设置只接受白名单字段，牌局单独写入 IndexedDB。
- 清除只删除训练记录，先取消在途/pending 写入再清库；清库失败回滚内存并呈现 `cleanup` 错误，不伪装成功。
- 手牌历史另支持通过 `HandImporter` 从 PokerStars / GGPoker / PartyPoker 文本导入，并支持手动录入（`site: 'manual'`）。导入文本用纯函数 `utils/parseHands.ts` 解析；默认在模块 Worker `workers/handImportWorker.ts` 中执行，Worker 全局缺失 / 构造抛错 / `onerror` / `onmessageerror` / `postMessage` 异常时回退同一函数的同步解析。请求带 `requestId`，文本修改或卸载时取消并 `terminate` Worker，过期响应不得写回 UI / store；导入中重复点击忽略。

### 10.3 数据版本迁移策略

- IndexedDB 使用 `DB_VERSION` 版本号控制
- `onupgradeneeded` 回调处理 schema 变更
- localStorage 通过 Zustand persist 的版本管理
- 未来可扩展 `migrate` 函数处理数据结构升级

---

## 11. 测试策略

> 测试分层、文件命名 / 放置、判定标准、执行矩阵、责任与评审以 §18「测试体系」为唯一事实源；本节只保留架构级运行拓扑。

### 11.1 双项目运行拓扑（Vitest）

`vitest.config.ts` 定义两个项目：

- `unit`：Node 环境，收集 `src/**/*.test.ts`（纯函数 / store migrate / 数据完整性 / 全局守卫）。
- `component`：jsdom 环境，收集 `src/**/*.test.tsx`（组件渲染 / 交互 / a11y），setup 为 `src/setupTests.components.ts`。

Node 环境测 zustand persist migrate 需 stub `window.localStorage`（`src/shared/utils/localStorageStub.ts`），persist 形状断言用 `src/shared/utils/persistShape.ts`；hand-history 的 IndexedDB 测试使用 `fake-indexeddb/auto`（`src/features/hand-history/store.indexeddb.test.ts`）。测试文件按内容选后缀，禁止 `.spec.ts(x)` 与 `__tests__/`（不会被双项目收集，由 `testSystem.guard.test.ts` 阻断）。

### 11.2 不变式守卫

- 全局不变式集中在 `src/guards/`，清单与新增约定见 `src/guards/README.md`；守卫必须自检扫描面，allowlist 只减不增。
- i18n 全局守卫位于 `src/i18n/`；模块级数据完整性守卫留在各 feature 内。
- 测试体系自身由 `src/guards/testSystem.guard.test.ts` 守护：禁止 focused / skipped 测试、校验测试文件命名与放置、含 `describe`/`it` 的非测试文件为零、每个 feature 至少一个测试、persist store 必有 shape / migrate 测试、守卫文件与 README 清单双向一致。
- 执行入口：`pnpm test:guards`（快速层）与 `pnpm test`（全量）；`pnpm test:coverage` 仅用于覆盖率审计（v8，非门禁；规范见 §18）。

### 11.3 E2E（Playwright）

E2E 已落地：用例位于仓库根 `e2e/**/*.test.ts`，跑生产构建（`vite preview`，base `/dezhou/`），由 `playwright.config.ts` 收集；PR CI 与 deploy 在发布前执行 `pnpm typecheck:e2e`、E2E lint 与 `pnpm test:e2e`。

当前覆盖学习闭环、首页习惯任务、GTO 会话、课程枢纽→理论章节→来源返回、帮助中心检索、移动端底栏与反馈、持久化失败、离线深层路由、Service Worker 升级、设置页与牌局导入；移动视口单独跑 `mobile.test.ts`，其余用例由桌面 Chromium 覆盖——执行矩阵以 `playwright.config.ts` 的 `selectProjects` 为唯一事实源。赔率训练、牌局回放与英文界面仍属扩面缺口。编写约束（真实 UI、零噪声、禁止 `.only` / `.skip` / 重试变绿）与完整执行矩阵见 §18。

## 12. 部署方案

### 12.1 静态构建输出

```bash
pnpm build    # content:check && tsc -b && vite build
```

输出到 `dist/` 目录：
- `index.html` — 入口
- `404.html` — 构建期生成，与 index.html 字节一致，供 Pages 在线深链回退
- `assets/` — JS chunks、CSS、字体
- `build-info.json` — 构建元数据（`version` / `builtAt` / `commitSha` / `runId`），供诊断、发布校验与 e2e 读取
- 所有资源路径为绝对路径，可部署到任意静态服务器

**构建版本信息**：`vite.config.ts` 调 `src/shared/constants/app.ts` 的 `resolveBuildInfo()`，把 `package.json` 基础语义版本、`APP_BUILD_NUMBER` 与构建元数据解析为 `{ version, builtAt, commitSha, runId }`，以 `define` 注入 `__APP_BUILD_INFO__` 并由构建插件写出 `build-info.json`（诊断 / 发布校验 / e2e 的产物事实源）。`APP_BUILD_NUMBER` 仅由 `.github/workflows/deploy.yml` 显式设为 GitHub Actions 的 `run_number`：稳定版 patch 累加，预发布版在 prerelease 后追加序号（如 `1.0.0-rc.1` + 5 → `1.0.0-rc.1.5`），不回写仓库；不设该变量的本地构建与 PR CI 得到 `-dev`（如 `0.1.0-dev`），非法序号或基础版本使构建失败。`commitSha` / `runId` 来自 `GITHUB_SHA` / `GITHUB_RUN_ID`（缺失为空串），只用于诊断；`builtAt` 是构建开始时刻的 ISO UTC 串（不是部署完成时刻）。`src/shared/constants/app.ts` 导出 `APP_VERSION` / `APP_BUILD_TIME` / `BUILD_INFO` / `formatBuildDiagnostics()`；侧边栏与设置关于页显示版本、`构建于` 本地化时间及 commit 短 SHA / run ID，关于页可复制完整诊断。内容纠错报告、备份导出、持久化失败下载载荷也携带同一诊断（`buildInfo`）。`scripts/check-release.mjs` 校验 `build-info.json` 的字段、semver、ISO 时间，以及设置 `APP_BUILD_NUMBER` 时版本不得仍是 `-dev`；e2e 升级夹具从产物读取版本，不再镜像解析 `GITHUB_RUN_NUMBER`。SW 注册的 `?v=` 仍取 `APP_VERSION`。

### 12.2 PWA Service Worker 缓存策略

`public/sw.js` 是模板，构建期由 `scripts/sw-precache-plugin.ts`（自研 Vite 插件，零新依赖）在 `generateBundle`（post 顺序，确保收齐 index.html / CSS）收集全部构建产物与 public 文件，注入全量预缓存清单与清单 hash 后 emitFile 产出 `dist/sw.js`（决策与已接受代价见 [`docs/DECISIONS.md`](./DECISIONS.md) 的 ADR-0004）：
- `manifest.json` 声明 PWA 元数据（名称、图标、主题色）；`display: standalone` 模式，安装后全屏运行
- 全量预缓存：install 时 shell 三件套以 `cache:'reload'` 强制拉新，其余清单按 32 条/批串行 `addAll`，失败重试一次后抛出（不容忍 404）；首次打开后全部路由离线可用
- 缓存名为 `poker-training-<版本号>-<清单hash>`：版本号经 SW 注册 URL 查询参数 `v` 传入（`APP_VERSION` 常量，由 `main.tsx` 在注册时动态注入）；清单 hash 为排序去重清单 JSON 的 sha256 前 8 位，同版本重部署也会更换缓存名
- 更新与保留：新 SW 不自动跳过等待、不 `clients.claim`，旧标签页不被静默打断。`src/app/serviceWorkerUpdate.ts` 的 `setupServiceWorkerUpdates` 监听 waiting / updatefound → installed；已有 controller 时 toast 提示新版本（同 worker 去重，首次安装 controller 为空不提示），用户点击「立即更新」才发送 `{type:'SKIP_WAITING'}`，SW 的 message 监听仅收到该消息才 `self.skipWaiting()`；仅确认的本页在 `controllerchange` 后 reload 一次（`稍后` 不发送消息，其他标签页不刷新）。online / visibility visible 时最多每 30 分钟调用 `registration.update()`。activate 经 `poker-training-meta` 缓存记录上一版，仅保留当前 + 上一版 + meta，删除其余 `poker-training-*` 缓存，杜绝部署后旧标签页懒加载 chunk 失败
- fetch 三规则：导航 network-first（仅 `response.ok` 回写 shell 缓存，离线唯一回退 `index.html`）；`assets/` 哈希资产 cache-first（匹配 `ignoreVary`：模块请求带 Origin 头而预缓存请求没有，兼容服务器 `Vary: Origin`）；其余同源 GET network-first 且成功响应不回写，网络失败时先回退全量预缓存（manifest / icon / public 资源），仍未命中才返回 503
- `404.html` 只供 Pages 在线深链，显式排除 SW 预缓存；`release:check` 锁定 index/404 同源、清单无 404/map/sw、每个 URL 都有制品。
- dev 直接服务模板：占位符降级为空清单 + `dev` hash，不污染生产缓存
- 守卫：`src/guards/swPrecache.guard.test.ts`（模板不变式 / 注入确定性 / 插件钩子 / 接线与扫描面自检；install 不自动 `skipWaiting`，仅 `SKIP_WAITING` 消息触发，仍禁 `clients.claim`）

### 12.3 推荐部署平台

| 平台 | 优势 | 配置 |
|------|------|------|
| **Vercel** | 零配置部署、自动 HTTPS、边缘网络 | 直接连接 Git 仓库 |
| **Netlify** | 表单处理、分支预览、重定向规则 | `netlify.toml` 配置 SPA fallback |
| **Cloudflare Pages** | 全球 CDN、无限带宽、Workers 集成 | 连接 Git，构建命令 `pnpm build` |

所有平台均支持：
- 自动 HTTPS
- SPA fallback（`/* → /index.html`）
- 自定义域名
- CI/CD 自动部署

---

## 13. 扩展性设计

### 13.1 新功能模块添加流程

1. 在 `src/features/` 下创建新目录，遵循标准结构：
   ```
   new-module/
   ├── components/
   ├── hooks/
   ├── utils/
   ├── index.ts
   ├── store.ts
   └── types.ts
   ```

2. 在 `src/app/routes.tsx` 添加路由（lazy import）
3. 在 `src/layouts/AppLayout.tsx` 添加导航项
4. 如需跨模块通信，经 `progress` 公开 API；逐题学习用 `recordLearningAnswer`，完成用 `completeLearning`
5. progress 按 action 语义统一编排记录、ELO/SRS/Emotion、训练日与成就，无需模块自行发布事件

### 13.2 架构边界与扩展触发

当前产品明确排除服务端账号、云同步、在线排行榜、实时对战与实时 GTO 求解器（见 ADR-0001）。这些不是已预留的产品路线，任何引入都需要先变更 PRD 范围并新增架构决策，不得在实现层悄然加入网络依赖。

现有可独立演进的技术边界仅包括：替换预计算 GTO 数据、增加本地训练模块、调整 IndexedDB/localStorage 结构；变化仍需遵守模块隔离、persist 迁移与发布门禁。

### 13.3 训练模块接入契约

仓库**不存在**统一的 `TrainingModule` 类接口（无 startSession / submitAnswer / getResult 抽象）；各训练模块（range-trainer / pot-odds / gto-simulator / puzzle-trainer 等）自持 store、hooks 与页面 UI，跨模块只通过**数据类型契约 + progress 公共命令**接入：

- **结果契约**（`src/shared/types/common.ts`）：`TrainingResult` —— `sessionId` / `module` / `totalQuestions` / `correctAnswers` / `accuracy` / `averageTime` / `timestamp` / `details: QuestionResult[]` / 可选 `lastQuestionCorrect`；`QuestionResult` 含 `question` / `isCorrect` / `timeTaken` / `userAnswer` / `correctAnswer` 及可选 `topic` / `relatedLessonId` / `errorKind`
- **记录契约**（`src/shared/types/training.ts`）：`TrainingRecord` —— `id` / `module`（`'range-trainer' | 'pot-odds' | 'gto-simulator' | 'strategy-academy' | 'puzzle-trainer' | 'hand-history' | 'theory-academy'`）/ `mode` / `result: TrainingResult` / 可选 `learningAction: LearningActionKind`（training / puzzle / quick-drill / course-first / course-practice / theory-first / theory-practice / checkpoint-first / review / onboarding-drill）/ `createdAt`
- **模块弱项维度**（`progress/utils/moduleWeakness.ts`）：`TRAINING_MODULE_IDS = ['range-trainer', 'pot-odds', 'gto-simulator', 'puzzle-trainer']`，`TrainingModuleId` 为该元组的联合类型；弱项统计窗口 30 天、至少 10 题（常量以该文件为准）
- **统一写入入口**（`features/progress/utils/completeLearning.ts`，经 `progressCommands` 暴露）：逐题调用 `progressCommands.recordLearningAnswer`，训练/测验结束调用 `progressCommands.completeLearning({ action, record })`；records / ELO / SRS / Emotion / Streak 副作用由 `learningSemantics.ts` 语义表统一编排，模块禁止直接 emit `trainingEvents` 或调用各系统写命令（见 §16「跨模块复用契约」）

新增训练模块只需：
1. 按上述 `TrainingRecord` / `TrainingResult` 组装结果（不自建平行结果类型）
2. 逐题调用 `progressCommands.recordLearningAnswer`，结束时调用 `progressCommands.completeLearning({ action, record })`
3. 在 `LearningActionKind` / `learningSemantics.ts` 登记副作用语义，并在 progress 统计聚合中识别新 `module` 标识

这使得未来可以轻松添加如 ICM 训练、手牌阅读器、位置意识训练等新模块。

---

## 14. 样式系统与主题

### 14.1 CSS 变量架构

项目采用 CSS Custom Properties 实现主题系统，所有颜色通过变量引用。`src/styles/globals.css` 是纯入口（只允许 `@import` + `@theme`），组件规则按级联顺序落在同目录分片：

1. `@import "tailwindcss"` — Tailwind v4 入口（globals.css）
2. `tokens.css` — 暗色默认的全局 CSS 变量定义（`:root`）
3. `base.css` — 基础层（body / scrollbar / selection / focus / reduced-motion）
4. `components-core.css` → `components-room.css` → `components-academy.css` → `components-settings.css` → `components-progress.css` — 组件类分片（该顺序即级联顺序，禁止调换；`components-core.css` 含 `.grade-*` 五级反馈样式）
5. `light-theme.css` — 浅色「白天牌室」原语覆盖（不写组件级 surface 补丁）
6. `responsive.css` / `fonts.css` — 全局移动端覆盖与自托管字体
7. `components-help.css` → `components-education.css` — 帮助 / 教育内容分片（排在 light-theme / responsive / fonts 之后）
8. `@theme inline` — Tailwind v4 主题 token 映射（保留在入口）

实际 `@import` 顺序以 `src/styles/globals.css` 为唯一事实源；`globals.css` 只允许 `@import` + `@theme`，组件规则一律写入对应分片（`readCssSources` 按该入口顺序拼接扫描）。

变量命名规范：`--{类别}-{修饰符}`

**双主题语义层（v1.9.0）**：暗色为默认；light 主题只覆盖 `--felt-*` / `--walnut-*` / `--ivory-*` / `--brass-*` / `--poker-*` 原语，并新增 `--room-page` / `--room-surface` / `--room-surface-raised` / `--room-line` / `--room-ink*` / `--room-accent-text` / `--room-hairline`、`--hero-surface-gradient`、`--question-card-gradient`。组件读 semantic 层；绿呢牌桌、牌背、场景卡、HandReplayer 桌面与分享卡属物理物件，保持深色。黄铜 alpha 统一 `color-mix(in srgb, var(--brass) …)`，light 组件级补丁白名单仅保留 3 条（`.felt-ambient` / `body::after` / `body::before`，只减不增），由 `lightThemeSurfaceGuard.test.ts` 守卫。

| 类别 | 变量 | 色值 | 用途 |
|------|------|------|------|
| Felt（呢面） | --felt-deep | #0e1a14 | 页面背景（低光呢面） |
| | --felt | #15301f | 主表面（瓶绿） |
| | --felt-raised | #1d4029 | 抬升表面（hover） |
| Walnut（胡桃木） | --walnut | #241a10 | 侧边栏/面板背景 |
| | --walnut-raised | #3a2a18 | 面板抬升/hover |
| | --walnut-border | #4a3825 | 边框色 |
| Ivory（象牙白） | --ivory | #f3ebd9 | 主文字/牌面 |
| | --ivory-dim | #cabf9f | 次要文字 |
| | --ivory-muted | #b0a68c（dark）/ #665b43（light） | 弱化文字 |
| Brass（黄铜金） | --brass | #c9a25e | 唯一强调色 |
| | --brass-bright | #e8c97e | 亮金（hover/active） |
| | --brass-deep | #a07d3d | 暗金（pressed） |
| 语义色 | --success / --success-bg | var(--poker-success) / var(--poker-success-bg)（#7fb883 / rgba(127,184,131,0.12)） | 正确反馈、盈利 |
| | --danger / --danger-bg | var(--poker-danger) / var(--poker-danger-bg)（#c25a4c / rgba(194,90,76,0.12)） | 错误反馈、亏损 |
| | --warning / --warning-bg | var(--poker-warning) / var(--poker-warning-bg)（#c9a25e / `color-mix(in srgb, var(--brass) 14%, transparent)`） | 警告提示 |
| | --info / --info-bg | var(--poker-info) / var(--poker-info-bg)（#8ba59b / rgba(139,165,155,0.12)） | 信息提示 |
| 装饰/徽章（v1.3.2） | --poker-gold | #d4a84b | 金牌成就徽章 |
| | --poker-bronze | #cd7f32 | 铜牌徽章（银=--ivory-dim、钻=--poker-frost） |
| | --poker-indigo / --poker-indigo-bright | #4a5a7a / #8ea4c4 | 石板靛（策略/进阶标签底 / 暗底文字亮阶） |
| | --poker-terra / --poker-terra-bright | #965a3e / #c98a63 | 陶土赭（心理/弱项标签底 / 暗底文字亮阶） |
| 花色 | --suit-heart / --suit-diamond | #d04545 | 红心/方块（深红） |
| | --suit-club / --suit-spade | #f3ebd9 | 梅花/黑桃（象牙白，深色背景可见） |

Token 别名（保持组件兼容）：
- `--background: var(--felt-deep)` — 页面背景
- `--surface: var(--felt)` — 卡片/面板表面
- `--surface-hover: var(--felt-raised)` — 悬停表面
- `--primary: var(--brass)` — 主色
- `--primary-hover: var(--brass-bright)` — 主色 hover
- `--primary-foreground: #1a1612`（及别名 `--primary-fg`）— 黄铜填充按钮 / 按钮内文字（tokens.css 直写值）；注意与 Tailwind/shadcn 映射 `--color-primary-foreground: var(--stable-ink)`（#2a2113，黄铜 / 象牙物理表面上的深墨）是两套职责不同的变量，前者服务传统 `--primary-*` 别名，后者服务 `bg-primary` / `text-primary-foreground` 类，实际值以 `src/styles/tokens.css` 与 `src/styles/globals.css` 为准
- `--secondary: var(--info)` — 辅助色
- `--text-primary / --text-secondary / --text-muted` — 文字层级
- `--radius: 0.5rem` — 基础圆角

### 14.2 字体配置

三套字体均以 woff2 自托管于 `src/fonts/`，由 Vite 输出哈希资产并纳入 Service Worker 预缓存；`font-display: swap`，无第三方 CDN 依赖：

| 变量 | 字体 | 用途 |
|------|------|------|
| --font-display | Fraunces (serif) | 标题、品牌名、英雄数字 |
| --font-body | Inter Tight (sans-serif) | 正文、UI 文字 |
| --font-mono | JetBrains Mono (monospace) | 赔率/筹码/数字数据 |

字体类：
- `.font-display` — Fraunces + optical sizing + variation settings
- `.font-numeric` — JetBrains Mono + tabular-nums（等宽数字）

### 14.3 Tailwind v4 集成

通过 `@theme inline` 块将 CSS 变量映射为 Tailwind 语义 token，shadcn/ui 组件自动继承主题：

| Tailwind token | 映射值 | 对应工具类示例 |
|------|------|------|
| --color-background | var(--felt-deep) | bg-background |
| --color-foreground | var(--ivory) | text-foreground |
| --color-card | var(--felt) | bg-card |
| --color-primary | var(--brass) | bg-primary, text-primary |
| --color-primary-foreground | var(--stable-ink)（#2a2113，globals.css 映射；与 tokens.css 的 `--primary-foreground: #1a1612` 职责不同） | text-primary-foreground |
| --color-secondary | var(--info) | bg-secondary |
| --color-muted | var(--walnut-raised) | bg-muted |
| --color-muted-foreground | var(--ivory-muted) | text-muted-foreground |
| --color-accent | var(--walnut-raised) | bg-accent |
| --color-destructive | var(--danger)（= var(--poker-danger)） | bg-destructive |
| --color-border | var(--walnut-border) | border-border |
| --color-ring | var(--brass) | ring-ring |
| --color-success | var(--poker-success) | text-success, bg-success |
| --color-danger | var(--poker-danger) | text-danger |
| --color-warning | var(--warning) | text-warning |
| --color-info | var(--info) | text-info |

Tailwind v4 还将 `--font-sans` / `--font-mono` 转为 `font-sans` / `font-mono` 工具类。

### 14.4 使用约定

| 场景 | 使用变量/类 |
|------|------|
| 页面背景 | bg-background 或 var(--felt-deep) |
| 卡片/面板 | bg-card 或 var(--felt) |
| 悬停状态 | var(--felt-raised) 或 var(--walnut-raised) |
| 主文字 | text-foreground 或 var(--ivory) |
| 次要文字 | text-muted-foreground 或 var(--ivory-dim) |
| 强调/激活 | var(--brass)，仅作发丝线和激活指示器 |
| 边框 | border-border 或 var(--walnut-border) |
| 成功/正确 | text-success 或 var(--success) |
| 错误/亏损 | text-danger 或 var(--danger) |
| 警告 | text-warning 或 var(--warning) |
| 信息 | text-info 或 var(--info) |
| 侧边栏背景 | .walnut-surface 或 var(--walnut) |
| 浅色主题 | `data-theme="light"` 翻转原语；组件读 semantic token，禁止新增逐组件补丁 |

设计约束：
- Brass 作镶嵌：1px 发丝线、激活状态、焦点环与一级主 CTA 的金属渐变（§5.5），不做大面积表面填充（§1.5 材质契约）
- 语义色始终使用固定色值，不引用装饰色变量（--gold/--clay/--sage）
- **答题选项按钮**（range-trainer QuizCard 等三选一场景）为平权选项，须三色相并立且都明显浮于呢面背景：fold=陶土红透底+红字+红边、call=胡桃木不透明实色 `--walnut-raised`+象牙字、raise=黄铜渐变；不套用「一亮 CTA + 两沉底次要」的 CTA 色阶（会导致暗按钮糊在一起、区分度不足）

### 14.5 组件主题适配

- shadcn/ui 组件通过 @theme inline 自动继承牌室主题
- 扑克牌组件（Card.tsx）使用纸质纹理渐变 + 金色高亮发光
- 侧边栏使用 `.walnut-surface` 类实现木纹质感
- `.brass-rail` 类提供面板顶部金色发丝线
- `.felt-ambient` 类提供微妙的呢面环境光
- 浅色主题：页面/面板/导航由 `--room-*` 与 `--hero-surface-gradient` 自动翻转；绿呢牌桌与牌背保持深色；light 组件级补丁白名单仅 3 条（`.felt-ambient` / `body::after` / `body::before`，只减不增），新增补丁须先登记 DESIGN.md §2.8 与 `lightThemeSurfaceGuard`
- 标题层级：壳层唯一 h1；内容区视觉标题保留 h2，允许与页名同义/同名，**不做文案去重**（DESIGN.md §5.7 / §10.6 例外，`pageHeadingGuard` 守卫 h1 集合）

### 14.6 动画规范

- 统一使用 framer-motion 实现页面过渡和交互动画
- 标准时长：快速 150ms、常规 250ms、慢速 400ms
- 缓动函数：ease（默认）
- 翻牌动画：CSS 3D transform + perspective，300ms
- **`prefers-reduced-motion` 三层接管**（单一 CSS 兜底不足以覆盖全部动效通道）：
  1. CSS 层：`base.css` 的 `@media (prefers-reduced-motion: reduce)` 把 `transition-duration` / `animation-duration` 压到 0.01ms，覆盖所有 CSS 驱动的动效（入口 `globals.css` 引入）
  2. React 层：`src/app/providers.tsx` 以 `<MotionConfig reducedMotion="user">` 包裹全树。该属性只把 **transform 类**（x/y/scale/rotate/layout）降级为瞬时跳变，**opacity 与 height 仍会过渡**
  3. 组件层：依赖上述两条覆盖不到的通道时须显式处理——`FaqAccordion` 的 `height: 0→auto` 展开用 framer-motion 的 `useReducedMotion()` 置零时长；`HelpHome` 的锚点 `scrollIntoView` 属 JS API（不受 CSS 兜底约束），按同一 hook 把 `behavior` 降为 `auto`
- 动效参数单源：React 侧引用 `src/shared/utils/motion.ts` 的 `MOTION_DURATION` / `MOTION_EASE` / 预置 variants，CSS 侧引用 `var(--poker-duration-*)` / `var(--poker-ease-*)`，禁止内联字面量与裸时长

### 14.7 UI 颜色实现规范与守卫（v1.3.2）

设计契约权威源为 `DESIGN.md`（以其当前版本为准，本文件不维护版本副本）；色彩 token 实现权威为 `src/styles/tokens.css` 的 `:root`（经入口 `globals.css` 引入）。二者之外的 `poker-ui-demo/colors_and_type.css` 为 demo 单页镜像，三者任一变更须同步。

强制规范（DESIGN.md §1.2 三不原则 / §1.3 反 SaaS 饱和色禁令）：

1. **禁止 Tailwind 霓虹调色板类**：`(bg|text|border|from|to|ring)-(red|green|blue|yellow|purple|...)-\d{2,3}`，语义反馈一律用 `--poker-*` / `--success|danger|warning|info` token（映射：green/emerald→success、red→danger、yellow/amber→brass、orange→terra、blue→info、purple→indigo）
2. **禁止纯白/纯黑文字与实底类**：`text-white`/`bg-white`/`text-black`/`bg-black`（`bg-black/NN` 半透明压暗层按 §4.2 阴影黑调豁免）
3. **禁止纯黑/纯白 hex 字面量**：`#000`/`#fff` 系
4. **SVG 例外**：渐变 stop 无法引用 CSS 变量时允许字面值，但必须注释标注对应 token（如 CardBack.tsx / public/cards/back.svg 的胡桃底 stop）

守卫机制分多层，源码、样式实现与主题补丁分别由测试把守（均随 `pnpm test` 强制执行，豁免白名单遵循「只删不加」，新增豁免须先在 DESIGN.md 登记设计依据）：

1. **源码层** `src/guards/designTokenGuard.test.ts`：`import.meta.glob('?raw')` 全量扫描 src 的 `.ts/.tsx`，断言霓虹调色板类、纯黑白类、纯黑白 hex 零匹配。
2. **样式层** `src/guards/designTokenCssGuard.test.ts`：扫描 `src/styles/*.css` 的 `background` / `background-color` 声明，断言 `rgba(255,255,255,α)` 的 α ≤ 0.05（§5.21 仅授权 hover 中性底色 0.03–0.04）、`rgba(0,0,0,α)` 未达实底、无纯黑白 hex。规则只作用于面填充，故 §4.3 牌面内描金（box-shadow 白高光）与 `@media (prefers-contrast: high)` 里刻意提到 `#ffffff` 的 `--ivory` 自定义属性天然不在射程内。该测试经 `readFileSync` 读文件而非 `import.meta.glob('?raw')`——Vitest 默认 `css: false` 会把 CSS 导入 stub 成空模块。同文件附带 help 段的结构断言（44px 触摸目标、transition 引用动效 token）。
3. **浅色主题层** `src/guards/lightThemeSurfaceGuard.test.ts`：light 组件级选择器 === allowlist（`.felt-ambient` / `body::after` / `body::before` 共 3 条，只减不增）；黄铜字面 rgba 清零、黑色字面 rgba ≤ 41 条；`:root` / light 两侧必须定义 `--hero-surface-gradient` / `--question-card-gradient`。
4. **对比度层** `src/guards/feltContrast.test.ts`：暗色房间、纸张、light 房间（`--felt-deep` / `--felt` / `--felt-raised` / 浅木侧栏）的文本 token ≥ 4.5:1。
5. **Puzzle tier 层** `src/guards/actionTierPalette.guard.test.ts`：pre-answer 三档必须由 `--tier-*` 驱动且不得引用 success / danger / clay；aggressive 使用 terra；答后反馈才可用 success / danger。
6. **Emoji 层** `src/guards/emojiWhitelist.guard.test.ts`：组件层 7 文件插画 allowlist；内容层 `features/**/data/**` / `shared/data/**` / `i18n/**` 只允许成就、策略/理论正文与 i18n 既有文案；排版箭头 `↔` 单独豁免。
7. **标题层级层** `src/guards/pageHeadingGuard.test.ts`：全站 h1 allowlist；内容区视觉标题保留 h2、不做文案去重（v1.9.0 例外）。

---

## 15. 技术设计决策索引

> 架构决策（ADR-0001 至 ADR-0004）见 [`docs/DECISIONS.md`](./DECISIONS.md)；视觉风格、字体与组件契约见 [`DESIGN.md`](../DESIGN.md)。本节只保留实现层选型，避免复制产品设计理由。

### 15.1 CSS 变量与 Tailwind 语义 token

- 颜色与材质以 CSS 变量定义，Tailwind v4 通过 `@theme inline` 映射为语义 token；组件使用 `bg-card` / `text-foreground` 等语义类，不散落任意值。
- 主题切换只覆盖 token 与少量登记补丁，具体白名单与视觉契约以 DESIGN.md 为准。

### 15.2 字体本地交付

- Fraunces / Inter Tight / JetBrains Mono 均自托管 woff2，避免第三方字体网络请求，并随构建产物进入离线预缓存。

---

## 16. 工程规范

> 合并自原 AI_GUIDE（已归档至本地 .archive，历史见 git）。可执行部分由 ESLint 与 `src/guards/` 承担，本节的散文规则只保留无法从代码推导的部分。

> 原导语：根 `AGENTS.md` 为总入口与硬约束；本节是编码 / 状态 / 国际化 / UI/UX 的详细规范。

---

### 编码规范

#### TypeScript

- `strict: true` + `noUncheckedIndexedAccess` + `noUnusedLocals` + `noUnusedParameters`
- 路径别名：`@/*` → `./src/*`
- 禁止 `any`；必要时用 `unknown` + 类型守卫
- 公共 API 必须有显式返回类型

#### 命名

| 类别 | 约定 | 示例 |
|---|---|---|
| 组件 | PascalCase.tsx | `RangeGrid.tsx` |
| Hook | camelCase.ts（use 前缀） | `useQuizEngine.ts` |
| 工具 | camelCase.ts | `rangeParser.ts` |
| 路由 | kebab-case | `/pot-odds/quiz` |
| i18n key | 模块前缀 + camelCase | `range.quiz.correct` |

#### 文件大小

单文件目标 ≤ 300 行。守卫 `src/guards/line-count-guard.test.ts` 分三档判定：

- ≤ 300 行：合规
- 300–400 行：灰区，守卫以 `console.warn` 输出清单，不阻断 CI
- > 400 行：硬失败，必须拆分为子组件 / 工具函数 / 数据文件

**课程内容数据文件不做行数限制**（2026-11 起）：策略 `features/strategy-academy/data/lessons/variants/**`、`localLessons/**`、`basicsContent.ts`；理论 `features/theory-academy/data/levels/variants/**` 下的 Level 文件、`chapters/**`、`quizBank/**`、`blocks/**`、`chapterPracticeMap.ts` / `chapterMeta.ts`。课程正文与题库体量随内容增长，拆分只会切碎同一门课/同一章题库，因此按精确路径正则豁免，不进入 300/400 行判定与灰区告警。

**共享组件不做行数限制**（2026-11 起）：`shared/components/**` 是跨模块复用的装配体（QuizCard / ResultHeader / StatCard / Academy* / Poker* 等），按行数拆分会把同一公开 API 切碎、增加跨模块 import 面，因此同样按精确路径正则豁免。`shared/utils` / `types` / `constants` / `stores` 不享受此豁免。

**非课程文件仍按三档执行**：既有超大文件采用**逐文件 allowlist 棘轮**（`LEGACY_OVERSIZED_FILES`）：每个条目记录登记时的实测行数作为 `maxLines`，**只减不增**——文件继续增长即失败；拆分回到 400 行以内后必须删除条目（条目指向已合规文件同样变红）。除课程内容与共享组件外，禁止恢复其他目录 / 类别级宽泛豁免（`/data/`、`/utils/`、`store.ts`、页面组件名枚举等曾使全部超大文件绕过守卫）。新增非课程文件不得登记 allowlist，只能拆分。逻辑文件（`composeVariantChapters` / `loaders` / `index` 等）不享受课程内容豁免。

CSS 单文件上限 800 行，由 `src/guards/cssLineCountGuard.test.ts` 守卫（平铺扫描 `src/styles/*.css`）；`globals.css` 已收敛为纯入口（≤120 行，只允许 `@import` + `@theme`），组件规则按级联顺序落在同目录分片，入口 import 与分片文件双向一致（无孤儿分片 / 无悬空 import）。

#### 函数设计

- 工具函数必须是纯函数（便于测试）
- 副作用（emit 事件 / 写 store）集中在 hook 或 store action
- 计算逻辑与渲染逻辑分离

#### React 渲染约定

- **数组不可变性**：排序/反转/删除链优先用不可变 API（`toSorted()` / `toReversed()` / `toSpliced()`），禁止对源数组原地 `.sort()`。
- **条件渲染**：条件为数值/字符串等非布尔值时用三元（`count > 0 ? <X/> : null`），禁止 `count && <X/>`；布尔条件可用 `&&`。
- **Effect 治理**：可由 props/state 派生的值禁止用 `useEffect` + `setState` 回写；交互触发的副作用放事件处理器。
- **组件定义**：禁止在组件内部定义组件（导致每次渲染重挂载与状态丢失），内部子组件提取到模块级。
- **事件监听器**：`addEventListener` 必须在 `useEffect` 内注册并 cleanup；滚动/触摸类监听须传 `{ passive: true }`。


### 状态管理

#### Zustand + persist

- 全局状态用 `create()` + `persist()` 中间件；localStorage 保存跨模块状态与偏好，训练记录与牌局等大数据使用 IndexedDB
- 禁止裸调 `localStorage.getItem / setItem`；localStorage 持久化经 zustand persist（自动版本化 + migrate），IndexedDB 写入以事务提交为成功边界
- progress 的 `records` 必须经 `partialize` 排除在 localStorage 之外，写入独立 `poker-training-records` 数据库
- 每个 persist store 必须有 `name` 与 `version` 字段；version 数值以 store 代码为唯一事实源

persist `version` 数值以各 store 代码中的 `persist` 配置为唯一事实源，本文档不维护数值副本。下表 `name` 仅作快速索引，不替代代码事实源：

| Store | version 事实源 | name |
|---|---|---|
| progress | `src/features/progress/store.ts` | poker-training-progress |
| puzzle-trainer | `src/features/puzzle-trainer/store.ts` | puzzle-trainer-store |
| strategy-academy | `src/features/strategy-academy/store.ts` | strategy-academy-progress |
| theory-academy | `src/features/theory-academy/store.ts` | theory-academy-progress |

#### Persist Version 升级硬性规则

1. 递增 `version`
2. 编写 `migrate(persistedState, fromVersion)` 函数
3. migrate 必须防御性合并默认值（`{ ...DEFAULT_X, ...persisted.x }`），不触碰已有字段
4. 老用户数据零丢失，首次加载自动迁移
5. persist version 数值以 store 代码为唯一事实源，文档不维护数值副本（无需同步数值）
6. 在 `docs/CHANGELOG.md` 的"数据迁移"小节记录
7. 删除废弃字段同样是迁移动作：先确认新事实源已就绪再删（如策略学院 v8 删除 `abilityAssessment` 与首末次得分镜像，尝试记录 / 进步回放改由 `lessonAttempts` + `AcademyDataSource.getLessonAttemptsSnapshot()` 承担、onboarding 种子化改走 `seedEloFromOnboardingAbility`），只删字段不动进度与认证

#### 幂等性

`recordTrainingDay()` / `recordQuickDrillCompletion()` / `markDailyCompleted()` 等"记录完成"action 必须幂等（同一日重复调用不重复计数）。


### 国际化

- 默认中文（zh），支持 zh / en
- 翻译文件按顶层 key 模块化拆分：`src/i18n/locales/{zh,en}/<module>.json`（如 `zh/rangeTrainer.json`、`en/academy.json`），单一 `translation` 命名空间，`t('a.b.c')` 路径式调用不变
- 加载策略：core 模块（nav / common / dashboard / variant / tilt / streak / feedback / mentor）由 `config.ts` 启动静态加载；academy / theory / academy-course 及其余功能模块经 `src/app/routes.tsx` 的 `lazyPage` 随路由与页面 chunk 并行按需加载。core 清单以 `src/i18n/moduleRegistry.ts` 的 `CORE_MODULES` 为唯一事实源。
- 模块注册表（唯一契约源）：`src/i18n/moduleRegistry.ts`（`I18nModuleKey` / `ALL_MODULES` / `CORE_MODULES` / `FEATURE_GROUPS` / `loadModule`）；懒加载注入由 `src/i18n/preload.ts`（`preloadI18n` 幂等 + `addResourceBundle` 深层合并 + 语言切换自动补加载）实现
- **硬性要求**：新增 i18n key 时必须同时更新 zh 与 en 对应模块文件，缺一不可
- key 命名：`<module>.<context>.<field>`（顶层 key 即模块名，与文件名一一对应）

#### 国际化约束

- **新 UI 组件/页面文案必须走 `t()`（useTranslation）**，禁止直接书写中文字面量。
- **必须使用 `defaultValue` 兜底参数**：`t('key', { defaultValue: 'Fallback' })`，确保 key 缺失时不白屏。
- **新增 key 必须同步 zh/en 双语**：`localeParity.test.ts` 按模块自动守护 key 对称性，但人工审查仍需确保两语言对应模块文件同时更新。
- **课程内容 i18n**：策略学院 / 理论学院的正文、题目、解析按 `academy-course` / `theory-content` 分文件维护；zh 侧保留与原文逐字一致的镜像 key，新增 / 修改必须同批同步 zh 与 en（见 `AGENTS.md` §国际化 与 PRD §12.4.3）。
- **`academy.*` key 分组规范**：遵循 `<module>.<context>.<field>`，与现有 `academy.*` 和 `drills.*` key 不冲突。新增 key 前先查阅 `src/i18n/locales/zh/academy.json` 与 `zh/drills.json` 对应段，避免重复/冲突。
- **key 命名**：静态 key 一律 camelCase（如 `selectVariant` / `rulesDifference`）；kebab-case 仅用于与枚举值 / 路由参数一一对应的动态 key（如 `variant.name.short-deck`）。
- **模块注册表**：`src/i18n/moduleRegistry.ts` 是唯一契约源；模块增删须同步 `I18nModuleKey` / `ALL_MODULES` / `loadModule`（/ `CORE_MODULES` / `FEATURE_GROUPS`）。
- **课程内容双轨**：数据层保留中文原文 + 渲染层 i18n key 覆盖，zh 侧存在与原文逐字一致的镜像 key；新增/修改课程文本必须同批同步 zh 与 en。正文 / 选项 / 解析 / 小测 / 双语 locale 是**同一原子变更单元**（规则见 PRD §6.7.4，口径见 §12.4.3）。
- **理论学院内容分层**：`theory.json` 只保留目录/UI；正文/小测/目标按 level 拆分于 `src/i18n/locales/<lng>/theory-content/`，由章节页/复习出口经 `i18n/theoryContent.ts` 按需加载。首页/store 只读 `data/levels/manifest` 摘要，运行时只消费生成的 `contentLoaders.generated.ts` / `theoryContentBundles.generated.ts`，禁止静态引用完整 `data/levels/variants/**`。**6-max 现金增补章**位于 `data/levels/variants/standard/chapters/`，目录摘要透传 `supplemental` / `pathTags`；增补章不计入 Level 解锁与核心进度（core = `!supplemental`），完成增补章不回锁，数据改动后须运行 `pnpm content:generate` 并通过 `pnpm content:check`。
- **策略学院加载分层**：首页/store/轨道/图谱只读 `data/lessons/manifest` 摘要；完整课程经 `data/lessons/loaders.ts` 消费生成的 `contentLoaders.generated.ts` 按 Level/变体懒载。`academy-course` 文案由 `i18n/academyCourse.ts` 消费 `academyContentBundles.generated.ts`，路由入口禁止整批 `loadAcademyCourses`。新增课程/变体只加内容与 locale，再运行 `pnpm content:generate`，不得手改 loader 或 Vite 分包表。
- **内容工具层**：`generateContentEntries` 等全量 key/内容校验只供测试与生成脚本使用，物理位于 `src/test-utils/` 或 `scripts/`，由架构守卫禁止进入运行时可达图。
- **复习类持久状态必须存 i18n key**（SRS 队列的 label 与 `metadata.front/back` 等），禁止存任何语言的原文；且渲染于首页的复习界面必须保证来源包按需可得——两者是**配对要求**，只做其一比原状更糟（PRD §12.4.3）。


### UI/UX 设计系统

- **色彩**：四层架构（牌桌绿 `--felt-*` / 象牙白 `--ivory-*` / 黄铜金 `--brass-*` / 胡桃木 `--walnut-*`），通过 CSS 变量定义于 `src/styles/tokens.css` 的 `:root`（色彩 token 实现唯一权威，经入口 `globals.css` 引入）
- **字体**：Fraunces（serif 标题）/ Inter Tight（sans 正文）/ JetBrains Mono（mono 数字）
- **主题**：暗色为默认，另支持浅色「白天牌室」（light token / 补丁白名单见 DESIGN.md §2.8）；禁止硬编码颜色值
- **响应式**：桌面 ≥1024px / 平板 768-1023px / 移动 <768px
- **可访问性**：遵循 WCAG 2.1 AA，交互元素必须有 `aria-label`，对比度 ≥4.5:1
- **反霓虹硬约束**：禁止 Tailwind 霓虹调色板类（`(bg|text|border|from|to|ring)-(red|green|blue|yellow|purple|...)-d{2,3}`）、纯白/纯黑文字类（`text-white`/`bg-white`/`text-black`）、纯黑白 hex（`#000`/`#fff`）；语义反馈用 `--poker-*` token（映射规则以 `docs/TDD.md` §14.7 为准），SVG 渐变 stop 字面值须注释标注对应 token。由 `src/guards/designTokenGuard.test.ts` 守卫（`pnpm test` 强制），豁免清单只删不加。设计契约权威源为 `DESIGN.md`（以其当前版本为准，不维护版本号副本）
- **五级反馈样式**：`GRADE_DISPLAY_CONFIG` 的 color 字段引用 `src/styles/components-core.css` 的 `.grade-best`~`.grade-blunder` 类（经 globals.css 的 `@import` 分片进入，样式唯一事实源），禁止内联霓虹类
- **设计契约权威源**：`DESIGN.md`（以其当前版本为准）；组件视觉、布局、动效与可访问性决策均以其为准。
- **复用阶梯 / 第三份规则**：已有 primitive/variant → 组合件 → feature-local 模板 → shared 组件 → 内联；同一 UI 模式出现第 3 份拷贝时必须抽模板或 shared variant，禁止继续复制。
- **共享交互基础件**：shared 组件组合 `ui/Button` / `Input` / `Textarea` / `Dialog` / `Progress`，禁止裸交互控件（特化 allowlist 见 `src/guards/sharedPrimitiveUsage.guard.test.ts`）；焦点环走 `ui/focusRing.ts` 的 `FOCUS_RING` / `FOCUS_RING_VISIBLE`；section 标题走 `layout/SectionLabel`。
- **Button 变体**：`default` / `secondary` 金属族；`quiet`（`ghost` 为兼容别名，语义同 `quiet`）/ `link` / `outline` / `destructive` 为结构变体；`bare` 为空样式逃生舱（保留选项卡 / 分段 / 牌格等局部视觉，只统一焦点环与 ref / asChild 语义，不用于常规动作）。V1 已完成：`.btn-*` 入 `@layer components`、平铺主 CTA → 金属渐变、`ghost` / `outline` / `destructive` 统一收口；新增主 CTA 直接用 `Button variant="default"`，禁止再写平铺黄铜。
- **图标体系**：Lucide 为唯一图标库；应用根部 `src/app/providers.tsx` 以 `LucideProvider strokeWidth={1.5} color="currentColor"` 统一描边，组件不写 `strokeWidth`。语义映射集中在 `src/shared/constants/icons.ts`（导航 / 模块 / 状态 / 动作 / 学习 / 数据 / 牌桌 / 课程）；课程级别与学习轨道的图标数据存 `CourseIconName` 语义键，渲染时以 `COURSE_ICONS[...]` 解析为 Lucide 组件，不在数据中保存 emoji / unicode 图标；通用图标仍直接从 `lucide-react` 导入规范名，不建第二套 barrel；专用出口 `GradeIcon` / `RankIcon` / `OpponentGlyph` / `VariantGlyph` 保留。尺寸只用 `size={N}`：交互档 `12/14/16/20/24`、插画偶数 `28–80`，不在 Lucide 组件 `className` 写 `w-*` / `h-*` / `size-*`。守卫 `src/guards/iconUsage.guard.test.ts` 检查旧别名、裸 `strokeWidth`、className 尺寸与非法字面量；新增语义映射同步 `shared/constants/icons.ts` 与根 `AGENTS.md` 契约表。初始壳层（`src/layouts/AppLayout.tsx` / `MobileNav.tsx` / `HeaderQuickActions.tsx`）直接导入所需规范名，不从词表整表取图标，防止首屏 modulepreload 超 40 预算（`pnpm size:check` 校验）。
- **重复字面量棘轮**：`src/guards/duplicateLiteralRatchet.guard.test.ts` 监控 focus ring / section label / 平铺主 CTA / stat box，只降不升；低于基线时同步下调常量。

### 跨模块复用契约

> 以下是所有训练模块共享的横向契约；单项事实源以文中路径为准，模块不得自行复制实现。

#### 学院共享组件与纯函数

- 单一事实源：`src/shared/components/academy/`（`AcademyBridgeCard` / `AcademyMasteryCard` / `AcademyVariantRuleCard` / `AcademySearchShell` / `AcademyBookmarksPanel` / `AcademyNotesPanel` / `ContentIssueReportDialog` / `AcademyReadingPlane` / `FormulaDerivation` / `AcademyTakeawayCard` / `AcademyPeek / AcademyMistakeReview` / `AcademyStickyCta`）与 `src/shared/utils/academy*`（`academyQuizBank` / `academyQuizDraw` / `academySrs` / `academyMasteryScale`（阈值 / 三态单源） / `academyVariantRules` / `academyTakeaway`）及 `src/shared/utils/courseNodeStatus.ts`（课程节点显示状态单源：`getCourseNodeStatus({ completed, exempt, firstScore, accessible }, isCurrentStep)` 输出 7 态与 `badgeScore`，三态阈值复用 `academyMasteryScale`；被 theory 的 `TheoryChapterChip`（`TheoryLadder` 经其间接消费）与 strategy 的 `StageLane` 直接消费，不读 store / 不 import feature）；掌握度汇总 `academyMastery` 单消费位于 `strategy-academy/utils/`（re-export 旧阈值入口）。
- 理论学院与策略学院只允许薄包装消费：路由拼接、数据适配、i18n 文案留在 feature 内；shared 组件只接收 props/callbacks，禁止 import 任何 feature。
- 理论侧 `PracticeBridgeCard` / `TheorySearch*` / `theorySrs` / `applyStandardQuizBank` / `quizDraw` 与策略侧对应实现均改为薄包装；两院掌握度统一由课程枢纽 `CourseMasteryDualCard` 消费 `strategy-academy/utils/academyMastery.ts`，不再保留 `TheoryMasteryCard` / `theoryMastery`；掌握度阈值与三态由 `shared/utils/academyMasteryScale.ts` 供两院结果反馈共用。
- **阅读页双栏骨架**：`AcademyReadingPlane` 只负责「主阅读列（上限 768px）+ xl 学习导轨」的布局与 sticky 行为，导轨内容与文案由理论 `TheoryChapterRail` / 策略 `CourseStudyRail` 注入；shared 不读 store、不拼路由。
- **P2 学习工具同源**：`AcademyBookmarksPanel`（strip / panel 两形态）/ `AcademyNotesPanel`（受控草稿 + 字数上限 + 显式保存）/ `ContentIssueReportDialog`（内容纠错弹层）由 shared 提供，理论 `TheoryBookmarksPanel` / `TheoryNotesPanel` / `ContentIssueReport` 与策略 `StrategyBookmarksPanel` / `StrategyNotesPanel` / `StrategyContentIssueReport` 只做文案与数据适配；shared 不读 store、不拼路由。
- **课程阅读页四件同源（2026-11）**：消费者均为 strategy-academy + theory-academy。
  - `FormulaDerivation`（计算层 `components/academy/formulaParse.ts` 纯函数）：公式推导单源——编号步骤 + 散文左对齐 + 公式居中 mono + 变量 brass 高亮；总步数 ≥3 或组数 ≥2 才编号，单/双行简单公式保持 legacy DOM（高亮 span 类名不变）；VARIABLE_RE 高亮单源在此，禁止模块内另写变量高亮。
  - `AcademyTakeawayCard`：章末要点卡，DOM 与两院原 `LessonTakeawayBlock` 逐字一致（`.lesson-takeaway` + brass 圆点列表）；自动装配走 `utils/academyTakeaway.assembleTakeawayItems`（objectives 在前 + key-point 按换行拆分在后，归一化去重、上限 6 条），显式 takeaway 与自动装配共用此卡，不双卡。
  - `AcademyPeek`：quiz 原文 peek 折叠壳（ui/Button quiet + aria-expanded/aria-controls，展开区限高滚动）；label 与 children 由 feature 注入，shared 不 import feature、不新增 shared i18n key。
  - `AcademyStickyCta`：移动端 sticky 底部 CTA 的**单 DOM 节点**响应式容器（`fixed … z-40`，低于 MobileNav z-50；`md:static` 还原内联右对齐），Button 由消费者作 children 传入，避免移动/桌面双渲染。
- **结果错题复盘同源（2026-12）**：`AcademyMistakeReview` 只接 `wrongQuestionIds` / 本轮题库 / `resolveQuestion` / 已翻译 `labels`，不读 store 或 i18n；按本轮错题顺序去重、跳过未知 id，`AcademyPeek` 默认折叠并以 `AcademyQuizExplanation tone="neutral"` 显示正确选项与解析，无有效错题不渲染。策略 `CourseMistakeReview` 与理论 `TheoryMistakeReview` 为薄包装，分别以 `resolveQuizQuestion` / `resolveTheoryQuizQuestion` 和本院文案注入；仅完成态展示，理论在重考、返回阅读、切换章节时清空，不持久化，不改掌握度 / 解锁 / SRS。
- 新增共享项须满足 shared ≥2 模块准入门槛，并同步 AGENTS.md 本表与 TDD §5.8 第 23 条。

#### 五级反馈

- `DecisionGrade = 'best' | 'correct' | 'inaccuracy' | 'wrong' | 'blunder'`；阈值以 `shared/types/decisionFeedback.ts` 的 `GRADE_THRESHOLDS` 为唯一事实源。
- 评级函数 `calculateGrade(evLoss)`；边界归入更严重等级；`buildDecisionFeedback` 必须内部调用 `calculateGrade`，禁止用 `isCorrect` 掩盖真实 EV 损失。
- 所有训练模块必须复用此系统，禁止自定义评级。theory-academy 章末小测为概念判断题，恒以「正确 / 错误 + 解析」二态呈现（PRD §5.9.2 / §5.27.5）。
- **呈现诚实性**：选项无真实 EV 标定时不得渲染五级徽章与 EV 数值；覆盖率由 `strategy-academy/utils/evCalibration.test.ts` 棘轮追踪（PRD §6.7.1）。

#### 反馈闭环

- **正向（训练→课程）**：range-trainer / pot-odds / gto-simulator / puzzle-trainer 的答题反馈必须携带 `relatedLessonId`，wrong/blunder 显示「去复习」链接。推导入口：`inferRelatedLessonId(position, actionType)`、GTO 按 `getGtoLessonIdForStreet(scenario.street)`、`inferPuzzleLessonId(theme)`。
- **GTO 街 → 关联课程单源**：`src/shared/utils/gtoStreetLesson.ts` 的 `getGtoLessonIdForStreet(street)`（preflop→`l4-gto-basics`、flop→`l3-cbet`、turn/river/未知→`l3-multistreet`，忽略大小写与首尾空白）。消费方：gto-simulator 答题反馈的 `relatedLessonId`，以及 hand-history `GtoDeviationPanel` 的「下一步」学习入口（仅当存在可用偏差且平均 EV 损失 > 0 时显示：按最差偏差所在街给一门关联课程 quiet 链接 + `/gto-simulator` 专项练习 link；每手只给一门课，不提供导出/分享）。shared 只返回课程 id，不读 store、不拼路由。
- **反向（数据→难度）**：`progress.shouldDownshiftDifficulty()`（无参）是自适应难度唯一入口，禁止模块自行判定；数据源为 `progress.emotion.consecutiveWrongCount`（由 `recordAnswer(isCorrect)` 维护）。
- **相关课程 chip 路由**：shared `RelatedLessonChip` 只回传 `lessonId`（`onOpen` / `onRelatedLessonOpen`），目标路由由各 feature 注入；禁止在 `src/shared` 硬编码课程路由。

#### 训练弱项回流

- 训练明细 `QuestionResult` 可选携带 `topic` / `relatedLessonId` / `errorKind`（`wrong` | `timeout` | `unanswered`）；puzzle-trainer 写 theme 与关联课程，range-trainer 写 `actionType` 并沿用既有 `inferRelatedLessonId` 映射，pot-odds 写 `category`。旧记录缺字段保持兼容；`unanswered` 不计入主题弱项，range 只发布已作答的 details（与 `totalQuestions` 已答口径一致）。
- 单一事实源：`progress/utils/learningWeakness.ts`，经 `features/progress/index.ts` 公共导出；跨模块禁止深引 progress 内部实现。
- 派生口径：近 30 天、至少 3 次、正确率低于 70%，取前 3 个弱项；谜题成绩不直接更新 ELO，QuickDrill 只把关联课程作为优先选题信号。
- 首页默认习惯任务在 5 题速训与 8 题每日谜题间二选一；完成态分别取 `lastQuickDrillDate` 与当日 `puzzle-trainer + daily` 训练记录，不复用全站 Streak 冒充速训完成。
- QuickDrill 记录使用 `quick-drill` mode；进度统计按该 mode 独立分组，最近训练标签显示「速训」，课程练习仍归策略学院。
- 模块级“今日优先补强”与主题级弱项是两套显式契约：`progress/utils/moduleWeakness.ts` 只统计近 30 天、至少 10 题的四个训练模块，供 DrillHub、进度中心与每日训练计划共用（每日计划只取 `getModuleWeaknessRanking` 中 `range-trainer` / `pot-odds` 且正确率低于 80% 的首项，不再维护全历史第三套弱项并跳过从未练习者）；不得用 ELO 雷达或主题弱项替代模块正确率。
- 本地学习效果报告：`progress/utils/learningEffectReport.ts` 的 `buildLearningEffectReport(records, now)` 只用四个训练模块，近 14 天对比前 14 天；两窗口各自至少 10 题才计算 `accuracyDeltaPoints`，无样本时 accuracy / delta / coverage 用 null。UI `components/replay/LearningEffectReport.tsx` 挂在概览，显示两窗口正确率、当前最关注模块（复用 `getModuleWeakness`）、主题 / errorKind 覆盖；无样本显示空态，不展示 0%。
- 四训练模块路径与 drill mode 以 `progress/utils/moduleRoutes.ts` 为唯一事实源；`ModuleDrillMode`、`MODULE_PRACTICE_ROUTES`、`MODULE_DRILL_MODES`、`buildDrillHubPath` / `buildModuleStatsPath` 经公共入口导出，消费方不得复制路由或查询参数契约。

#### 位置渐进解锁

- 阈值常量 `POSITION_UNLOCK_THRESHOLDS` 在 `range-trainer/constants.ts`（文档不维护数值副本）；工具函数 `isPositionUnlocked(position, preflopElo, playerCount?)`（`playerCount` 已配置且 ≤2 时直接返回 true）；调用方 `RangeSelector` 渲染时过滤锁定位置；阈值变更记录到 `docs/CHANGELOG.md`。

#### 变体规则卡（理论 / 策略共用）

- 三段分工：类型 `shared/types/variantRules.ts`（`VariantRuleInfo` / `VariantRuleContext`）、单挑规则事实单源 `shared/constants/headsUpRules.ts`（`headsUpRules`）、行构造纯函数 `shared/utils/academyVariantRules.ts`（`buildHeadsUpRuleRows(rules, context?)` 只产出 key 与语言中立值）、展示组件 `shared/components/academy/AcademyVariantRuleCard`（纯 props，空 items 整卡不渲染）。
- 两院只做薄包装：理论 `TheoryVariantRuleCard`（仅 `chapter.variant === "heads-up"` 渲染，挂章节正文前）与策略 `StrategyVariantRuleCard`（仅 `lesson.variant === "heads-up"` 渲染，`lesson.variantContext` 追加本课上下文行，挂课时正文前）。翻译一律 `variant.headsUpRules.*` 显式字面量 key，禁止模板拼接（会绕过 `staticKeyGuard` 与 `variantRuleCopyGuard`）。
- 策略单挑 12 课已全部登记 `variantContext.anteStructure='sb_ante'`；新增/修改课时的上下文只在数据层声明，规则卡渲染与方向派生仍由 shared `buildHeadsUpRuleRows` 负责，正文不得复制规则行。
- 方向值数据驱动：翻前 / 翻后谁先行动只由 `positionDynamics` 布尔派生，数据没有的行直接省略；规则文案不得在组件或数据里另写一套散文。`huPositionOrderGuard` / `variantRuleCopyGuard` 的判据单源同为 `shared/constants/headsUpRules.ts`；短牌 `shortDeckRules` 仅理论侧消费，仍留在 theory-academy。
- 新增共享项须满足 shared ≥2 模块准入门槛，并同步 AGENTS.md 契约表与 TDD §5.8b。

#### 答题选项排序治理

- 所有选择题选项必须经统一排序，禁止按题库原序渲染。分流：动作类按语义固定（消极→激进）；纯数值单调排列；文字陈述按 `hash(题目id)` 种子洗牌；认证考试用会话随机种子。
- 共享策略单源 `shared/utils/optionOrder.ts`：`computeOptionOrder`（策略 → 原索引置换）/ `applyOptionOrder` / `remapCorrectIndex`，四类策略 `numeric`（`strict` / `digit` 判定 + `asc` / `seedParity` 方向）/ `shuffle`（种子可加盐）/ `action`（激进度词表 + `requireAllParsed`）/ `conditional`（先判定再选分支）；随机与数值判定底座仍为 `shared/utils/seededShuffle.ts`（`seededRandom` / `shuffleBySeed` / `hashStringToSeed` / `isNumericOptionSet` / `isDigitBearingOptionSet` / `sortByNumericValue`）。
- 模块只保留薄包装（导出名与原实现一致，内部仅传策略描述）：puzzle-trainer `utils/optionOrder.ts`（`sortOptionsCanonically`）、strategy-academy `utils/quizShuffle.ts`（`orderQuizQuestion` / `orderDrillOptions` / `orderResolvedOptions`）与 `utils/practiceOptionOrder.ts`（`orderPracticeOptions`）、pot-odds `utils/quizOrder.ts`（`orderQuizOptions`）、theory-academy `utils/quizOrder.ts`（`orderTheoryQuizQuestion`）与 `utils/placement.ts`（`orderPlacementOptions`）、onboarding `utils/optionOrder.ts`（`orderPlacementOptions`）。禁止在模块内另写排序 / 洗牌实现。
- 源题库静态数据不手改重排；i18n-key 型题库须在 `t()` 解析后重排，顺序不得随语言变化；重排必须同步重映射正确答案；新增题库须经模块薄包装出口并补分布守卫。每日谜题同一天所有用户题目与顺序一致。

#### 结果页装配

- 单一事实源 `shared/components/feedback/ResultSlip.tsx`（overlay / page 两种纸条壳层：`title` / `subtitle` / `tone` / `ring` / `stamp` / `metrics` / `badges` / `mentorQuote` / `detail` / `actions`），内部复用 `ResultHeader.tsx`（标题区）与 `ResultActions.tsx`（动作组）。
- 标题层级默认 h2（壳层 `AppLayout` / `BlankLayout` 持有唯一 h1）；仅无壳层特殊整页可显式传 h1。任意页面必须恰好一个 h1。
- 材质外壳（`dealer-slip` / felt / `walnut-panel`）、统计卡行、错题与明细表、路由跳转与文案留在各模块；共享件负责纸张外壳、指标/徽章/导师语/详情槽与动作组的语义结构。
- 消费方：gto-simulator `ResultSummary`（page 变体）、pot-odds `PotOddsResultView`（overlay）；range-trainer / puzzle-trainer / strategy-academy 的结算页按同一契约接入。两院认证/检查点结果视图保留各自结构（材质与标题语义差异已登记，不强行统一）。

#### 课程枢纽与双泳道

- `/lesson` 是课程枢纽（CourseHub），`/lesson/:id` 仍是课时深链；`theory:` 前缀与 `/academy/lesson/:id` 旧链保持兼容。
- 阶段契约：`AcademyLearningStage.theoryChapterIds` 由 strategy `learningStages.ts` 从 `lessonMeta.theoryAnchors` 生成（去重保序，短牌为 `[]`）；四段归并与阶段状态/下一课推导在 `shared/utils/academyJourneyGroups.ts`。
- 理论只读契约：`TheoryDataSource.getLearningSnapshot()`（completedChapters / chapterAttempts / quizScores）与 `getChapterCatalog(variant)`（chapterId / levelId / practiceLessonIds），仍由 theory bootstrap 注册，经 shared registry 消费。
- 变体上下文契约：`TheoryDataSource` 提供可选 `getActiveVariant()` / `switchVariant(variant)`；课程枢纽（`CourseHub`）是变体 canonical 切换入口，地图与执行页只读当前变体，不得各自持久化第二份选择。切换经两院既有 action 落地，registry 机制与 persist 均不变；实现方未提供该可选方法时，消费方降级为只读展示（模块内不得另写变体切换旁路）。规则见 §17 R5。策略侧 `AcademyDataSource.getActiveVariant()` 提供 canonical 读侧；理论 bootstrap 在自身注册后与学院数据源注册时对齐 canonical 一次（深链 / 刷新直进理论页不经过枢纽），只读 canonical 并复用理论既有 action，不新增 store / persist 字段。
- **单一学习任务内核（2026-12）**：`shared/utils/courseNext.ts` 的 `resolveCourseNext`（类型见 `shared/types/courseNext.ts`）是课程枢纽、每日计划与共享解析的唯一“学习任务”真源（纯函数、不读 store / 时间 / 随机、不修改输入）；`strategy-academy/utils/courseGuidance.ts` 的 `buildCourseGuidance` 与既有类型仅为薄适配器，直接委托 `resolveCourseNext`。优先级链：**基础入门 → 到期复习合并（理论 + 通用同走 `/?review=all`，`reason` 携带 `theoryCount` / `genericCount`，非有限或非正数归零）→ 先读主锚点（`reason.kind='preparePractice'`：当前阶段下一可访问、未免修、未完成课没有任何练习证据，且主锚点 `tier=primary`、`type=prerequisite` 的章可访问且未完成）→ 下一实战课 → 当前阶段可访问未读主锚定章（`theoryReady=false` 跳过先读与理论概念；`supplemental` 章不进主线 CTA）→ 完成 / 阻塞**。删除 `weakConcept` / `weakLesson` 死分支与 `ACADEMY_MASTERY_THRESHOLDS.passing` 门槛：首页不再用不可变 `firstScore` 驱动已完成/已重考课的持久弱项 CTA，错题自动入 SRS 由到期复习承接并可经结果页即时重练 / 错题复盘。练习证据唯一口径：`lessonAttempts[lessonId]` 存在 || `quizScores['practice-'+lessonId] !== undefined` || `completedLessons` 已含该课 || `completedUnits[lessonId]` 单元数 > 0（数组按长度、数字按有限正值）；普通 `quizScores[lessonId]`（首考分）与其他课尝试不算证据。`CourseNextReason` 是判别联合并携带决定本次推荐的同一份 `theoryCount` / `genericCount` 或主章与目标课 id（非有限数值视为缺失，不印 undefined）。`CourseGuidanceCard` 只渲染一个 `guidance.route` 主 CTA 与「怎样算完成这一小步」，不并列次要学习动作；done / blocked 如实说明并提供学习轨道或完整地图出口。底层课时步进 `resolveNextLessonId` 同源供 strategy `nextStep.findNextAccessibleLesson`（薄委托）与 progress `dailyTrainingPlan.findNextLesson` 调用；`AcademyLearningStagesSnapshot.accessBranches` 只经 `getAccessibleLessonIds` 参与可访问性，不纳入主线步进。`CourseMasteryDualCard` 的弱项「巩固」链接仅为非主 CTA 次级入口，按 `lastScore ?? firstScore` 排序取低于 passing 的最低项；可见文本带课名。
- 不新增 store / registry、不改 persist；短牌无锚点时概念泳道显示「概念关联待补充」，实战泳道与下一步照常。
- 学习闭环呈现（批次 4）：阶段卡步骤 `01 概念 / 02 实战 / 03 自查`，步骤③仅标准变体、链 `/academy#assessment`（不直链检查点页，保持 R2 → R3 闭环）；双迷你进度环只呈现（`complete` / 解锁仍由实战驱动）；实战 chip 副标题取 `lessonMeta.theoryAnchors[0]`。掌握度派生 `academyMastery` 为单消费，位于 `strategy-academy/utils/`；地图掌握度卡已移除，单源为枢纽 `CourseMasteryDualCard`。
- 地图角色：`/academy` = 实战地图、`/theory` = 理论地图（`nav.academy` / `nav.theory` 单源），地图根只回课程主线；来源感知返回与锚点回位的实现细节见 §返回入口 与 §17。

#### 返回入口

- 单一事实源 `shared/components/layout/BackLink.tsx`：`to`（路由链接）/ `onClick` / `historyBack`（`navigate(-1)`）三选一；`variant` 为 `text` / `pill` / `button`；`size` 为 `sm` / `md`；`iconOnly` 见下。
- icon-only 必须传 `aria-label`；触摸目标 ≥44px（`min-h-11`）；焦点环统一 `focus-visible:ring-2 ring-[var(--brass)]/60`。
- 页脚内嵌链接等特殊上下文可保留本地样式，不强行统一；`BlankLayout` 的固定返回走 `historyBack`，但页面头自带上下文返回的路由（`PAGE_OWNED_BACK_ROUTES`：`/range-trainer/learn`、`/pot-odds/quiz`）不再渲染壳层返回，避免重复导航层。
- **来源感知（课程区）**：返回目标由进入来源决定，唯一解析器 `shared/utils/courseBack.ts` 的 `resolveCourseBack(state)`。前进侧只产出 state：`hubFrom(stageIndex?)`（主线，带阶段序号时回 `/lesson#hub-stage-N`，文案 `nav.backToStageInCourseHub`）/ `theoryMapFrom()`（`/theory`）/ `academyMapFrom()`（`/academy`）；执行页、章节页与 Drill 退出都消费同一解析结果与 `labelKey`（core `nav.backToCourseHub` / `nav.backToTheoryMap` / `nav.backToAcademyMap` / `nav.backToStageInCourseHub`）；返回落点经 `stateForBackTarget(target)` 反推合法 `courseFrom` state 供下一步链接继续透传。缺失 / 非法 state 与深链刷新兜底 `/lesson`，模块内禁止另写来源推断或 referrer 猜测。
- 地图根（`/academy` / `/theory`）只提供「返回课程目录」→ 主线；地图下的工具页返回所属地图。导航「课程」项在 `/lesson`、`/academy`、`/theory` 三个前缀内均点亮（侧栏与移动底栏共用 `isCourseSectionPath`；规则 R1–R10 见 §17）。

#### 导师人格化

- 三种风格：`strict-math` / `old-school` / `encouraging`；模板 `MENTOR_FEEDBACK_TEMPLATES`（`shared/constants/mentorStyles.ts`）；渲染 `renderMentorFeedback(mentorStyle, grade, params, t)`（第 4 参为 i18n 翻译函数，用于把模板 i18n key 解析为实际文案）；QuizCard / GTOFeedback 优先调用，缺省降级到 i18n。

#### 事件总线

- 实现 `src/features/progress/utils/completeLearning.ts`；外部 feature 完成训练必须调用 `progressCommands.completeLearning`，由 progress 内部协调器 emit，store bootstrap 自动订阅更新统计。hand-history 为复盘分析工具而非交互式训练，合理豁免（见其 store.ts 顶部说明与 CHANGELOG）。
- 五大系统的「记录」action 在答题/反馈环节同步调用（不走事件总线）：Streak / ELO / SRS / Emotion 直接记录，Mentor 经 `renderMentorFeedback` 渲染。

#### progress 公共入口与保存语义

- 公共入口四子入口（唯一跨模块面，守卫 `progressPublicApi.guard.test.ts` 的 `PUBLIC_MODULES` 覆盖 5 个文件：`index.ts` / `api.ts` / `api.types.ts` / `ui.ts` / `sessionLimit.ts`）：`features/progress/index.ts`（聚合：复习项工具 / 每日训练推荐 / 主题弱项 `getLearningWeakness` / 模块弱项 `getModuleWeakness` / 成就数据 / QuickDrill 混合）、`api.ts` + `api.types.ts`（`useProgressState` / `progressCommands` / `ProgressReadModel`，含运行态 `recordsLoaded`）、`ui.ts`（壳层展示件：`OnboardingGate` / `TiltWarning` / `MilestoneCelebrationHost` / `ProgressPersistErrorNotice` / `SettingsSlip`）、`sessionLimit.ts`（`SessionLimitGuard` / `useSessionLimitReached` / `useSessionLimitStatus`，8 个训练页消费方从 `@/features/progress/sessionLimit` 导入，保持按需加载）。
- 深引禁令：`@/features/progress/store`、`/store.bootstrap`、`/components/*`、`/utils/*`、`/types`、`/data/*` 一律禁止（改为在 `api.ts` / `ui.ts` 增补导出）；装配例外仅 `src/main.tsx` 的 `store.bootstrap` 与 `src/app/routes.tsx` 的页面 lazy import。守卫 `src/guards/progressPublicApi.guard.test.ts`（失败信息带 `file:line`）。
- 保存语义：记录提交后才算「已保存」。`addRecord` 先写内存，落库结果由 `RecordPersistResult` 表达（`ok: true` = `inserted` / `exists`；`ok: false` = `invalid` / `cancelled` / `failed` + `retainedInMemory`）；`persistRecord` 永不 reject，调用方不得把「已入内存」当「已保存」。`submitRecord` 对内存同 ID 重新走持久化确认，避免 pending 记录被误报为重复。
- 加载与保留：`recordsLoaded` 在 IndexedDB 恢复期间为 false，结束后为 true；加载失败复位 init 闸门以支持真实重试。records 库仅保留最近 1000 条 active，cleanup 的被删 ID 同步裁剪内存；超出部分带 `archivedAt` 迁入 `records-archive` 再删除 active（同一事务，失败回滚）。cleanup 先用 count 早退，未超限不扫描全量记录；`getArchived()` 供测试/备份读取。
- 写合并：`runInProgressPersistBatch` 在 `recordLearningAnswerTask` / `completeLearningTask` 内把同一同步动作的多次 persist set 合并为结束时的最后一次同步 flush，异常也 flush；单次直接 set 行为不变。
- 分源持久化状态：`persistenceStatus.ts`（`localStorage` / `records` / `cleanup`，运行态不进 persist，代次防迟到成功覆盖新失败）由 `ProgressPersistErrorNotice` 消费，两个壳层各挂一次；重试只重写存储，不重复 emit / 评分，删除与清空会取消在途写入防复活。
- 迁移保护：legacy records 由 `store.bootstrap` 幂等迁入 IndexedDB，延迟加载用 `epoch` 屏障 + `removedIds` 过滤，清空不会被旧快照回填。
- 复习直达令牌（2026-12）：课程枢纽 / 每日计划以 `/?review=all|theory|generic` 发起一次性直达复习；`features/progress/hooks/useDirectReviewOpen.ts` 在 `useState` 惰性初始化读取并记忆 `{ open, scope }`，随后以 `setSearchParams(..., { replace: true, state: location.state })` 移除 review query（必须透传 `location.state`，否则 `reviewResume` 快照会被抹掉），URL 干净、刷新不误弹；同路由（`/` 不随 query 重挂载）再次导航到 `/?review=scope` 时由监听 `location.search` 的 effect 重新消费令牌；带有效 `location.state.reviewResume` 回源时快照续航优先、不抢弹直达会话；`JourneyHome` 以 `isTheoryReviewItem` 按 scope 过滤 `initialItems`（theory 仅理论到期题、generic 仅通用到期题、all 不过滤），scope 有值但 0 到期题时不弹空窗而显示 `role="status"` 可关闭提示（`progress.directReview.*`）；关闭会话（含完成总结页确认）后 `dismiss()` 释放令牌，query 已清除；`ReviewSession` 对 `initialItems` 执行 `if (initialItems) return initialItems;`——显式空数组不得回退 store 全量队列，仅 `initialItems === undefined` 时冻结 store 队列。

#### 调试解锁

- 实现 `src/shared/stores/debugMode.ts`（独立 persist store，不并入 progress）；激活码常量以该文件为唯一事实源；`unlockAll` 经 `activateWithCode(code)` / `deactivate()` 切换（设置页 `DeveloperSection` 是唯一 UI 入口，非门禁点）。
- 短路接法：store/纯逻辑用非响应式 `isDebugUnlockActive()`；组件内用响应式 `useDebugModeStore((s) => s.unlockAll)`。新增门禁须同步接入；onboarding 不纳入解锁范围（PRD 5.6.6 / TDD 5.9）。调用点清单不在此维护数量快照，以代码 grep 为准，按语义层分为：
  - **存储读写 / 纯逻辑短路**（`isDebugUnlockActive()`）：strategy-academy `store.ts` 的 `isLevelUnlocked` / `isLevelEntryUnlocked`、`store.bootstrap.ts` 的 `findNextLesson`（学习段快照与下一课解析的 `debugUnlocked`）、theory-academy `store.ts` 的 `isTheoryLevelUnlocked`、progress `utils/dailyTrainingPlan.ts` 的 `findNextLesson`
  - **解锁判定 / UI 门禁**（`useDebugModeStore((s) => s.unlockAll)`）：strategy-academy `components/ConceptGraph.tsx`（本土课节点）、`components/CourseHub.tsx`（课程枢纽）、`components/CourseLockedView.tsx`（锁定页）、`components/LearningTracksView.tsx`（轨道前置）、`hooks/useLessonAccess.ts`（可访问课时集合）；theory-academy `components/TheoryChapterView.tsx`（章节直达）、`components/TheoryLearningPaths.tsx`（学习路径）、`hooks/useAcademyLessonAccess.ts`（可访问课时集合）；range-trainer `components/RangeSelector.tsx` / `components/QuizConfig.tsx`（位置解锁）；progress `components/gate/SessionLimitGuard.tsx`（每日题量上限）
  - **每日计划**：progress `utils/dailyTrainingPlan.ts` 以 `debugUnlocked` 解析下一课
  - 课程区 `CourseView` 已不直接引用 `debugMode`（门禁经 `CourseLockedView` / `CourseHub` / `useLessonAccess` 等接入）；本清单随代码演进，新增/移除门禁时同步本节

---

## 17. 课程区信息架构

> 合并自原 COURSE_IA（已归档至本地 .archive，历史见 git）。范围仍是 `/lesson` 主线、`/theory` 理论地图、`/academy` 实战地图及其执行页 / 工具页。

> 范围：`/lesson` 课程主线、`/theory` 理论地图、`/academy` 实战地图及其执行页 / 工具页的角色、返回语义与数据边界。
> 本文只写角色、规则与不变量；数量（课时 / 章节 / 路由条数）、阈值与 persist 版本一律以代码与守卫为唯一事实源，本文不复写数值。

---

### 1. 教育目的

| 维度 | 结论 |
|---|---|
| 主线 | `/lesson` 是课程区唯一主线（任务视图 = 精简头部 + 单一任务卡 + 卡片外 quiet 地图入口组；完整地图 = 四段双泳道阶段路径 + 掌握度 + 目录）。学习者的「现在该做什么」只由主线回答；`/` 学习首页只给固定「现在学什么？」入口，不自算下一步 |
| 双泳道 | 理论构建（概念）与实战应用（执行）并列但不混同：概念泳道回答「为什么」，实战泳道回答「怎么打」 |
| 认证归属 | 能力凭证只由实战侧承担（策略 Level 认证）；理论侧只有检查点与复习，不发证书、不解锁下一级 |

设计后果：地图是「看全局」的浏览面，不是第二主线；任何地图根都必须能回到主线，且不能替代主线的下一步语义。

---

### 2. 课程资产学习逻辑

链条：**阶段 → 课时 / 章节 → 概念锚点 → 掌握度 / SRS**。

- **阶段**：策略侧 `learningStages.ts` 按 Level 序列与先修生成阶段快照；阶段的 `theoryChapterIds` 由课时声明的理论锚点投影而成（去重保序，短牌可为空）。归并、状态与「下一课」的纯函数统一在 `shared/utils/academyJourneyGroups.ts`，progress 与 strategy 共用同一份判定；枢纽侧门禁感知（免修跳过 / 可访问概念过滤 / 去重汇总）由 strategy 内部纯函数在 `hubStages` / `courseGuidance` 叠加。
- **课时 / 章节**：课时（含 Drill 型）与理论章节是两种执行载体；课时 id 与理论章节 id 分属不同命名空间，跨院只传 id / 路由字符串。枢纽只做投影：不新增 store / registry，不改 persist。
- **概念锚点**：课时数据层声明锚点，理论章按锚点归入阶段；没有锚点的章节进入折叠「补充阅读」。短牌缺锚点时显示「概念关联待补充」，不伪造映射。概念候选按理论目录顺序（T 级→章序）重排，阶段汇总 `summarizeHubProgress` 的概念总数取各段去重并集。
- **门禁感知的下一步（2026-12）**：`AcademyProgressSnapshot` 暴露 `creditLevels` / `basicsCompleted`；底层课时步进唯一实现为 `shared/utils/courseNext.ts` 的 `resolveNextLessonId`（基础入门未完成不出课、debug 旁路除外；跳过已免修与未解锁阶段；L1–L4 `creditLevels` 仅免修自身并放宽向前路径，L5+ 不参与免修须实际完成；`getAccessibleLessonIds` 应用课时级 `lessonPrerequisites`，独立分支 `accessBranches` 不纳入主线步进）。strategy `nextStep.findNextAccessibleLesson` 与 progress `dailyTrainingPlan.findNextLesson` 均薄委托该函数，`AcademyDataSource.findNextLesson` 保留接口语义并同源委托；progress 每日计划经 `getAcademyDataSource()` 的 `getLearningStagesSnapshot` / `getLessonMeta` / `getActiveVariant` 求下一课，不 import strategy。`TheoryDataSource.isChapterAccessible?(chapterId)` 提供章的 Level 可访问性；`resolveCourseNext`（`buildCourseGuidance` 直接委托）必须接收 `accessibleChapterIds` 且概念候选（`nextConcept` / `preparePractice`）只从可访问集合中取；`theoryReady=false` 时跳过先读建议与未读理论章而允许直接推荐下一实战，不把缺分当弱项；概念泳道锁定章渲染为非链接 chip（带锁标记与缺项提示），理论章节页直达未解锁时渲染缺项视图而非静默跳转。本土 17 课在 manifest 摘要层带 `branch: 'local'`，`AcademyLearningStage.lessonIds` 只含核心课，进度 / 认证 / 检查点题池均只统计核心课（题池运行时按 `isLocalBranchLessonId` 过滤）；独立分支卡与轨道解析 `resolveTrackNextLesson` 只返回可进入课时，blocked 必带缺失前置。`HubStage.nonExemptLessonIds` 保留未免修候选，下一步只从可访问、未完成、非免修课时取；首页不再存在弱课 / 弱概念 CTA 分支（错题进 SRS 到期复习承接，结果页提供重练 / 复盘）。`AcademyLearningStagesSnapshot.accessBranches` 承载独立于核心 Level 序列的纯数据分支；strategy 快照生成，枢纽与理论只读消费。`getAccessibleBranchLessonIds` 统一常开课、核心前置与 debug 判定，本土门禁委托同源函数，其他本土课不享定位免修。枢纽阶段解锁逐成员调用共享 `isCourseStageUnlockedByCompleted`，不再复用单一 `previousSatisfied` 布尔：L1–L4 免修仅放宽自身与向前路径，L5+ 仍须实际完成；基础未完成时，隐式实际完成也不得绕过枢纽基础门禁，免修链按共享原公式保留。`resolveCourseNext` 无 `current` 时仅兜底到解锁阶段中首个可访问未完成章，否则 done / blocked。
- **掌握度 / SRS**：首次成绩判定 `resolveFirstScore` 与理论复习项判定 `isTheoryReviewItem` 是单一事实源；掌握度阈值与三态（`ACADEMY_MASTERY_THRESHOLDS` / `getMasteryState`）以 `shared/utils/academyMasteryScale.ts` 为单源；枢纽汇总 `summarizeMastery` 位于 `strategy-academy/utils/academyMastery.ts`（单消费回迁，re-export 旧阈值入口），策略与理论结果页共用 `getMasteryState`；题级复习以 `shared/utils/academySrs.ts` 为准，模块内不得另写第二套阈值或判定。节点显示状态由 `shared/utils/courseNodeStatus.ts` 统一派生（优先级 exempt > locked（`!accessible`）> unread（未完成）> 首考三态 mastered / passing / needs-review，completed 无首考不显徽章）；徽章只读首考 `firstScore`（`TheoryHome` 从 `chapterAttempts[id].firstScore` 组装传入 `TheoryLadder` → `TheoryChapterChip`），不读最佳分；免修仅影响显示态（exempt 徽标），不改完成证据、解锁与检查点门禁；节点状态只读不门禁。
 - **规范学习关系（2026-12）**：理论章与实战课时的学习关系由 `shared/types/courseRelation.ts` + `shared/data/courseRelations/{standard,short-deck,heads-up}.ts` 的显式变体表表达，`getCourseRelationReader(variant)` 只读所属变体，缺失或空表不跨变体兜底。每条关系固定记录 `variant` / `chapterId` / `lessonId` / 唯一主类型 `type`（`prerequisite` 先修、`application` 应用、`extension` 延伸）/ 可选 `secondaryTypes` / `tier`（`primary` 主锚点或 `supplementary` 补充）/ 学员可读的 `rationaleKey` / 来源 `source`（`both`、`chapter-map`、`lesson-meta`）；每门核心课至多一条 primary。关系表是静态事实，不是完成态或门禁的存储。
- **历史单向关系复核（2026-12-24）**：以规范关系表为唯一依据（0 dangling / duplicate / missing-primary），复核并清零 206 条 legacy one-way：57 条 chapter-only 补入 8 个 `lessonMeta` 文件的 `theoryAnchors`、149 条 lesson-only 补入 standard / heads-up 的 `chapterPracticeMap`，206 条规范边 `source` 统一为 `both`；未新增/删除关系，未改 type/tier/rationale。受 `buildLearningStages` 既有投影影响，阶段理论章集合 golden 显式扩展（scannedStageChapters 91→105），并重生成 theory manifest。
 - **关系读取与降级**：`shared/utils/courseRelationGraph.ts` 的 `getLessonRelations(variant, lessonId, catalog?)` 与 `getChapterRelations(variant, chapterId, catalog?)` 双向读取同一批边，primary 排最前，其余保持表序；`selectPrimaryAnchor` / `hasPrimaryAnchor` 只认 primary。`RelationRead` 的四态为 `ok`、`empty`（明确未关联）、`unavailable`（该变体没有关系资料）与 `not-found`（目录确认 id 不属于该变体），有目录时不得把未知 id 当 empty；重复 `(chapterId, lessonId)` 只取表序首条，并由 `getCourseRelationDuplicates` 暴露只读诊断。阶段 `theoryChapterIds` 仍只由课时 `theoryAnchors` 投影，不按关系表重算；`chapterPracticeMap` 独有边只用于理论页推荐与 legacy 体检，不反推完成或解锁。
 - **可访问性单源**：`shared/utils/courseRelationAccess.ts` 参数化「基础入门 → 阶段先修 / 免修 / 已完成的同序列前项」判定，`isCourseStageUnlockedByCompleted` 与 `getAccessibleLessonIds` 供两个学院按同一快照推导；strategy 的 `academyMeta.isLevelEntryUnlockedByCompleted` 委托之，theory 的 `useAcademyLessonAccess` 经 `AcademyDataSource` 订阅快照并用同一函数过滤。已完成课仍可回看，跨变体 lesson 不进集合；`AcademyLearningStage.lessonPrerequisites?` 逐课声明「先完成的 lessonId 列表」并由 `getAccessibleLessonIds` 统一过滤（debug 解锁旁路），不新增 store 或 persist。关系出口、下一步与理论推荐对不可访问目标只给说明、不渲染可点击链接。2026-12-25 补齐三处零出口：短牌 `t1sd-outs → l4sd-nuts-equity`、单挑 `t1hu-probability → l4hu-bn-opening` 与 `t1hu-outs → l4hu-ev-adjustments`；关系均为同变体 `application` 补充边，并同步课时 `theoryAnchors` 与生成清单。理论实践推荐不得再借错变体 / 错主题的标准课填数；无出口降级由合成夹具单独守护。理论阶梯 `TheoryChapterChip` 与课程枢纽 `StageLane` 共用 `courseNodeStatus`：可访问未读节点不落 `locked`（aria-label / 可见态用 `chapterStates.unread`，仅 `isCurrentStep` 才用 `chapterStates.current`）；`TheoryLadder` 行头按钮只做展开 / 折叠，不导航进入章节；`TheoryLadder` 的 `firstScores` 由 `TheoryHome` 从 `chapterAttempts.firstScore` 组装；`TheoryLearningPaths` 解锁判定传 store 真实 `placement.creditLevels`（不再传 `[]`，选择器返回稳定引用避免 `useSyncExternalStore` 重渲染循环）；`TheoryHome` 先修引导卡按真实 `basicsCompleted`（`useAcademyProgressSnapshot` 公共只读快照）且无已完成核心章显隐。
  - **锁定页与免修消费（2026-12）**：`CourseLockedView` 接收可选 `variant` / `creditLevels` / `basicsCompleted`，Level 序列以 `getLevelSummariesByVariant(variant)` 获取，前置 Level 完成与门禁统一经 `buildLearningStages` + `isCourseStageUnlockedByCompleted` / `isStageCredited`（debug 旁路走 `useDebugModeStore.unlockAll`）；L1–L4 免修显示 `academy.courseView.exempt`（已免修 / Exempted）且无可点 CTA，L5+ 不免修，前置 Level 自身未解锁时只渲染说明文字不渲染「去完成」按钮；缺失前置课时显示本地化课时标题（找不到再降级 id），不渲染裸 id；页内标题用 `h2`，全部按钮 `min-h-11`。`TheoryLockedView` 的前置核心章仅在前一 Level 可访问（`isLevelUnlockedByCompleted`，含 `creditLevels` / `legacyUnlockedLevels`）时渲染为携带来源 `state`（入口 `location.state`，深链缺省 `theoryMapFrom()`）的 `Link`，否则渲染非链接说明（`role="note"` + `aria-disabled` + 锁标记 + `theory.supplemental.lockedHint`）；`BackLink` 目标由调用方显式 `back` 或 `resolveCourseBack(location.state)` 解析（深链兜底 `/lesson`）。`TheoryBridgeCard` 支持 `accessibleChapterIds`，不可访问章经 `AcademyBridgeCard` 的 `disabled` 渲染为非按钮说明（`academy.theoryBridge.chapterLocked`）；`AcademyHome` 的 `completedLevels` 纳入 `creditLevels`（仅 L1–L4 经 `isStageCredited`），并按理论数据源 `isChapterAccessible` 投影 `accessibleChapterIds`。
  - **阶段进度对称口径与本土门禁按变体（2026-12）**：`hubStages.summarizeHubProgress` 的 `doneLessons` / `totalLessons` 分子分母均按 `HubStage.nonExemptLessonIds` 计算（对称排除免修课），并返回 `exemptCount`（`lessonIds.length - nonExemptLessonIds.length` 累加）；`complete` 仅在 `totalLessons > 0 && doneLessons === totalLessons` 时成立。`buildHubStages` 接收可选 `preferredStageId`（分组后 `HubStage.id`，格式 `journey-stage-N`，与 `groupLearningStages` 产物一致），仅在 `unlocked && !satisfied` 候选集合内优先作为 `current` 展示锚点；`preferredStageId` 缺席、不存在或不在候选集合时回退到首个候选阶段，该字段只影响枢纽 `current` 高亮锚点，不改变 `resolveCourseNext` 优先级。`localTrackGate.buildLocalAccessBranch(levels)` 显式接收当前变体的 `levels`（`getLevelSummariesByVariant(variant)`），不再默认 `standard`；`isLocalLessonUnlocked(lessonId, completedLessons, debugUnlocked?, variant?)` 与 `buildLocalBranchSummary({ completedLessons, debugUnlocked?, variant? })` 均按该 `variant` 取分支；`buildLocalBranchSummary.unlocked` 与常开课 `local-mental-tilt-recognition` 同源：经 `getAccessibleBranchLessonIds([branch], { basicsCompleted: true, completedLessons }, { debugUnlocked })` 得到可访问集合，`unlocked = accessible.size > 0`，`nextLessonId` 为轨道顺序中首个「未完成且可访问」课时（无则 undefined）；非标准变体无本土分支时按同一函数得到空集合（`unlocked=false`、`nextLessonId=undefined`），不再硬编码放行；`resolveTrackNextLesson` 行为不变。
 - **关系在学习路径中的呈现**：`strategy-academy/components/hub/StageLane.tsx`（关系出口拆至同目录 `StageRelationList.tsx`）保持目录固定顺序（不按未完成重排）；实战泳道按课时、概念泳道按章默认折叠为统一 `details` disclosure（summary 用 `academy.relation.relationCount` 计数），展开后列全部规范锚点（主关系徽章与类型，不再平铺重复 rationale，不使用 `bg-felt/50` 双层内框）；泳道「查看全部 / 收起」按钮可键盘操作并带 `aria-expanded`，锁定章仍是非链接 chip；地图 chip 样式只加在 `Link` 或锁定元素本身，理论标题 `line-clamp-2` 不截断，锁定项以 `title` + `aria-describedby` 关联可读锁定说明并用 `saturate-50`（禁 `opacity`）。`StageLane` 接收主线 `nextLessonId` 输出 `aria-current="step"`（复习 / 先读任务下由模型传底层 `resolveNextLessonId` 结果，不消失）；`CourseStageCard` 阶段状态按免修 / 已完成 / 当前 / 已解锁未开始 / 锁定五态输出，`basicsChapterIds` 在阶段卡内默认收起（`/theory` 目录页基础必读仍常驻）；地图两条泳道的关系出口都按真实可访问性过滤（章看 `accessibleChapterIds`，课看 `accessibleLessonIds`），不可访问项渲染为 `span[role=note][aria-disabled]` + 锁标记与 `academy.relation.unlockHint` 而非链接（实战泳道文案用 `academy.courseHub.lanes.lockedPractice`），可访问链接经 `hubFrom(stageIndex)` 携带来源。`CourseConceptRail.tsx`（实战课阅读页开头）与 `CourseDoneView.tsx` 的完成页回看只默认给一条可访问规范主锚点入口与理由，再由原生 `button[aria-expanded]` 按需展开全部锚点（复用 `TheoryBridgeCard`）；只有 items 为空或资料不可用才显示未关联 / 资料暂不可用，有补充关系但无 primary 时展示全部条目、不误报未关联，主章被真实门禁锁定时只说明不出链接。`theory-academy/components/PracticeBridgeCard.tsx` 与 `TheoryChapterDone.tsx` 按章列配套实战及类型 / 理由，并复用可访问性过滤；当前变体已完成课时不再作为「去实践」入口重复展示（章 / Level 两粒度一致），全部已完成时只显示说明。`CourseDoneView.tsx` 的完成页同样从本课关系读回看入口：目标章不可访问不出链接；只有 `isCheckpointUnlocked(levelId, completedChapters)` 为真（`theory-academy/store.bootstrap` 原样转发）才出现 `/theory/checkpoint/:levelId` 自测 CTA，点击只导航、不写完成 / SRS / 认证记录。
- **学习首页固定课程主线入口（2026-12）**：`JourneyTrack` 不再用 `findNextLesson` 自算「下一步 / 继续学习」CTA，入口条固定为 `data-home-entry` 的「现在学什么？」（`dashboard.path.hubEntryTitle` / `hubEntrySub` / `hubEntryCta`）并 Link 到 `/lesson`；`findNextLesson` 仅保留用于阶段卡课时 chip 的当前高亮（`nextLessonId`），阶段卡未锁 chip 仍直达 `/lesson/:id`；到期复习、先读主章与下一课统一由 `resolveCourseNext` 在课程枢纽决定。
- **渐进呈现与先读证据（2026-12）**：枢纽首页不再并列第二动作。只有推荐「下一门实战」且 `theoryReady`、`tier=primary` 且 `type=prerequisite` 的规范主锚点章存在、可访问且未完成，同时该课没有任何练习证据（`lessonAttempts[lessonId]` 不存在、`quizScores['practice-'+lessonId]` 未定义、`completedLessons` 未含该课、`completedUnits[lessonId]` 不是正数或非空数组）时，才把当前唯一任务变成「为这一课先读主章」；primary 若为 application / extension 仍保留「结合实战 / 延伸阅读」展示但直接推荐实战（`l1-basics ↔ t1-combinatorics` 即 application 主锚点，先规则牌型后组合计数）（reason.kind 为 preparePractice）；章已完成、已练过、关系 unavailable/empty/not-found 或主章不可访问时直接推荐可访问实战，不猜锚点。普通 `quizScores[lessonId]`（首考分）不算练习证据。枢纽掌握度卡中弱项「巩固」链接仅为非主 CTA 次级入口，按 `lastScore ?? firstScore` 取低于 passing 的最低分展示（不再决定首页主任务；`CourseMasteryDualCard` 可见文案带课名）；`CourseGuidanceCard` 以 `academy.relation.unavailable` / `unlinked` 如实提示。先读建议只是推荐排序，不参与 `getAccessibleLessonIds` / 解锁判定，不妨碍学员从地图直接进入该实战并完成。
  - **首页任务 / 完整地图双视图（2026-12）**：同一个 `/lesson` 不新增路由。默认只渲染精简 `CourseHubHeader`（阶段标题、最小进度、`VariantToggle`；compact 进度行带 `data-hub-progress-line` 与 `academy.courseHub.progressLineAria`「课程完成度：概念 x，实战 y」，进度环 `ringAria` 同为课程完成度语义，统计口径不变）、唯一 `CourseGuidanceCard` 与完整地图 / 两院地图入口，不渲染阶段双泳道、掌握度、覆盖率或目录；默认任务视图的 `CourseGuidanceCard` 的 `h2` 由 `academy.courseHub.guidance.heading.<kind>` 给出含目标名的动作标题并删除重复 `p.text-lg` 目标名，完成标准 chapter / lesson 分别走 `guidance.completion.chapterNamed` / `lessonNamed` 插章名 / 课名（目标 id 缺失回退 `completion.chapter` / `lesson`）；chapter / lesson 下再以 `data-hub-mastery-goal` 只读展示 `guidance.masteryGoal.*`（阈值取自 `ACADEMY_MASTERY_THRESHOLDS`：≥80 已掌握 / 60–79 通过 / <60 待复习），不参与完成、解锁或 SRS 判定；`hasAside = kind === 'basics' || kind === 'concept' || kind === 'practice'`，aside `aria-label` 用 `guidance.asideTitle`（所处环节）与 `asideHint`（不是学习进度条），review 与 done / blocked 不渲染 aside 且内层不加 `xl:grid-cols-[minmax(0,1fr)_220px]` 两栏 grid；地图入口为共享 `Button` quiet（done / blocked 态 secondary，`min-h-11`）；卡片外两院地图入口为单一 `quiet` 链接组，全任务视图仅一枚 `.btn-brass` default 主 CTA（done / blocked 态唯一主按钮为学习轨道 / 实战地图）。`?view=map` 或 `#hub-stage-N` 首帧直接渲染完整地图（既有四段 `CourseStageCard` 全套 + `CourseLocalBranchCard` / `CourseMasteryDualCard` / `CourseCoverageCard` / `CourseHubCatalog`，不重复任务卡），`back-to-task` 回 `/lesson`。`resolveCourseBack` 不变：任务卡入口统一传 `hubFrom()`（不带 stageIndex），执行页返回 `/lesson` 任务视图；只有地图阶段卡 / 泳道链接传 `hubFrom(stageIndex)`，从地图进入执行后返回 `/lesson#hub-stage-N` 会重新打开地图并滚动到该阶段。理论章完成页 `PracticeBridgeCard` 进入实战传 `practiceBridgeFrom(chapterId)`（`courseFrom:{source:'hub',returnTo:'/theory/chapter/' + chapterId}`）；`resolveCourseBack` 对 hub 来源且 `returnTo` 命中 `/^\/theory\/chapter\/[A-Za-z0-9_-]+$/` 白名单时优先回原理论章，labelKey=`nav.backToOriginChapter`（返回原理论章）。理论首页 `TheoryHome` 的 `PracticeBridge`（阅读后的实践桥接）指向 `/lesson` 任务视图并携带 `hubFrom()`（不指向 `/academy` 地图根，R3 地图根不承担下一步语义）。理论章导轨 `TheoryChapterRail` 与实战学习导轨 `CourseStudyRail` 的术语表入口统一携带 `theoryMapFrom()`（术语表属理论地图工具页，返回按 R2 回 `/theory`）；导轨项自身仍以 `items.linkState` 传递页内上下文。枢纽独立分支卡 `CourseLocalBranchCard` 的主 CTA 指向 `/lesson/:nextLessonId` 并携带 `hubFrom()`，全完成态次级链接「查看本土路径」指向 `/academy/tracks?track=track-local-cn` 并携带 `academyMapFrom()`（触摸目标 `min-h-11`）。完成页理论桥接由 `CourseView` 以 `academyMapFrom()` 导航（返回按 R1 回 `/academy`）。前进链一律经 `shared/utils/courseBack.ts` 构造器生成，禁止原样透传 `location.state` 旧 state。
  - **边界退路**：阶段为空时保留 `PageSkeleton` 与 10 秒超时（fake timers 可测），超时后 `data-hub-state=unavailable` 说明并给重试、`/academy`、`/theory` 链接；done / blocked 不给假 CTA；理论快照未就绪不推荐未读章、不把缺分当弱项；关系资料不可用时仍推荐可访问的下一实战。所有新文案走 `academy.courseHub.guidance.*` / `academy.courseHub.map.*`（zh/en 对称），`academy.relation.*` 与 `theory.relation.*` 仅改值为建议性说法（建议先读 / 主要对应 / 读完后可练），保留 `checkpointLocked`、`unlockHint` 等真实门禁说明。
  - **只读语义不变**：本轮不改 store / persist schema、解锁、认证、SRS 或课程正文 / 题库；关系表仅把 `l1-basics ↔ t1-combinatorics` 的 primary 由 prerequisite 纠正为 application 并把它加入该章实践推荐，不改审计规则；`isCheckpointUnlocked` 仍是检查点入口唯一门禁，完成页入口只导航、不写记录。旧 `hubNextAction.ts` / `buildNextStepSecondary.ts` / `NextActionCard.tsx` 已删除，防止双优先级；`academyNextStepConsistency.guard.test.ts` 验证新内核的 route / 可访问性 / 主锚点未完成 / 有证据不再先读等不变量。
 - **概念图谱的命名对应**：`strategy-academy/data/conceptChapterLinks.ts` 只登记概念 id → 理论章 id 的显式同主题标注（须同时满足相关课时与理论锚点有交集、章节属于当前理论目录），不修改图数据；`ConceptGraphView` 有标注才提供「对应理论章」链接，无标注显示未覆盖，不指向不相关章；原有的按相关课时导航保留。2026-12-24 补齐最后三个概念：`concept-ev` → `t2-ev`（`relatedLessons` 补入 `l4-ev-thinking`，与该章标准关系相交）、`concept-cbet` → `t6-srp-postflop`（该章以持续下注为核心学习目标）、`concept-bluff` → `t6-bet-purpose`（该章教学包含诈唬目的、半诈唬与诈唬可信度）。当前 15 个概念全部 linked，`concept-uncovered` 为 0；未来新增概念无相交证据时仍保持 uncovered。
 - **只读关系体检（2026-12）**：`strategy-academy/utils/courseRelationAudit.ts` 的 `buildCourseRelationAudit` 把关系表、理论目录、课时目录、阶段理论章集合、概念映射与文案键合为稳定排序的诊断；`scripts/audit-course-relations.mjs`（`pnpm relation:audit`，支持 `--json`）以 Vite SSR 读取真实数据，退出码 0=无诊断 / 1=有诊断 / 2=执行失败，不写文件、不接入 verify；CLI 创建的 Vite 服务不加载 `vite.config.ts` 应用插件、关闭 HMR 与文件监听（仅保留 `@` → `src` 别名），避免每次启动全仓扫描（2027-01）。优化候选与需课程负责人确认的新内容只记在本次 change 的 `optimization-candidates.md`，不作为既有事实。

---

### 3. 评估分层

| 层级 | 载体 | 计分影响 | 是否能力凭证 |
|---|---|---|---|
| 形成性 | 课时测验、课后 Drill、理论章末小测、Level Checkpoint | 首考计 ELO 与掌握度；重考只更新 best / last 并进 SRS | 否 |
| 终结性 | 策略 Level 认证（仅标准变体） | 不写 ELO；通过只发证，不解锁下一级 | 是（唯一凭证出口） |
| 诊断性 | 策略定位测评、理论定位 | 只放宽解锁（写 `creditLevels`），不写完成态、不计 ELO / 掌握度 / SRS | 否 |

形成性评估统一为「首考定能力、重考定复习」：重考不得重复累加 ELO；错题按题级进入 SRS 并能回跳所属课时 / 章节。认证是凭证出口，不参与 ELO 与解锁计算。

---

### 4. 信息架构

```mermaid
graph TD
  SHELL["壳层 AppLayout（01 课程眉标 · 唯一 h1）"] --> HUB["/lesson 课程主线（枢纽）"]
  HUB --> LESSON["/lesson/:lessonId 课时执行页"]
  HUB --> TMAP["/theory 理论地图"]
  HUB --> AMAP["/academy 实战地图"]
  HUB --> TRACKS["/academy/tracks 学习轨道"]
  TMAP --> CHAPTER["/theory/chapter/:chapterId 章节执行页"]
  TMAP --> TTOOLS["理论工具页（定位 / 检查点 / 术语 / 搜索 / 书目 / 疑难复习）"]
  AMAP --> ATOOLS["学院工具页（定位 / 检查点 / 认证 / 收藏 / 书目 / 概念图谱）"]
  LESSON --> HUB
  CHAPTER --> TMAP
  TTOOLS --> TMAP
  ATOOLS --> AMAP
  classDef hub fill:#2f5d50,stroke:#8c6b3f,color:#f5efe0
  classDef map fill:#3a3f4a,stroke:#8c6b3f,color:#f5efe0
  classDef exec fill:#4a3a2f,stroke:#8c6b3f,color:#f5efe0
  class HUB hub
  class TMAP,AMAP,TRACKS map
  class LESSON,CHAPTER,TTOOLS,ATOOLS exec
```

角色约束：`/lesson` 横向承接两张地图与轨道（主线唯一）；地图根纵向只接自己的子路由；执行页与工具页各自只回所属上级。

---

### 5. UI 操作规则（R1–R10）

| 规则 | 内容 | 事实源 / 守卫 |
|---|---|---|
| **R1 来源感知返回** | 执行页返回目标由进入来源决定：主线来源优先看 `returnTo`（仅 hub 来源且 `/^\/theory\/chapter\/[A-Za-z0-9_-]+$/` 合法白名单 → 回原理论章，标签 `nav.backToOriginChapter`），否则回 `/lesson`（携带阶段序号时回 `/lesson#hub-stage-N`，标签 `nav.backToStageInCourseHub`）；理论地图来源回 `/theory`，实战地图来源回 `/academy`；深链 / 刷新 / 非法 state 一律兜底 `/lesson`。返回跳转经 `stateForBackTarget` 附带与落点一致的 `courseFrom` | `shared/utils/courseBack.ts`（`hubFrom` / `practiceBridgeFrom` / `theoryMapFrom` / `academyMapFrom` / `resolveCourseBack` / `stateForBackTarget`） |
| **R2 工具页回地图** | 地图下的工具页（定位、检查点、认证、收藏、书目、术语、搜索、疑难复习、概念图谱）返回所属地图，不落回主题线 | 两院工具页 `nav.backToTheoryMap` / `nav.backToAcademyMap` |
| **R3 地图根回主线** | 两张地图的根页只提供「返回课程目录」→ `/lesson`；地图根不承担「下一步」语义 | `nav.backToCourseHub` + 两院地图根头 |
| **R4 锚点回位** | 主线来源返回时按 `#hub-stage-N` 回位阶段卡（返回跳转附 `hubFrom(N)` state，文案「返回原课程阶段」）；`scrollIntoView` 尊重 `prefers-reduced-motion`（降级为 `auto`），短延迟等待阶段卡挂载 | `CourseHub` 的 hash 效应；阶段卡 `id=hub-stage-N` / `data-hub-stage`；`stateForBackTarget` |
| **R5 变体 canonical 在主线** | 变体（标准 / 短牌 / 单挑）的唯一 canonical 切换点在课程主线；地图与执行页只读当前变体，不各自持久化第二份选择。批次 2 落地：主线经 `TheoryDataSource.switchVariant` 发出唯一切换命令，地图只读显示；冷启动 / 深链对齐由理论 bootstrap 读 `AcademyDataSource.getActiveVariant` 完成，不构成第二处用户切换入口 | `shared/types/theoryDataSource.ts`（`getActiveVariant` / `switchVariant`）+ `shared/types/academyDataSource.ts`（canonical 读侧）+ `CourseHub` |
| **R6 前进带 state** | 枢纽 / 地图 / 理论首页 → 执行页或工具页的前进链接必须携带来源 state（`courseFrom`），执行页不靠 referrer 猜来源；默认任务卡统一传 `hubFrom()` 回任务视图，只有地图阶段卡 / 泳道芯片传 `hubFrom(stageIndex)` 回原阶段；理论章完成页的实践桥接传 `practiceBridgeFrom(chapterId)` 精确回原理论章；`TheoryHome` 实践桥接传 `hubFrom()` 指向 `/lesson`；两院学习导轨的术语表入口传 `theoryMapFrom()`（R2 回理论地图）；本土分支卡主 CTA 传 `hubFrom()`，全完成态次级链接传 `academyMapFrom()` | `courseBack` 的 `COURSE_FROM_KEY`；`CourseGuidanceCard`、阶段卡 chip、`PracticeBridgeCard`、`TheoryHome`、`TheoryChapterRail`、`CourseStudyRail`、`CourseLocalBranchCard` |
| **R7 显式返回** | 课程区的返回一律是显式控件（回到确定目标），不依赖浏览器返回键；浏览器返回键仅作为额外通路 | `BackLink` |
| **R8 返回入口单源（目标）** | 返回入口统一使用 `shared/components/layout/BackLink`（`to` / `onClick` / `historyBack` 三选一，文本 / 胶囊 / 按钮三变体）；icon-only 必填 `aria-label`；触摸目标 ≥44px。当前 `TheoryChapterView` 面包屑已改用 `<Button variant="bare">`（统一焦点环与语义），但仍不是 `BackLink`，属待收敛例外，不得宣称已全覆盖 | `BackLink.tsx` + DESIGN §13.7 |
| **R9 地图角色文案** | 两张地图在导航、页名、目录入口中统一称「实战地图」「理论地图」，不复用「学院」作为地图名 | `nav.academy` / `nav.theory`（core nav 单源文案） |
| **R10 课程激活覆盖 01 组** | 导航「课程」项指向主线，但 `/lesson`、`/academy`、`/theory` 三个前缀都点亮该项：桌面侧栏与移动底栏共用同一判定（`isCourseSectionPath`），其他导航项仍按自身前缀判定 | `src/layouts/navSections.ts`（`COURSE_SECTION_PREFIXES` / `isCourseSectionPath`）+ `AppLayout` / `MobileNav` |

补充：R10 的跨地图激活是**视觉态**；当前页身份由壳层 h1、01 眉标与路由播报承担（`NavLink` 自身的 `aria-current` 仍只覆盖 `/lesson` 子树），不做伪 `aria-current`。

---

### 6. 数据边界

- **两院 store 不合并**：策略与理论各自持有 store / persist；课程区只做跨院只读投影，不新增第二套状态。
- **单一变体切换命令**：变体上下文由 `TheoryDataSource` 可选 `getActiveVariant` / `switchVariant` 承载，课程主线是唯一命令发出方；切换复用两院既有 action / 字段，地图与执行页只读，不新增 store、不写第二份 persist 字段。冷启动 / 深链的对齐只读策略 canonical（`AcademyDataSource.getActiveVariant`），由理论 bootstrap 单点承担。
- **理论经 registry**：策略与中枢侧只经 `shared/stores/theoryDataSourceRegistry` 读理论快照 / 目录，禁止 `progress` import 理论模块。
- **persist 不变**：课程 IA 只读与路由语义调整，不改两院 store 的 schema / version / migrate。
- **进度只经公共入口**：课程区读进度走 progress 公共入口（`api` / `ui` / 只读快照 hook），禁止深引模块内部。
- **复习直达入口（/?review=all|theory|generic，一次性启动令牌）**：每日计划 / 课程引导只用 query 表达意图，不写 store / persist；`/`（`JourneyHome`）经 `useDirectReviewOpen` 消费令牌后立即以 replace 移除 query 并把 `scope` 记入 React state，刷新不重弹；同路由再次导航重新消费；带 `location.state.reviewResume` 回源续航时令牌让位、不抢弹；关闭 / 完成后不留 query / state；`initialItems` 按 scope 以 `isTheoryReviewItem` 过滤（theory 仅理论，generic 仅通用，all 全部），空集不弹空复习窗而显示可关闭提示（`progress.directReview.*`）；`ReviewSession` 的 `initialItems=[]` 不得回退全量 store 队列。

---

### 7. 端到端旅程（返回判定）

```mermaid
graph TD
  ENTER["进入课时 / 章节执行页"] --> CHECK{"location.state.courseFrom 合法？"}
  CHECK -->|"hub + returnTo 白名单"| ORIGIN["返回 /theory/chapter/:id（返回原理论章）"]
  CHECK -->|"hub + stageIndex"| HUB["返回 /lesson#hub-stage-N"]
  CHECK -->|"hub 无阶段"| HUBPLAIN["返回 /lesson"]
  CHECK -->|"theory-map"| THEORY["返回 /theory"]
  CHECK -->|"academy-map"| ACADEMY["返回 /academy"]
  CHECK -->|"缺失 / 非法 / 深链刷新"| FALLBACK["兜底 /lesson"]
  HUB --> SCROLL["锚点 scrollIntoView（reduced-motion → auto）"]
  HUBPLAIN --> DONE["主线按下一步继续"]
  THEORY --> DONE
  ACADEMY --> DONE
  FALLBACK --> DONE
  SCROLL --> DONE
  classDef decision fill:#4a3a2f,stroke:#8c6b3f,color:#f5efe0
  classDef target fill:#2f5d50,stroke:#8c6b3f,color:#f5efe0
  class CHECK decision
  class HUB,HUBPLAIN,THEORY,ACADEMY,FALLBACK,SCROLL,DONE,ORIGIN target
```

旅程验收：`shared/utils/courseBack.test.ts`（解析分支）、`AppLayout.test.tsx`（页名 / 展宽 / 课程激活）、`e2e/lesson-hub.test.ts`（枢纽 → 课时 → 返回目录并回位）与 `e2e/ia-navigation.test.ts`（地图页名 + 地图根回主线）、`e2e/ia-restored.test.ts`（工具页回所属地图）。

---

### 8. 覆盖报告与评估区（批次 3）

- **枢纽覆盖报告（只读）**：`CourseCoverageCard` 汇总理论章节与实战课时的双向映射（已关联实战章 / 补充阅读章 / 有理论锚点的课时），数据来自 `hubStages` 与 `lessonMeta.theoryAnchors`；只展示，不门禁、不写进度。概念总数按各段去重并集统计（不从阶段性重复锚点重复计数）。
- **地图评估区（只读聚合）**：`/academy` 的「评估」区集中检查点 / 认证 / 定位；`/theory` 的「评估」区集中定位 / 检查点（理论不发证书）。评估行为与门禁不变，仅收敛入口。
- **去重**：两张地图不再重复主线/首页的续学 Hero 与每日计划；续学归 `/lesson`，每日计划归首页。

### 9. 学习闭环化与地图瘦身（批次 4，2026-11-23）

> 只改呈现层；§1 教育目的、§4 角色、§5 规则 R1–R10、§6 数据边界均不变。

- **阶段卡闭环**：每段按 `01 概念 → 02 实战 → 03 自查` 呈现；步骤③仅标准变体显示，链接 `/academy#assessment`（评估区锚点）。不直链检查点页：工具页按 R2 回地图会打断「回主线」闭环，评估区聚合入口 + 地图根 R3 回主线使闭环闭合。非标准变体呈两步闭环。
- **双泳道进度**：阶段头部并列理论 / 实战两个迷你进度环，理论未就绪或短牌无锚点时占位不伪造；阶段 `complete` 与解锁仍由实战完成态驱动（`computeStageStates` 不变）。
- **课时级配对**：实战 chip 展示首个理论锚点章标题（`lessonMeta.theoryAnchors[0]`）；Drill / 无锚点降级不显示。
- **地图瘦身**：掌握度单源为枢纽 `CourseMasteryDualCard`（含最弱项导航）；实战学习工具与理论阅读统计默认折叠（原生 `details`，理论统计 `flaggedQuestions > 0` 自动展开）；地图保留「阶梯 + 检索 + 评估」主干。
- **单一事实源回迁**：`academyMastery`（掌握度派生）因单消费回迁 `strategy-academy/utils/`（准入守卫强制）；理论复习判定仍以 `shared/utils/academySrs.ts` 为准。

---

## 18. 测试体系

> 合并自原 testing 规范（已归档至本地 .archive，历史见 git）。本节是测试分层、文件放置与命名、判定标准、执行矩阵与责任的唯一事实源。

> 地位：本节是测试**分层、文件放置与命名、判定标准、执行矩阵、责任与评审**的唯一事实源。
> 不重复维护的事实：运行命令以 `package.json` 为事实源；CI 步骤以 `.github/workflows/*.yml` 为事实源；全局守卫清单以 [`src/guards/README.md`](../src/guards/README.md) 为事实源；测试文件清单以 `src/**/*.test.ts(x)` 实际文件为准。
> 变更本规范时同步：`AGENTS.md` §质量门禁 与 `docs/TDD.md` §11。

---

### 1. 目标与原则

测试只回答一个问题：**这次改动破坏了哪个契约？** 本项目的契约优先级：

1. 数值与策略正确（赔率 / EV / 组合数 / 范围频率 / ICM）
2. 状态可迁移（persist schema、IndexedDB、复习队列）
3. 模块边界不破（依赖方向 / 公共 API）
4. 内容不漂移（课程 / 题库 / 双语 / 术语 / 位置方向）
5. 用户路径可回归（渲染 / 交互 / 可访问性）

原则：

- **风险驱动**：按契约失效的后果分配测试，不追求全仓行覆盖率数字。
- **确定性**：时间、随机、存储、网络、i18n 加载必须可控；同输入同结果。
- **回归锁**：每个缺陷修复必须附一个在修复前会失败的测试；每个数据 / 内容修正必须附完整性守卫。
- **单源**：断言代码契约，不复制实现；测试数据从源数据导入，不手写第二份。
- **快速反馈**：本地按层跑，CI 全量跑；失败信息必须能定位到文件与契约。
- **诚实性**：没有 EV 标定的选项不得断言 / 呈现五级反馈；没有真实数据的策略不得用测试“补”出来。

### 2. 分层模型

| 层 | 名称 | 环境 | 判定对象 | 入口 | 阻断位置 |
|---|---|---|---|---|---|
| L0 | 静态契约 | Node | 类型、Lint（模块边界 / any）、仓库卫生、生成物漂移、文档链接与地图同步 | `pnpm verify`（步骤清单以 `package.json` 的 `verify` 脚本为唯一事实源，本文不手抄步数） | 本地 verify / PR CI / main CI |
| L1 | 单元 | Node | 纯函数、store action、parser、迁移、排序、公式 | `pnpm test:unit` | 同上 |
| L2 | 组件 | jsdom | 渲染、交互、键盘、a11y、双语真实文案 | `pnpm test:component` | 同上 |
| L3 | 全局不变式 | Node（少数 jsdom） | 跨模块快照、i18n 对称、课程 / 题库完整性、设计 token、行数棘轮 | `pnpm test:guards` / `pnpm test` | 同上 |
| L4 | 浏览器验收（E2E） | Chromium 桌面 + 移动视口 + 生产构建（`vite preview`） | 关键用户路径、跨页状态、离线可用 | `pnpm test:e2e` / `pnpm verify:release` | PR CI + main CI（deploy 上传制品前） |
| R | 发布 | Node + Vite | 生产构建、首屏体积 | `pnpm build && pnpm size:check` | main CI / 发布 |

```mermaid
flowchart LR
  C[代码 / 内容变更] --> L0[L0 静态契约]
  C --> L1[L1 单元 · Node]
  C --> L2[L2 组件 · jsdom]
  C --> L3[L3 全局不变式]
  L0 --> V[pnpm verify]
  L1 --> V
  L2 --> V
  L3 --> V
  V --> B[pnpm build + size:check]
  B --> L4[L4 浏览器验收 / Playwright E2E]
```

L4 由 Playwright 自动门禁 + 人工验收共同承担：

- **自动化部分**（`e2e/**/*.test.ts`，配置 `playwright.config.ts`）：跑**生产构建**（`vite preview`，base `/dezhou/`，禁止复用已有预览服务），当前覆盖学习闭环、首页习惯任务、GTO 会话、课程枢纽与来源返回、学院内容按 Level 懒加载、帮助中心检索、移动端底栏与反馈、持久化失败、离线深层路由、Service Worker 升级、设置页与牌局导入；移动视口只跑 `mobile.test.ts`。`forbidOnly: true` + `retries: 0`，失败保留 trace / screenshot 作为证据。
- **仍属人工的部分**（见 §11 已知缺口）：视觉细节与响应式断点、动效、真实滚动、性能感知、真实设备与 PWA 安装/配额验收、部署后的 Pages 环境验证。PR 描述仍需记录“已验证 / 未验证 + 原因”。

> PR CI 的阻断力依赖仓库分支保护：需把 `CI` workflow 设为 required check；workflow 本身只负责执行与报告。

#### 2.1 L4 E2E 执行细则（Playwright）

| 项 | 事实源 / 命令 |
|---|---|
| 用例位置 | 仓库根 `e2e/**/*.test.ts`（夹具在 `e2e/fixtures/`；Vitest 双项目只收集 `src/`，两者互不交叉） |
| 配置 | `playwright.config.ts`：`testDir: './e2e'`、`testMatch: '**/*.test.ts'`、`forbidOnly: true`、`retries: 0`、`trace: 'retain-on-failure'`、`screenshot: 'only-on-failure'` |
| 运行目标 | **生产构建**：`webServer` 起 `vite preview --port 4173`（`baseURL` `http://127.0.0.1:4173`，路径一律带 `/dezhou/` 前缀）；`reuseExistingServer: false`，禁止复用可能仍在内存中服务旧构建的已有进程 |
| 类型检查 | `pnpm typecheck:e2e`（独立 `tsconfig.e2e.json`，strict + `@/*` paths） |
| 运行 | `pnpm test:e2e`（先校验 index/404 一致，再比对构建输入与全部 dist 制品的 `.build-fingerprint` 内容指纹；缺失、陈旧或被修改即报错提示 `pnpm build`） |
| 全链路 | `pnpm verify:release` = `verify` → `typecheck:e2e` → `lint:e2e` → `build` → `release:check` → `size:check` → `test:e2e`；`verify:e2e` 为兼容别名 |
| Lint | `pnpm lint:e2e`（`pnpm lint` 仍只覆盖 `src`） |
| CI 位置 | `.github/workflows/ci.yml`（PR / 非 main push）与 `.github/workflows/deploy.yml`（push main，在上传 Pages 制品**之前**阻断） |
| 失败证据 | trace / screenshot / HTML 报告落在 `test-results/` 与 `playwright-report/`（已 gitignore），CI 失败时以 `playwright-artifacts` 上传 |
| 浏览器 | 本机与 CI 均安装 `chromium`；CI 使用 `pnpm exec playwright install --with-deps chromium` |
| 本地兜底 | 本机网络无法下载 Playwright 浏览器时，可用 `PLAYWRIGHT_LOCAL_CHANNEL=chrome pnpm test:e2e` 借用系统 Chrome；该通道只启用 Chromium 桌面 + 移动视口，CI 不设置 |

约定：

- 断言必须落在**真实可见契约**上（真实文案、真实题量、刷新后数据仍在），不得退化为「页面存在即通过」。
- 禁止 `.only` / `.skip` / `.fixme` / `test.fail`，由 `src/guards/testSystem.guard.test.ts` 的 E2E 段零容忍。
- 禁止通过 `localStorage` / IndexedDB 直写绕过 UI（`testSystem.guard.test.ts` 扫描 E2E 源码中的 `localStorage.setItem` 与 `indexedDB.open`）；该守卫不检测调试解锁开关，E2E 用例仍必须走真实引导、真实导航、真实答题，不得借调试开关替代被测路径。
- 零噪声：console error / pageerror / 失败请求 / 4xx-5xx 一律失败；确属场景注入的期望错误必须**逐条精确登记**（`e2e/fixtures/browserErrors.ts`）。当前训练闭环与离线冒烟都要求零噪声（离线用例不登记任何期望错误）。唯一按类别放行的是**文档导航请求**的预期状态（`allowDocumentResponse`：Pages 语义下深链返回 404 + `404.html` 应用壳属部署协议），资源请求仍严格判失败。
- 失败不得靠 retry 变绿：修实现或修断言；连续失败需记录复现命令与 trace 位置。

### 3. 文件放置与命名

#### 3.1 后缀与项目

| 后缀 | 项目 | 环境 | 用途 |
|---|---|---|---|
| `*.test.ts` | unit | Node | 纯函数、store、parser、迁移、数据完整性、全局守卫 |
| `*.test.tsx` | component | jsdom | 组件渲染 / 交互 / a11y |
| `*.a11y.test.tsx` | component | jsdom | axe 扫描；必须用 `src/test-utils/a11y.ts` harness |
| `*.migrate.test.ts` | unit | Node | persist `migrate` 链；需 stub `window.localStorage` |
| `*.persist-shape.test.ts` | unit | Node | persist 输出形状 / 版本 / 字段白名单 |
| `*.integrity.test.ts` | unit | Node | 课程、题库、引用、ID 唯一性等数据完整性 |
| `*.parity.test.ts` | unit | Node | 摘要 / 生成物与源数据一致 |
| `*.guard.test.ts` | unit | Node | 全局或模块级不变式；全局放 `src/guards/` |

> E2E（L4）例外：Playwright 用例放在仓库根 `e2e/`，同样使用 `*.test.ts` 后缀，但由 `playwright.config.ts` 收集，**不会**被 Vitest 双项目执行（`vitest.config.ts` 只 include `src/**`）。
>
> 既有测试保留原名（如 `curriculumIntegrity.test.ts` / `*optionOrder.test.ts`）；新增测试按上表后缀选择。既有守卫保留原名（`*Guard.test.ts` / 描述性命名）；新增守卫统一使用 `*.guard.test.ts`。无论文件名如何，新增守卫都必须登记 `src/guards/README.md`。
>
> 含 `describe(` / `it(` 声明的源码必须使用 `.test.ts(x)` 后缀；`testSystem.guard.test.ts` 会扫描并阻断不会被收集的“伪测试文件”。

禁止 `.spec.ts(x)` 与 `__tests__/` 目录；两者不会被 Vitest 双项目收集，属于静默失效，由 `testSystem.guard.test.ts` 阻断。

#### 3.2 放置

- 单元测试与源码同目录（colocate），文件名 = 被测文件 + `.test.ts`；一个文件可覆盖多个相邻纯函数，但必须有清晰 `describe`。
- 组件测试与被测组件同目录；页面级组合测试放模块 `components/` 下。
- 全局不变式放 `src/guards/`；i18n 全局守卫放 `src/i18n/`；模块级数据完整性留在模块内。判定标准：**跨模块或全仓契约 → `src/guards/`；单模块契约 → 模块内**。
- 新增全局守卫必须同步 `src/guards/README.md` 清单；`testSystem.guard.test.ts` 会校验“文件 ↔ 清单”双向一致。
- 测试辅助代码放 `src/test-utils/`（不进运行时 bundle）或模块内测试工具文件；禁止测试文件之间直接 import 业务测试。

#### 3.3 命名

- `describe` 写被测契约 / 场景，`it` 写“行为 + 预期”，使用中文，与现有测试一致。
- 避免 `it('works')` / `it('test 1')`；名称必须能直接说明失败含义。
- 一个 `it` 只表达一个断言主题；允许同一主题下多断言，但不得把互不相关的契约塞进一个超大用例。

### 4. 按变更类型的最小测试要求

> “最小”指必须覆盖的契约，不是数量上限。新增行为优先在最低能复现问题的层加测试。

| 变更类型 | 必测层 | 必须覆盖 |
|---|---|---|
| 纯函数 / 公式 / 赔率 / EV / 组合数 | L1 | 正常值、边界、退化输入、与单一事实源的一致性；浮点用 `toBeCloseTo` |
| store action / 选择器 | L1 | 初始形状、状态转移、幂等性（“记录完成”同日不重复）、跨模块副作用 |
| persist schema / version | L1 | 旧版本 → 新版本迁移链、未知字段、损坏数据兜底、`<store>.persist-shape.test.ts` 形状锁 |
| parser / 导入器 | L1 | 合法样本、非法 / 截断输入、格式检测、金额与牌面口径 |
| 组件交互 | L2 | 用户可见行为、键盘 / 焦点、禁用 / 加载 / 错误态、真实 zh 文案 |
| 可访问性 | L2 | `expectNoA11yViolations`；豁免必须逐条带 `reason` |
| 课程 / 题库 / 理论内容 | L1 完整性 | ID 唯一、引用无悬空、章节结构、题量、选项排序分布、EV 标定诚实性、zh/en 对齐 |
| 选项排序 | L1 | 正确答案索引分布守卫；同一天每日题同题同序 |
| 跨模块契约 | L3 | 快照 / 一致性断言 + **扫描面自检**（文件数 / 模块数不足即失败） |
| 路由 / 页面组合 | L2 冒烟 | 懒加载入口、关键文案、门禁分支；新增 / 删除路由同步 `src/app/routes.test.tsx` 路径清单 |
| 模块依赖 / 边界 | L0 + L3 | `eslint` 门禁 + `ALLOWED_CROSS_IMPORTS` 快照；收紧只删不加 |
| UI / 视觉 / 响应式 | L4 | 真实浏览器黄金路径 + 边界；a11y 交互组件补 L2 |
| 缺陷修复 | 最低复现层 | **回归锁**：修复前会失败，修复后通过；不得只改实现不加测试 |
| 内容修正 | L1 完整性 + L3 i18n | 正文 / 选项 / 解析 / 小测 / 双语同一原子变更；`contentAlignment` / `contentI18n` 保持绿 |

### 5. 断言质量

- 断言**可观察契约**：返回值、持久化形状、渲染文本、回调参数、错误类型；不直接断言私有实现或调用次数（除非调用次数本身就是契约，如幂等）。
- 禁止“测试镜像实现”：把被测函数体复制进测试再比较，等于没测。
- 每个守卫必须有**扫描面自检**：`expect(files.length).toBeGreaterThan(N)` 或“模块数 / 字段数不得为 0”，防止路径 / glob 失效导致空洞通过。
- 快照只用于稳定、小范围的结构（如 persist shape 的内联快照）；整页 DOM / 大对象快照禁止新增。
- 浮点 / 百分比使用 `toBeCloseTo` 并写明精度；货币 / BB 单位在测试名或变量名中体现。
- 失败信息包含文件、行号、实际值；守卫用 `toEqual([])` 直接输出违规数组。

### 6. 确定性、隔离与 mock

- **禁止真实网络**；外部数据一律 fixture 或本地 JSON。
- **IndexedDB**：Node 测试使用 `fake-indexeddb/auto`（hand-history `store.indexeddb.test.ts`）；禁止连接真实浏览器 IDB，也不得在 Node 测试里直接使用未 polyfill 的 `indexedDB`。
- **localStorage**：Node 环境用 `src/shared/utils/localStorageStub.ts`；persist 形状用 `src/shared/utils/persistShape.ts`。
- **时间**：`vi.useFakeTimers()` + `vi.setSystemTime()`；新增测试禁止 `await new Promise(r => setTimeout(r, N))`。既有 progress 测试中的 20ms 等待是历史债务，只减不增（见 §11）。
- **随机**：使用 `seededShuffle` / 固定种子；测试内禁止裸 `Math.random()` 决定断言。
- **i18n**：组件测试 setup 已预载 zh 全量；断言真实文案时用 zh，断言 key 时直接比较 key。禁止在测试中依赖语言切换的隐式全局状态。
- **mock 边界**：只 mock 系统边界（时间、存储、网络、worker、懒加载）；不 mock 被测函数本身。mock 必须在用例内恢复（`vi.restoreAllMocks()` / `afterEach`）。
- **测试隔离**：每个用例重置 store 与模块级缓存；不得依赖文件内用例顺序；并行运行时不得共享可变全局状态。
- **a11y**：组件渲染进 `<main><h1>Test</h1>...</main>` harness；豁免逐条写理由；不得整块禁用 page-level 规则。

### 7. 覆盖与棘轮

- **不设全仓行覆盖率门禁**：本项目大量代码是课程 / 题库 / 静态数据与声明式 UI，行覆盖率会奖励“执行到”而非“契约正确”。以 §4 的变更类型矩阵 + 本节棘轮替代。
- 现有棘轮（只减不增 / 只增不减）：
  - 单文件行数：`line-count-guard.test.ts`（>400 失败，300–400 灰区警告，逐文件 allowlist）
  - CSS 行数：`cssLineCountGuard.test.ts`（单文件 ≤800）
  - 选项排序分布：各模块 `*optionOrder*.test.ts` / `quizShuffle.test.ts`
  - EV 标定覆盖率：`strategy-academy/utils/evCalibration.test.ts`（只增不减）
  - 守卫清单：`testSystem.guard.test.ts`（文件 ↔ README 双向一致）
  - 模块覆盖底线：`testSystem.guard.test.ts`（每个 feature 至少一个测试文件）
  - 测试可收集性：`testSystem.guard.test.ts`（含 `describe`/`it` 的非测试文件、`.spec` / `__tests__`）
  - persist store 测试覆盖：`testSystem.guard.test.ts`（每个 `persist(` store 必有 shape；version > 1 必有 migrate）
- 新增 allowlist 必须写理由与退出条件；禁止按目录 / 类别豁免。allowlist 条目对应的债务清偿后必须删除条目，否则守卫变红。
- **覆盖率审计工具**：`pnpm test:coverage`（`vitest run --coverage`）仅用于定位缺口，不作为门禁。`vitest.config.ts` 在顶层只配置一份 `test.coverage`（provider `v8`、reporter `text-summary` / `json-summary`、`reportsDirectory: 'coverage'`、`include: src/**/*.{ts,tsx}`、`all: true`），两个 project 共用该配置并合并产出单一报告；`.gitignore` 中的 `coverage-unit/` / `coverage-component/` 是遗留目录。若未来设阈值，按模块设置，先记录基线再逐步提高，不得用全局单阈值让数据 / 内容模块“背锅”。

### 8. 执行矩阵

| 场景 | 命令 | 范围 | 期望 |
|---|---|---|---|
| 开发内环 | `pnpm test:watch` | 变更相关 | 秒级反馈；新增 / 修改测试先红后绿 |
| 单层验证 | `pnpm test:unit` / `pnpm test:component` / `pnpm test:guards` | 对应层 | 定位层内失败 |
| 覆盖率审计 | `pnpm test:coverage` | 顶层单一 coverage 配置（v8，`coverage/`）合并两 project 报告 | 仅定位缺口，不阻断；结果记录于 CHANGELOG |
| 提交前 | `pnpm lint` + `pnpm test:guards`（hook 负责 lint 与 agent map；建议手动加跑守卫层） | 快 | 不把 focused 测试 / 守卫清单漂移带进提交 |
| 推送前 | `pnpm verify` | 全量 | 与 CI 同序列 |
| E2E（本地） | `pnpm verify:release`（或 `pnpm build` + `pnpm test:e2e`） | 生产构建 + Chromium 桌面 + 移动视口 | 学习闭环 / 离线冒烟通过；失败先看 `test-results/` 的 trace |
| E2E（CI） | `ci.yml` / `deploy.yml` 统一调用 `verify:release` | verify + E2E 类型/Lint + build + release/size + Chromium E2E | PR 与发布前必过；deploy 失败即不上传制品 |
| PR CI | `.github/workflows/ci.yml` | `pnpm verify:release` | 合并前必过（需在 GitHub 分支保护中设为 required check） |
| main / 发布 | `.github/workflows/deploy.yml` | `pnpm verify:release` + 部署 | 不通过不部署 |
| 本地排障 | `pnpm verify:parallel` | 并行 + 分级重试 | 仅用于本地基础设施抖动；不得据此判定测试稳定 |

失败处理：

1. 先复现单文件：`pnpm test <path>`。
2. 区分“实现错”与“测试错”；**禁止**用放宽断言、`skip`、`todo`、删除测试来“修复”。
3. 偶发失败视为缺陷：记录复现命令、运行环境、失败用例；修复根因（通常是真实计时器、共享状态、未 await 的副作用）。
4. `verify:parallel` 的重试只吸收基础设施抖动；同一用例连续重试才通过，必须开修复项，不得视为绿。

### 9. 责任与评审

| 范围 | 持有文件 / 模块 |
|---|---|
| 模块内单元 / 组件 / 数据完整性测试 | 对应 `src/features/<module>/**`（见 [`docs/agents/MODULE_MAP.md`](./agents/MODULE_MAP.md)） |
| `vitest.config.ts` / 分层脚本 / 测试体系守卫 / CI | `vitest.config.ts`、`scripts/**`、`src/guards/**`、`.github/workflows/**` |
| 全局设计 token / a11y 守卫 | `src/guards/**`、`src/styles/**`、`src/shared/components/**` |
| progress store / persist 迁移 / 五大系统测试 | `src/features/progress/**` |
| 全局守卫清单与跨模块一致性 | 能力所属模块 + 平台层文件 |

PR 自检（与 `AGENTS.md` Feature PR Checklist 同步）：

- [ ] 行为变更在正确测试层新增 / 更新用例；缺陷修复附回归锁
- [ ] 课程 / 题库 / 理论内容变更：完整性守卫、选项排序分布、EV 标定诚实性、zh/en 对齐同批通过
- [ ] persist schema 变更：version 递增 + migrate + `<store>.persist-shape.test.ts`
- [ ] 新增全局守卫已登记 `src/guards/README.md`
- [ ] UI / 路由 / 样式变更已在真实浏览器验证，并在 PR 记录证据
- [ ] `pnpm verify` 全绿；未通过不得合并

评审测试变更时与生产代码同标准：**断言变弱、覆盖变窄、豁免变多**都视为回退，必须说明理由。

### 10. 新增测试决策树

1. 这次改动破坏了哪个契约？（数值 / 状态 / 边界 / 内容 / 用户路径）
2. 能在纯函数层复现吗？→ 是：L1；否：下一步。
3. 需要 store / persist / parser 吗？→ 是：L1（Node，stub 存储）；否：下一步。
4. 需要渲染或交互吗？→ 是：L2（jsdom）；涉及键盘 / 语义结构时加 a11y。
5. 契约跨模块或覆盖全仓吗？→ 是：L3（`src/guards/` 或模块级完整性守卫），并加扫描面自检。
6. 只能在真实浏览器验证吗？→ 关键路径写进 `e2e/`（L4 自动化）；视觉 / 动效 / 响应式等仍人工验收并在 PR 记录。
7. 补回归锁：先让新测试在修复前失败，再修实现。

### 11. 现状与已知缺口

> 本节只记录**结构性缺口**与处理方向；测试文件清单、数量与覆盖率以实际代码和 `pnpm test` / `pnpm test:coverage` 输出为准，不维护数值快照。

已具备：

- 双项目（Node / jsdom）+ 全局守卫 + i18n 守卫 + 模块级完整性守卫 + 行数 / 样式 / 选项分布 / EV 标定棘轮。
- persist store 的 migrate / persist-shape 覆盖；i18n 双语对称与静态 key 引用守卫；a11y harness。
- hand-history IndexedDB CRUD / 批注 / 筛选 / 回放；`src/app` 路由注册清单与 `/help` 渲染冒烟（`fake-indexeddb` 为测试专用 devDependency）。
- 覆盖率审计入口 `pnpm test:coverage`；最近一次全仓补测审计（2026-11-03）覆盖 10 个 feature 模块与 shared / app / layouts，详见 CHANGELOG。
- 多智能体补测流程（§13）：按模块拆分、子智能体只跑定向测试、主线统一全量回归与文档同步。
- 全量 `pnpm test` 在 PR / main 门禁中执行（PR 门禁由 `.github/workflows/ci.yml` 提供；需在 GitHub 分支保护中把该 workflow 设为 required check）。

已知缺口（按风险排序）：

1. **E2E 覆盖面仍窄（已落地，范围待扩）**：学习闭环、习惯任务、GTO 会话、课程枢纽、帮助中心、移动端、持久化失败、离线与 SW 升级、设置页、牌局导入均已纳入 PR CI / main CI；赔率训练与牌局回放尚未纳入。扩面原则：只加**真实闭环 + 可观察断言**（真实文案、真实题量、刷新后数据仍在），禁止退化成“页面存在即通过”。
2. **入口 / 组合壳不做直接单测**：`src/main.tsx`（启动副作用、SW 注册）与 `src/App.tsx`（路由 + Providers + Toaster 组合）由 `routes.test.tsx` / `providers.test.tsx` 间接覆盖；如出现入口回归，再补 bootstrap 集成测试。
3. **浏览器专属行为**：真实滚动、动画、响应式布局、IDB quota / blocked、Worker 运行时崩溃等只能在真实浏览器或专用 polyfill 下验证；jsdom 测试锁可观察契约，L4 手工验收补足。
4. **不可达 / 防御分支**：如穷尽联合类型的 `default`、不可触发的空态守卫等，不为覆盖率硬造非法数据；确认死代码时按仓库流程清理，并在 CHANGELOG 记录。
5. **少量既有真实计时器等待**：部分 progress 测试仍用 20ms `setTimeout` 等待模块底部副作用；新增测试禁止复制，逐步替换为 fake timers。
6. **测试数量漂移与 MODULE_MAP**：新增 / 删除 feature 模块测试文件会改变 `docs/agents/MODULE_MAP.md` 的测试计数；提交前运行 `pnpm agents:map`，否则 `agents:map:check` 会在 CI 变红。

### 12. 豁免与债务

- 禁止 `.only` / `.skip` / `.todo` / `.fails`；`testSystem.guard.test.ts` 零容忍。确需临时跳过时，删除测试并在对应 issue / PR 记录原因，而不是留在代码里。
- allowlist（行数、CSS、EV 标定等）只减不增；新增条目必须写理由、到期条件与 owner。
- 测试债务与产品债务同优先级登记；不得以“测试环境特殊”为由让守卫空跑。
- 入口 / 组合壳（`main.tsx` / `App.tsx`）与浏览器专属行为属登记豁免；新增豁免必须写入本节并说明替代验证方式（间接测试 / L4 浏览器验收）。

### 13. 多智能体补测协作（大批量补测）

适用：一次需要补齐多个模块的测试，且主线上下文有限。

1. **先审计**：用 `pnpm test:coverage` 跑全量（unit + component 共享顶层 coverage 配置，合并产出 `coverage/` 报告），定位 0% / 低覆盖文件；不要凭文件数量猜。
2. **按模块拆分**：一个子智能体负责一个模块（或 components 与 core 两个不相交子集），禁止跨模块改文件；主线持有 docs / config / package.json / MODULE_MAP。
3. **下达可验证任务**：给每个子智能体明确文件清单、测试层、命令、禁止事项（no new deps / no full suite / no docs / no commit）和返回格式（文件、用例数、通过结果、真实 bug、剩余风险）。
4. **并行批次**：每批 3–6 个模块，互不重叠；子智能体只跑定向测试，主线在批次结束后跑全量 `pnpm test` / `pnpm verify`。
5. **验证与收口**：主线逐项复核子智能体报告，抽查源码 bug 修复；统一运行 `pnpm agents:map`、更新 CHANGELOG / 规范 / MODULE_MAP；失败由主线定位后再派回对应模块。
6. **质量底线**：子智能体同样禁止 `.only/.skip`、jest-dom matcher、真实 sleep、跨模块 import；新增测试必须能在修复前失败（回归锁）。
