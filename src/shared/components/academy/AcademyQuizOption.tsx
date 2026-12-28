/**
 * AcademyQuizOption — 单题答题选项（理论 / 策略两院共用）。
 *
 * 四态（idle / correct / wrong / dim）与字母圈、答后图标此前在两院 6 处各写一遍，
 * 其中策略侧缺焦点环、缺 aria-label、缺 44px 触摸目标。收敛到此单源后，
 * 无障碍与视觉口径一次对齐：内置 FOCUS_RING + min-h-11 + aria-label。
 *
 * 零 i18n / 零 router：label、letter、ariaLabel 与 onSelect 由消费者注入。
 * 字母圈可选（理论检查点 / 定级测试不传即不渲染）。
 */
import { CircleCheck, CircleX } from 'lucide-react';
import { FOCUS_RING } from '@/shared/components/ui/focusRing';
import { cn } from '@/shared/utils/cn';

export type QuizOptionState = 'idle' | 'correct' | 'wrong' | 'dim';

export interface AcademyQuizOptionProps {
  /** 选项文案 */
  label: string;
  /** 字母圈文案；缺省不渲染（无字母圈的答题卡） */
  letter?: string;
  /** 作答前 idle；作答后按「正确项 / 选错项 / 未选项」三态覆盖 */
  state: QuizOptionState;
  disabled: boolean;
  onSelect: () => void;
  /** 可访问名称（消费者注入，如 `选项 {{letter}}: {{option}}`） */
  ariaLabel: string;
  className?: string;
}

export function AcademyQuizOption({
  label,
  letter,
  state,
  disabled,
  onSelect,
  ariaLabel,
  className,
}: AcademyQuizOptionProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={disabled}
      aria-label={ariaLabel}
      className={cn(
        'w-full min-h-11 text-left px-4 py-3 rounded-lg border text-sm transition-all duration-200',
        FOCUS_RING,
        state === 'idle' &&
          'border-[var(--walnut-border)] bg-[var(--felt)] hover:border-[var(--brass)]/50 hover:bg-[var(--felt-raised)]/40 text-[var(--ivory-dim)]',
        state === 'correct' &&
          'border-[var(--poker-success)]/50 bg-[var(--poker-success-bg)] text-[var(--poker-success)]',
        state === 'wrong' &&
          'border-[var(--poker-danger)]/50 bg-[var(--poker-danger-bg)] text-[var(--danger-text)]',
        state === 'dim' &&
          'border-[var(--walnut-border)]/50 bg-[var(--felt)]/50 text-[var(--ivory-muted)] opacity-60',
        className,
      )}
    >
      <span className="flex items-center gap-3">
        {letter ? (
          <span className="w-5 h-5 rounded-full border border-current flex items-center justify-center text-[11px] shrink-0 font-numeric">
            {letter}
          </span>
        ) : null}
        <span className="flex-1">{label}</span>
        {state === 'correct' ? (
          <CircleCheck size={16} className="shrink-0" aria-hidden="true" />
        ) : null}
        {state === 'wrong' ? <CircleX size={16} className="shrink-0" aria-hidden="true" /> : null}
      </span>
    </button>
  );
}
