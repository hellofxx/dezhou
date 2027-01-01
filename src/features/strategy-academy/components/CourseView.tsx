import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { PageSkeleton } from '@/shared/components/feedback/LoadingState';
import { AcademyReadingPlane } from '@/shared/components/academy';
// UI-01: 动效单源 — 统一使用 motion.ts 预设，禁止内联 duration/ease 字面量
import { transitionStandard } from '@/shared/utils/motion';
// B1-1: 来源感知返回单源（无 state / 非法 state 兜底课程主线 /lesson）
import { academyMapFrom, resolveCourseBack, stateForBackTarget } from '@/shared/utils/courseBack';
import { useAcademy } from '../hooks/useAcademy';
import { useAcademyCourseI18n } from '../hooks/useAcademyCourseI18n';
import { useAcademyLessonsForLesson } from '../hooks/useAcademyLessons';
import { deriveAcademyCourseFilesForLesson } from '@/i18n/academyCourse';
import { useAcademyStore } from '../store';
import { completeCourse } from '../utils/completeCourse';
import { transferPracticeRoute } from '../utils/transferPractice';
import {
  findLessonSummaryById, findLevelSummaryByLessonId,
  getLessonProgressSummary, getNextLessonSummary, isLocalBranchLessonId,
} from '../utils/academyMeta';
import { LOCAL_TRACK } from '../data/localTrack';
import { LEARNING_TRACKS } from '../data/learningTracks';
import { useLessonAccess } from '../hooks/useLessonAccess';
import { LessonContent } from './LessonContent';
import type { LessonQuizResult } from './LessonQuiz';
import { CourseQuizSection } from './CourseQuizSection';
import { CourseHeader } from './CourseHeader';
import { CourseStudyRail } from './CourseStudyRail';
import { CourseLockedView } from './CourseLockedView';
import { DrillLessonRouter } from './drills/DrillLessonRouter';
import CourseDoneView from './CourseDoneView';
import CourseDoneSlip from './CourseDoneSlip';
import CourseNotFound from './CourseNotFound';
import CourseConceptRail from './CourseConceptRail';
import { StrategyNotesPanel } from './StrategyNotesPanel';
import { LessonReviewMeta } from './LessonReviewMeta';
import type { DrillResult } from './drills/types';
import type { PracticeResult, LearningTrack } from '../types';

type Phase = 'reading' | 'quiz' | 'done';

