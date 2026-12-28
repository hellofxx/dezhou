import { lazy, Suspense, useEffect, useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useHandHistoryStore } from '../store';
import { formatDate } from '../utils/handNotation';
import { calculateHeroStats } from '../utils/handStats';
import { Trash2, Upload, Search, ChartColumn, List, CircleAlert, ClipboardList } from 'lucide-react';
import { EmptyState } from '@/shared/components/feedback/EmptyState';
import { ComponentSkeleton } from '@/shared/components/feedback/LoadingState';
import { Button } from '@/shared/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog';
import { Input } from '@/shared/components/ui/input';
import { NativeSelect } from '@/shared/components/ui/select';

const LazyHandStatsPanel = lazy(() =>
  import('./HandStatsPanel').then((mod) => ({ default: mod.HandStatsPanel })),
);

const MIN_HANDS_FOR_STATS = 20;

export default function HandHistoryList() {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { hands, filter, setFilter, getFilteredHands, deleteHand, clearAll, loaded, loadFromDB, dbError } = useHandHistoryStore();
  const [confirmClear, setConfirmClear] = useState(false);
  const [activeTab, setActiveTab] = useState<'list' | 'stats'>('list');
  const [heroName, setHeroName] = useState('');

  useEffect(() => {
    if (!loaded) loadFromDB();
  }, [loaded, loadFromDB]);

  // Auto-detect hero name：优先解析器记录的 heroPlayerId（"Dealt to" 玩家），
  // 旧数据无该字段时回退「第一个有底牌的玩家」启发式（hero 弃牌局可能选中对手）
  useEffect(() => {
    if (!heroName && hands.length > 0) {
      for (const hand of hands) {
        const heroPlayer = hand.heroPlayerId !== undefined
          ? hand.players[hand.heroPlayerId]
          : hand.players.find(p => p.holeCards);
        if (heroPlayer) {
          setHeroName(heroPlayer.name);
          break;
        }
      }
    }
  }, [hands, heroName]);

  const filteredHands = getFilteredHands();

  const stats = useMemo(() => {
    if (!heroName || hands.length < MIN_HANDS_FOR_STATS) return null;
    return calculateHeroStats(hands, heroName);
  }, [hands, heroName]);

  return (
    <div className="py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="font-numeric text-3xs uppercase tracking-[0.2em] text-[var(--brass-text)]">
            {t('handHistory.list.eyebrow')}
          </p>
          <h2 className="font-display text-[22px] tracking-wide text-[var(--ivory)]">{t('handHistory.list.pageTitle')}</h2>
          <p className="text-sm text-[var(--ivory-muted)] mt-1 font-numeric">
            {t('handHistory.list.importedCount', { count: hands.length })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={hands.length === 0 ? 'secondary' : 'default'}
            onClick={() => navigate('/hand-history/import')}
            className="gap-2 font-display"
          >
            <Upload size={16} />
            {t('handHistory.list.import')}
          </Button>
          {hands.length > 0 && (
            <Button
              variant="destructive"
              onClick={() => setConfirmClear(true)}
              className="gap-2 px-3 py-2 font-display"
            >
              <Trash2 size={16} />
              {t('handHistory.list.clearAll')}
            </Button>
          )}
        </div>
      </div>

      {/* IndexedDB 错误提示：dbError 存类型 key，渲染时翻译（语言切换自动刷新） */}
      {dbError && (
        <div className="mb-6 flex items-start gap-2 rounded-lg border border-[var(--clay)]/40 bg-[var(--clay)]/10 px-4 py-3 text-sm text-[var(--clay-text)]">
          <CircleAlert size={16} className="shrink-0 mt-0.5" />
          <span>{t(`handHistory.dbError.${dbError}`)}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 mb-6">
        <Button variant="bare"
          onClick={() => setActiveTab('list')}
          aria-pressed={activeTab === 'list'}
          className={`pill ${activeTab === 'list' ? 'active' : ''}`}
        >
          <List size={14} className="inline mr-1" />
          {t('handHistory.list.tabsHands')}
        </Button>
        <Button variant="bare"
          onClick={() => setActiveTab('stats')}
          aria-pressed={activeTab === 'stats'}
          className={`pill ${activeTab === 'stats' ? 'active' : ''}`}
        >
          <ChartColumn size={14} className="inline mr-1" />
          {t('handHistory.list.tabsStats')}
        </Button>
      </div>

      {/* Stats Tab */}
      {activeTab === 'stats' && (
        <div>
          {hands.length < MIN_HANDS_FOR_STATS ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="w-16 h-16 rounded-full bg-[var(--walnut-raised)]/40 flex items-center justify-center mb-4">
                <ChartColumn size={24} className="text-[var(--ivory-muted)]" />
              </div>
              <p className="text-sm text-[var(--ivory-dim)] font-display mb-1">{t('handHistory.list.statsInsufficientTitle')}</p>
              <p className="text-xs text-[var(--ivory-muted)]">
                {t('handHistory.list.statsInsufficientDesc', { min: MIN_HANDS_FOR_STATS, count: hands.length })}
              </p>
            </div>
          ) : !heroName ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <p className="text-sm text-[var(--ivory-dim)] font-display mb-2">{t('handHistory.list.heroNotFoundTitle')}</p>
              <p className="text-xs text-[var(--ivory-muted)]">{t('handHistory.list.heroNotFoundDesc')}</p>
            </div>
          ) : stats ? (
            <Suspense fallback={<ComponentSkeleton />}>
              <LazyHandStatsPanel stats={stats} />
            </Suspense>
          ) : null}
        </div>
      )}

      {/* List Tab */}
      {activeTab === 'list' && (
        <>
          {/* Filters */}
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <div className="flex-1 min-w-50 relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ivory-muted)]" />
              <Input
                type="text"
                aria-label={t('handHistory.list.searchPlaceholder')}
                value={filter.search}
                onChange={(e) => setFilter({ search: e.target.value })}
                placeholder={t('handHistory.list.searchPlaceholder')}
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-[var(--walnut-raised)]/40 border border-[var(--walnut-border)] text-sm text-[var(--ivory)] placeholder:text-[var(--ivory-muted)] focus:outline-none focus:border-[var(--brass)]/50"
              />
            </div>
            <NativeSelect
              aria-label={t('handHistory.list.siteFilterAria')}
              value={filter.site ?? ''}
              onChange={(e) => setFilter({ site: e.target.value || undefined })}
              className="shrink-0 px-3 py-2 rounded-lg bg-[var(--walnut-raised)]/40 border border-[var(--walnut-border)] text-sm text-[var(--ivory)] focus:outline-none"
            >
              <option value="">{t('handHistory.list.allSites')}</option>
              <option value="pokerstars">PokerStars</option>
              <option value="ggpoker">GGPoker</option>
              <option value="partypoker">PartyPoker</option>
              <option value="manual">Manual</option>
            </NativeSelect>
            <NativeSelect
              aria-label={t('handHistory.list.sortFilterAria')}
              value={filter.sortBy}
              onChange={(e) => setFilter({ sortBy: e.target.value as 'date' | 'pot' | 'site' })}
              className="shrink-0 px-3 py-2 rounded-lg bg-[var(--walnut-raised)]/40 border border-[var(--walnut-border)] text-sm text-[var(--ivory)] focus:outline-none"
            >
              <option value="date">{t('handHistory.list.sortByDate')}</option>
              <option value="pot">{t('handHistory.list.sortByPot')}</option>
              <option value="site">{t('handHistory.list.sortBySite')}</option>
            </NativeSelect>
          </div>

          {/* Hand list */}
          {filteredHands.length === 0 ? (
            hands.length === 0 ? (
              <EmptyState
                icon={<ClipboardList size={24} aria-hidden="true" />}
                title={t('handHistory.list.emptyTitle')}
                description={t('handHistory.list.emptyDesc')}
                action={{ label: t('handHistory.list.emptyAction'), onClick: () => navigate('/hand-history/import') }}
              />
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="w-16 h-16 rounded-full bg-[var(--walnut-raised)]/40 flex items-center justify-center mb-4">
                  <Search size={24} className="text-[var(--ivory-muted)]" />
                </div>
                <p className="text-sm text-[var(--ivory-muted)]">{t('handHistory.list.noMatch')}</p>
              </div>
            )
          ) : (
            <div className="panel p-2 space-y-1">
              {filteredHands.map((hand) => (
                <div
                  key={hand.id}
                  className="hh-item group relative flex items-center justify-between"
                >
                  {/* 行内含删除按钮，不能整体包链路（交互嵌套非法）：
                      行主体 Link 用 after 覆盖整行点击区，删除按钮以 z-10 浮在其上。 */}
                  <Link
                    to={`/hand-history/${hand.id}`}
                    className="flex min-w-0 flex-1 items-center justify-between after:absolute after:inset-0"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-numeric px-2 py-0.5 rounded bg-[var(--walnut-raised)]/60 text-[var(--ivory-muted)]">
                          {hand.site}
                        </span>
                        <span className="text-sm font-display font-medium text-[var(--ivory)] truncate">
                          {t('handHistory.list.handNumber', { number: hand.handNumber })}
                        </span>
                      </div>
                      <div className="text-xs text-[var(--ivory-muted)] font-numeric">
                        {hand.gameType} · ${hand.stakes.smallBlind}/${hand.stakes.bigBlind} · {hand.players.length} {t('handHistory.list.players')} · {formatDate(hand.timestamp, i18n.language)}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 ml-4">
                      <div className="text-right">
                        <div className="text-sm font-bold text-[var(--brass-bright)] font-numeric">${hand.pot.toFixed(2)}</div>
                        {hand.winner && (
                          <div className="text-[11px] text-[var(--ivory-muted)] truncate max-w-40">
                            {t('handHistory.list.wonBy', { name: hand.players[hand.winner.playerId]?.name ?? '?' })}
                          </div>
                        )}
                      </div>
                    </div>
                  </Link>
                  <Button variant="bare"
                    onClick={() => { deleteHand(hand.id); }}
                    aria-label={t('common.ui.delete')}
                    className="relative z-10 ml-3 min-h-11 min-w-11 flex items-center justify-center rounded-lg text-[var(--ivory-muted)]/70 hover:text-[var(--clay-text)] hover:bg-[var(--clay)]/10 transition-all"
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Confirm clear dialog */}
      <Dialog open={confirmClear} onOpenChange={setConfirmClear}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{t('handHistory.list.confirmClearTitle')}</DialogTitle>
            <DialogDescription>
              {t('handHistory.list.confirmClearDesc', { count: hands.length })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" size="sm" onClick={() => setConfirmClear(false)}>
              {t('handHistory.list.cancel')}
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => {
                clearAll();
                setConfirmClear(false);
              }}
            >
              {t('handHistory.list.deleteAll')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
