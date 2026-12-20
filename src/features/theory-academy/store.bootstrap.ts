/**
 * theory-academy 启动引导：注册成就检查数据源 + 理论数据源。
 * 依赖倒置（P2-2 / P3）：progress store 不动态 import 本模块，
 * 改为本模块向 achievementRegistry / theoryDataSourceRegistry 注册数据源，progress 遍历注册表查询。
 * 由应用入口 import 本文件触发注册（见 src/main.tsx）。
 */
import { registerAchievementSource } from '@/shared/stores/achievementRegistry';
import { registerTheoryDataSource } from '@/shared/stores/theoryDataSourceRegistry';
import { registerLearningArchiveProvider } from '@/shared/stores/learningArchiveRegistry';
import { getAcademyDataSource, onAcademyDataRegister } from '@/shared/stores/academyDataSourceRegistry';
import type {
  TheoryChapterAttemptSnapshot,
  TheoryChapterMeta,
  TheoryLearningSnapshot,
} from '@/shared/types/theoryDataSource';
import { useTheoryStore } from './store';
import type { TheoryChapterSummary, TheoryProgress } from './types';
import { findLevelSummaryByChapterId, findNextTheoryChapter, isLevelFullyCompleted } from './utils/theoryMeta';
import { chapterTitleKey } from './utils/titleKeys';
import { getChapterCatalog } from './utils/chapterCatalog';
import { theoryLearningArchiveProvider } from './utils/learningArchive';
import { isCheckpointUnlocked } from './utils/checkpoint';

registerLearningArchiveProvider(theoryLearningArchiveProvider);

// 成就检查数据源（仅 theory 专用可选方法；academy 类方法返回安全缺省值，T7/B4 idempotency）
registerAchievementSource({
  id: 'theory-academy',
  isLevelLessonsCompleted: () => false,
  getCertifications: () => ({}),
  areAllLevelsCertified: () => false,
  isTrackCompleted: () => false,
  getCompletedChapters: () => useTheoryStore.getState().progress.completedChapters,
  isTheoryLevelFullyCompleted: (level) => {
    const completed = useTheoryStore.getState().progress.completedChapters;
    for (let lv = 1; lv <= level; lv++) {
      if (!isLevelFullyCompleted(`t${lv}`, completed)) return false;
    }
    return true;
  },
});

/** 目录层 duration（如 '12 min'）→ 分钟数；解析失败回落 0 */
function parseEstimatedMinutes(duration: string): number {
  const minutes = Number.parseInt(duration, 10);
  return Number.isFinite(minutes) ? minutes : 0;
}

/** 目录摘要 → registry 元数据（路由字符串在此单点拼接，消费方只跳转不解析） */
function toChapterMeta(chapter: TheoryChapterSummary): TheoryChapterMeta {
  return {
    chapterId: chapter.id,
    // 摘要层只带数字 level，registry 契约要求 't1'–'t9' 形式的 Level id
    levelId: findLevelSummaryByChapterId(chapter.id)?.id ?? `t${chapter.level}`,
    title: chapter.title,
    titleKey: chapterTitleKey(chapter.id),
    route: `/theory/chapter/${chapter.id}`,
    estimatedMinutes: parseEstimatedMinutes(chapter.duration),
  };
}

/**
 * 下一章元数据：理论 store 的完成态是权威来源，调用方列表仅作补充。
 * 每日计划传入的是策略课时 id（非理论章节），不能覆盖理论进度；并集可兼容
 * 持有更新快照的理论侧调用方，且额外 id 在 findNextTheoryChapter 内自然被忽略。
 * 免修 Level / 当前变体等其余口径取 theory store 实时进度。
 */
function findNextChapterMeta(completedChapterIds: readonly string[]): TheoryChapterMeta | null {
  const progress: TheoryProgress = useTheoryStore.getState().progress;
  const completedChapters = [
    ...new Set([...progress.completedChapters, ...completedChapterIds]),
  ];
  const next = findNextTheoryChapter({ ...progress, completedChapters });
  return next ? toChapterMeta(next) : null;
}

let cachedProgress: TheoryProgress | undefined;
let cachedAttemptsSource: TheoryProgress['chapterAttempts'];
let cachedAttemptsSnapshot: Readonly<Record<string, TheoryChapterAttemptSnapshot>> = {};
let cachedLearningSnapshot: TheoryLearningSnapshot | undefined;

/** 理论学习快照：稳定引用，chapterAttempts 按源对象缓存。 */
function getLearningSnapshot(): TheoryLearningSnapshot {
  const progress = useTheoryStore.getState().progress;
  if (progress !== cachedProgress) {
    if (progress.chapterAttempts !== cachedAttemptsSource) {
      cachedAttemptsSource = progress.chapterAttempts;
      cachedAttemptsSnapshot = Object.fromEntries(
        Object.entries(progress.chapterAttempts ?? {}).map(([chapterId, attempt]) => [
          chapterId,
          {
            firstScore: attempt.firstScore,
            lastScore: attempt.lastScore,
            attempts: attempt.attempts,
          },
        ]),
      );
    }
    cachedProgress = progress;
    cachedLearningSnapshot = {
      completedChapters: progress.completedChapters,
      chapterAttempts: cachedAttemptsSnapshot,
      quizScores: progress.quizScores,
    };
  }
  return cachedLearningSnapshot!;
}

// 理论数据源（progress 每日训练计划 / 下一章 CTA / 课程枢纽经注册表查询，progress 不 import theory）
registerTheoryDataSource({
  findNextChapter: findNextChapterMeta,
  // v1 的「推荐章」即下一未完成章；ELO 五维反向桥接由理论模块 UI 自行读取 progress ELO 实现
  getRecommendedChapter: () => findNextChapterMeta(useTheoryStore.getState().progress.completedChapters),
  subscribe: (listener) => useTheoryStore.subscribe(listener),
  getLearningSnapshot,
  getChapterCatalog,
  isChapterAccessible: (chapterId) => {
    const level = findLevelSummaryByChapterId(chapterId);
    if (!level) return false;
    return useTheoryStore.getState().isTheoryLevelUnlocked(level.id);
  },
  isCheckpointUnlocked,
  // 课程变体上下文：读侧直读理论进度，写侧复用理论 store 既有 action（枢纽 canonical 切换命令）
  getActiveVariant: () => useTheoryStore.getState().progress.activeVariant,
  switchVariant: (variant) => useTheoryStore.getState().switchVariant(variant),
});

/**
 * 变体跟随 canonical（§17 R5）：两院各自持久化变体字段，用户切换命令只由课程主线发出，
 * 但冷启动 / 深链直进理论页时不会经过枢纽，故在此对齐一次（学院数据源注册晚于本模块时自愈）。
 * 只读 canonical 后复用理论既有 action，不新增 store / persist 字段。
 */
function alignVariantToCanonical(): void {
  const canonical = getAcademyDataSource()?.getActiveVariant?.();
  if (!canonical) return;
  const theory = useTheoryStore.getState();
  if (theory.progress.activeVariant === canonical) return;
  theory.switchVariant(canonical);
}

onAcademyDataRegister(alignVariantToCanonical);
