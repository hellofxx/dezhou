import { useCallback, useLayoutEffect, useRef } from 'react';
import type { KeyboardEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { transitionSlow } from '@/shared/utils/motion';
import { FOCUS_RING } from '@/shared/components/ui/focusRing';
import { BackLink } from '@/shared/components/layout/BackLink';
import { cn } from '@/shared/utils/cn';
import { TRAINING_MODULE_IDS } from '../../utils/moduleWeakness';
import type { TrainingModuleId } from '../../utils/moduleWeakness';
import ProgressOverview from './ProgressOverview';
import ProgressReplay from './ProgressReplay';
import RecentTrainingPanel from './RecentTrainingPanel';
import Leaderboard from '../achievement/Leaderboard';

/**
 * ProgressPage — 进度中心（三分区）。
 *
 * 概览 / 回放 / 排行三个视图共用一条地址参数 `?tab=overview|replay|leaderboard`，
 * 便于从训练枢纽、行程图等处直达某个分区（如弱项分析在 overview）。
 * 排行直接复用本模块既有的 Leaderboard；手牌库与理论复习属其他模块，只给链接不嵌入。
 */

type ProgressTab = 'overview' | 'replay' | 'leaderboard';
type DrillMode = 'range' | 'odds' | 'gto' | 'puzzle';

const DRILL_MODES: readonly DrillMode[] = ['range', 'odds', 'gto', 'puzzle'];
const FOCUS_DRILL_MODES: Record<TrainingModuleId, DrillMode> = {
  'range-trainer': 'range',
  'pot-odds': 'odds',
  'gto-simulator': 'gto',
  'puzzle-trainer': 'puzzle',
};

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

function parseDrillMode(raw: string | null): DrillMode | null {
  return DRILL_MODES.find((mode) => mode === raw) ?? null;
}

export default function ProgressPage() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabRefs = useRef<Partial<Record<ProgressTab, HTMLButtonElement | null>>>({});
  const pendingTabFocus = useRef<ProgressTab | null>(null);
  const handledFocusModule = useRef<TrainingModuleId | null>(null);
  const activeTab = normalizeTab(searchParams.get('tab'));
  const focusModule = parseFocusModule(searchParams.get('focus'));
  const fromMode = parseDrillMode(searchParams.get('fromMode'));
  const backMode = fromMode ?? (focusModule ? FOCUS_DRILL_MODES[focusModule] : null);
  const autoFocusModule = focusModule !== null && handledFocusModule.current !== focusModule;
  const handleFocusModuleHandled = useCallback((module: TrainingModuleId) => {
    handledFocusModule.current = module;
  }, []);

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
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        selectTab(tab);
        return;
      }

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
      if (nextTab === activeTab) {
        tabRefs.current[nextTab]?.focus();
        return;
      }
      pendingTabFocus.current = nextTab;
      selectTab(nextTab);
      tabRefs.current[nextTab]?.focus();
    },
    [activeTab, selectTab],
  );

  return (
    <div className="h-full overflow-auto">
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

        {activeTab === 'overview' && focusModule && backMode ? (
          <BackLink
            to={`/drill?mode=${backMode}`}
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
              <button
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
                onClick={() => selectTab(tab)}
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
              </button>
            );
          })}
        </div>

        <div
          role="tabpanel"
          id="progress-tabpanel"
          aria-labelledby={`progress-tab-${activeTab}`}
          className="space-y-4"
        >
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
        </div>
      </div>
    </div>
  );
}
