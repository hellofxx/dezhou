import { useTranslation } from 'react-i18next';
import { AlertTriangle, ArrowRight, CheckCircle2, Home, RotateCcw, Target, Trophy } from 'lucide-react';
import { ResultSlip, type ResultSlipBadge, type ResultSlipMetric } from '@/shared/components/feedback/ResultSlip';
import type { ResultAction } from '@/shared/components/feedback/ResultActions';
import { ACADEMY_MASTERY_THRESHOLDS, getMasteryState } from '@/shared/utils/academyMasteryScale';
import type { DrillResult } from './drills/types';
import CourseMistakeReview from './CourseMistakeReview';
import type { QuizQuestion } from '../types';

interface CourseDoneSlipProps {
  open: boolean;
  isDrill: boolean;
  quizScore: number;
  /** 首次正式测验成绩（掌握度口径）；缺省回退本次成绩。 */
  firstScore?: number;
  /** 已完成测验次数；大于 1 时并列展示首考成绩。 */
  attemptCount?: number;
  /** 本轮测验答错题 id；仅用于本次结果复盘，不属于掌握度或持久化。 */
  wrongQuestionIds?: readonly string[];
  /** 本轮测验题库；按 id 复原本地化题面、正确选项与解析。 */
  quizQuestions?: readonly QuizQuestion[];
  drillResult: DrillResult | null;
  nextLesson: { id: string; title: string } | undefined;
  onNext: () => void;
  onBack: () => void;
  /** 返回入口文案（来源感知，由 CourseView 经 resolveCourseBack 提供） */
  backLabel: string;
  onRestart: () => void;
  onClose: () => void;
}

