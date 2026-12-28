import { useMemo, useRef, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BackLink } from '@/shared/components/layout/BackLink';
import { Button } from '@/shared/components/ui/button';
import { academyMapFrom } from '@/shared/utils/courseBack';
import { motion } from 'framer-motion';
// UI-01: 动效单源 — 统一使用 motion.ts 预设，禁止内联 duration/ease 字面量
import { transitionSlow, transitionStandard } from '@/shared/utils/motion';
import { ArrowRight, Users, Clock, CircleCheck, CircleAlert, Lock } from 'lucide-react';
import { LEARNING_TRACKS, isTrackPrerequisiteMet } from '../data/learningTracks';
import { resolveTrackNextLesson } from '../utils/trackMeta';
import {
  resolveLessonTitle,
  resolveTrackName,
  resolveTrackDescription,
  resolveTrackAudience,
  resolveTrackDuration,
} from '../utils/titleKeys';
import {
  LEVEL_SUMMARIES as LEVELS,
  findLessonSummaryById,
} from '../utils/academyMeta';
import { resolveLeakFixLessonIds } from '../utils/leakFix';
import { useAcademyStore } from '../store';
import { useDebugModeStore } from '@/shared/stores/debugMode';
import { useProgressState } from '@/features/progress/api';
import { ProgressBar } from '@/shared/components/data-display/ProgressBar';
import { COURSE_ICONS } from '@/shared/constants/icons';

