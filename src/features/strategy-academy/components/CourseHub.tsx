import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  useAcademyLearningStages,
  useAcademyProgressSnapshot,
  useProgressState,
} from '@/features/progress';
import { getTheoryDataSource } from '@/shared/stores/theoryDataSourceRegistry';
import { PageSkeleton } from '@/shared/components/feedback/LoadingState';
import { SectionLabel } from '@/shared/components/layout/SectionLabel';
import { VariantToggle } from './VariantToggle';
import type { PokerVariant } from '@/shared/types/elo';
import { useAcademyStore } from '../store';
import { useTheoryLearningSnapshot } from '../hooks/useTheoryLearningSnapshot';
import { useCourseHubModel } from '../hooks/useCourseHubModel';
import { useDebugModeStore } from '@/shared/stores/debugMode';
import CourseHubHeader from './hub/CourseHubHeader';
import NextActionCard from './hub/NextActionCard';
import CourseStageCard from './hub/CourseStageCard';
import CourseHubCatalog from './hub/CourseHubCatalog';
import CourseMasteryDualCard from './hub/CourseMasteryDualCard';
import CourseCoverageCard from './hub/CourseCoverageCard';
import CourseLocalBranchCard from './hub/CourseLocalBranchCard';

/** 阶段数据为空多久后改渲染空态（数据来自内存 store，同步可得，10s 足够排除慢设备误报） */
const STAGES_UNAVAILABLE_TIMEOUT_MS = 10_000;
const EMPTY_CREDIT_LEVELS: readonly string[] = [];

/**
 * 课程枢纽（/lesson）：策略实战 + 理论概念双泳道。
 * 理论数据只经 shared TheoryDataSource 读取；progress 只经公共入口读取。
 */
export default function CourseHub() {
  const { t } = useTranslation();
  const location = useLocation();
  const { stages } = useAcademyLearningStages();
  const { completedLessons } = useAcademyProgressSnapshot();
  const basicsCompleted = useAcademyStore((s) => s.basicsProgress.completed);
  const placementCreditLevels = useAcademyStore((s) => s.placement?.creditLevels);
  const creditLevels = placementCreditLevels ?? EMPTY_CREDIT_LEVELS;
  const activeVariant = useAcademyStore((s) => s.activeVariant);
  const switchAcademyVariant = useAcademyStore((s) => s.switchVariant);
  const lessonAttempts = useAcademyStore((s) => s.lessonAttempts);
  const academyProgress = useAcademyStore((s) => s.progress);
  const reviewItems = useProgressState((s) => s.reviewItems);
  const theorySnapshot = useTheoryLearningSnapshot();
  const theoryKnown = theorySnapshot !== undefined;
  const debugUnlocked = useDebugModeStore((s) => s.unlockAll);

  const model = useCourseHubModel({
    t,
    stages,
    completedLessons,
    basicsCompleted,
    creditLevels,
    activeVariant,
    lessonAttempts,
    academyProgress,
    reviewItems,
    theorySnapshot,
    debugUnlocked,
  });

  // 枢纽是变体切换的唯一命令发出方：一次切换同时驱动策略与理论两院。
  const handleVariantSelect = useCallback(
    (variant: PokerVariant) => {
      switchAcademyVariant(variant);
      getTheoryDataSource()?.switchVariant?.(variant);
    },
    [switchAcademyVariant],
  );

  // 冷启动对齐：理论 store 变体可能落后于策略 canonical 变体，仅在两侧不一致时补一次；
  // 对齐后理论快照会更新但 theoryKnown 仍为 true，依赖不变故不会回环。
  useEffect(() => {
    if (!theoryKnown) return;
    const theory = getTheoryDataSource();
    const theoryVariant = theory?.getActiveVariant?.();
    if (theoryVariant === undefined || theoryVariant === activeVariant) return;
    theory?.switchVariant?.(activeVariant);
  }, [activeVariant, theoryKnown]);

  // 阶段锚点回位：#hub-stage-N（执行页/理论页返回枢纽）；短延迟等待阶段卡挂载
  useEffect(() => {
    if (!location.hash || stages.length === 0) return;
    const id = location.hash.slice(1);
    if (!id) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    }, 50);
    return () => clearTimeout(timer);
  }, [location.hash, stages.length]);

  // 骨架不区分「加载中」与「加载失败」：阶段数据来自内存 store，同步可得，
  // 若持续为空即为数据源未就绪，超时后给出可见出口而非永久骨架。
  const [stagesTimedOut, setStagesTimedOut] = useState(false);
  useEffect(() => {
    if (stages.length > 0) {
      setStagesTimedOut(false);
      return;
    }
    const timer = setTimeout(() => setStagesTimedOut(true), STAGES_UNAVAILABLE_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [stages.length]);

  if (stages.length === 0) {
    return stagesTimedOut ? (
      <div className="py-16 text-center">
        <SectionLabel as="h2" className="mb-2">
          {t('academy.courseHub.stagesUnavailable')}
        </SectionLabel>
        <p className="mx-auto max-w-md text-sm text-[var(--ivory-muted)]">
          {t('academy.courseHub.stagesUnavailableHint')}
        </p>
      </div>
    ) : (
      <div className="py-6"><PageSkeleton /></div>
    );
  }

  const {
    localBranch,
    summary,
    currentStage,
    hubStages,
    completedLessonSet,
    completedChapterSet,
    nextAction,
    chapterLabels,
    lessonLabels,
    drillLessonIds,
    strategyMastery,
    theoryMastery,
    coverage,
    secondary,
  } = model;

  return (
    <div className="h-full overflow-auto">
      <div className="py-4 space-y-5">
        <CourseHubHeader
          summary={summary}
          currentStage={currentStage}
          theoryKnown={theoryKnown}
          basicsCompleted={basicsCompleted}
          activeVariant={activeVariant}
          variantSlot={<VariantToggle active={activeVariant} onSelect={handleVariantSelect} />}
        />
        <NextActionCard action={nextAction} secondary={secondary ?? undefined} />

        <section aria-labelledby="course-hub-path-title">
          <SectionLabel as="h2" id="course-hub-path-title" className="mb-2">
            {t('academy.courseHub.pathTitle')}
          </SectionLabel>
          <div className="space-y-3">
            {hubStages.map((stage) => (
              <CourseStageCard
                key={stage.id}
                stage={stage}
                chapterLabels={chapterLabels}
                lessonLabels={lessonLabels}
                completedLessonIds={completedLessonSet}
                completedChapterIds={completedChapterSet}
                drillLessonIds={drillLessonIds}
                variant={activeVariant}
                nextLessonId={nextAction.kind === 'practice' ? nextAction.targetId : undefined}
                showCheckStep={activeVariant === 'standard'}
              />
            ))}
          </div>
        </section>

        <CourseLocalBranchCard summary={localBranch} />

        <CourseMasteryDualCard strategy={strategyMastery} theory={theoryMastery} />

        <CourseCoverageCard {...coverage} />

        <CourseHubCatalog />
      </div>
    </div>
  );
}
