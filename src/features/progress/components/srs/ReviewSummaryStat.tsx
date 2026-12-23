interface ReviewSummaryStatProps {
  label: string;
  value: string;
  accent?: 'green' | 'brass';
}

/** 复习完成总结的统计格：数值 accent 只影响展示，不承载调度。 */
export default function ReviewSummaryStat({ label, value, accent }: ReviewSummaryStatProps) {
  const valueColor =
    accent === 'green'
      ? 'text-[var(--poker-success)]'
      : accent === 'brass'
        ? 'text-[var(--brass-bright)]'
        : 'text-[var(--ivory)]';
  return (
    <div className="flex flex-col items-center gap-1 p-2 rounded-lg bg-[var(--walnut-raised)]/30 border border-[var(--walnut-border)]/40">
      <div className="text-[11px] uppercase tracking-wider text-[var(--ivory-muted)]">{label}</div>
      <div className={`font-numeric text-xl ${valueColor}`}>{value}</div>
    </div>
  );
}
