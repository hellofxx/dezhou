import { useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Lock, ArrowLeft, ArrowRight, CircleCheck } from 'lucide-react';
import {
  findLessonSummaryById,
  getCoreLevelLessons,
  getLevelSummariesByVariant,
} from '../utils/academyMeta';
import { resolveLessonTitle, resolveLevelTitle } from '../utils/titleKeys';
import { buildLearningStages } from '../utils/learningStages';
import {
  isCourseStageUnlockedByCompleted,
  isStageCredited,
} from '@/shared/utils/courseRelationAccess';
import { useDebugModeStore } from '@/shared/stores/debugMode';
import { Button } from '@/shared/components/ui/button';
import type { Lesson, LessonSummary } from '../types';
import type { PokerVariant } from '@/shared/types/elo';
import { COURSE_ICONS } from '@/shared/constants/icons';

const EMPTY_CREDIT_LEVELS: readonly string[] = [];

interface CourseLockedViewProps {
  lesson: Lesson;
  levelLocked: boolean;
  /** 前置 Level 条目的 ID 列表 */
  prereqLevelIds: string[];
  /** 缺失的课程级前置 ID 列表 */
  missingPrereqLessonIds: string[];
  completedLessons: string[];
  /** 当前课程所属变体；前置 Level 汇总按该变体解析（缺省 standard） */
  variant?: PokerVariant;
  /** 定位测评免修 Level（仅 L1–L4 生效，与门禁同源；缺省 []） */
  creditLevels?: readonly string[];
  /** 基础入门是否完成（L1 解锁前置；缺省 true） */
  basicsCompleted?: boolean;
  /** 返回出口（来源感知，由 CourseView 经 resolveCourseBack 提供）；缺省回实战地图 */
  onBack?: () => void;
  /** 返回文案（来源感知，由 CourseView 传入）；缺省用 academy.courseView.backToAcademy */
  backLabel?: string;
}

function levelIdOf(entry: { id?: string; level: number }): string {
  return entry.id ?? `l${entry.level}`;
}

