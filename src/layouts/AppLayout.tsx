import { useState, useMemo } from 'react';
import { NavLink, useLocation, useOutlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@/shared/utils/cn';
import { PAGE_TRANSITION } from '@/shared/utils/motion';
import { switchLanguage } from '@/i18n/preload';
import { ErrorBoundary } from '@/shared/components/system/ErrorBoundary';
// P2-5.3: 全局 Tilt 提示组件（监听连续答错数）
import {
  OnboardingGate,
  TiltWarning,
  MilestoneCelebrationHost,
  ProgressPersistErrorNotice,
} from '@/features/progress/ui';
import { useProgressState, progressCommands } from '@/features/progress/api';
import ReviewResumeBanner, { readReviewResume } from './ReviewResumeBanner';
import MobileNav from './MobileNav';
import SidebarFooter from './SidebarFooter';
import HeaderQuickActions from './HeaderQuickActions';
import { useThemeApplier } from './useThemeApplier';
import { useDocumentTitle } from './useDocumentTitle';
import { isCourseSectionPath, resolveNavSection, resolvePageTitle } from './navSections';
import TableRail from './TableRail';
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from '@/shared/components/ui/tooltip';
import { Button } from '@/shared/components/ui/button';
import {
  ChevronLeft,
  House,
  BookOpen,
  Target,
  Zap,
  ChartColumn,
  Globe,
  Flame,
  Spade,
  CircleQuestionMark,
} from 'lucide-react';

interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
  /** 悬停提示（折叠态 Tooltip 与 title 共用；分组关系由眉标承担） */
  hint?: string;
}

// 内容宽度分级 L2（DESIGN.md §6.5）：课程主线 / 两张地图展宽，消除超宽屏 felt 留白；
// 阅读/作答视图（/lesson/:lessonId、/theory/chapter/:id、/quick 等）保持 L3 收敛，由模块内部自行限宽
const WIDE_ROUTES = ['/lesson', '/academy', '/theory', '/academy/tracks', '/academy/concept-graph'];

/**
 * R10 课程激活态覆盖 01 组：侧栏「课程」项指向主线 /lesson，但两张地图同属课程组，
 * 进入 /academy、/theory 子路由时该项同样点亮（判定与移动底栏共用，仅作用于「课程」项）。
 */
