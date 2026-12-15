import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageSkeleton } from '@/shared/components/feedback/LoadingState';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Lock } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { AcademyQuizExplanation, AcademyQuizOption } from '@/shared/components/academy';
import { cn } from '@/shared/utils/cn';
import { academyMapFrom } from '@/shared/utils/courseBack';
import { useAcademyStore, REQUIRED_ACCURACY } from '../store';
import type { CertificationAttemptResult } from '../types';
import { useAcademyCourseI18n } from '../hooks/useAcademyCourseI18n';
import { useAcademyLessonsForLevel } from '../hooks/useAcademyLessons';
import { deriveAcademyCourseFilesForLevel } from '@/i18n/academyCourse';
import { getLevelSummariesByNumber, isLocalBranchLessonId } from '../utils/academyMeta';
// 认证题池/抽题：题池 = 该 Level 全部已应用题目，按 cert-level-<n> + 会话种子抽 20 题
import { buildCertificationExam, getCertificationPoolSize } from '../utils/certificationExam';
import {
  getLevelCompletion,
  getLevelTheoryAnchors,
} from '../utils/certificationStatus';
import { resolveQuizQuestion } from '../utils/contentKeys';
import { CertificationIntroView } from './CertificationIntroView';
import { CertificationResultView } from './CertificationResultView';

const BACK_TO_ACADEMY = 'academy.levelCertification.backToAcademy';

