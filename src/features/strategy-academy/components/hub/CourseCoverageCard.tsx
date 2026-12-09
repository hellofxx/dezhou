import { ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SectionLabel } from '@/shared/components/layout/SectionLabel';
import { StatPair } from '@/shared/components/data-display/StatPair';
import { FOCUS_RING } from '@/shared/components/ui/focusRing';

export interface CourseCoverageCardProps {
  /** 已关联实战课程的理论章节数（去重） */
  mappedChapters: number;
  /** 仅有补充阅读、未关联实战的理论章节数（去重） */
  supplementalChapters: number;
  /** 带理论锚点的课时数 */
  anchoredLessons: number;
  /** 枢纽内课时总数（去重） */
  totalLessons: number;
  /** 当前变体无概念映射（短牌等）时只给占位说明 */
  unavailable: boolean;
}

/** 课程枢纽覆盖报告：理论章节与实战课时的双向映射概览（只展示，不门禁）。 */
export default function CourseCoverageCard({
  mappedChapters,
  supplementalChapters,
  anchoredLessons,
  totalLessons,
  unavailable,
}: CourseCoverageCardProps) {
  const { t } = useTranslation();

  return (
    <section aria-labelledby="course-hub-coverage-title">
      {/* 覆盖度是元信息：默认折叠，主线首屏只留定位 / 下一步 / 阶段路径 */}
      <details className="group">
        <summary
          className={`flex min-h-11 cursor-pointer list-none items-center gap-1 px-1 [&::-webkit-details-marker]:hidden ${FOCUS_RING}`}
        >
          <ChevronDown
            className="w-3.5 h-3.5 text-[var(--ivory-muted)] transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
          <SectionLabel as="h2" id="course-hub-coverage-title">
            {t('academy.courseCoverage.title')}
          </SectionLabel>
        </summary>
        <div className="panel mt-2">
          {unavailable ? (
            <p className="m-0 text-xs leading-relaxed text-[var(--ivory-muted)]">
              {t('academy.courseCoverage.unavailable')}
            </p>
          ) : (
            <StatPair
              className="flex flex-wrap gap-x-5 gap-y-1.5"
              items={[
                { value: mappedChapters, label: t('academy.courseCoverage.mappedLabel') },
                { value: supplementalChapters, label: t('academy.courseCoverage.supplementalLabel') },
                {
                  value: `${anchoredLessons}/${totalLessons}`,
                  label: t('academy.courseCoverage.practiceLabel'),
                },
              ]}
            />
          )}
        </div>
      </details>
    </section>
  );
}
