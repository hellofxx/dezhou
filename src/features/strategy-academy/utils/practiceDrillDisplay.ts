import type { QuestionDifficulty } from '../types';

// P2-05: 动作按钮语义分类（题库 action 值多样，精确匹配会让绝大多数选项落入 fallback；按语义关键词归类到 §5.5 平权色阶）
export const ACTION_STYLES: Record<string, string> = {
  Fold: 'action-mini act-fold !px-4 !py-3 !text-sm !font-bold !rounded-lg',
  Call: 'action-mini act-call !px-4 !py-3 !text-sm !font-bold !rounded-lg',
  Raise: 'action-mini act-raise !px-4 !py-3 !text-sm !font-bold !rounded-lg',
  'All-in': 'action-mini act-allin !px-4 !py-3 !text-sm !font-bold !rounded-lg',
  Check: 'action-mini !px-4 !py-3 !text-sm !font-bold !rounded-lg border border-[var(--poker-info)]/50 bg-[var(--poker-info-bg)] text-[var(--poker-info)] hover:bg-[var(--poker-info)]/20',
};

export type ActionKind = 'fold' | 'call' | 'raise' | 'allin' | 'check';

export function classifyActionKind(action: string): ActionKind {
  const a = action.toLowerCase();
  // 英文关键词匹配（与数据层语义对齐）
  if (a.includes('all-in') || a.includes('allin') || a.startsWith('push')) return 'allin';
  if (a.startsWith('fold') || a.startsWith('tank then')) return 'fold';
  if (a.startsWith('call') || a.startsWith('limp')) return 'call';
  if (a.startsWith('check')) return 'check';
  // raise 类（覆盖 bet / squeeze / open / min-raise / overbet / donk / 加注 等）
  if (
    a.startsWith('raise') || a.startsWith('bet') ||
    a.startsWith('squeeze') || a.startsWith('open') ||
    a.startsWith('min-raise') || a.startsWith('overbet') || a.startsWith('donk') ||
    a.includes('raise')
  ) return 'raise';
  // LEGACY: 中文关键词匹配作为数据层迁移前的过渡兼容
  if (a.includes('全下')) return 'allin';
  if (a.startsWith('弃牌')) return 'fold';
  if (a.startsWith('跟注') || a.includes('平跟') || a.startsWith('仅跟注')) return 'call';
  if (a.startsWith('加注') || a.startsWith('下注') || a.includes('价值下注')) return 'raise';
  // 默认退回 raise（最保守分类）
  return 'raise';
}

const ACTION_KIND_STYLES: Record<ActionKind, string> = {
  fold: ACTION_STYLES['Fold']!,
  call: ACTION_STYLES['Call']!,
  raise: ACTION_STYLES['Raise']!,
  allin: ACTION_STYLES['All-in']!,
  check: ACTION_STYLES['Check']!,
};

export function classifyAction(action: string): string {
  return ACTION_KIND_STYLES[classifyActionKind(action)];
}

export const DIFFICULTY_COLORS: Record<QuestionDifficulty, string> = {
  beginner: 'text-[var(--success)]',
  intermediate: 'text-[var(--info)]',
  advanced: 'text-[var(--warning)]',
};

export const DIFFICULTY_ORDER: QuestionDifficulty[] = ['beginner', 'intermediate', 'advanced'];

// P2-03: 难度 pill 常驻样式（12% 透底 + 1px 对应色 30% 边框；文字色沿用 DIFFICULTY_COLORS）
export const DIFFICULTY_PILL_BG: Record<QuestionDifficulty, string> = {
  beginner: 'bg-[var(--poker-success-bg)]',
  intermediate: 'bg-[var(--poker-info-bg)]',
  advanced: 'bg-[var(--warning)]/10',
};

export const DIFFICULTY_PILL_BORDER: Record<QuestionDifficulty, string> = {
  beginner: 'border-[var(--poker-success)]/30',
  intermediate: 'border-[var(--poker-info)]/30',
  advanced: 'border-[var(--warning)]/30',
};