export default function LevelCertification() {
  const { t } = useTranslation();
  const { level: levelParam } = useParams<{ level: string }>();
  const navigate = useNavigate();
  const level = parseInt(levelParam ?? '1', 10);
  const contentReady = useAcademyCourseI18n(deriveAcademyCourseFilesForLevel(level));

  // 门禁输入：变体 + 完成度 + 证书记录（任一变化都需重算认证状态）
  const activeVariant = useAcademyStore((s) => s.activeVariant);
  const completedLessons = useAcademyStore((s) => s.progress.completedLessons);
  const certifications = useAcademyStore((s) => s.certifications);
  const isLevelLessonsCompleted = useAcademyStore((s) => s.isLevelLessonsCompleted);
  const getCertificationState = useAcademyStore((s) => s.getCertificationState);
  const submitCertificationAttempt = useAcademyStore((s) => s.submitCertificationAttempt);

  const levelEntries = useMemo(() => getLevelSummariesByNumber(level), [level]);
  const loadedLessons = useAcademyLessonsForLevel(level);
  // L7 认证范围只含核心课：本土独立分支课时（branch: 'local'）不进题池
  const mergedLessons = useMemo(
    () => (loadedLessons ?? []).filter((lesson) => !isLocalBranchLessonId(lesson.id)),
    [loadedLessons],
  );
  const certification = certifications[level];

  const [now, setNow] = useState(() => Date.now());
  const [started, setStarted] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [outcome, setOutcome] = useState<{
    score: number;
    result: CertificationAttemptResult;
  } | null>(null);
  // 会话种子：每次进入/续期题序与选项不同；now 驱动冷却/有效期边界每秒重算
  const [sessionSeed, setSessionSeed] = useState(() => Math.floor(Math.random() * 2 ** 31));

  const certState = useMemo(
    () => getCertificationState(level),
    [getCertificationState, level, activeVariant, completedLessons, certifications, now],
  );
  const ticking =
    certState.status === 'cooldown' ||
    certState.status === 'valid' ||
    certState.status === 'expiring';

  useEffect(() => {
    if (!ticking) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [ticking]);

  // 渲染层 key 覆盖：先解析各课 quiz 文案，再进入种子化抽题（同种子输出稳定）
  const allQuestions = useMemo(
    () =>
      buildCertificationExam(
        mergedLessons.map((lesson) => ({
          ...lesson,
          quiz: lesson.quiz.map((question) => resolveQuizQuestion(t, question)),
        })),
        level,
        sessionSeed,
      ),
    [mergedLessons, level, sessionSeed, t, contentReady],
  );

  if (levelEntries.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <p className="text-[var(--ivory-muted)]">{t('academy.levelCertification.levelNotFound')}</p>
        <Button variant="bare"
          onClick={() => navigate('/academy')}
          className="text-sm text-[var(--brass-bright)] hover:underline"
        >
          {t(BACK_TO_ACADEMY)}
        </Button>
      </div>
    );
  }

  // URL 直达门禁：非标准变体 / 本级别课程未全部完成 → 只显示锁定原因，不渲染开始按钮
  const levelCompletion = getLevelCompletion(level, completedLessons);
  const variantLocked = activeVariant !== 'standard';
  const lessonsLocked = !isLevelLessonsCompleted(level);
  if (variantLocked || lessonsLocked) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 px-6 text-center">
        <Lock className="w-8 h-8 text-[var(--ivory-muted)]" aria-hidden="true" />
        <p className="text-sm text-[var(--ivory-dim)] max-w-md">
          {variantLocked
            ? t('academy.levelCertification.variantLocked', {
                variant: activeVariant,
                defaultValue: '认证测验仅在标准变体提供（当前变体：{{variant}}）',
              })
            : t('academy.levelCertification.notCompletedLocked', {
                completed: levelCompletion.completed,
                total: levelCompletion.total,
                defaultValue: '需完成本级别全部课程才能参加认证（当前进度：{{completed}}/{{total}}）',
              })}
        </p>
        <Button variant="bare"
          onClick={() => navigate('/academy')}
          className="text-sm text-[var(--brass-bright)] hover:underline"
        >
          {t(BACK_TO_ACADEMY)}
        </Button>
      </div>
    );
  }

  if (loadedLessons === null || !contentReady) {
    return (
      <div className="py-6">
        <PageSkeleton />
      </div>
    );
  }

  const requiredAccuracy = REQUIRED_ACCURACY;
  const question = allQuestions[currentIndex];

  const handleSelect = (index: number) => {
    if (showExplanation) return;
    setSelectedIndex(index);
    setShowExplanation(true);
    if (question && index === question.correctIndex) {
      setCorrectCount((count) => count + 1);
    }
  };

  const finishExam = () => {
    const score = Math.round((correctCount / allQuestions.length) * 100);
    const result = submitCertificationAttempt(level, {
      score,
      totalQuestions: allQuestions.length,
      questionIds: allQuestions.map((item) => item.id),
      poolSize: getCertificationPoolSize(level, mergedLessons),
    });
    setOutcome({ score, result });
  };

  const handleNext = () => {
    if (currentIndex < allQuestions.length - 1) {
      setCurrentIndex((index) => index + 1);
      setSelectedIndex(null);
      setShowExplanation(false);
      return;
    }
    finishExam();
  };

  const handleRestart = () => {
    setStarted(false);
    setCurrentIndex(0);
    setSelectedIndex(null);
    setShowExplanation(false);
    setCorrectCount(0);
    setOutcome(null);
    setSessionSeed(Math.floor(Math.random() * 2 ** 31));
  };

  if (outcome) {
    return (
      <CertificationResultView
        level={level}
        score={outcome.score}
        correctCount={correctCount}
        total={allQuestions.length}
        requiredAccuracy={requiredAccuracy}
        result={outcome.result}
        anchors={getLevelTheoryAnchors(level, 3)}
        canRetry={certState.status === 'available'}
        now={now}
        onRetry={handleRestart}
        onBack={() => navigate('/academy')}
        onOpenAnchor={(anchor) => navigate(`/theory/chapter/${anchor}`, { state: academyMapFrom() })}
      />
    );
  }

  if (!started) {
    return (
      <CertificationIntroView
        level={level}
        levelTitles={levelEntries.map((entry) => entry.title).join(' · ')}
        questionCount={allQuestions.length}
        poolSize={getCertificationPoolSize(level, mergedLessons)}
        requiredAccuracy={requiredAccuracy}
        attempts={certification?.attempts}
        bestScore={certification?.bestScore}
        state={certState}
        now={now}
        onStart={() => setStarted(true)}
        onBack={() => navigate('/academy')}
      />
    );
  }

  if (!question) return null;
  const isCorrect = selectedIndex === question.correctIndex;

  return (
    <div className="py-6">
      <div className="panel p-6">
        <div className="flex items-center gap-1.5 mb-6">
          {allQuestions.map((item, index) => (
            <div
              key={item.id}
              className={cn(
                'h-1.5 flex-1 rounded-full transition-colors',
                index < currentIndex
                  ? 'bg-[var(--brass-bright)]'
                  : index === currentIndex
                    ? 'bg-[var(--brass)]'
                    : 'bg-[var(--walnut-raised)]',
              )}
            />
          ))}
        </div>

        <p className="text-xs text-[var(--ivory-muted)] mb-2 font-numeric">
          {t('academy.quiz.progress', { current: currentIndex + 1, total: allQuestions.length })}
        </p>
        <h3 className="font-display text-base text-[var(--ivory)] mb-5 leading-snug">
          {question.question}
        </h3>

        <div className="space-y-2.5">
          {question.options.map((option, index) => {
            const letter = String.fromCharCode(65 + index);
            const state = !showExplanation
              ? 'idle'
              : index === question.correctIndex
                ? 'correct'
                : selectedIndex === index
                  ? 'wrong'
                  : 'dim';
            return (
              <AcademyQuizOption
                key={option}
                label={option}
                letter={letter}
                state={state}
                disabled={showExplanation}
                onSelect={() => handleSelect(index)}
                ariaLabel={t('academy.quiz.optionAria', { letter, option })}
              />
            );
          })}
        </div>

        {showExplanation ? (
          <AcademyQuizExplanation tone={isCorrect ? 'correct' : 'wrong'} className="mt-4">
            <p className="font-semibold mb-1">
              {isCorrect ? t('academy.quiz.correctMark') : t('academy.quiz.wrongMark')}
            </p>
            <p>{question.explanation}</p>
          </AcademyQuizExplanation>
        ) : null}

        {showExplanation && (
          <div className="mt-5 flex justify-end">
            <Button variant="default" onClick={handleNext}>
              {currentIndex < allQuestions.length - 1
                ? t('academy.quiz.next')
                : t('academy.quiz.viewResult')}
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