/** 课程完成纸条：回执面板保留在背后，关闭即揭示。 */
export default function CourseDoneSlip({
  open,
  isDrill,
  quizScore,
  firstScore,
  attemptCount = 1,
  wrongQuestionIds,
  quizQuestions,
  drillResult,
  nextLesson,
  onNext,
  onBack,
  backLabel,
  onRestart,
  onClose,
}: CourseDoneSlipProps) {
  const { t } = useTranslation();
  // 训练没有掌握度门槛：不调用阈值判定，保持中性的完成标题与动作。
  const masteryState = isDrill ? 'untested' : getMasteryState(firstScore ?? quizScore);
  const isMastered = masteryState === 'mastered';
  const isRetake = attemptCount > 1;
  const outcomeTitle = isMastered
    ? t('academy.courseView.lessonMastered', { defaultValue: '本课已掌握' })
    : masteryState === 'passing'
      ? t('academy.courseView.lessonPassing', { defaultValue: '通过，继续巩固' })
      : t('academy.courseView.lessonNeedsReview', { defaultValue: '待复习，先补薄弱点' });
  const outcomeHint = isMastered
    ? t('academy.courseView.masteryHintMastered', {
        defaultValue: '首次测验达到 {{mastered}} 分，已掌握本课核心。继续下一课，把知识用起来。',
        mastered: ACADEMY_MASTERY_THRESHOLDS.mastered,
        passing: ACADEMY_MASTERY_THRESHOLDS.passing,
      })
    : masteryState === 'passing'
      ? t('academy.courseView.masteryHintPassing', {
          defaultValue: '首次测验达到通过线，但未到 {{mastered}} 分掌握线。回看错题解析，再重学一次。',
          mastered: ACADEMY_MASTERY_THRESHOLDS.mastered,
          passing: ACADEMY_MASTERY_THRESHOLDS.passing,
        })
      : t('academy.courseView.masteryHintNeedsReview', {
          defaultValue: '首次测验未到 {{passing}} 分通过线。先回看错题解析、重学本课，再重练一次。',
          mastered: ACADEMY_MASTERY_THRESHOLDS.mastered,
          passing: ACADEMY_MASTERY_THRESHOLDS.passing,
        });
  const masteryBadge: ResultSlipBadge = isMastered
    ? {
        label: t('academy.courseView.masteryBadgeMastered', { defaultValue: '掌握度：已掌握' }),
        tone: 'success',
        icon: <Trophy className="h-3.5 w-3.5" />,
      }
    : masteryState === 'passing'
      ? {
          label: t('academy.courseView.masteryBadgePassing', { defaultValue: '掌握度：通过' }),
          tone: 'brass',
          icon: <CheckCircle2 className="h-3.5 w-3.5" />,
        }
      : {
          label: t('academy.courseView.masteryBadgeNeedsReview', { defaultValue: '掌握度：待复习' }),
          tone: 'warning',
          icon: <AlertTriangle className="h-3.5 w-3.5" />,
        };

  const title = isDrill ? t('academy.courseView.drillComplete', { defaultValue: '训练完成！' }) : outcomeTitle;
  const subtitle = isDrill
    ? nextLesson
      ? t('academy.courseView.nextUp', { defaultValue: '下一步：{{title}}', title: nextLesson.title })
      : t('academy.courseView.pathComplete', { defaultValue: '这一段学习已完成' })
    : outcomeHint;

  const drillMetrics: ResultSlipMetric[] = [
    { label: t('academy.courseView.drillScore', { defaultValue: '训练成绩' }), value: `${drillResult?.correct ?? 0}/${drillResult?.total ?? 0}`, icon: <Target className="w-4 h-4" />, accent: 'brass' },
    { label: t('academy.courseView.accuracy', { defaultValue: '正确率' }), value: `${quizScore}%`, accent: 'success' },
    { label: t('academy.courseView.timeSpent', { defaultValue: '用时' }), value: `${((drillResult?.timeTaken ?? 0) / 1000).toFixed(1)}s` },
  ];
  const quizMetrics: ResultSlipMetric[] = [
    {
      label: t('academy.courseView.quizScoreLabel', { defaultValue: '本次得分' }),
      value: `${quizScore}`,
      icon: <Target className="w-4 h-4" />,
      accent: isMastered ? 'success' : 'brass',
    },
  ];
  if (isRetake) {
    quizMetrics.push({
      label: t('academy.courseView.firstQuizScore', { defaultValue: '首考成绩' }),
      value: `${firstScore ?? quizScore}`,
      accent: 'brass',
    });
  }
  const metrics = isDrill && drillResult ? drillMetrics : quizMetrics;

  const actions: ResultAction[] = [];
  if (isDrill || isMastered) {
    if (nextLesson) {
      actions.push({
        label: t('academy.courseView.nextLesson', { defaultValue: '下一课：{{title}}', title: nextLesson.title }),
        onClick: onNext,
        variant: 'primary',
        icon: <ArrowRight className="w-4 h-4" />,
      });
    }
    actions.push({
      label: t('academy.courseView.restartLesson', { defaultValue: '重学本课' }),
      onClick: onRestart,
      variant: 'secondary',
      icon: <RotateCcw className="w-4 h-4" />,
    });
    actions.push({
      label: backLabel,
      onClick: onBack,
      variant: nextLesson ? 'outline' : 'primary',
      icon: <Home className="w-4 h-4" />,
    });
  } else {
    actions.push({
      label: t('academy.courseView.restartLesson', { defaultValue: '重学本课' }),
      onClick: onRestart,
      variant: 'primary',
      icon: <RotateCcw className="w-4 h-4" />,
    });
    if (nextLesson) {
      actions.push({
        label: t('academy.courseView.nextLesson', { defaultValue: '下一课：{{title}}', title: nextLesson.title }),
        onClick: onNext,
        variant: 'outline',
        icon: <ArrowRight className="w-4 h-4" />,
      });
    }
    actions.push({ label: backLabel, onClick: onBack, variant: 'outline', icon: <Home className="w-4 h-4" /> });
  }

  const hasMistakeReview = !isDrill && Boolean(wrongQuestionIds?.length && quizQuestions?.length);
  const showDetail = !isDrill && (isRetake || hasMistakeReview);

  return (
    <ResultSlip
      open={open}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      tone={isDrill || isMastered ? 'success' : masteryState === 'passing' ? 'neutral' : 'warning'}
      metrics={metrics}
      badges={isDrill ? undefined : [masteryBadge]}
      detail={
        showDetail ? (
          <div className="space-y-4">
            {isRetake ? (
              <p className="text-center text-xs leading-relaxed text-[var(--ivory-muted)]">
                {t('academy.courseView.retakeMasteryNote', {
                  defaultValue: '重考只作练习；掌握度仍按首次测验成绩判定。',
                })}
              </p>
            ) : null}
            {hasMistakeReview && wrongQuestionIds && quizQuestions ? (
              <CourseMistakeReview
                wrongQuestionIds={wrongQuestionIds}
                questions={quizQuestions}
              />
            ) : null}
          </div>
        ) : undefined
      }
      actions={actions}
    />
  );
}
