import type { PlayerAction } from '@/shared/types/action';
import { ActionType } from '@/shared/types/action';
import type { Player } from '../types';

/**
 * Format a player action to human-readable text。
 * HH-020 后 amount 为「to 金额」（本街累计总投注额），故文本展示需还原为可见增量：
 *  - Call：显示增量 `calls $<amount - priorAmount>`（priorAmount 为本街该玩家先前累计投入，缺省 0）
 *  - Raise：显示 to 总额 `raises to $<amount>`
 *  - AllIn：显示总额 `all-in $<amount>`
 */
export function formatAction(action: PlayerAction, players: Player[], priorAmount = 0): string {
  const player = players[action.playerIndex];
  const name = player?.name ?? `Seat ${action.playerIndex + 1}`;

  switch (action.type) {
    case ActionType.Fold:
      return `${name}: folds`;
    case ActionType.Check:
      return `${name}: checks`;
    case ActionType.Call:
      return `${name}: calls $${Math.max(0, (action.amount ?? 0) - priorAmount)}`;
    case ActionType.Raise:
      return `${name}: raises to $${action.amount ?? 0}`;
    case ActionType.AllIn:
      return `${name}: all-in $${action.amount ?? 0}`;
    default:
      return `${name}: ${action.type}`;
  }
}

/** Format date for display（locale 缺省 zh-CN；调用方传 i18n.language 实现语言跟随） */
export function formatDate(timestamp: number, locale = 'zh-CN'): string {
  return new Date(timestamp).toLocaleString(locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}