export default function CourseView() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  // 返回目标与文案随进入来源（hub / theory-map / academy-map）解析，缺省兜底课程目录
  const back = resolveCourseBack(location.state);
  const { t } = useTranslation();
  const { startLesson } = useAcademy();
  const recordPracticeScore = useAcademyStore((s) => s.recordPracticeScore);
  // 测验 UI 的首考/重考判定唯一输入（store.lessonAttempts）：attempts + 1 = 本次作答序号
  const lessonAttemptRecord = useAcademyStore((s) => (lessonId ? s.lessonAttempts[lessonId] : undefined));
  const [phase, setPhase] = useState<Phase>('reading');
  const [quizScore, setQuizScore] = useState(0);
  // 只保留本轮测验错题（不入库）；完成态用于结果页与纸条的复盘，重开即清空。
  const [wrongQuestionIds, setWrongQuestionIds] = useState<string[]>([]);
  const [drillResult, setDrillResult] = useState<DrillResult | null>(null);
  const [doneSlipOpen, setDoneSlipOpen] = useState(false);
  // P3: 重开目标（restart('practice') 时让重挂载的 LessonContent 直达实战视图）
  const [restartTarget, setRestartTarget] = useState<'units' | 'practice'>('units');
  // §13.3.4/§13.7.1: 移动端阅读进度（0-100），scrollTop/(scrollHeight-clientHeight)
  const [readingProgress, setReadingProgress] = useState(0);
  const readingRootRef = useRef<HTMLDivElement>(null);
  // en 下先确保本课文案文件就绪，再渲染正文/小测（zh 数据层原文即可用）
  const contentReady = useAcademyCourseI18n(lessonId ? deriveAcademyCourseFilesForLesson(lessonId) : []);
  // 完整课程数据按当前课程所属 Level/变体懒载（首页/store 只读 manifest）
  const loadedLessons = useAcademyLessonsForLesson(lessonId);
  const lessonSummary = lessonId ? findLessonSummaryById(lessonId) : undefined;
  const lesson = lessonId
    ? loadedLessons?.find((item) => item.id === lessonId)
    : undefined;
  const progress = lessonId ? getLessonProgressSummary(lessonId) : { percent: 0, current: 0, total: 0 };
  const isDrill = lesson?.type === 'drill';

  // 门禁统一走共享可访问性快照：信用免修、课时先修、本土分支常开课与调试旁路同源（不再逐项拼装条件）
  const variant = lesson?.variant ?? lessonSummary?.variant ?? 'standard';
  const { accessibleLessonIds, isLevelUnlocked: isLessonLevelUnlocked } = useLessonAccess(variant);
  const completedLessons = useAcademyStore((s) => s.progress.completedLessons);
  const creditLevels = useAcademyStore((s) => s.placement?.creditLevels);
  const basicsCompleted = useAcademyStore((s) => s.basicsProgress.completed);

  // lesson 所属的 Level 条目（本土课已并入 l7，但锁定页仍按所属条目展示前置）
  const levelEntry = lessonId ? findLevelSummaryByLessonId(lessonId) : undefined;
  const isLocalLesson = lessonId ? isLocalBranchLessonId(lessonId) : false;
  const localPrereqIds = LOCAL_TRACK.prerequisiteLevelIds ?? [];

  const isLessonEntryUnlocked = !lesson ? true : isLessonLevelUnlocked(lesson.id);
  const isLocked = lesson ? !accessibleLessonIds.has(lesson.id) : false;

  // hash 直达小节：首次挂载/路由变化时滚动到对应单元；lessonId 切换时额外调用强制刷新
  const scrollToAnchor = useCallback((id: string) => {
    if (!id) return;
    const el = document.getElementById(id);
    if (el) {
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    }
  }, []);

  useEffect(() => {
    if (location.hash) {
      const id = location.hash.slice(1);
      // 短延迟等待 DOM 挂载（Vite dev hot update 场景）+ lessonId 变化强制刷新
      const timer = setTimeout(() => scrollToAnchor(id), 50);
      return () => clearTimeout(timer);
    }
  }, [location.hash, lessonId, scrollToAnchor]);

  useEffect(() => {
    if (lessonId) startLesson(lessonId);
  }, [lessonId, startLesson]);

  // §13.3.4/§13.7.1: 移动端阅读进度条 — 在 window 捕获阶段监听 scroll（scroll 不冒泡但走捕获），
  // 每次滚动时从阅读根节点向上找真实滚动容器；避免课程懒载 / CSS 未就绪时祖先查找为空导致监听未绑定
  useEffect(() => {
    if (phase !== 'reading') return;
    const handleScroll = () => {
      const root = readingRootRef.current;
      if (!root) return;
      let node: HTMLElement | null = root.parentElement;
      while (node && !/(auto|scroll)/.test(getComputedStyle(node).overflowY)) {
        node = node.parentElement;
      }
      const scroller = node ?? document.scrollingElement;
      if (!(scroller instanceof HTMLElement)) return;
      const max = scroller.scrollHeight - scroller.clientHeight;
      setReadingProgress(max > 0 ? (scroller.scrollTop / max) * 100 : 0);
    };
    window.addEventListener('scroll', handleScroll, { passive: true, capture: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll, { capture: true });
  }, [phase, lesson?.id, contentReady]);

  // P3: 进入测验时重置重开目标，避免残留影响后续重挂载
  const handleStartQuiz = useCallback(() => {
    setRestartTarget('units');
    setPhase('quiz');
  }, []);

  const handlePracticeComplete = useCallback(
    (result: PracticeResult) => {
      recordPracticeScore(result);
    },
    [recordPracticeScore]
  );

  // P2-01: 薄封装 — 统一调用 completeCourse 辅助函数
  const handleDrillComplete = useCallback(
    (result: DrillResult) => {
      setDrillResult(result); setWrongQuestionIds([]);
      const score = result.total > 0 ? Math.round((result.correct / result.total) * 100) : 0;
      setQuizScore(score);
      if (lessonId) {
        completeCourse({ lessonId, score, mode: 'drill', lesson, drillResult: result });
      }
      setPhase('done');
      setDoneSlipOpen(true);
    },
    [lessonId, lesson]
  );

  const handleDrillExit = useCallback(() => {
    navigate(back.to, { state: stateForBackTarget(back) });
  }, [navigate, back]);

  // P2-01 + P0 学习闭环：课后测验结果（分数 / 实际题量 / 错题 id）经 completeCourse 落库
  const handleQuizComplete = useCallback(
    (result: LessonQuizResult) => {
      setQuizScore(result.score); setWrongQuestionIds(result.wrongQuestionIds);
      if (lessonId) completeCourse({ lessonId, score: result.score, mode: 'quiz', lesson,
        wrongQuestionIds: result.wrongQuestionIds, correctCount: result.correct, totalQuestions: result.total });
      setPhase('done');
      setDoneSlipOpen(true);
    },
    [lessonId, lesson]
  );

  // P3: 支持 target 参数 — 'practice' 时重挂载 LessonContent 直达实战（接受 drill 重开）
  const handleRestart = useCallback((target: 'units' | 'practice' = 'units') => {
    setPhase('reading');
    setQuizScore(0); setWrongQuestionIds([]);
    setDrillResult(null);
    setDoneSlipOpen(false);
    setRestartTarget(target);
    // 清理 hash 残留
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, []);

  // 未达标结果页主 CTA：直接回到课后测验重练，清空上一轮得分/错题并关闭回执纸条
  const handleRetryQuiz = useCallback(() => {
    setPhase('quiz');
    setQuizScore(0); setWrongQuestionIds([]);
    setDoneSlipOpen(false);
  }, []);

  // 所有 hooks 之后再分派状态：异步加载中不能提前 return，否则 hook 数量在加载前后不一致
  if (loadedLessons === null) return <div className="py-6"><PageSkeleton /></div>;
  if (!lessonSummary || !lesson) {
    return <CourseNotFound message={t('academy.courseView.notFound')} hint={t('academy.courseView.notFoundHint')} backLabel={t(back.labelKey)} onBack={() => navigate(back.to, { state: stateForBackTarget(back) })} />;
  }

  // P4 修复（4.1-P1-1 + 4.1-P2-1）+ 审计 1.1：未解锁的课程显示锁定提示（按所属条目取前置）
  if (isLocked) {
    const levelLocked = !isLessonEntryUnlocked;
    // 本土课显示 LOCAL_TRACK 前置；其余按所属 LevelInfo 条目的 prerequisiteLevelIds
    const prereqIds = isLocalLesson ? localPrereqIds : (levelEntry?.prerequisiteLevelIds ?? []);
    const missingPrereqs = lesson.prerequisites?.filter((id) => !completedLessons.includes(id)) ?? [];

    return (
      <CourseLockedView
        lesson={lesson}
        levelLocked={levelLocked}
        prereqLevelIds={prereqIds}
        missingPrereqLessonIds={missingPrereqs}
        completedLessons={completedLessons}
        variant={variant}
        creditLevels={creditLevels ?? []}
        basicsCompleted={basicsCompleted}
        onBack={() => navigate(back.to, { state: stateForBackTarget(back) })}
        backLabel={t(back.labelKey)}
      />
    );
  }

  if (!contentReady) return <div className="py-6"><PageSkeleton /></div>;

  const nextLesson = getNextLessonSummary(lesson.id, accessibleLessonIds);

  // 主完成页与结果纸条共用：重置完成态后进入下一课，避免同一 CourseView 实例沿用旧 phase。
  const goNextLesson = () => {
    if (!nextLesson) return;
    handleRestart('units');
    navigate(`/lesson/${nextLesson.id}`, { state: location.state });
  };

  // 查找当前课程所属路径的关联路径（用于完成页推荐）
  // P2-04: 过滤排除（a）lessonIds 包含当前 lesson.id 的关联轨道；（b）用户已完成全部课程的轨道
  const currentTrack = LEARNING_TRACKS.find((t) => t.lessonIds.includes(lesson.id));
  const rawRelatedTracks = currentTrack?.relatedTrackIds
    ?.map((id) => LEARNING_TRACKS.find((t) => t.id === id))
    .filter((t): t is LearningTrack => t !== undefined) ?? [];
  const relatedTracks = rawRelatedTracks.filter((track) => {
    if (track.lessonIds.includes(lesson.id)) return false;
    const total = track.lessonIds.length;
    const completed = track.lessonIds.filter((id) => completedLessons.includes(id)).length;
    return completed < total;
  });

  // 阅读页双栏：仅常规课时阅读态启用（Drill 需要更宽的交互台面；本土课无 Level 目录可挂）
  const useReadingPlane = phase === 'reading' && !isDrill && !!levelEntry;

  const pageHeader = (
    <CourseHeader
      lesson={lesson}
      levelEntry={levelEntry}
      isLocalLesson={isLocalLesson}
      isDrill={isDrill}
      progress={progress}
      completedLessons={completedLessons}
      onBack={() => navigate(back.to, { state: stateForBackTarget(back) })}
      backLabel={t(back.labelKey)}
      toolbarSlot={<LessonReviewMeta lessonId={lesson.id} />}
    />
  );

  const pageContent = (
      <motion.div
        key={phase}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={transitionStandard}
      >
        {phase === 'reading' && isDrill && (
          <div className="panel p-6">
            <DrillLessonRouter
              lesson={lesson}
              onComplete={handleDrillComplete}
              onExit={handleDrillExit}
            />
          </div>
        )}

        {phase === 'reading' && !isDrill && (
          <div>
            <div className="xl:hidden max-w-3xl mx-auto mb-4">
              <CourseConceptRail lessonId={lesson.id} variant={lesson.variant ?? 'standard'} compact onNavigate={(route) => navigate(route, { state: location.state })} />
            </div>
            <div className="panel p-6 max-w-3xl mx-auto">
              <LessonContent
                lesson={lesson}
                onComplete={handleStartQuiz}
                onPracticeComplete={handlePracticeComplete}
                initialView={restartTarget === 'practice' ? 'practice' : undefined}
                stickyCtaVisible={readingProgress >= 15}
              />
            </div>
          </div>
        )}

        {/* 阅读辅助：课时笔记（key 绑定课时 → 换课时草稿重置；不参与门禁与完成判定） */}
        {phase === 'reading' && (
          <div className="max-w-3xl mx-auto mt-4">
            <StrategyNotesPanel key={lesson.id} lessonId={lesson.id} />
          </div>
        )}

        {phase === 'quiz' && (
          <CourseQuizSection
            lesson={lesson}
            attemptNumber={(lessonAttemptRecord?.attempts ?? 0) + 1}
            isPractice={!!lessonAttemptRecord}
            onComplete={handleQuizComplete}
            onReview={() => handleRestart('units')}
          />
        )}

        {phase === 'done' && (doneSlipOpen ? (
          <CourseDoneSlip
            open
            isDrill={isDrill}
            quizScore={quizScore} firstScore={lessonAttemptRecord?.firstScore ?? quizScore}
            attemptCount={lessonAttemptRecord?.attempts ?? 1} drillResult={drillResult}
            wrongQuestionIds={wrongQuestionIds} quizQuestions={lesson.quiz}
            nextLesson={nextLesson}
            onNext={goNextLesson}
            onBack={() => navigate(back.to, { state: stateForBackTarget(back) })}
            backLabel={t(back.labelKey)}
            onRestart={() => handleRestart('units')}
            onRetryQuiz={handleRetryQuiz}
            onClose={() => setDoneSlipOpen(false)}
          />
        ) : (
            <CourseDoneView
              isDrill={isDrill}
              quizScore={quizScore} firstScore={lessonAttemptRecord?.firstScore ?? quizScore}
              attemptCount={lessonAttemptRecord?.attempts ?? 1} drillResult={drillResult}
              wrongQuestionIds={wrongQuestionIds} quizQuestions={lesson.quiz}
              nextLesson={nextLesson}
              relatedTracks={relatedTracks}
              completedLessons={completedLessons}
              hasPractice={!!lesson.practice}
              lessonId={lesson.id}
              variant={lesson.variant ?? 'standard'}
              onNavigateTheory={(route) => navigate(route, { state: academyMapFrom() })}
              onBack={() => navigate(back.to, { state: stateForBackTarget(back) })}
              backLabel={t(back.labelKey)}
              onNext={goNextLesson}
              onRestart={handleRestart}
              onRetryQuiz={handleRetryQuiz}
              onTransferPractice={() => navigate(transferPracticeRoute(lesson.id))}
              onNavigateToTrack={(trackId) => navigate(`/academy/tracks?track=${trackId}`, { state: academyMapFrom() })}
            />
        ))}
      </motion.div>
  );

  return (
    <div ref={readingRootRef} className="pb-16">
      {/* §13.3.4 移动端阅读进度条（fixed top-0，桌面端 CSS 隐藏） */}
      {phase === 'reading' && (
        <div className="reading-progress-bar" style={{ width: `${readingProgress}%` }} />
      )}
      {useReadingPlane && levelEntry ? (
        <AcademyReadingPlane
          railLabel={t('academy.courseView.railTitle')}
          contentClassName="space-y-5"
          rail={
            <div className="space-y-3">
              <CourseConceptRail lessonId={lesson.id} variant={lesson.variant ?? 'standard'} onNavigate={(route) => navigate(route, { state: location.state })} />
              <CourseStudyRail
                lesson={lesson}
                levelEntry={levelEntry}
                completedLessons={completedLessons}
                accessibleLessonIds={accessibleLessonIds}
              />
            </div>
          }
        >
          {pageHeader}
          {pageContent}
        </AcademyReadingPlane>
      ) : (
        <>
          {pageHeader}
          {pageContent}
        </>
      )}
    </div>
  );
}
