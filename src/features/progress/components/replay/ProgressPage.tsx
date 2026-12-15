import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { transitionSlow } from '@/shared/utils/motion';
import { FOCUS_RING } from '@/shared/components/ui/focusRing';
import { ComponentSkeleton } from '@/shared/components/feedback/LoadingState';
import { BackLink } from '@/shared/components/layout/BackLink';
import { cn } from '@/shared/utils/cn';
import { useProgressStore } from '../../store';
import { TRAINING_MODULE_IDS } from '../../utils/moduleWeakness';
import type { TrainingModuleId } from '../../utils/moduleWeakness';
import {
  buildDrillHubPath,
  DRILL_MODES,
  MODULE_DRILL_MODES,
  type ModuleDrillMode,
} from '../../utils/moduleRoutes';
import ProgressOverview from './ProgressOverview';
import ProgressReplay from './ProgressReplay';
import RecentTrainingPanel from './RecentTrainingPanel';
import Leaderboard from '../achievement/Leaderboard';
import { Button } from '@/shared/components/ui/button';

/**
 * ProgressPage — 进度中心（三分区）。
 *
 * 概览 / 回放 / 排行三个视图共用一条地址参数 `?tab=overview|replay|leaderboard`，
 * 便于从训练枢纽、行程图等处直达某个分区（如弱项分析在 overview）。
 * 排行直接复用本模块既有的 Leaderboard；手牌库与理论复习属其他模块，只给链接不嵌入。
 */

type ProgressTab = 'overview' | 'replay' | 'leaderboard';

const TAB_KEYS: Record<ProgressTab, string> = {
  overview: 'progress.tabs.overview',
  replay: 'progress.tabs.replay',
  leaderboard: 'progress.tabs.leaderboard',
};

const TABS: readonly ProgressTab[] = ['overview', 'replay', 'leaderboard'];

function normalizeTab(raw: string | null): ProgressTab {
  if (raw === null) return 'overview';
  return TABS.find((tab) => tab === raw) ?? 'overview';
}

function parseFocusModule(raw: string | null): TrainingModuleId | null {
  return TRAINING_MODULE_IDS.find((module) => module === raw) ?? null;
}

function parseDrillMode(raw: string | null): ModuleDrillMode | null {
  return DRILL_MODES.find((mode) => mode === raw) ?? null;
}

export default function ProgressPage() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const recordsLoaded = useProgressStore((s) => s.recordsLoaded);
  const tabRefs = useRef<Partial<Record<ProgressTab, HTMLButtonElement | null>>>({});
  const pendingTabFocus = useRef<ProgressTab | null>(null);
  const [handledFocusModule, setHandledFocusModule] = useState<TrainingModuleId | null>(null);
  const focusModule = parseFocusModule(searchParams.get('focus'));
  const activeTab = normalizeTab(searchParams.get('tab'));
  const fromMode = parseDrillMode(searchParams.get('fromMode'));
  const backMode = fromMode ?? (focusModule ? MODULE_DRILL_MODES[focusModule] : null);
  const autoFocusModule = activeTab === 'overview' && focusModule !== null && handledFocusModule !== focusModule;
  const handleFocusModuleHandled = useCallback((module: TrainingModuleId) => {
    setHandledFocusModule(module);
  }, []);

  useEffect(() => {
    if (focusModule === null) setHandledFocusModule(null);
  }, [focusModule]);

  const selectTab = useCallback(
    (tab: ProgressTab) => {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.set('tab', tab);
      setSearchParams(nextParams, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  useLayoutEffect(() => {
    const pending = pendingTabFocus.current;
    if (!pending) return;
    tabRefs.current[pending]?.focus();
    pendingTabFocus.current = null;
  }, [activeTab]);

  const handleTabKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, tab: ProgressTab) => {
      const currentIndex = TABS.indexOf(tab);
      let nextIndex: number;
      switch (event.key) {
        case 'ArrowRight':
          nextIndex = (currentIndex + 1) % TABS.length;
          break;
        case 'ArrowLeft':
          nextIndex = (currentIndex - 1 + TABS.length) % TABS.length;
          break;
        case 'Home':
          nextIndex = 0;
          break;
        case 'End':
          nextIndex = TABS.length - 1;
          break;
        default:
          return;
      }

      event.preventDefault();
      const nextTab = TABS[nextIndex];
      if (!nextTab) return;
      if (focusModule) handleFocusModuleHandled(focusModule);
      pendingTabFocus.current = nextTab;
      selectTab(nextTab);
    },
    [selectTab, focusModule, handleFocusModuleHandled],
  );

  return (
    <div className="min-h-full">
      <div className="py-4 space-y-4">
        {/* 顶栏 H1 已显示页名，内容区仅保留副标语 */}
        <motion.p
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={transitionSlow}
          className="m-0 text-sm text-[var(--ivory-dim)]"
        >
          {t('progress.subtitle')}
        </motion.p>

        {focusModule && backMode ? (
          <BackLink
            to={buildDrillHubPath(backMode)}
            label={t('progress.moduleStats.backToDrill')}
            variant="pill"
          />
        ) : null}

        {/* APG tabs：仅选中项进入 Tab 顺序，方向键切换并移动焦点。 */}
        <div
          role="tablist"
          aria-label={t('progress.tabs.ariaLabel')}
          className="flex gap-1 rounded-md border border-[var(--walnut-border)] bg-[var(--walnut-raised)]/60 p-1"
        >
          {TABS.map((tab) => {
            const active = tab === activeTab;
            return (
              <Button variant="bare"
                key={tab}
                ref={(node) => {
                  if (node) tabRefs.current[tab] = node;
                  else tabRefs.current[tab] = null;
                }}
                type="button"
                role="tab"
                id={`progress-tab-${tab}`}
                aria-selected={active}
                aria-controls="progress-tabpanel"
                tabIndex={active ? 0 : -1}
                onClick={(event) => {
                  pendingTabFocus.current = null;
                  if (focusModule) handleFocusModuleHandled(focusModule);
                  event.currentTarget.focus();
                  selectTab(tab);
                }}
                onKeyDown={(event) => handleTabKeyDown(event, tab)}
                className={cn(
                  'flex-1 min-h-11 rounded px-3 py-2 text-sm font-medium transition-colors',
                  FOCUS_RING,
                  active
                    ? 'bg-[var(--brass-fill)] text-[var(--brass-fill-ink)] font-semibold'
                    : 'text-[var(--ivory-dim)] hover:text-[var(--ivory)]',
                )}
              >
                {t(TAB_KEYS[tab])}
              </Button>
            );
          })}
        </div>

        <div
          role="tabpanel"
          id="progress-tabpanel"
          aria-labelledby={`progress-tab-${activeTab}`}
          className="space-y-4"
        >
          {!recordsLoaded ? (
            <div role="status" aria-live="polite" className="min-h-80">
              <span className="sr-only">{t('progress.loading')}</span>
              <div aria-hidden="true">
                <ComponentSkeleton />
              </div>
            </div>
          ) : (
            <>
              {activeTab === 'overview' ? (
                <ProgressOverview
                  focusModule={focusModule}
                  autoFocusModule={autoFocusModule}
                  onFocusModuleHandled={handleFocusModuleHandled}
                />
              ) : null}

              {activeTab === 'replay' ? (
                <>
                  <ProgressReplay />
                  {/* 手牌库属 hand-history 模块：只做入口链接，不嵌入其组件 */}
                  <RecentTrainingPanel />
                </>
              ) : null}

              {activeTab === 'leaderboard' ? <Leaderboard /> : null}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
