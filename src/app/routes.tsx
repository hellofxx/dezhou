import { lazy, Suspense } from 'react';
import { createBrowserRouter, type RouteObject } from 'react-router-dom';
import AppLayout from '@/layouts/AppLayout';
import BlankLayout from '@/layouts/BlankLayout';
import SettingsRoute from '@/layouts/SettingsRoute';
import { PageSkeleton } from '@/shared/components/feedback/LoadingState';
import { AppErrorBoundary } from './AppErrorBoundary';
import { preloadI18n } from '@/i18n/preload';
import { FEATURE_GROUPS } from '@/i18n/moduleRegistry';
import { LegacyLessonRedirect, LegacyRedirect } from './legacyRedirects';

type PageModule = { default: React.ComponentType<unknown> };
type PageLoader = () => Promise<PageModule>;

/**
 * 路由级懒加载：页面组件 chunk 与该路由所需翻译模块并行加载。
 * 翻译注入（preloadI18n）在组件渲染前完成，core 模块幂等跳过不重复加载。
 */
function lazyPage(loader: PageLoader, group: keyof typeof FEATURE_GROUPS) {
  const keys = FEATURE_GROUPS[group];
  return lazy(() => Promise.all([loader(), preloadI18n(keys)]).then(([mod]) => mod));
}

// Lazy-loaded pages
const JourneyHome = lazyPage(() => import('@/features/progress/components/path/JourneyHome'), '/');
const LessonRoute = lazyPage(() => import('@/features/strategy-academy/components/LessonRoute'), '/lesson/:lessonId');
const CourseHub = lazyPage(() => import('@/features/strategy-academy/components/CourseHub'), '/lesson');
const DrillHub = lazyPage(() => import('@/features/range-trainer/components/DrillHub'), '/drill');
const RangeStation = lazyPage(() => import('@/features/range-trainer/components/RangeTrainerHome'), '/drill/range');
const OddsStation = lazyPage(() => import('@/features/pot-odds/components/PotOddsPage'), '/drill/odds');
const PuzzleStation = lazyPage(() => import('@/features/puzzle-trainer/components/PuzzleHome'), '/drill/puzzle');
const QuickDrill = lazyPage(() => import('@/features/strategy-academy/components/QuickDrill'), '/quick');
const ProgressPage = lazyPage(() => import('@/features/progress/components/replay/ProgressPage'), '/progress');
const RangeStatsPage = lazyPage(() => import('@/features/progress/components/stats/RangeStatsPage'), '/progress/range');
const GTOStatsPage = lazyPage(() => import('@/features/progress/components/stats/GTOStatsPage'), '/progress/gto');
const LeaderboardPage = lazyPage(() => import('@/features/progress/components/achievement/Leaderboard'), '/leaderboard');
const AcademyHome = lazyPage(() => import('@/features/strategy-academy/components/AcademyHome'), '/academy');
const BasicsIntro = lazyPage(() => import('@/features/strategy-academy/components/BasicsIntro'), '/academy/basics');
const LearningTracksView = lazyPage(() => import('@/features/strategy-academy/components/LearningTracksView'), '/academy/tracks');
const ConceptGraphView = lazyPage(() => import('@/features/strategy-academy/components/ConceptGraphView'), '/academy/concept-graph');
const StrategySearchPage = lazyPage(() => import('@/features/strategy-academy/components/StrategySearchPage'), '/academy/search');
const PlacementTestPage = lazyPage(() => import('@/features/strategy-academy/components/PlacementTestPage'), '/academy/placement');
const LevelCheckpointPage = lazyPage(() => import('@/features/strategy-academy/components/LevelCheckpointPage'), '/academy/checkpoint/:level');
const LevelCertification = lazyPage(() => import('@/features/strategy-academy/components/LevelCertification'), '/academy/certification/:level');
const StrategyBookmarksPage = lazyPage(() => import('@/features/strategy-academy/components/StrategyBookmarksPage'), '/academy/bookmarks');
const StrategyBibliographyPage = lazyPage(() => import('@/features/strategy-academy/components/StrategyBibliographyPage'), '/academy/bibliography');
const GTOSimulatorHome = lazyPage(() => import('@/features/gto-simulator/components/GTOSimulatorHome'), '/gto-simulator');
const GTOResultPage = lazyPage(() => import('@/features/gto-simulator/components/GTOResultPage'), '/gto-simulator/result/:sessionId');
const GTOSessionPage = lazyPage(() => import('@/features/gto-simulator/components/GTOSessionPage'), '/gto-simulator/session/:scenarioId');
const HandHistoryList = lazyPage(() => import('@/features/hand-history/components/HandHistoryList'), '/hand-history');
const HandImportPage = lazyPage(() => import('@/features/hand-history/components/HandImportPage'), '/hand-history/import');
const HandReplayPage = lazyPage(() => import('@/features/hand-history/components/HandReplayPage'), '/hand-history/:handId');
const TheoryHome = lazyPage(() => import('@/features/theory-academy/components/TheoryHome'), '/theory');
const TheoryChapterView = lazyPage(() => import('@/features/theory-academy/components/TheoryChapterView'), '/theory/chapter/:chapterId');
// 疑难标记复习清单：仅消费 theory.* 文案，故复用 '/theory' 分组（页面本体已在该分组内）
const TheoryFlaggedReview = lazyPage(() => import('@/features/theory-academy/components/TheoryFlaggedReview'), '/theory');
const TheoryPlacementPage = lazyPage(() => import('@/features/theory-academy/components/TheoryPlacementPage'), '/theory/placement');
const TheoryCheckpointPage = lazyPage(() => import('@/features/theory-academy/components/TheoryCheckpointPage'), '/theory/checkpoint/:levelId');
const TheoryGlossaryPage = lazyPage(() => import('@/features/theory-academy/components/TheoryGlossaryPage'), '/theory/glossary');
const TheorySearchPage = lazyPage(() => import('@/features/theory-academy/components/TheorySearchPage'), '/theory/search');
const TheoryBibliographyPage = lazyPage(() => import('@/features/theory-academy/components/TheoryBibliographyPage'), '/theory/bibliography');
const PuzzleRush = lazyPage(() => import('@/features/puzzle-trainer/components/PuzzleRush'), '/puzzle/rush');
const DailyPuzzle = lazyPage(() => import('@/features/puzzle-trainer/components/DailyPuzzle'), '/puzzle/daily');
const ThemeDrill = lazyPage(() => import('@/features/puzzle-trainer/components/ThemeDrill'), '/puzzle/theme/:themeId');
const HelpHome = lazyPage(() => import('@/features/help-center/components/HelpHome'), '/help');
const HelpArticle = lazyPage(() => import('@/features/help-center/components/HelpArticle'), '/help/article/:articleId');
const OnboardingFlow = lazyPage(() => import('@/features/onboarding/components/OnboardingFlow'), '/onboarding');
const RangeLearnPage = lazyPage(() => import('@/features/range-trainer/components/RangeLearnPage'), '/range-trainer/learn');
const RangeQuizPage = lazyPage(() => import('@/features/range-trainer/components/RangeQuizPage'), '/range-trainer/quiz');
const PotOddsQuizPage = lazyPage(() => import('@/features/pot-odds/components/PotOddsQuizPage'), '/pot-odds/quiz');

