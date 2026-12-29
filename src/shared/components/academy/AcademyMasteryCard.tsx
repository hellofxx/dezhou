import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  TriangleAlert,
  ArrowRight,
  CircleCheck,
  CircleDashed,
  Trophy,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/shared/utils/cn';
import { SectionLabel } from '@/shared/components/layout/SectionLabel';
import { Button } from '@/shared/components/ui/button';
import { transitionStandard } from '@/shared/utils/motion';
import type { MasteryState, MasterySummary } from '@/shared/types/academy';

export interface AcademyMasteryLabels {
  mastered: string;
  passing: string;
  needsReview: string;
  untested: string;
  total: string;
}

export interface AcademyMasteryWeakest {
  /** 最弱项显示名（可见 CTA 与可访问名都带上，便于直接认出目标课/章） */
  label: string;
  /** 跳转路由（由各院适配器拼好） */
  route: string;
  /** CTA 动作文案（可不含 label，组件会补齐；已含 label 时不重复拼接） */
  ctaLabel: string;
  /** 最弱项成绩明细（首次 / 最近 / 最佳；只读展示） */
  detail?: string;
  onNavigate: (route: string) => void;
}

export interface AcademyMasteryCardProps {
  title: string;
  subtitle?: string;
  /** 掌握度汇总（首次成绩口径由调用方解析后传入，本卡只展示） */
  summary: MasterySummary;
  labels: AcademyMasteryLabels;
  /** 卡片底部附加区（理论学院把检查点入口放这里） */
  footer?: ReactNode;
  weakest?: AcademyMasteryWeakest;
  /** section 的可访问名（缺省用 title） */
  ariaLabel?: string;
}

/** 四档固定顺序：已掌握 → 通过 → 待复习 → 未测（DESIGN.md §5 色阶：success / brass / terra / walnut） */
const MASTERY_ROW_ORDER: readonly MasteryState[] = ['mastered', 'passing', 'needsReview', 'untested'];

const MASTERY_ROW_STYLE: Record<MasteryState, { icon: LucideIcon; tone: string }> = {
  mastered: {
    icon: Trophy,
    tone: 'bg-[var(--poker-success)]/12 text-[var(--poker-success)]',
  },
  passing: {
    icon: CircleCheck,
    tone: 'bg-[var(--brass-bright)]/12 text-[var(--brass-bright)]',
  },
  needsReview: {
    icon: TriangleAlert,
    tone: 'bg-[var(--poker-terra)]/15 text-[var(--poker-terra-bright)]',
  },
  untested: {
    icon: CircleDashed,
    tone: 'bg-[var(--walnut-raised)] text-[var(--ivory-dim)]',
  },
};

/**
 * 学院掌握度卡（理论章节 / 策略课时共用）。
 *
 * 只读 props：不调用解锁门禁、不写 store（掌握度只展示，不改变解锁）。
 * 统计范围由调用方先收窄（例如理论剔除增补章），本卡不感知业务筛选。
 * 四档顺序固定，长标签与计数各占一端，计数一律 font-numeric。
 * weakest CTA 走 `Button variant="link"`（文本链接语义），尺寸与配色由 className 保留。
 */
export function AcademyMasteryCard({
  title,
  subtitle,
  summary,
  labels,
  footer,
  weakest,
  ariaLabel,
}: AcademyMasteryCardProps) {
  const prefersReducedMotion = useReducedMotion();
  // 可见 CTA 必须带目标名；调用方若已拼好名称（旧 CourseMasteryDualCard 已拼），避免重复。
  const weakestCtaText = weakest
    ? weakest.ctaLabel.includes(weakest.label)
      ? weakest.ctaLabel
      : `${weakest.ctaLabel} · ${weakest.label}`
    : '';

  return (
    <motion.section
      initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={transitionStandard}
      aria-label={ariaLabel ?? title}
    >
      <SectionLabel as="h2" className="mb-2.5 px-1">
        {title}
      </SectionLabel>

      <div className="panel space-y-2.5">
        {subtitle ? (
          <p className="text-xs leading-relaxed text-[var(--ivory-muted)]">{subtitle}</p>
        ) : null}

        <ul className="space-y-2">
          {MASTERY_ROW_ORDER.map((state) => {
            const row = MASTERY_ROW_STYLE[state];
            const Icon = row.icon;
            return (
              <li key={state} data-mastery-state={state} className="flex items-center gap-3">
                <span
                  className={cn(
                    'flex h-7 w-7 shrink-0 items-center justify-center rounded-md',
                    row.tone
                  )}
                  aria-hidden="true"
                >
                  <Icon size={14} />
                </span>
                <span className="min-w-0 flex-1 text-xs text-[var(--ivory-muted)]">
                  {labels[state]}
                </span>
                <span className="font-numeric text-sm text-[var(--ivory)]">{summary[state]}</span>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center gap-3 border-t border-[var(--walnut-border)]/60 pt-1.5">
          <span className="min-w-0 flex-1 text-xs text-[var(--ivory-muted)]">{labels.total}</span>
          <span className="font-numeric text-sm text-[var(--ivory)]">{summary.total}</span>
        </div>

        {weakest ? (
          <Button
            type="button"
            variant="link"
            onClick={() => weakest.onNavigate(weakest.route)}
            aria-label={weakestCtaText}
            className="inline-flex h-auto min-h-11 items-center gap-1.5 rounded-md px-0 py-0 text-xs font-semibold text-[var(--brass-bright)] [&_svg]:size-3.5 hover:underline"
          >
            <span className="min-w-0 truncate">{weakestCtaText}</span>
            <ArrowRight size={14} className="shrink-0" aria-hidden="true" />
          </Button>
        ) : null}

        {weakest?.detail ? (
          <p className="m-0 font-numeric text-[11px] leading-relaxed text-[var(--ivory-muted)]">
            {weakest.detail}
          </p>
        ) : null}

        {footer ? (
          <div className="border-t border-[var(--walnut-border)]/60 pt-1.5">{footer}</div>
        ) : null}
      </div>
    </motion.section>
  );
}
