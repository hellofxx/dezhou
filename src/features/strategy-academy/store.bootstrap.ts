/**
 * strategy-academy 启动引导：注册成就检查数据源 + 初始 ELO 同步。
 * 依赖倒置（P2-2）：progress store 不再动态 import 本模块，
 * 改为本模块向 achievementRegistry 注册数据源，progress 遍历注册表查询。
 * 由应用入口 import 本文件触发注册（见 src/main.tsx）。
 */
import { registerAchievementSource } from '@/shared/stores/achievementRegistry';
import { registerAcademyDataSource } from '@/shared/stores/academyDataSourceRegistry';
import { registerLearningArchiveProvider } from '@/shared/stores/learningArchiveRegistry';
import type { PokerVariant } from '@/shared/types/elo';
import type {
  AcademyLessonMeta,
  AcademyLearningStagesSnapshot,
  AcademyLessonAttemptSnapshot,
  AcademyNextLessonOptions,
  AcademyProgressSnapshot,
} from '@/shared/types/academyDataSource';
import type { LessonAttemptRecord } from './types';
import { useAcademyStore } from './store';
import { progressCommands } from '@/features/progress/api';
import { isDebugUnlockActive } from '@/shared/stores/debugMode';
import {
  findLessonSummaryById,
  getLevelSummariesByVariant,
} from './utils/academyMeta';
import { buildLearningStages } from './utils/learningStages';
import { findNextAccessibleLesson } from './utils/nextStep';
import { academyLearningArchiveProvider } from './utils/learningArchive';

registerLearningArchiveProvider(academyLearningArchiveProvider);

// 成就检查数据源：progress store 的 checkCondition 经注册表查询（T7/B4 idempotency）
registerAchievementSource({
  id: 'strategy-academy',
  isLevelLessonsCompleted: (level) => useAcademyStore.getState().isLevelLessonsCompleted(level),
  getCertifications: () => useAcademyStore.getState().certifications,
  areAllLevelsCertified: () => useAcademyStore.getState().areAllLevelsCertified(),
  isTrackCompleted: (trackId) => useAcademyStore.getState().isTrackCompleted(trackId),
});

// 学院课程数据源（P3 依赖倒置）：progress 的每日训练计划 / 进步回放经注册表查询，
// 消除 progress → strategy-academy 的直接 import（每日训练计划的「下一课」逻辑回迁本模块）。
let cachedAttemptsSource: Record<string, LessonAttemptRecord> | undefined;
let cachedAttemptsSnapshot: Record<string, AcademyLessonAttemptSnapshot> = {};

/** lessonAttempts → 进步回放快照；按源对象引用缓存，保证 useSyncExternalStore 快照稳定。 */
function getLessonAttemptsSnapshot(): Record<string, AcademyLessonAttemptSnapshot> {
  const attempts = useAcademyStore.getState().lessonAttempts;
  if (attempts !== cachedAttemptsSource) {
    cachedAttemptsSource = attempts;
    cachedAttemptsSnapshot = Object.fromEntries(
      Object.entries(attempts).map(([lessonId, record]) => [
        lessonId,
        {
          firstScore: record.firstScore,
          lastScore: record.lastScore,
          attempts: record.attempts,
        },
      ]),
    );
  }
  return cachedAttemptsSnapshot;
}

// 学习段（Level）快照：按 activeVariant 缓存，同变体复用同一对象（useSyncExternalStore 稳定引用）
let cachedStagesVariant: PokerVariant | undefined;
let cachedStagesSnapshot: AcademyLearningStagesSnapshot = { stages: [] };

function getLearningStagesSnapshot(): AcademyLearningStagesSnapshot {
  const variant = useAcademyStore.getState().activeVariant;
  if (variant !== cachedStagesVariant) {
    cachedStagesVariant = variant;
    cachedStagesSnapshot = buildLearningStages(getLevelSummariesByVariant(variant));
  }
  return cachedStagesSnapshot;
}

// 进度快照：同时暴露 completedLessons / 免修 creditLevels / basicsCompleted，
// 按源引用缓存，保证 useSyncExternalStore 快照稳定（placement / basics 变化也触发重算）。
const EMPTY_CREDIT_LEVELS: readonly string[] = [];
let cachedProgressSource: unknown;
let cachedCreditSource: readonly string[] | undefined;
let cachedBasicsSource: boolean | undefined;
let cachedProgressSnapshot: AcademyProgressSnapshot = {
  completedLessons: [],
  creditLevels: EMPTY_CREDIT_LEVELS,
  basicsCompleted: false,
};

function getAcademyProgressSnapshot(): AcademyProgressSnapshot {
  const state = useAcademyStore.getState();
  const creditLevels = state.placement?.creditLevels ?? EMPTY_CREDIT_LEVELS;
  const basicsCompleted = state.basicsProgress.completed;
  if (
    state.progress !== cachedProgressSource ||
    creditLevels !== cachedCreditSource ||
    basicsCompleted !== cachedBasicsSource
  ) {
    cachedProgressSource = state.progress;
    cachedCreditSource = creditLevels;
    cachedBasicsSource = basicsCompleted;
    cachedProgressSnapshot = {
      completedLessons: state.progress.completedLessons,
      creditLevels,
      basicsCompleted,
    };
  }
  return cachedProgressSnapshot;
}

registerAcademyDataSource({
  findNextLesson: (completedLessons, options?: AcademyNextLessonOptions): AcademyLessonMeta | null => {
    const state = useAcademyStore.getState();
    const next = findNextAccessibleLesson({
      variant: state.activeVariant,
      completedLessons,
      creditLevels: options?.creditLevels ?? state.placement?.creditLevels ?? EMPTY_CREDIT_LEVELS,
      basicsCompleted: options?.basicsCompleted ?? state.basicsProgress.completed,
      debugUnlocked: isDebugUnlockActive(),
    });
    return next ? { id: next.id, title: next.title, level: next.level } : null;
  },
  getLessonMeta: (lessonId) => {
    const lesson = findLessonSummaryById(lessonId);
    return lesson ? { id: lesson.id, title: lesson.title, level: lesson.level } : undefined;
  },
  getAcademyProgressSnapshot,
  getLessonAttemptsSnapshot,
  getLearningStagesSnapshot,
  getActiveVariant: () => useAcademyStore.getState().activeVariant,
  subscribe: (listener) => useAcademyStore.subscribe(listener),
});

/**
 * P0：初始 ELO 种子改由 progress 的 onboarding.initialAbility（新手定位问项）投射。
 * emotionalControl 无 onboarding 对应问项，固定 50；仅 standard.gamesPlayed === 0 时写入。
 * 延迟到宏任务执行，规避模块加载顺序问题。
 */
if (typeof window !== 'undefined') {
  setTimeout(() => {
    progressCommands.seedEloFromOnboardingAbility(
      progressCommands.getOnboardingInitialAbility(),
    );
  }, 0);
}
