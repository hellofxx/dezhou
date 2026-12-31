import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowUpRight, BookOpen, Compass, Target } from 'lucide-react';
import {
  useAcademyLearningStages,
  useAcademyProgressSnapshot,
  useProgressState,
} from '@/features/progress';
import { getTheoryDataSource } from '@/shared/stores/theoryDataSourceRegistry';
import { PageSkeleton } from '@/shared/components/feedback/LoadingState';
import { SectionLabel } from '@/shared/components/layout/SectionLabel';
import { Button } from '@/shared/components/ui/button';
import { getLessonRelations } from '@/shared/utils/courseRelationGraph';
import { VariantToggle } from './VariantToggle';
import type { PokerVariant } from '@/shared/types/elo';
import { useAcademyStore } from '../store';
import { useTheoryLearningSnapshot } from '../hooks/useTheoryLearningSnapshot';
import { useCourseHubModel } from '../hooks/useCourseHubModel';
import { useDebugModeStore } from '@/shared/stores/debugMode';
import CourseHubHeader from './hub/CourseHubHeader';
import CourseGuidanceCard from './hub/CourseGuidanceCard';
import CourseStageCard from './hub/CourseStageCard';
import CourseHubCatalog from './hub/CourseHubCatalog';
import CourseMasteryDualCard from './hub/CourseMasteryDualCard';
import CourseCoverageCard from './hub/CourseCoverageCard';
import CourseLocalBranchCard from './hub/CourseLocalBranchCard';

/** 阶段数据为空多久后改渲染空态（数据来自内存 store，同步可得，10s 足够排除慢设备误报） */
const STAGES_UNAVAILABLE_TIMEOUT_MS = 10_000;
const EMPTY_CREDIT_LEVELS: readonly string[] = [];
const STAGE_HASH = /^#hub-stage-\d+$/;

/**
 * 课程枢纽（/lesson）：默认只给当前唯一学习任务；完整双泳道地图按需打开。
 * `?view=map` 或 `#hub-stage-N` 首帧即地图；返回链接由 hubFrom / resolveCourseBack 解析回这里。
 * 理论数据只经 shared TheoryDataSource 读取；progress 只经公共入口读取。
 */