const COURSE_ITEM_PATH = '/lesson';

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [switching, setSwitching] = useState(false);
  const location = useLocation();
  const resumeReview = readReviewResume(location.state);
  const outlet = useOutlet();
  const { t, i18n } = useTranslation();
  // 页面包裹层按 pathname 冻结元素身份：AnimatePresence 靠子元素身份判断进出场，每次渲染
  // 新建元素会让它反复重排（render 阶段 return null），页面被反复卸载重挂——新页面的懒加载
  // 边界可能一直停在骨架屏，焦点与瞬时状态也会丢失；退场层因此持有旧路由自己的 outlet。
  const pageElement = useMemo(
    () => (
      <motion.div
        key={location.pathname}
        variants={PAGE_TRANSITION}
        initial="hidden"
        animate="visible"
        exit="exit"
        className="h-full"
      >
        <ErrorBoundary t={t}>
          <OnboardingGate>{outlet}</OnboardingGate>
        </ErrorBoundary>
      </motion.div>
    ),
    [location.pathname],
  );
  const currentStreak = useProgressState((s) => s.streak.currentStreak);

  // 主题应用器：settings.theme（含 system）→ <html data-theme> / color-scheme
  useThemeApplier();

  // 批次 3 冻结导航：学习路径 / 课程 / 训练 / 速训 / 进度中心 / 帮助（六项扁平，无二级分组）；
  // 设置改由顶栏齿轮承接（HeaderQuickActions），不再占侧栏一格
  const navItems = useMemo<NavItem[]>(
    () => [
      { label: t('nav.path'), path: '/', icon: <House size={20} /> },
      { label: t('nav.course'), path: '/lesson', icon: <BookOpen size={20} /> },
      { label: t('nav.drill'), path: '/drill', icon: <Target size={20} /> },
      { label: t('nav.quick'), path: '/quick', icon: <Zap size={20} /> },
      { label: t('nav.progressCenter'), path: '/progress', icon: <ChartColumn size={20} /> },
      { label: t('nav.help'), path: '/help', icon: <CircleQuestionMark size={20} /> },
    ],
    [t],
  );

  const currentPageTitle = resolvePageTitle(location.pathname, t);
  const section = resolveNavSection(location.pathname, t);
  useDocumentTitle(currentPageTitle);

  const isPathActive = (path: string) =>
    path === '/'
      ? location.pathname === '/'
      : location.pathname === path || location.pathname.startsWith(`${path}/`);

  // R10：「课程」项在 01 组（主线 + 实战地图 + 理论地图）内均点亮
  const isNavItemActive = (path: string) =>
    path === COURSE_ITEM_PATH ? isCourseSectionPath(location.pathname) : isPathActive(path);

  const renderNavItem = (item: NavItem) => {
    const active = isNavItemActive(item.path);
    // R1: 不用函数式 className/children —— TooltipTrigger asChild 的 Radix Slot 会把函数 className 字符串化，导致激活态失效
    const link = (
      <NavLink
        to={item.path}
        end={item.path === '/'}
        aria-label={item.label}
        title={collapsed ? undefined : item.hint}
        className={cn(
          'flex items-center gap-2.5 px-2.5 h-8 rounded-sm text-[13px] transition-all duration-150 relative',
          active
            ? 'nav-item-active text-[var(--brass-bright)] font-medium'
            : 'text-[var(--ivory-dim)] hover:text-[var(--ivory)] hover:bg-[var(--walnut-light)]/40'
        )}
      >
        {active && (
          <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 bg-[var(--brass)] rounded-r" />
        )}
        <span className="shrink-0">{item.icon}</span>
        {!collapsed && <span className="truncate">{item.label}</span>}
        {/* 庄码 D（DESIGN.md §5.3）：展开态斜体 Fraunces；折叠态降级为黄铜小圆点避免与图标重叠 */}
        {active && !collapsed && (
          <span aria-hidden="true" className="absolute right-2 size-5.5 rounded-full bg-gradient-to-br from-[var(--brass-bright)] to-[var(--brass)] flex items-center justify-center text-[11px] font-display font-bold italic text-[var(--primary-foreground)] after:content-['D']" />
        )}
        {active && collapsed && (
          <span aria-hidden="true" className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-[3px] h-[3px] rounded-full bg-[var(--brass)]" />
        )}
      </NavLink>
    );
    return (
      <li key={item.path}>
        {collapsed ? (
          <Tooltip>
            <TooltipTrigger asChild>{link}</TooltipTrigger>
            <TooltipContent side="right">{item.label}</TooltipContent>
          </Tooltip>
        ) : (
          link
        )}
      </li>
    );
  };

  const toggleLanguage = async () => {
    if (switching) return;
    const next = i18n.language === 'zh' ? 'en' : 'zh';
    setSwitching(true);
    try {
      // 预加载目标语言资源后再切换，消除"先 fallback 后跳变"闪烁
      await switchLanguage(next);
      // 语言偏好事实源：progress settings.language，顶栏切换同步写入以便跨刷新恢复
      progressCommands.updateSettings({ language: next });
    } finally {
      setSwitching(false);
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--background)]">
      {/* 跳过导航直达主内容（键盘用户首个可聚焦元素） */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[200] focus:rounded-sm focus:bg-[var(--brass)] focus:px-4 focus:py-2 focus:text-[var(--primary-foreground)] focus:font-semibold"
      >
        {t('common.a11y.skipToContent')}
      </a>
      <ProgressPersistErrorNotice />
      {/* Sidebar — deep walnut card-room rail. Hidden on mobile. */}
      <aside
        aria-label={t('nav.sidebarAria')}
        className={cn(
          'hidden md:flex flex-col room-shell-sidebar border-r border-[var(--walnut-border)] transition-all duration-300 shrink-0',
          collapsed ? 'w-[var(--sidebar-w-collapsed)]' : 'w-[var(--sidebar-w)]'
        )}
      >
        {/* Sidebar header — brass hairline below，高度与顶栏胡桃梁对齐 */}
        <div className="flex items-center h-[var(--topbar-h)] px-3 border-b border-[var(--walnut-border)] relative brass-rail">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <Spade size={24} className="text-[var(--brass-text)] shrink-0" />
            {!collapsed && (
              <span className="font-display text-[14px] text-[var(--ivory)] truncate tracking-wide leading-tight">
                PokerLab
              </span>
            )}
          </div>
          <Button variant="bare" type="button"
            onClick={() => setCollapsed(!collapsed)}
            className={cn(
              'flex items-center justify-center h-9 w-9 rounded-sm hover:bg-[var(--walnut-light)] text-[var(--ivory-dim)] hover:text-[var(--brass-bright)] transition-colors',
              collapsed && 'mx-auto'
            )}
            aria-label={collapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')}
          >
            <ChevronLeft size={16} className={cn('transition-transform duration-300', collapsed && 'rotate-180')} aria-hidden="true" />
          </Button>
        </div>

        {/* Navigation — 六项主入口，分组关系由顶栏眉标（01–04）承担 */}
        <nav className="flex-1 overflow-y-auto py-3 px-2" aria-label={t('nav.sidebarNavAria')}>
          <TooltipProvider delayDuration={200}>
            <ul className="space-y-0.5">{navItems.map(renderNavItem)}</ul>
          </TooltipProvider>
        </nav>

        {/* Sidebar footer：玩家信息 / 语言切换 / 版本与构建更新时间 */}
        <SidebarFooter
          collapsed={collapsed}
          switching={switching}
          onToggleLanguage={toggleLanguage}
        />
      </aside>

      {/* Main content area — bottle-green felt */}
      <div className="flex flex-col flex-1 overflow-hidden felt-ambient">
        {/* Top bar — 胡桃梁：与侧边栏构成包住绿呢画布的 L 形木框（DESIGN.md §5.7） */}
        <header className="flex items-center room-shell-topbar h-12 md:h-[var(--topbar-h)] px-4 md:px-6 border-b border-[var(--walnut-border)] shrink-0 relative brass-rail">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <span className="hidden sm:inline font-numeric text-3xs uppercase tracking-[0.28em] text-[var(--brass-text)]">{section.index}</span>
            <span aria-hidden="true" className="hidden sm:block h-px w-6 bg-[var(--brass-deep)]/60" />
            {location.pathname !== '/' && section.label !== '' && (
              <span className="hidden sm:inline font-numeric text-3xs uppercase tracking-[0.28em] text-[var(--brass-text)]">
                {section.label}
              </span>
            )}
            <h1 className="font-display text-[19px] md:text-[22px] text-[var(--ivory)] tracking-wide truncate">
              {currentPageTitle}
            </h1>
          </div>
          {currentStreak > 0 && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 mr-2 rounded-md bg-[var(--brass-glow)] border border-[var(--brass-cell-1)]">
              <Flame size={16} className="text-[var(--brass-text)]" />
              <span className="text-sm font-semibold text-[var(--brass-bright)] font-numeric">{currentStreak}</span>
            </div>
          )}
          {/* Mobile language toggle */}
          <Button variant="bare" type="button"
            onClick={toggleLanguage}
            disabled={switching}
            aria-label={`${t('nav.toggleLanguage')} ${i18n.language === 'zh' ? 'EN' : '中'}`}
            className="md:hidden flex items-center justify-center gap-1 px-2 py-1 min-h-11 min-w-11 rounded-sm text-xs text-[var(--ivory-dim)] hover:text-[var(--brass-bright)] transition-colors disabled:opacity-50"
          >
            <Globe size={14} className={cn('transition-transform', switching && 'animate-spin')} aria-hidden="true" />
            <span className="font-numeric">{i18n.language === 'zh' ? 'EN' : '中'}</span>
          </Button>
          {/* 顶栏快捷入口：设置齿轮（全端）+ 帮助 */}
          <HeaderQuickActions />
        </header>

        {/* 路由播报：SPA 切换后向读屏器播报当前页名 */}
        <div role="status" aria-live="polite" className="sr-only">{currentPageTitle}</div>

        <TableRail />

        {/* Page content */}
        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 overflow-auto p-4 md:p-6 pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-6 outline-none"
        >
          {resumeReview && location.pathname !== '/' && <ReviewResumeBanner snapshot={resumeReview} />}
          {/* G1: 全局限宽——操作台/统计页随 main 收敛（L1 1400）；课程总览走 L2 展宽 1680（DESIGN.md §6.5）；阅读型页面正文由各模块 agent 单独 max-w-prose */}
          <div
            className={cn(
              'relative mx-auto w-full h-full',
              WIDE_ROUTES.includes(location.pathname) ? 'max-w-[1680px]' : 'max-w-[1400px]'
            )}
          >
          <AnimatePresence mode="popLayout">
            {pageElement}
          </AnimatePresence>
          </div>
        </main>
      </div>

      {/* P2-5.3: 全局 Tilt 提示 Dialog — 监听 emotion.consecutiveWrongCount */}
      <TiltWarning />

      {/* 里程碑庆典全局 Host — 监听 pendingMilestone */}
      <MilestoneCelebrationHost />

      {/* Mobile bottom navigation */}
      <MobileNav />
    </div>
  );
}
