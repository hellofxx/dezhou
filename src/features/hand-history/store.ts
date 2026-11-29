import { create } from 'zustand';
import { ActionType } from '@/shared/types/action';
import type { PlayerAction } from '@/shared/types/action';
import type { HandHistory, ReplayState, HandFilter } from './types';
import { clearDeviationCache } from './utils/gtoDeviation';
import {
  clearHandHistoryRecords,
  deleteHandHistoryRecord,
  putHandHistoryRecords,
  readAllHandHistoryRecords,
} from '@/shared/stores/handHistoryDatabase';

// ─── trainingEvents.emit 说明 ─────────────────────────────
// hand-history 是手牌复盘分析工具（导入/回放/统计），非答题训练模块，
// 没有 quiz/practice 形式的训练结果，因此不适合 emit TrainingRecord。
// AGENTS.md 中标注的"存量缺口"在此说明：hand-history 属于豁免模块。

/**
 * IndexedDB 错误类型标识（存 key 而非翻译字符串——UI 渲染时经
 * t(`handHistory.dbError.${type}`) 翻译，语言切换后错误提示自动刷新）。
 * 与 src/i18n/locales/{zh,en}/handHistory.json 的 dbError.* 一一对应。
 */
export type DBErrorType = 'quotaExceeded' | 'unavailable' | 'generic';

function classifyDBError(err: unknown): DBErrorType {
  const msg = err instanceof DOMException ? err.message : '';
  const name = err instanceof DOMException ? err.name : '';
  if (name === 'QuotaExceededError' || msg.includes('quota')) {
    return 'quotaExceeded';
  }
  if (name === 'InvalidStateError' || name === 'AbortError') {
    return 'unavailable';
  }
  if (err instanceof TypeError || name === 'SecurityError') {
    return 'unavailable';
  }
  return 'generic';
}

// ─── Store ────────────────────────────────────────────────
interface HandHistoryStore {
  hands: HandHistory[];
  currentHand: HandHistory | null;
  replayState: ReplayState;
  filter: HandFilter;
  loaded: boolean;
  dbError: DBErrorType | null;

  // Data management
  loadFromDB: () => Promise<void>;
  addHands: (hands: HandHistory[]) => Promise<void>;
  deleteHand: (id: string) => Promise<void>;
  clearAll: () => Promise<void>;

  // Replay control
  setCurrentHand: (hand: HandHistory) => void;
  startReplay: () => void;
  pauseReplay: () => void;
  nextAction: () => void;
  prevAction: () => void;
  jumpToStreet: (street: 'preflop' | 'flop' | 'turn' | 'river' | 'showdown') => void;
  jumpToAction: (street: ReplayState['currentStreet'], actionIndex: number) => void;
  setPlaybackSpeed: (speed: number) => void;

  // Annotations
  addAnnotation: (handId: string, key: string, note: string) => Promise<void>;

  // Filter
  setFilter: (filter: Partial<HandFilter>) => void;
  getFilteredHands: () => HandHistory[];
}

const INITIAL_REPLAY: ReplayState = {
  currentStreet: 'preflop',
  currentActionIndex: 0,
  isPlaying: false,
  playbackSpeed: 1,
  visibleCards: [],
  playerStacks: [],
  currentPot: 0,
};

