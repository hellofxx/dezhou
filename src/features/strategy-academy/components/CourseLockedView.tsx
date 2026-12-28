import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Lock, House, ArrowRight, CircleCheck } from 'lucide-react';
import { LEVEL_SUMMARIES as LEVELS } from '../utils/academyMeta';
import { resolveLevelTitle } from '../utils/titleKeys';
import { Button } from '@/shared/components/ui/button';
import type { Lesson, LessonSummary } from '../types';
import { COURSE_ICONS } from '@/shared/constants/icons';

interface CourseLockedViewProps {
  lesson: Lesson;
  levelLocked: boolean;
  /** 前置 Level 条目的 ID 列表 */
  prereqLevelIds: string[];
  /** 缺失的课程级前置 ID 列表 */
  missingPrereqLessonIds: string[];
  completedLessons: string[];
  /** 返回出口（来源感知，由 CourseView 经 resolveCourseBack 提供）；缺省回实战地图 */
  onBack?: () => void;
  /** 返回文案（来源感知，由 CourseView 传入）；缺省用 academy.courseView.backToAcademy */
  backLabel?: string;
}

export function CourseLockedView({
  lesson,
  levelLocked,
  prereqLevelIds,
  missingPrereqLessonIds,
  completedLessons,
  onBack,
  backLabel,
}: CourseLockedViewProps) {
  const navigate = useNavigate();
  // 去完成前置课时沿用当前来源 state，返回目标与文案保持不变（§17 R1）
  const location = useLocation();
  const { t } = useTranslation();

  // 无显式前置时回退到前一个条目标题（如 l4b → "进阶思维·范围与EV"）
  const levelEntry = LEVELS.find((l) => l.lessons.some((x) => x.id === lesson.id));
  const entryIdx = levelEntry ? LEVELS.indexOf(levelEntry) : -1;
  const prevLevel = entryIdx > 0 ? LEVELS[entryIdx - 1] : undefined;
  const PrevLevelIcon = prevLevel ? COURSE_ICONS[prevLevel.icon] : null;
  const fallbackTitle = levelEntry && entryIdx > 0 ? LEVELS[entryIdx - 1]?.title : undefined;
  const requiredLevelText =
    prereqLevelIds.length > 0
      ? prereqLevelIds
          .map((id) => LEVELS.find((l) => l.id === id)?.title)
          .filter(Boolean)
          .join('、')
      : fallbackTitle ?? `Level ${Math.max(1, lesson.level - 1)}`;

  // 计算前置 Level 条目完成进度
  const getLevelEntryCompletion = (levelId: string) => {
    const entry = LEVELS.find((l) => l.id === levelId);
    if (!entry) return { completed: 0, total: 0, percent: 0 };
    const total = entry.lessons.length;
    const completed = entry.lessons.filter((l) => completedLessons.includes(l.id)).length;
    return { completed, total, percent: total > 0 ? Math.round((completed / total) * 100) : 0 };
  };

  // 找某 Level 第一个未完成课程
  const findFirstIncompleteLesson = (levelId: string): LessonSummary | undefined => {
    const entry = LEVELS.find((l) => l.id === levelId);
    if (!entry) return undefined;
    return entry.lessons.find((l) => !completedLessons.includes(l.id));
  };

  return (
    <div className="flex flex-col items-center justify-center h-full gap-4 px-6 py-12">
      <Lock size={40} className="text-[var(--ivory-muted)]" />
      <div className="text-center space-y-4">
        <p className="text-[var(--ivory)] font-display text-lg">
          {t('academy.courseView.lockedTitle', { defaultValue: '该课程尚未解锁' })}
        </p>

        {levelLocked && (
          <div className="space-y-3">
            <p className="text-sm text-[var(--ivory-muted)]">
              {t('academy.courseView.prereqHint', {
                defaultValue: '请先完成以下前置课程，再来学习本课程。',
              })}
            </p>

            {/* 列出需要的前置 Level 条目 */}
            {prereqLevelIds.length > 0
              ? prereqLevelIds.map((levelId) => {
                  const entry = LEVELS.find((l) => l.id === levelId);
                  if (!entry) return null;
                  const LevelIcon = COURSE_ICONS[entry.icon];
                  const { completed, total, percent } = getLevelEntryCompletion(levelId);
                  const isAllCompleted = completed >= total;
                  const firstIncomplete = findFirstIncompleteLesson(levelId);

                  return (
                    <div
                      key={levelId}
                      className="flex items-center gap-3 rounded-lg bg-[var(--walnut-raised)] border border-[var(--walnut-border)] px-4 py-3 text-left"
                    >
                      <span className="text-xl shrink-0"><LevelIcon size={20} aria-hidden="true" /></span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-[var(--ivory)] font-display">
                          {resolveLevelTitle(t, entry)}
                        </p>
                        <p className="text-xs text-[var(--ivory-muted)] mt-0.5">
                          {t('academy.courseView.completed', { defaultValue: '已完成' })}{' '}
                          <span className="font-numeric text-[var(--brass-bright)]">{completed}</span>
                          /<span className="font-numeric">{total}</span>{' '}
                          {t('academy.courseView.lessonUnit', { defaultValue: '课时' })}
                        </p>
                        {/* 细进度条 */}
                        <div className="w-full h-1 rounded-full bg-[var(--walnut)] mt-1.5 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[var(--brass-bright)] transition-all duration-500"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                      {isAllCompleted ? (
                        <span className="inline-flex items-center gap-1 text-xs text-[var(--success)] shrink-0">
                          <CircleCheck size={14} />
                          {t('academy.courseView.completed', { defaultValue: '已完成' })}
                        </span>
                      ) : firstIncomplete ? (
                        <Button
                          size="sm"
                          onClick={() => navigate(`/lesson/${firstIncomplete.id}`, { state: location.state })}
                          className="gap-1 shrink-0 px-3 py-1.5 text-xs"
                        >
                          {t('academy.courseView.goComplete', { defaultValue: '去完成' })}
                          <ArrowRight size={12} />
                        </Button>
                      ) : null}
                    </div>
                  );
                })
              : levelEntry && entryIdx > 0 && (
                  <div className="flex items-center gap-3 rounded-lg bg-[var(--walnut-raised)] border border-[var(--walnut-border)] px-4 py-3 text-left">
                    <span className="text-xl shrink-0">
                      {PrevLevelIcon ? <PrevLevelIcon size={20} aria-hidden="true" /> : null}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-[var(--ivory)] font-display">
                        {requiredLevelText}
                      </p>
                      <p className="text-xs text-[var(--ivory-muted)] mt-0.5">
                        {t('academy.courseView.completeLevelFirst', {
                          defaultValue: '请先完成该 Level 的所有课程',
                        })}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => {
                        const prevEntry = LEVELS[entryIdx - 1];
                        if (prevEntry) {
                          const firstIncomplete = prevEntry.lessons.find(
                            (l) => !completedLessons.includes(l.id)
                          );
                          if (firstIncomplete) {
                            navigate(`/lesson/${firstIncomplete.id}`, { state: location.state });
                          }
                        }
                      }}
                      className="gap-1 shrink-0 px-3 py-1.5 text-xs"
                    >
                      {t('academy.courseView.goComplete', { defaultValue: '去完成' })}
                      <ArrowRight size={12} />
                    </Button>
                  </div>
                )}
          </div>
        )}

        {/* 课程级前置缺失（prerequisites 字段） */}
        {!levelLocked && missingPrereqLessonIds.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm text-[var(--ivory-muted)]">
              {t('academy.courseView.missingPrereqHint', {
                defaultValue: '请先完成以下前置课程：',
              })}
            </p>
            {missingPrereqLessonIds.map((id) => (
              <Button variant="bare"
                key={id}
                onClick={() => navigate(`/lesson/${id}`, { state: location.state })}
                className="flex items-center gap-2 rounded-lg bg-[var(--walnut-raised)] border border-[var(--walnut-border)] px-4 py-2.5 text-left w-full hover:border-[var(--brass-bright)]/50 transition-colors group"
              >
                <span className="text-xs text-[var(--ivory)] group-hover:text-[var(--brass-bright)] transition-colors">
                  {id}
                </span>
                <ArrowRight size={14} className="text-[var(--ivory-muted)] group-hover:text-[var(--brass-bright)] transition-colors ml-auto shrink-0" />
              </Button>
            ))}
          </div>
        )}
      </div>

      <Button
        onClick={onBack ?? (() => navigate('/academy'))}
        className="mt-2 min-h-11 gap-2 px-5 py-2"
      >
        <House size={16} />
        {backLabel ?? t('academy.courseView.backToAcademy', { defaultValue: '返回实战地图' })}
      </Button>
    </div>
  );
}