export default function CourseHub() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const isMapView = new URLSearchParams(location.search).get('view') === 'map' || STAGE_HASH.test(location.hash);
  const { stages, accessBranches } = useAcademyLearningStages();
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
    t, stages, accessBranches, completedLessons, basicsCompleted, creditLevels, activeVariant,
    lessonAttempts, academyProgress, reviewItems, theorySnapshot, debugUnlocked,
  });
  const { guidance } = model;

  // 推荐下一实战但没法给先读建议时，如实提示资料缺失，不改为第二个学习动作。
  const relationNotice = useMemo<'unavailable' | 'unlinked' | undefined>(() => {
    if (guidance.kind !== 'practice' || guidance.reason.kind !== 'nextLesson' || !guidance.targetId) return undefined;
    if (!theoryKnown) return 'unavailable';
    const read = getLessonRelations(activeVariant, guidance.targetId);
    if (read.status === 'unavailable' || read.status === 'not-found') return 'unavailable';
    if (read.status === 'empty') return 'unlinked';
    return undefined;
  }, [guidance, theoryKnown, activeVariant]);

  // 枢纽是变体切换的唯一命令发出方：一次切换同时驱动策略与理论两院。
  const handleVariantSelect = useCallback((variant: PokerVariant) => {
    switchAcademyVariant(variant);
    getTheoryDataSource()?.switchVariant?.(variant);
  }, [switchAcademyVariant]);
  const openMap = useCallback(() => navigate('/lesson?view=map'), [navigate]);
  const backToTask = useCallback(() => navigate('/lesson'), [navigate]);

  // 冷启动对齐：理论 store 变体可能落后于策略 canonical 变体，仅在两侧不一致时补一次。
  useEffect(() => {
    if (!theoryKnown) return;
    const theory = getTheoryDataSource();
    const theoryVariant = theory?.getActiveVariant?.();
    if (theoryVariant === undefined || theoryVariant === activeVariant) return;
    theory?.switchVariant?.(activeVariant);
  }, [activeVariant, theoryKnown]);

  // 阶段锚点只在完整地图中生效：#hub-stage-N 回枢纽时首帧即地图，等待挂载后滚到该阶段。
  useEffect(() => {
    if (!isMapView || !location.hash || stages.length === 0) return;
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
  }, [isMapView, location.hash, stages.length]);

  // 骨架不区分「加载中」与「加载失败」：阶段数据来自内存 store；持续为空时给出可退出出口。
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
      <div className="py-16 text-center" data-hub-state="unavailable">
        <SectionLabel as="h2" className="mb-2">
          {t('academy.courseHub.stagesUnavailable')}
        </SectionLabel>
        <p className="mx-auto max-w-md text-sm text-[var(--ivory-muted)]">
          {t('academy.courseHub.stagesUnavailableHint')}
        </p>
        <p className="mx-auto mt-2 max-w-md text-xs text-[var(--ivory-muted)]">
          {t('academy.courseHub.map.emptyHint')}
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <Button onClick={() => window.location.reload()} className="min-h-11">
            {t('academy.courseHub.map.retry')}
          </Button>
          <Button asChild variant="outline" className="min-h-11">
            <Link to="/academy">{t('academy.courseHub.map.academy')}</Link>
          </Button>
          <Button asChild variant="outline" className="min-h-11">
            <Link to="/theory">{t('academy.courseHub.map.theory')}</Link>
          </Button>
        </div>
      </div>
    ) : (
      <div className="py-6"><PageSkeleton /></div>
    );
  }

  const {
    localBranch, summary, currentStage, hubStages, completedLessonSet, completedChapterSet,
    chapterLabels, lessonLabels, drillLessonIds, strategyMastery, theoryMastery, coverage,
    accessibleChapterIds, accessibleLessonIds, nextLessonId,
  } = model;

  return (
    <div className="h-full overflow-auto">
      <div className="py-4 space-y-5">
        <CourseHubHeader
          compact={!isMapView}
          summary={summary}
          currentStage={currentStage}
          theoryKnown={theoryKnown}
          basicsCompleted={basicsCompleted}
          activeVariant={activeVariant}
          variantSlot={<VariantToggle active={activeVariant} onSelect={handleVariantSelect} />}
        />

        {isMapView ? (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="secondary" onClick={backToTask} className="min-h-11" data-hub-action="back-to-task">
                <ArrowLeft size={16} aria-hidden="true" />
                {t('academy.courseHub.map.backToTask')}
              </Button>
              <p className="m-0 max-w-xl text-xs leading-relaxed text-[var(--ivory-muted)]">
                {t('academy.courseHub.map.mapHint')}
              </p>
            </div>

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
                    nextLessonId={nextLessonId ?? undefined}
                    accessibleChapterIds={accessibleChapterIds}
                    accessibleLessonIds={accessibleLessonIds}
                    showCheckStep={activeVariant === 'standard'}
                  />
                ))}
              </div>
            </section>

            <CourseLocalBranchCard summary={localBranch} />
            <CourseMasteryDualCard strategy={strategyMastery} theory={theoryMastery} />
            <CourseCoverageCard {...coverage} />
            <CourseHubCatalog />
          </>
        ) : (
          <div className="grid gap-4 2xl:grid-cols-[minmax(0,1fr)_300px]" data-hub-view="task">
            <CourseGuidanceCard guidance={guidance} onOpenMap={openMap} relationNotice={relationNotice} />
            <nav
              aria-label={t('academy.courseHub.map.exploreLabel')}
              className="panel flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between 2xl:h-full 2xl:flex-col 2xl:items-stretch 2xl:justify-between 2xl:p-6"
              data-hub-explore
            >
              <div className="min-w-0">
                <p className="m-0 flex items-center gap-2 font-numeric text-3xs uppercase tracking-[0.2em] text-[var(--brass-text)]">
                  <Compass size={14} aria-hidden="true" />
                  {t('academy.courseHub.map.exploreTitle')}
                </p>
                <p className="mt-2 max-w-xl text-xs leading-relaxed text-[var(--ivory-muted)]">
                  {t('academy.courseHub.map.mapHint')}
                </p>
              </div>
              <div className="grid gap-2 sm:grid-cols-2 md:w-auto 2xl:grid-cols-1">
                <Button asChild variant="outline" className="min-h-12 justify-between px-4">
                  <Link to="/academy" data-hub-action="academy-map">
                    <span className="inline-flex items-center gap-2">
                      <Target size={16} aria-hidden="true" />
                      {t('academy.courseHub.map.academy')}
                    </span>
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild variant="outline" className="min-h-12 justify-between px-4">
                  <Link to="/theory" data-hub-action="theory-map">
                    <span className="inline-flex items-center gap-2">
                      <BookOpen size={16} aria-hidden="true" />
                      {t('academy.courseHub.map.theory')}
                    </span>
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </nav>
          </div>
        )}
      </div>
    </div>
  );
}