function computeReplayState(hand: HandHistory, street: ReplayState['currentStreet'], actionIdx: number): ReplayState {
  const stacks = hand.players.map(p => p.stack);
  let pot = 0;
  const visibleCards: typeof hand.board = [];

  // Preflop: track blinds
  const preflopActions = hand.streets.preflop;

  // HH-020：PlayerAction.amount 统一语义为「to 金额」（本街该玩家累计总投注额）。
  // 每街按玩家追踪已投入；对每个扣款动作仅扣减 delta = max(0, to - 已投入)，
  // 避免「先 call 再 raise to」把 raise 的 to 总额重复扣减（原实现直接把 to 全额扣掉）。
  const processActions = (actions: PlayerAction[], limit: number): void => {
    const streetInvested = new Array<number>(stacks.length).fill(0);
    for (let i = 0; i < limit; i++) {
      const a = actions[i]!;
      if (a.type === ActionType.Call || a.type === ActionType.Raise || a.type === ActionType.AllIn) {
        const to = a.amount ?? 0;
        const prev = streetInvested[a.playerIndex] ?? 0;
        const delta = Math.max(0, to - prev);
        streetInvested[a.playerIndex] = Math.max(prev, to);
        stacks[a.playerIndex] = (stacks[a.playerIndex] ?? 0) - delta;
        pot += delta;
      }
    }
  };

  processActions(preflopActions, street === 'preflop' ? Math.min(actionIdx, preflopActions.length) : preflopActions.length);

  // Flop
  if (street !== 'preflop') {
    visibleCards.push(...hand.streets.flop.cards);
    const flopActions = hand.streets.flop.actions;
    processActions(flopActions, street === 'flop' ? Math.min(actionIdx, flopActions.length) : flopActions.length);
  }

  // Turn
  if (street === 'turn' || street === 'river' || street === 'showdown') {
    visibleCards.push(...hand.streets.turn.cards);
    const turnActions = hand.streets.turn.actions;
    processActions(turnActions, street === 'turn' ? Math.min(actionIdx, turnActions.length) : turnActions.length);
  }

  // River
  if (street === 'river' || street === 'showdown') {
    visibleCards.push(...hand.streets.river.cards);
    const riverActions = hand.streets.river.actions;
    processActions(riverActions, street === 'river' ? Math.min(actionIdx, riverActions.length) : riverActions.length);
  }

  if (street === 'showdown') {
    visibleCards.push(...hand.board.filter(c => !visibleCards.some(v => v.rank === c.rank && v.suit === c.suit)));
  }

  return {
    currentStreet: street,
    currentActionIndex: actionIdx,
    isPlaying: false,
    playbackSpeed: 1,
    visibleCards,
    playerStacks: stacks,
    currentPot: pot,
  };
}

function getCurrentActions(hand: HandHistory, street: ReplayState['currentStreet']): number {
  switch (street) {
    case 'preflop': return hand.streets.preflop.length;
    case 'flop': return hand.streets.flop.actions.length;
    case 'turn': return hand.streets.turn.actions.length;
    case 'river': return hand.streets.river.actions.length;
    case 'showdown': return 0;
  }
}

