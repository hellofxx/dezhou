import { motion } from 'framer-motion';
import { cn } from '@/shared/utils/cn';
// UI-01: 动效单源 — 统一使用 motion.ts 预设，禁止内联 duration/ease 字面量
import { transitionStandard } from '@/shared/utils/motion';

// ===== 倒计时圆环组件 =====
export function CountdownRing({ timeRemaining, timeLimit, isPressure }: { timeRemaining: number; timeLimit: number; isPressure: boolean }) {
  const size = isPressure ? 72 : 56;
  const strokeWidth = isPressure ? 6 : 5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = timeLimit > 0 ? timeRemaining / timeLimit : 1;

  const getColor = () => {
    if (progress > 0.5) return 'var(--success)';
    if (progress > 0.2) return 'var(--warning)';
    return 'var(--danger)';
  };

  const strokeDashoffset = circumference * (1 - progress);
  const isCritical = progress <= 0.2 && timeRemaining > 0;

  return (
    <div className={cn('relative inline-flex items-center justify-center', isCritical && 'animate-pulse')}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--progress-track)" strokeWidth={strokeWidth} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={getColor()}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          animate={{ strokeDashoffset, stroke: getColor() }}
          transition={transitionStandard}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className={cn('font-bold tabular-nums', isPressure ? 'text-xl' : 'text-base')} style={{ color: getColor() }}>
          {Math.ceil(timeRemaining)}
        </span>
      </div>
    </div>
  );
}
