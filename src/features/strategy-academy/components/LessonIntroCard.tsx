import { useTranslation } from 'react-i18next';
import { ChevronDown, Clock, MapPin, Target } from 'lucide-react';
import type { LessonUnit } from '../types';
import { resolveLessonObjectives } from '../utils/contentKeys';

interface LessonIntroCardProps {
  lessonId: string;
  units: LessonUnit[];
  duration: string;
  /** 学习目标（先行组织者）；未声明或为空时整块不渲染 */
  objectives?: string[];
}

export function LessonIntroCard({
  lessonId,
  units,
  duration,
  objectives,
}: LessonIntroCardProps) {
  const { t } = useTranslation();

  const totalSections = units.length;
  const hasObjectives = objectives !== undefined && objectives.length > 0;

  return (
    <div className="rounded-lg border border-[var(--walnut-border)] bg-[var(--walnut-raised)]/50 p-4 space-y-3 xl:rounded-none xl:border-0 xl:border-b xl:bg-transparent xl:p-0 xl:pb-4">
      {/* 移动端原生 disclosure：默认折叠目标/编号区让正文进入首屏；md+ 常驻展开 */}
      <details className="group">
        <summary className="flex max-md:min-h-11 cursor-pointer list-none items-center justify-between gap-2 font-display text-[15px] text-[var(--ivory)] [&::-webkit-details-marker]:hidden">
          <h3 className="flex items-center gap-2">
            <MapPin size={16} className="text-[var(--brass-bright)]" />
            {t('academy.lessonUnit.introTitle')}
          </h3>
          {hasObjectives ? (
            <ChevronDown
              size={16}
              className="text-[var(--brass-text)] transition-transform group-open:rotate-180 md:hidden"
              aria-hidden="true"
            />
          ) : null}
        </summary>
        <div className="space-y-3 md:block">
          <div className="flex flex-wrap gap-3 text-xs text-[var(--ivory-muted)]">
            <span className="flex items-center gap-1">
              <Clock size={14} />
              {t('academy.lessonUnit.introDuration', { duration })}
            </span>
            <span className="flex items-center gap-1">
              {t('academy.lessonUnit.sectionCount', { count: totalSections })}
            </span>
          </div>
          {hasObjectives ? (
            <div data-testid="lesson-objectives">
              <h4 className="text-xs font-semibold text-[var(--brass-text)] flex items-center gap-1.5 mb-1.5">
                <Target size={14} className="shrink-0" aria-hidden="true" />
                {t('academy.lessonUnit.objectivesTitle')}
              </h4>
              <ul className="space-y-1">
                {resolveLessonObjectives(t, lessonId, objectives).map((obj, i) => (
                  <li
                    key={i}
                    className="text-xs text-[var(--ivory-dim)] leading-relaxed flex items-start gap-2"
                  >
                    <span className="text-[var(--brass-bright)]/70 mt-0.5 shrink-0">•</span>
                    {obj}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <div className="flex gap-1.5">
            {units.map((unit, i) => (
              <span
                key={unit.id}
                className="inline-flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-semibold bg-[var(--walnut-border)] text-[var(--ivory-dim)]"
              >
                {i + 1}
              </span>
            ))}
          </div>
        </div>
      </details>
    </div>
  );
}
