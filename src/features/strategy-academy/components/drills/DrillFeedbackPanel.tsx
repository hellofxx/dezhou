// DrillFeedbackPanel — strategy-academy drills 作答反馈面板（feature-local 模板）
//
// 收编 6 个 drill 的「对错底色 + 图标标题 + 正确答案 + 解析 + 下一题」骨架：
// - 对错底色与图标标题此前 6 处逐字重复，差异只在文案 key、正确答案来源与附加标记。
// - 「下一题」统一走 shared `ui/Button`（一级金属族），不再各自手写平铺黄铜按钮。
// - `headerExtra` 承载标签后的附加标记（PotOdds 的正 EV chip）；
//   `header` 整体替换头部（OpponentDrill 的「类型 + 策略」双徽章）。
//
// 归属：单模块（strategy-academy drills）消费，按 P3/P12 留在 feature 内，不进 shared。

import type { ReactNode } from 'react';
import { ArrowRight, CheckCircle2, XCircle } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { cn } from '@/shared/utils/cn';

export interface DrillFeedbackPanelProps {
  isCorrect: boolean;
  explanation: string;
  /** 「下一题 / 查看结果」文案（调用点传 t() 成品串） */
  nextLabel: string;
  onNext: () => void;
  /** 答对标题；传 `header` 时可省 */
  correctLabel?: string;
  /** 答错标题；传 `header` 时可省 */
  wrongLabel?: string;
  /** 答错时追加的「正确答案：…」行 */
  correctAnswerText?: string;
  /** 头部行尾的附加标记 */
  headerExtra?: ReactNode;
  /** 整体替换头部（双徽章等非单标题形态） */
  header?: ReactNode;
}

export function DrillFeedbackPanel({
  isCorrect,
  explanation,
  nextLabel,
  onNext,
  correctLabel,
  wrongLabel,
  correctAnswerText,
  headerExtra,
  header,
}: DrillFeedbackPanelProps) {
  return (
    <div
      className={cn(
        'rounded-lg border p-4',
        isCorrect
          ? 'border-[var(--success)]/40 bg-[var(--success)]/10'
          : 'border-[var(--danger)]/40 bg-[var(--danger)]/10',
      )}
    >
      {header ?? (
        <div className="flex items-center gap-2 mb-2">
          {isCorrect ? (
            <>
              <CheckCircle2 className="w-4 h-4 text-[var(--success)]" aria-hidden="true" />
              {correctLabel ? (
                <span className="text-sm font-bold text-[var(--success)]">{correctLabel}</span>
              ) : null}
            </>
          ) : (
            <>
              <XCircle className="w-4 h-4 text-[var(--danger-text)]" aria-hidden="true" />
              {wrongLabel ? (
                <span className="text-sm font-bold text-[var(--danger-text)]">{wrongLabel}</span>
              ) : null}
              {correctAnswerText ? (
                <span className="text-xs text-[var(--ivory-muted)] ml-2">{correctAnswerText}</span>
              ) : null}
            </>
          )}
          {headerExtra}
        </div>
      )}
      <p className="text-xs text-[var(--ivory-dim)] leading-relaxed">{explanation}</p>
      <div className="flex justify-end mt-3">
        <Button variant="default" onClick={onNext}>
          {nextLabel}
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