export default function LearningTracksView() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  // P1E-01: 消费 ?track= 参数（滚动/高亮）
  const [searchParams] = useSearchParams();
  const highlightTrackId = searchParams.get('track');
  const trackRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const { progress, activeTrackId, setActiveTrack, placement, basicsProgress } = useAcademyStore();
  // 调试解锁：解除全部轨道前置
  const debugUnlock = useDebugModeStore((s) => s.unlockAll);
  // 弱点修补轨道：按最弱 ELO 维度动态推荐未完成课（只读）
  const standardElo = useProgressState((s) => s.eloByVariant.standard);
  const leakFixLessonIds = useMemo(
    () => resolveLeakFixLessonIds(standardElo, progress.completedLessons),
    [standardElo, progress.completedLessons],
  );

  // P1E-01: ?track= 存在时滚动到目标轨道
  useEffect(() => {
    if (!highlightTrackId) return;
    const el = trackRefs.current[highlightTrackId];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [highlightTrackId]);

  return (
    <div className="h-full overflow-auto">
      <div className="py-6 space-y-6">
        {/* Header */}
        <motion.section
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={transitionSlow}
          className="panel p-0 relative brass-rail overflow-hidden"
        >
          <div className="p-5 md:p-6">
            <BackLink
              onClick={() => navigate('/academy')}
              label={t('academy.tracks.backToAcademy')}
              className="mb-4"
            />
            <h2 className="font-display text-2xl text-[var(--ivory)]">{t('academy.tracks.title')}</h2>
            <p className="text-sm text-[var(--ivory-dim)] mt-1">
              {t('academy.tracks.subtitle')}
            </p>
          </div>
        </motion.section>

        {/* Track cards — 超宽（xl）平铺两列承接 L2 展宽空间，header 居中 */}
        <div className="grid gap-4 xl:grid-cols-2 xl:items-start">
          {LEARNING_TRACKS.map((track, index) => {
            const isActive = activeTrackId === track.id;
            const TrackIcon = COURSE_ICONS[track.icon];
            const completedInTrack = track.lessonIds.filter((id) =>
              progress.completedLessons.includes(id)
            ).length;
            const totalInTrack = track.lessonIds.length;
            const progressPercent = totalInTrack > 0 ? Math.round((completedInTrack / totalInTrack) * 100) : 0;
            const isLeakFix = track.id === 'track-leak-fix';
            const leakFixLessons = isLeakFix
              ? leakFixLessonIds.flatMap((id) => {
                  const lesson = findLessonSummaryById(id);
                  return lesson ? [lesson] : [];
                })
              : [];

            // P1E-02: 前置条件检查改用课程完成口径（调试解锁时直接放行）
            const prereqMet = debugUnlock || isTrackPrerequisiteMet(track, progress.completedLessons);
            // ACAD-09：定位第一个未满足的前置 Level 的第一课，供"去学习"动态跳转
            // （旧实现固定跳 /academy/basics，与 prerequisiteLevelIds 不对应）
            const firstMissingLessonId = (() => {
              if (prereqMet || !track.prerequisiteLevelIds) return null;
              for (const prereqId of track.prerequisiteLevelIds) {
                const entry = LEVELS.find((l) => l.id === prereqId);
                if (!entry) continue;
                const missing = entry.lessons.find((l) => !progress.completedLessons.includes(l.id));
                if (missing) return missing.id;
              }
              return null;
            })();
            const prereqHint =
              !prereqMet && track.prerequisiteLevelIds
                ? t('academy.tracks.prereqHint', {
                    levels: track.prerequisiteLevelIds
                      .map((id) => id.replace(/^l/i, 'Level '))
                      .join('、'),
                  })
                : null;

            // 轨道下一课：门禁感知（跳过锁定课时；全部被锁时给出缺失前置与去学习入口）
            const trackResolution = isLeakFix
              ? null
              : resolveTrackNextLesson(track, {
                  completedLessons: progress.completedLessons,
                  creditLevels: placement?.creditLevels ?? [],
                  basicsCompleted: basicsProgress.completed,
                  debugUnlocked: debugUnlock,
                });
            const blockedResolution =
              trackResolution?.status === 'blocked' ? trackResolution : null;
            // 未开始且未选中的轨道不常驻重复提示；选中或已有进度后给出缺失前置
            const showBlockedHint =
              !!blockedResolution && (isActive || completedInTrack > 0 || !prereqMet);
            const blockedHint = showBlockedHint && blockedResolution
              ? blockedResolution.levelId === 'basics'
                ? t('academy.tracks.basicsLockedHint')
                : t('academy.tracks.levelLockedHint', {
                    level: blockedResolution.levelId.replace(/^l/i, 'Level '),
                    lesson:
                      findLessonSummaryById(blockedResolution.missingLessonIds[0] ?? '')?.title ?? '',
                  })
              : null;
            const hintText = prereqHint ?? blockedHint;
            const hintLessonId = firstMissingLessonId ?? blockedResolution?.missingLessonIds[0] ?? null;
            const nextLesson = isLeakFix
              ? leakFixLessonIds[0]
              : trackResolution?.status === 'playable'
                ? trackResolution.lessonId
                : undefined;
            const trackNextLesson = nextLesson;

            // P1E-01: 高亮被 ?track= 参数引用的轨道
            const isHighlighted = highlightTrackId === track.id;

            return (
              <motion.div
                key={track.id}
                ref={(el) => { trackRefs.current[track.id] = el; }}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...transitionStandard, delay: index * 0.08 }}
                className={`rounded-lg border p-5 transition-all ${
                  isHighlighted
                    ? 'border-[var(--brass-bright)] bg-[var(--brass-bright)]/8 ring-1 ring-[var(--brass-bright)]/40'
                    : isActive
                      ? 'border-[var(--brass-bright)]/60 bg-[var(--brass-bright)]/5'
                      : 'border-[var(--walnut-border)] bg-[var(--felt)] hover:border-[var(--brass)]/40'
                }`}
              >
                <div className="flex items-start gap-4">
                  {/* Icon */}
                  <div
                    className="w-12 h-12 rounded-lg flex items-center justify-center text-2xl shrink-0"
                    style={{ backgroundColor: `color-mix(in srgb, ${track.color} 8%, transparent)` }}
                  >
                    <TrackIcon size={24} aria-hidden="true" />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-display text-[16px] text-[var(--ivory)]">{resolveTrackName(t, track)}</h3>
                      {track.id === 'track-local-cn' && (
                        <span className="text-[11px] px-1.5 py-0.5 rounded bg-[var(--poker-indigo)]/25 text-[var(--poker-indigo-bright)]">
                          {t('academy.tracks.mergedIntoLevel7')}
                        </span>
                      )}
                      {isActive && (
                        <span className="text-[11px] px-1.5 py-0.5 rounded bg-[var(--brass-bright)]/20 text-[var(--brass-bright)]">
                          {t('academy.tracks.currentTrack')}
                        </span>
                      )}
                      {progressPercent === 100 && (
                        <CircleCheck size={16} className="text-[var(--poker-success)]" />
                      )}
                    </div>
                    <p className="text-xs text-[var(--ivory-muted)] mb-3">{resolveTrackDescription(t, track)}</p>

                    {/* P1E-03: 前置条件 / 门禁遮挡提示（附跳转链接） */}
                    {hintText && (
                      <div className="flex items-center gap-1.5 mb-3 text-xs text-[var(--brass-bright)]/90 bg-[var(--poker-warning-bg)] rounded px-2.5 py-1.5">
                        <CircleAlert size={14} className="shrink-0" />
                        <span>{hintText}</span>
                        <Button variant="bare"
                          onClick={() =>
                            hintLessonId
                              ? navigate(`/lesson/${hintLessonId}`, { state: academyMapFrom() })
                              : navigate('/academy/basics', { state: academyMapFrom() })
                          }
                          className="ml-auto text-[var(--brass-bright)] underline underline-offset-2 whitespace-nowrap"
                        >
                          {t('academy.tracks.goLearn')}
                        </Button>
                      </div>
                    )}

                    {/* Meta info */}
                    <div className="flex items-center gap-3 text-[11px] text-[var(--ivory-dim)] mb-3">
                      <span className="inline-flex items-center gap-1">
                        <Users size={12} />
                        {resolveTrackAudience(t, track)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock size={12} />
                        {resolveTrackDuration(t, track)}
                      </span>
                    </div>

                    {/* Progress */}
                    {!isLeakFix && (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[var(--ivory-dim)]">
                            {t('academy.tracks.lessonsCount', { completed: completedInTrack, total: totalInTrack })}
                          </span>
                          <span className="font-numeric text-[var(--brass-bright)]">{progressPercent}%</span>
                        </div>
                        <ProgressBar value={progressPercent} size="sm" />
                      </div>
                    )}

                    {isLeakFix && (
                      <div className="space-y-2">
                        <p className="text-xs text-[var(--ivory-muted)]">
                          {t('academy.tracks.recommendedByAbility')}
                        </p>
                        {leakFixLessons.length > 0 ? (
                          <ul className="space-y-1.5">
                            {leakFixLessons.map((lesson) => (
                              <li key={lesson.id}>
                                <Button variant="bare"
                                  type="button"
                                  onClick={() => navigate(`/lesson/${lesson.id}`, { state: academyMapFrom() })}
                                  className="flex w-full items-center justify-between gap-2 rounded-md border border-[var(--walnut-border)] bg-[var(--felt)] px-3 py-2 text-left text-xs text-[var(--ivory-dim)] hover:border-[var(--brass)]/50 hover:bg-[var(--felt-raised)]/40"
                                >
                                  <span className="min-w-0 truncate">
                                    {resolveLessonTitle(t, lesson)}
                                  </span>
                                  <ArrowRight size={12} className="shrink-0" />
                                </Button>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs text-[var(--ivory-muted)]">
                            {t('academy.tracks.leakFixAllDone')}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Actions — P1E-03: prereqMet=false 时禁用按钮 */}
                    <div className="flex items-center gap-2 mt-4">
                      <Button
                        variant={!prereqMet ? 'outline' : isActive ? 'secondary' : 'default'}
                        size="sm"
                        onClick={() => setActiveTrack(isActive ? null : track.id)}
                        disabled={!prereqMet}
                        className="h-auto gap-1 px-3 py-1.5 text-xs"
                      >
                        {!prereqMet && <Lock size={12} className="inline" />}
                        {isActive ? t('academy.tracks.deselectTrack') : t('academy.tracks.selectTrack')}
                      </Button>
                      {trackNextLesson && (
                        <Button variant="bare"
                          onClick={() => navigate(`/lesson/${trackNextLesson}`, { state: academyMapFrom() })}
                          disabled={!prereqMet}
                          className={`inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-md transition-colors ${
                            !prereqMet
                              ? 'bg-[var(--walnut-raised)] text-[var(--ivory-muted)] opacity-50 cursor-not-allowed'
                              : 'bg-[var(--walnut-raised)] text-[var(--ivory)] hover:text-[var(--brass-bright)]'
                          }`}
                        >
                          {isLeakFix
                            ? t('academy.tracks.startRecommendation')
                            : t('academy.tracks.continueLearning')}
                          <ArrowRight size={12} />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