export function CourseLockedView({
  lesson,
  levelLocked,
  prereqLevelIds,
  missingPrereqLessonIds,
  completedLessons,
  variant = 'standard',
  creditLevels = EMPTY_CREDIT_LEVELS,
  basicsCompleted = true,
  onBack,
  backLabel,
}: CourseLockedViewProps) {
  const navigate = useNavigate();
  // 去完成前置课时沿用当前来源 state，返回目标与文案保持不变（§17 R1）
  const location = useLocation();
  const { t } = useTranslation();
  const debugUnlocked = useDebugModeStore((s) => s.unlockAll);

  // 前置 Level 汇总按当前变体获取，不硬编码标准 Level 表
  const levels = useMemo(() => getLevelSummariesByVariant(variant), [variant]);
  const stages = useMemo(() => buildLearningStages(levels).stages, [levels]);
  const progress = useMemo(
    () => ({ basicsCompleted, completedLessons, creditLevels }),
    [basicsCompleted, completedLessons, creditLevels],
  );
  const accessOptions = useMemo(() => ({ debugUnlocked }), [debugUnlocked]);

  // 无显式前置时回退到前一个条目标题（如 l4 → "进阶思维 · 范围、EV 与 GTO"）
  const levelEntry = levels.find((l) => l.lessons.some((x) => x.id === lesson.id));
  const entryIdx = levelEntry ? levels.indexOf(levelEntry) : -1;
  const prevLevel = entryIdx > 0 ? levels[entryIdx - 1] : undefined;
  const PrevLevelIcon = prevLevel ? COURSE_ICONS[prevLevel.icon] : null;
  const fallbackTitle = prevLevel ? resolveLevelTitle(t, prevLevel) : undefined;
  const requiredLevelText =
    prereqLevelIds.length > 0
      ? prereqLevelIds
          .map((id) => {
            const entry = levels.find((l) => levelIdOf(l) === id);
            return entry ? resolveLevelTitle(t, entry) : undefined;
          })
          .filter(Boolean)
          .join('、')
      : fallbackTitle ?? `Level ${Math.max(1, lesson.level - 1)}`;

  const getLevelEntry = (levelId: string) => levels.find((l) => levelIdOf(l) === levelId);

  // 计算前置 Level 条目完成进度（仅核心课，与门禁同源）
  const getLevelEntryCompletion = (levelId: string) => {
    const entry = getLevelEntry(levelId);
    if (!entry) return { completed: 0, total: 0, percent: 0 };
    const coreLessons = getCoreLevelLessons(entry);
    const total = coreLessons.length;
    const completed = coreLessons.filter((l) => completedLessons.includes(l.id)).length;
    return { completed, total, percent: total > 0 ? Math.round((completed / total) * 100) : 0 };
  };

  // 找某 Level 第一个未完成课程
  const findFirstIncompleteLesson = (levelId: string): LessonSummary | undefined => {
    const entry = getLevelEntry(levelId);
    if (!entry) return undefined;
    return getCoreLevelLessons(entry).find((l) => !completedLessons.includes(l.id));
  };

  // Level 自身是否已解锁 + 是否被 L1–L4 免修覆盖（与共享门禁同一判定）
  const getLevelAccess = (levelId: string): { unlocked: boolean; credited: boolean } => {
    const stage = stages.find((item) => item.id === levelId);
    if (!stage) return { unlocked: false, credited: false };
    return {
      unlocked: isCourseStageUnlockedByCompleted(stage, stages, progress, accessOptions),
      credited: isStageCredited(stage, creditLevels),
    };
  };

  const renderLevelAction = (levelId: string, firstIncomplete: LessonSummary | undefined) => {
    const { unlocked, credited } = getLevelAccess(levelId);
    if (credited) {
      return (
        <span className="inline-flex items-center gap-1 text-xs text-[var(--brass-bright)] shrink-0">
          {t('academy.courseView.exempt', { defaultValue: '已免修' })}
        </span>
      );
    }
    const { completed, total } = getLevelEntryCompletion(levelId);
    if (total > 0 && completed >= total) {
      return (
        <span className="inline-flex items-center gap-1 text-xs text-[var(--success)] shrink-0">
          <CircleCheck size={14} />
          {t('academy.courseView.completed', { defaultValue: '已完成' })}
        </span>
      );
    }
    // 前置 Level 自身未解锁：只给说明文字，不渲染可点 CTA
    if (!unlocked) {
      return (
        <span className="max-w-[45%] shrink-0 text-right text-xs leading-relaxed text-[var(--ivory-muted)]">
          {t('academy.courseView.completeLevelFirst', {
            defaultValue: '请先完成该 Level 的所有课程',
          })}
        </span>
      );
    }
    if (!firstIncomplete) return null;
    return (
      <Button
        size="sm"
        onClick={() => navigate(`/lesson/${firstIncomplete.id}`, { state: location.state })}
        className="gap-1 shrink-0 px-3 py-1.5 text-xs min-h-11"
      >
        {t('academy.courseView.goComplete', { defaultValue: '去完成' })}
        <ArrowRight size={12} />
      </Button>
    );
  };

  return (
    <div className="flex flex-col items-center justify-center h-full gap-4 px-6 py-12">
      <Lock size={40} className="text-[var(--ivory-muted)]" />
      <div className="text-center space-y-4">
        <h2 className="text-[var(--ivory)] font-display text-lg">
          {t('academy.courseView.lockedTitle', { defaultValue: '该课程尚未解锁' })}
        </h2>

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
                  const entry = getLevelEntry(levelId);
                  if (!entry) return null;
                  const LevelIcon = COURSE_ICONS[entry.icon];
                  const { completed, total, percent } = getLevelEntryCompletion(levelId);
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
                      {renderLevelAction(levelId, firstIncomplete)}
                    </div>
                  );
                })
              : levelEntry && entryIdx > 0 && prevLevel && (() => {
                  const prevLevelId = levelIdOf(prevLevel);
                  const firstIncomplete = findFirstIncompleteLesson(prevLevelId);
                  return (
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
                      {renderLevelAction(prevLevelId, firstIncomplete)}
                    </div>
                  );
                })()}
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
            {missingPrereqLessonIds.map((id) => {
              const summary = findLessonSummaryById(id);
              const title = summary ? resolveLessonTitle(t, summary) : id;
              return (
                <Button variant="bare"
                  key={id}
                  onClick={() => navigate(`/lesson/${id}`, { state: location.state })}
              className="min-h-11 flex items-center gap-2 rounded-lg bg-[var(--walnut-raised)] border border-[var(--walnut-border)] px-4 text-left w-full hover:border-[var(--brass-bright)]/50 transition-colors group"
                >
                  <span className="text-xs text-[var(--ivory)] group-hover:text-[var(--brass-bright)] transition-colors">
                    {title}
                  </span>
                  <ArrowRight size={14} className="text-[var(--ivory-muted)] group-hover:text-[var(--brass-bright)] transition-colors ml-auto shrink-0" />
                </Button>
              );
            })}
          </div>
        )}
      </div>

      <Button
        onClick={onBack ?? (() => navigate('/academy'))}
        className="mt-2 min-h-11 gap-2 px-5 py-2"
      >
            <ArrowLeft size={16} aria-hidden="true" />
        {backLabel ?? t('academy.courseView.backToAcademy', { defaultValue: '返回实战地图' })}
      </Button>
    </div>
  );
}
