import type { ReactNode } from 'react';
import { BackLink } from '@/shared/components/layout/BackLink';

export interface TheoryToolPageShellProps {
  backLabel: string;
  onBack: () => void;
  children: ReactNode;
}

export function TheoryToolPageShell({ backLabel, onBack, children }: TheoryToolPageShellProps) {
  return (
    <div className="h-full overflow-auto">
      <div className="py-6 space-y-5">
        <BackLink onClick={onBack} label={backLabel} variant="pill" />
        {children}
      </div>
    </div>
  );
}
