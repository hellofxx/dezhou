import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Lock } from 'lucide-react';
import { ProgressBar } from '@/shared/components/data-display/ProgressBar';
import { FOCUS_RING } from '@/shared/components/ui/focusRing';
import { SectionLabel } from '@/shared/components/layout/SectionLabel';
import { academyMapFrom, hubFrom } from '@/shared/utils/courseBack';
import type { LocalBranchSummary } from '../../utils/localTrackGate';

/** 枢纽本土低级别盈利路径独立分支卡（不计入四段 / L7 核心完成度） */
export default function CourseLocalBranchCard({ summary }: { summary: LocalBranchSummary }) {
  const { t } = useTranslation();
  const percent = summary.total > 0 ? Math.round((summary.done / summary.total) * 100) : 0;
  return (
    <section className="panel p-4" aria-labelledby="course-local-branch-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <SectionLabel as="h2" id="course-local-branch-title">
            {t('academy.courseHub.localBranch.title')}
          </SectionLabel>
          <p className="m-0 mt-1 text-xs text-[var(--ivory-muted)]">
            {t('academy.courseHub.localBranch.desc')}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-numeric text-xs text-[var(--brass-text)]">
            {t('academy.courseHub.localBranch.progress', {
              done: summary.done,
              total: summary.total,
            })}
          </span>
          {summary.unlocked && summary.nextLessonId ? (
            <Link
              to={`/lesson/${summary.nextLessonId}`}
              state={hubFrom()}
              className={`inline-flex min-h-11 items-center rounded-md border border-[var(--brass)]/50 bg-[var(--brass-glow)] px-3 text-xs font-semibold text-[var(--ivory)] transition-colors hover:border-[var(--brass)] ${FOCUS_RING}`}
            >
              {t('academy.courseHub.localBranch.cta')}
            </Link>
          ) : summary.unlocked ? (
            <Link
              to="/academy/tracks?track=track-local-cn"
              state={academyMapFrom()}
              className={`inline-flex min-h-11 items-center text-xs text-[var(--brass-text)] underline underline-offset-2 ${FOCUS_RING}`}
            >
              {t('academy.courseHub.localBranch.allDone')}
            </Link>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs text-[var(--ivory-muted)]">
              <Lock size={14} aria-hidden="true" />
              {t('academy.courseHub.localBranch.locked')}
            </span>
          )}
        </div>
      </div>
      <div className="mt-3">
        <ProgressBar value={percent} size="sm" />
      </div>
    </section>
  );
}
