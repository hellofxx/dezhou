/**
 * AcademyStudyRail — 课程学习导轨（理论章节页 / 策略课时页共用）。
 *
 * 两院导轨的头部、进度条、SectionLabel 与条目列表此前各写一份（66 行逐字相同），
 * 差异只在：条目路由与来源 state、标题解析、理论侧补充阅读徽章与尾部链接。
 * 本组件零 i18n / 零 store：路由 `to` 与 `linkState`、文案、徽章与尾部内容全部由消费者注入；
 * 路由状态（useLocation）留在 feature 薄包装，shared 不读 Router 上下文。
 */
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CircleCheck, Lock } from 'lucide-react';
import { cn } from '@/shared/utils/cn';
import { FOCUS_RING } from '@/shared/components/ui/focusRing';
import { ProgressBar } from '@/shared/components/data-display/ProgressBar';
import { SectionLabel } from '@/shared/components/layout/SectionLabel';

export interface AcademyStudyRailItem {
  id: string;
  /** 条目路由（消费者注入，shared 不拼路由） */
  to: string;
  /** 透传给 Link 的 state（来源感知返回用） */
  linkState?: unknown;
  /** 未完成时显示的序号（装饰性，父级 aria-hidden） */
  orderLabel: string;
  title: string;
  done: boolean;
  isCurrent: boolean;
  /** 条目行尾徽章（如理论侧「补充阅读」） */
  badge?: ReactNode;
  /** 不可访问（锁定）条目：只渲染带说明的非链接行，不允许进入 */
  locked?: boolean;
  /** 锁定原因（可读文案，供 aria-label / title 使用；由消费者翻译注入） */
  lockedLabel?: string;
}

export interface AcademyStudyRailProps {
  /** 头部图标 + 级别代号（消费者注入） */
  headerLeading: ReactNode;
  headerTitle: string;
  counterText: ReactNode;
  rightText: ReactNode;
  progressValue: number;
  progressLabel: string;
  sectionLabel: string;
  navAriaLabel: string;
  items: AcademyStudyRailItem[];
  /** 尾部槽：元信息行、词汇表桥、返回入口等 */
  children?: ReactNode;
}

export function AcademyStudyRail({
  headerLeading,
  headerTitle,
  counterText,
  rightText,
  progressValue,
  progressLabel,
  sectionLabel,
  navAriaLabel,
  items,
  children,
}: AcademyStudyRailProps) {
  return (
    <div className="panel p-4">
      <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--brass-text)]">
        {headerLeading}
        <span className="truncate">{headerTitle}</span>
      </p>
      <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-[var(--ivory-muted)]">
        <span className="font-numeric">{counterText}</span>
        <span className="font-numeric">{rightText}</span>
      </div>
      <ProgressBar className="mt-1.5" size="sm" value={progressValue} label={progressLabel} />

      <SectionLabel as="h2" className="mt-4">
        {sectionLabel}
      </SectionLabel>
      <nav aria-label={navAriaLabel} className="mt-2">
        <ol className="space-y-0.5">
          {items.map((item) => (
            <li key={item.id}>
              {item.locked ? (
                // 锁定项不可点：非链接行 + 可读锁定原因（role=note / aria-disabled / title）
                <span
                  role="note"
                  aria-disabled="true"
                  aria-label={item.lockedLabel ? `${item.title} · ${item.lockedLabel}` : item.title}
                  title={item.lockedLabel}
                  className="flex min-h-11 cursor-not-allowed items-center gap-2.5 rounded-md px-2 py-2 text-xs text-[var(--ivory-muted)] saturate-50"
                >
                  <span className="w-4 shrink-0 text-center" aria-hidden="true">
                    {item.done ? (
                      <CircleCheck size={14} className="mx-auto text-[var(--poker-success)]" />
                    ) : (
                      <span className="font-numeric text-[11px]">{item.orderLabel}</span>
                    )}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{item.title}</span>
                  <Lock size={12} className="shrink-0" aria-hidden="true" />
                </span>
              ) : (
                <Link
                  to={item.to}
                  state={item.linkState}
                  aria-current={item.isCurrent ? 'page' : undefined}
                  className={cn(
                    'flex min-h-11 items-center gap-2.5 rounded-md px-2 py-2 text-xs transition-colors',
                    FOCUS_RING,
                    item.isCurrent
                      ? 'bg-[var(--brass-glow)] font-medium text-[var(--brass-text)]'
                      : 'text-[var(--ivory-dim)] hover:bg-[var(--walnut-light)]/40 hover:text-[var(--ivory)]',
                  )}
                >
                  <span className="w-4 shrink-0 text-center" aria-hidden="true">
                    {item.done ? (
                      <CircleCheck size={14} className="mx-auto text-[var(--poker-success)]" />
                    ) : (
                      <span className="font-numeric text-[11px]">{item.orderLabel}</span>
                    )}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{item.title}</span>
                  {item.badge}
                </Link>
              )}
            </li>
          ))}
        </ol>
      </nav>

      {children}
    </div>
  );
}