function LazyWrapper({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      {children}
    </Suspense>
  );
}

/** 旧深链 → 冻结路由表：保留 query，replace 不留历史 */
function redirect(to: string) {
  return <LazyWrapper><LegacyRedirect to={to} /></LazyWrapper>;
}

export const appRoutes: RouteObject[] = [
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <LazyWrapper><AppErrorBoundary><JourneyHome /></AppErrorBoundary></LazyWrapper> },
      // 课程：/lesson/:lessonId（theory: 前缀转理论章节，其余走 CourseView）/ /lesson（解析下一课后重定向）
      { path: 'lesson/:lessonId', element: <LazyWrapper><AppErrorBoundary><LessonRoute /></AppErrorBoundary></LazyWrapper> },
      { path: 'lesson', element: <LazyWrapper><AppErrorBoundary><CourseHub /></AppErrorBoundary></LazyWrapper> },
      // 训练场 / 速训
      { path: 'drill', element: <LazyWrapper><AppErrorBoundary><DrillHub /></AppErrorBoundary></LazyWrapper> },
      { path: 'drill/range', element: <LazyWrapper><AppErrorBoundary><RangeStation /></AppErrorBoundary></LazyWrapper> },
      { path: 'drill/odds', element: <LazyWrapper><AppErrorBoundary><OddsStation /></AppErrorBoundary></LazyWrapper> },
      { path: 'drill/puzzle', element: <LazyWrapper><AppErrorBoundary><PuzzleStation /></AppErrorBoundary></LazyWrapper> },
      { path: 'quick', element: <LazyWrapper><QuickDrill /></LazyWrapper> },
      // 进度中心
      { path: 'progress', element: <LazyWrapper><ProgressPage /></LazyWrapper> },
      { path: 'progress/range', element: <LazyWrapper><RangeStatsPage /></LazyWrapper> },
      { path: 'progress/gto', element: <LazyWrapper><GTOStatsPage /></LazyWrapper> },
      { path: 'leaderboard', element: <LazyWrapper><LeaderboardPage /></LazyWrapper> },
      // 设置纸条（浮层与路由同构，关闭即回首页）
      { path: 'settings', element: <LazyWrapper><SettingsRoute /></LazyWrapper> },
      // 帮助
      { path: 'help', element: <LazyWrapper><AppErrorBoundary><HelpHome /></AppErrorBoundary></LazyWrapper> },
      { path: 'help/article/:articleId', element: <LazyWrapper><AppErrorBoundary><HelpArticle /></AppErrorBoundary></LazyWrapper> },
      // 次要保留（不进导航）：实战地图 / 理论地图 / 复盘 / 排行 / 细分统计 / 谜题子模式
      { path: 'academy', element: <LazyWrapper><AppErrorBoundary><AcademyHome /></AppErrorBoundary></LazyWrapper> },
      // 基础入门：L1 课时的先修前置（完成后进入 l1-basics）
      { path: 'academy/basics', element: <LazyWrapper><BasicsIntro /></LazyWrapper> },
      // 学院工具/认证：全部从 AcademyHome 工具区与级别卡进入
      { path: 'academy/tracks', element: <LazyWrapper><AppErrorBoundary><LearningTracksView /></AppErrorBoundary></LazyWrapper> },
      { path: 'academy/concept-graph', element: <LazyWrapper><ConceptGraphView /></LazyWrapper> },
      { path: 'academy/search', element: <LazyWrapper><StrategySearchPage /></LazyWrapper> },
      { path: 'academy/placement', element: <LazyWrapper><PlacementTestPage /></LazyWrapper> },
      { path: 'academy/checkpoint/:level', element: <LazyWrapper><LevelCheckpointPage /></LazyWrapper> },
      { path: 'academy/certification/:level', element: <LazyWrapper><LevelCertification /></LazyWrapper> },
      { path: 'academy/bookmarks', element: <LazyWrapper><StrategyBookmarksPage /></LazyWrapper> },
      { path: 'academy/bibliography', element: <LazyWrapper><StrategyBibliographyPage /></LazyWrapper> },
      { path: 'gto-simulator', element: <LazyWrapper><AppErrorBoundary><GTOSimulatorHome /></AppErrorBoundary></LazyWrapper> },
      { path: 'gto-simulator/result/:sessionId', element: <LazyWrapper><GTOResultPage /></LazyWrapper> },
      { path: 'hand-history', element: <LazyWrapper><HandHistoryList /></LazyWrapper> },
      { path: 'hand-history/import', element: <LazyWrapper><HandImportPage /></LazyWrapper> },
      // 理论地图：/theory 地图根（返回课程主线），章节页为执行页
      { path: 'theory', element: <LazyWrapper><AppErrorBoundary><TheoryHome /></AppErrorBoundary></LazyWrapper> },
      { path: 'theory/chapter/:chapterId', element: <LazyWrapper><TheoryChapterView /></LazyWrapper> },
      { path: 'theory/review', element: <LazyWrapper><TheoryFlaggedReview /></LazyWrapper> },
      { path: 'theory/placement', element: <LazyWrapper><TheoryPlacementPage /></LazyWrapper> },
      { path: 'theory/checkpoint/:levelId', element: <LazyWrapper><TheoryCheckpointPage /></LazyWrapper> },
      { path: 'theory/glossary', element: <LazyWrapper><TheoryGlossaryPage /></LazyWrapper> },
      { path: 'theory/search', element: <LazyWrapper><TheorySearchPage /></LazyWrapper> },
      { path: 'theory/bibliography', element: <LazyWrapper><TheoryBibliographyPage /></LazyWrapper> },
      { path: 'puzzle/rush', element: <LazyWrapper><PuzzleRush /></LazyWrapper> },
      { path: 'puzzle/daily', element: <LazyWrapper><DailyPuzzle /></LazyWrapper> },
      { path: 'puzzle/theme/:themeId', element: <LazyWrapper><ThemeDrill /></LazyWrapper> },
      // 旧深链重定向（保留 query）
      { path: 'academy/lesson/:lessonId', element: <LazyWrapper><LegacyLessonRedirect /></LazyWrapper> },
      { path: 'academy/quick-drill', element: redirect('/quick') },
      { path: 'range-trainer', element: redirect('/drill/range') },
      { path: 'pot-odds', element: redirect('/drill/odds') },
      { path: 'puzzle', element: redirect('/drill/puzzle') },
    ],
  },
  {
    element: <BlankLayout />,
    children: [
      { path: 'onboarding', element: <LazyWrapper><AppErrorBoundary><OnboardingFlow /></AppErrorBoundary></LazyWrapper> },
      { path: 'range-trainer/learn', element: <LazyWrapper><RangeLearnPage /></LazyWrapper> },
      { path: 'range-trainer/quiz', element: <LazyWrapper><RangeQuizPage /></LazyWrapper> },
      { path: 'pot-odds/quiz', element: <LazyWrapper><PotOddsQuizPage /></LazyWrapper> },
      { path: 'gto-simulator/session/:scenarioId', element: <LazyWrapper><GTOSessionPage /></LazyWrapper> },
      { path: 'hand-history/:handId', element: <LazyWrapper><HandReplayPage /></LazyWrapper> },
    ],
  },
];

export const router = createBrowserRouter(appRoutes, {
  // GitHub Pages 部署在 /dezhou/ 子路径，复用 Vite base 自动适配 dev('/') 与生产('/dezhou/')
  basename: import.meta.env.BASE_URL,
});