export const useHandHistoryStore = create<HandHistoryStore>((set, get) => ({
  hands: [],
  currentHand: null,
  replayState: { ...INITIAL_REPLAY },
  filter: { search: '', sortBy: 'date' },
  loaded: false,
  dbError: null,

  loadFromDB: async () => {
    try {
      const hands = await readAllHandHistoryRecords<HandHistory>();
      set({ hands, loaded: true, dbError: null });
    } catch (err: unknown) {
      set({ loaded: true, dbError: classifyDBError(err) });
    }
  },

  addHands: async (hands) => {
    try {
      const existingIds = new Set(get().hands.map(h => h.id));
      const newHands = hands.filter(h => !existingIds.has(h.id));
      if (newHands.length === 0) return;
      await putHandHistoryRecords(newHands);
      set((state) => ({ hands: [...state.hands, ...newHands], dbError: null }));
    } catch (err: unknown) {
      set({ dbError: classifyDBError(err) });
    }
  },

  deleteHand: async (id) => {
    try {
      await deleteHandHistoryRecord(id);
      // P1 fix: 删除牌局后同步清空偏差分析缓存，避免重导入同 id 显示陈旧数据
      clearDeviationCache();
      set((state) => ({ hands: state.hands.filter(h => h.id !== id), dbError: null }));
    } catch (err: unknown) {
      set({ dbError: classifyDBError(err) });
    }
  },

  clearAll: async () => {
    try {
      await clearHandHistoryRecords();
      // P1 fix: 清空全部牌局时同步清空偏差分析缓存
      clearDeviationCache();
      set({ hands: [], dbError: null });
    } catch (err: unknown) {
      set({ dbError: classifyDBError(err) });
    }
  },

  setCurrentHand: (hand) => {
    const replayState = computeReplayState(hand, 'preflop', 0);
    set({ currentHand: hand, replayState });
  },

  startReplay: () => {
    set((state) => ({
      replayState: { ...state.replayState, isPlaying: true },
    }));
  },

  pauseReplay: () => {
    set((state) => ({
      replayState: { ...state.replayState, isPlaying: false },
    }));
  },

  nextAction: () => {
    const { currentHand, replayState } = get();
    if (!currentHand) return;

    const { currentStreet, currentActionIndex } = replayState;
    const totalActions = getCurrentActions(currentHand, currentStreet);

    if (currentActionIndex < totalActions) {
      const newState = computeReplayState(currentHand, currentStreet, currentActionIndex + 1);
      newState.isPlaying = replayState.isPlaying;
      newState.playbackSpeed = replayState.playbackSpeed;
      set({ replayState: newState });
    } else {
      // Move to next street
      const streetOrder: ReplayState['currentStreet'][] = ['preflop', 'flop', 'turn', 'river', 'showdown'];
      const idx = streetOrder.indexOf(currentStreet);
      if (idx < streetOrder.length - 1) {
        const nextStreet = streetOrder[idx + 1]!;
        const newState = computeReplayState(currentHand, nextStreet, 0);
        newState.isPlaying = replayState.isPlaying;
        newState.playbackSpeed = replayState.playbackSpeed;
        set({ replayState: newState });
      } else {
        set((state) => ({
          replayState: { ...state.replayState, isPlaying: false },
        }));
      }
    }
  },

  prevAction: () => {
    const { currentHand, replayState } = get();
    if (!currentHand) return;

    const { currentStreet, currentActionIndex } = replayState;

    if (currentActionIndex > 0) {
      const newState = computeReplayState(currentHand, currentStreet, currentActionIndex - 1);
      newState.isPlaying = replayState.isPlaying;
      newState.playbackSpeed = replayState.playbackSpeed;
      set({ replayState: newState });
    } else {
      const streetOrder: ReplayState['currentStreet'][] = ['preflop', 'flop', 'turn', 'river', 'showdown'];
      const idx = streetOrder.indexOf(currentStreet);
      if (idx > 0) {
        const prevStreet = streetOrder[idx - 1]!;
        const totalActions = getCurrentActions(currentHand, prevStreet);
        const newState = computeReplayState(currentHand, prevStreet, totalActions);
        newState.isPlaying = replayState.isPlaying;
        newState.playbackSpeed = replayState.playbackSpeed;
        set({ replayState: newState });
      }
    }
  },

  jumpToStreet: (street) => {
    const { currentHand, replayState } = get();
    if (!currentHand) return;
    const newState = computeReplayState(currentHand, street, 0);
    newState.isPlaying = false;
    newState.playbackSpeed = replayState.playbackSpeed;
    set({ replayState: newState });
  },

  jumpToAction: (street, actionIndex) => {
    const { currentHand, replayState } = get();
    if (!currentHand) return;
    const totalActions = getCurrentActions(currentHand, street);
    const clamped = Math.max(0, Math.min(actionIndex, totalActions));
    const newState = computeReplayState(currentHand, street, clamped);
    newState.isPlaying = false;
    newState.playbackSpeed = replayState.playbackSpeed;
    set({ replayState: newState });
  },

  setPlaybackSpeed: (speed) => {
    set((state) => ({
      replayState: { ...state.replayState, playbackSpeed: speed },
    }));
  },

  addAnnotation: async (handId, key, note) => {
    const hand = get().hands.find(h => h.id === handId);
    if (!hand) return;
    // 空批注视为删除该 key（此前空值被直接忽略，已保存批注无法清除）
    const annotations = { ...hand.annotations };
    if (note.trim()) {
      annotations[key] = note;
    } else {
      delete annotations[key];
    }
    const updated = { ...hand, annotations };
    try {
      await putHandHistoryRecords([updated]);
      set((state) => ({
        hands: state.hands.map(h => h.id === handId ? updated : h),
        currentHand: state.currentHand?.id === handId ? updated : state.currentHand,
        dbError: null,
      }));
    } catch (err: unknown) {
      set({ dbError: classifyDBError(err) });
    }
  },

  setFilter: (filter) => {
    set((state) => ({ filter: { ...state.filter, ...filter } }));
  },

  getFilteredHands: () => {
    const { hands, filter } = get();
    let result = [...hands];

    if (filter.search) {
      const q = filter.search.toLowerCase();
      result = result.filter(h =>
        h.handNumber.toLowerCase().includes(q) ||
        h.players.some(p => p.name.toLowerCase().includes(q)) ||
        h.site.toLowerCase().includes(q)
      );
    }

    if (filter.site) {
      result = result.filter(h => h.site === filter.site);
    }

    if (filter.dateFrom) {
      result = result.filter(h => h.timestamp >= filter.dateFrom!);
    }

    if (filter.dateTo) {
      result = result.filter(h => h.timestamp <= filter.dateTo!);
    }

    // HH-09：显式数值判断（minPot=0 也应被识别为「任意底池」，避免 truthiness 语义模糊）
    if (typeof filter.minPot === 'number' && filter.minPot > 0) {
      result = result.filter(h => h.pot >= filter.minPot!);
    }

    result = result.toSorted((a, b) => {
      switch (filter.sortBy) {
        case 'date': return b.timestamp - a.timestamp;
        case 'pot': return b.pot - a.pot;
        case 'site': return a.site.localeCompare(b.site);
        default: return 0;
      }
    });

    return result;
  },
}));
