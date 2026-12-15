/**
 * 每日训练推荐算法
 * 根据用户数据生成个性化训练计划
 */

import { BookOpen, BookOpenCheck, Bot, Calculator, ClipboardList, GraduationCap, RefreshCw, Target, type LucideIcon } from 'lucide-react';
import type { ReviewItem } from '@/shared/utils/spacedRepetition';
import { getTodayReviewItems } from '@/shared/utils/spacedRepetition';
import { sanitizeReviewLabel } from './sanitizeReviewLabel';
import type { TrainingRecord } from '../types';
import { getAcademyDataSource } from '@/shared/stores/academyDataSourceRegistry';
import type { AcademyLessonMeta } from '@/shared/types/academyDataSource';
import { buildTheoryChapterRecommendation, buildTheoryReviewRecommendation, findNextTheoryChapter } from './theoryPlanRecommendations';
import { isTheoryReviewItem } from '@/shared/utils/academySrs';
import { MODULE_PRACTICE_ROUTES } from './moduleRoutes';
import type { TrainingModuleId } from './moduleWeakness';

/** 推荐项公共字段 */
interface BaseRecommendation {
  id: string;
  /** i18n key（渲染端 t(title, titleParams) 解析），不再直接存储展示文案 */
  title: string;
  titleParams?: Record<string, string | number>;
  /** i18n key（渲染端 t(description, descParams) 解析） */
  description: string;
  route: string;                 // 跳转路由
  priority: 'high' | 'medium' | 'low';
  estimatedTime: string;         // "10 min"
  /** 推荐理由语义 key（渲染端 t(`dashboard.dataPlan.reason.${reason}`)） */
  reason: string;
}

/** 今日待复习推荐（descParams.items = 前 3 项预览，count 仅在 >3 时存在） */
export interface ReviewRecommendation extends BaseRecommendation {
  type: 'review';
  descParams: { items: string; count?: number };
  /**
   * 前 3 项复习项 label（多为跨模块 i18n key，如 theory.quiz.<id>.question）。
   * 渲染端须逐条 t() 后以「、」拼接覆盖 descParams.items ——
   * i18next 不递归翻译插值值，直接把 key 塞进 items 会原样显示 key 字面量。
   * items 保留未解析的拼接结果，仅作为字面文本 label（range/odds/gto 老数据）的兜底。
   */
  itemLabels: string[];
}

/**
 * 今日到期理论复习推荐（理论 SRS 项独立成卡）。
 * 与通用 review 卡互斥切分：理论项归本卡（路由 /theory/review），
 * 通用 review 卡只保留非理论项（路由 /academy），避免同一批题被两张卡重复推荐。
 */
export interface TheoryReviewRecommendation extends BaseRecommendation {
  type: 'theory-review';
  descParams: { count: number };
}

/**
 * 理论学院下一章推荐（元数据经 theoryDataSourceRegistry 取得，progress 不 import 理论模块）。
 * title 为注册表 titleKey（theory.chapterTitle.<id>），titleParams.title 为数据层兜底标题。
 */
export interface TheoryChapterRecommendation extends BaseRecommendation {
  type: 'theory-chapter';
  descParams: { minutes: number };
}

/** 学院下一课推荐 */
export interface AcademyLessonRecommendation extends BaseRecommendation {
  type: 'academy-lesson';
  descParams: { level: number };
}

/** 薄弱/多样性训练推荐（range-quiz / pot-odds-quiz；无答题记录时 descParams 缺省） */
export interface QuizPracticeRecommendation extends BaseRecommendation {
  type: 'range-quiz' | 'pot-odds-quiz';
  descParams?: { accuracy: number };
}

/** 连续天数挑战推荐 */
export interface GtoPracticeRecommendation extends BaseRecommendation {
  type: 'gto-practice';
  descParams: { streak: number };
}

/** 每日训练推荐项（按 type 窄化的 discriminated union，descParams 结构由类型系统保证） */
export type DailyRecommendation =
  | ReviewRecommendation
  | TheoryReviewRecommendation
  | TheoryChapterRecommendation
  | AcademyLessonRecommendation
  | QuizPracticeRecommendation
  | GtoPracticeRecommendation;

type WeakModule = Extract<TrainingModuleId, 'range-trainer' | 'pot-odds'>;

/**
 * 计算各模块正确率
 */
function calculateModuleAccuracy(records: TrainingRecord[]): Map<string, number> {
  const moduleStats = new Map<string, { total: number; correct: number }>();

  for (const record of records) {
    const stats = moduleStats.get(record.module) || { total: 0, correct: 0 };
    stats.total += record.result.totalQuestions;
    stats.correct += record.result.correctAnswers;
    moduleStats.set(record.module, stats);
  }

  const accuracyMap = new Map<string, number>();
  for (const [module, stats] of moduleStats) {
    if (stats.total > 0) {
      accuracyMap.set(module, stats.correct / stats.total);
    }
  }

  return accuracyMap;
}

/**
 * 找到下一个未完成的课程（经学院数据源查询，依赖倒置）
 */
function findNextLesson(
  completedLessons: readonly string[],
  options?: { creditLevels?: readonly string[]; basicsCompleted?: boolean },
): AcademyLessonMeta | null {
  return getAcademyDataSource()?.findNextLesson(completedLessons, options) ?? null;
}

/**
 * 获取最薄弱的模块
 */
function getWeakestModule(accuracyMap: Map<string, number>): WeakModule | null {
  let weakest: WeakModule | null = null;
  let lowestAccuracy = 1;

  // 只考虑可训练的模块
  const trainableModules: readonly WeakModule[] = ['range-trainer', 'pot-odds'];

  for (const module of trainableModules) {
    const accuracy = accuracyMap.get(module);
    // 如果没有记录或正确率低
    if (accuracy === undefined) {
      return module; // 从未练习过的模块优先
    }
    if (accuracy < lowestAccuracy) {
      lowestAccuracy = accuracy;
      weakest = module;
    }
  }

  // 只有正确率低于 80% 才推荐
  return lowestAccuracy < 0.8 ? weakest : null;
}

/**
 * 根据用户数据生成今日推荐（3-5项）
 *
 * 保持纯函数：刻意不在这里解析复习项 label —— Dashboard 对推荐结果做了 useMemo，
 * 而复习项 label 是跨模块 i18n key（theory.quiz.* 等），其翻译包在首页路由分组里并未预加载，
 * 由 srs 组件按需补加载（useEnsureReviewSourceI18n）。若在生成端翻译，冷启动首帧会把
 * key 字面量固化进 memo，包注入后也不会重算。故这里只透传 label，翻译留给渲染端逐条 t()。
 *
 * 理论卡（theory-review / theory-chapter）的章节元数据来自 theoryDataSourceRegistry；
 * 数据源晚注册（懒加载）时首次调用取不到，由 useTheoryPlanRevision 的版本号触发重算补齐。
 */
export function generateCrossModuleDailyPlan(
  completedLessons: readonly string[],
  trainingRecords: TrainingRecord[],
  reviewItems: ReviewItem[],
  streak: number,
  academyGate?: { creditLevels?: readonly string[]; basicsCompleted?: boolean },
): DailyRecommendation[] {
  const recommendations: DailyRecommendation[] = [];
  const usedTypes = new Set<string>();

  // 1. 优先：今日待复习（理论项与通用项互斥切分，各占一张卡）
  const todayReviews = getTodayReviewItems(reviewItems);
  const theoryReviews = todayReviews.filter(isTheoryReviewItem);
  const genericReviews = todayReviews.filter((item) => !isTheoryReviewItem(item));

  if (genericReviews.length > 0) {
    // P0C：清洗历史遗留的硬编码中文"决策"后缀（GTO 场景 name 曾为 "BTN Turn 决策"）。
    // 不依赖 persist migrate 时机，渲染端兜底保证英文界面不再出现中英混杂。
    // 统一口径：progress/utils/sanitizeReviewLabel（与 migrate / onRehydrateStorage 共用）
    const reviewLabels = genericReviews
      .slice(0, 3)
      .map((item) => sanitizeReviewLabel(item.label));
    recommendations.push({
      id: 'review-today',
      type: 'review',
      title: 'dashboard.dataPlan.titleReview',
      titleParams: { count: genericReviews.length },
      description: genericReviews.length > 3
        ? 'dashboard.dataPlan.descReviewMore'
        : 'dashboard.dataPlan.descReview',
      descParams: genericReviews.length > 3
        ? // 「等 N 项」的 N 必须是隐藏数（总到期 − 已展示 3 条），而非总到期数：
          // 否则展示 3 条 + N 会重复计数（CHANGELOG 2026-09-04 登记遗留项）
          { items: reviewLabels.join('、'), count: genericReviews.length - reviewLabels.length }
        : { items: reviewLabels.join('、') },
      // 逐条 label（多为 i18n key）：渲染端 t() 后再拼接，见 ReviewRecommendation.itemLabels
      itemLabels: reviewLabels,
      // 通用复习卡只承载非理论项 → 课程主线；理论项见下方 theory-review 卡（/theory/review）
      route: '/lesson',
      priority: 'high',
      estimatedTime: `${Math.min(genericReviews.length * 3, 15)} min`,
      reason: 'review',
    });
    usedTypes.add('review');
  }

  // 1b. 今日到期理论复习（仅在有理论项时出现，避免与通用复习卡重复推荐同一批题）
  if (theoryReviews.length > 0) {
    recommendations.push(
      buildTheoryReviewRecommendation(theoryReviews.length, recommendations.length === 0)
    );
    usedTypes.add('theory-review');
  }

  // 2. 学院进度 — 推荐下一课（门禁感知：跳过免修/未解锁条目；基础入门未完成不出卡）
  const nextLesson = findNextLesson(completedLessons, {
    creditLevels: academyGate?.creditLevels ?? [],
    basicsCompleted: academyGate?.basicsCompleted ?? true,
  });
  if (nextLesson) {
    recommendations.push({
      id: `lesson-${nextLesson.id}`,
      type: 'academy-lesson',
      // title 直接传 i18n key（academy.lessonTitle.<id>），渲染端 t() 解析；
      // 课程数据层 title 字段保留兼容旧消费方。
      title: `academy.lessonTitle.${nextLesson.id}`,
      titleParams: { title: nextLesson.title },
      description: 'dashboard.dataPlan.descAcademyLesson',
      descParams: { level: nextLesson.level },
      route: `/lesson/${nextLesson.id}`,
      priority: recommendations.length === 0 ? 'high' : 'medium',
      estimatedTime: '15 min',
      reason: 'nextLesson',
    });
    usedTypes.add('academy-lesson');
  }

  // 3. 理论学院 — 下一章（仅当今日无到期理论复习：有复习时复习优先，同模块不并列双卡）
  if (theoryReviews.length === 0) {
    const nextChapter = findNextTheoryChapter(completedLessons);
    if (nextChapter) {
      recommendations.push(
        buildTheoryChapterRecommendation(nextChapter, recommendations.length === 0)
      );
      usedTypes.add('theory-chapter');
    }
  }

  // 4. 薄弱环节 — 推荐正确率最低的模块
  const accuracyMap = calculateModuleAccuracy(trainingRecords);
  const weakestModule = getWeakestModule(accuracyMap);

  if (weakestModule) {
    const accuracy = accuracyMap.get(weakestModule);
    const type = weakestModule === 'range-trainer' ? 'range-quiz' : 'pot-odds-quiz';
    const title = weakestModule === 'range-trainer'
      ? 'dashboard.dataPlan.titleWeakRange'
      : 'dashboard.dataPlan.titleWeakOdds';

    recommendations.push({
      id: `weak-${weakestModule}`,
      type,
      title,
      description: accuracy !== undefined
        ? 'dashboard.dataPlan.descWeakAccuracy'
        : 'dashboard.dataPlan.descWeakNone',
      descParams: accuracy !== undefined ? { accuracy: Math.round(accuracy * 100) } : undefined,
      route: MODULE_PRACTICE_ROUTES[weakestModule],
      priority: 'medium',
      estimatedTime: '10 min',
      reason: 'weakSpot',
    });
    usedTypes.add(type);
  }

  // 5. 多样性 — 确保推荐覆盖不同模块
  const availableModules = [
    { module: 'range-trainer', type: 'range-quiz' as const, title: 'dashboard.dataPlan.titlePracticeRange', route: MODULE_PRACTICE_ROUTES['range-trainer'], time: '10 min' },
    { module: 'pot-odds', type: 'pot-odds-quiz' as const, title: 'dashboard.dataPlan.titlePracticeOdds', route: MODULE_PRACTICE_ROUTES['pot-odds'], time: '10 min' },
  ];

  for (const item of availableModules) {
    if (recommendations.length >= 4) break;
    if (!usedTypes.has(item.type)) {
      const accuracy = accuracyMap.get(item.module);
      recommendations.push({
        id: `practice-${item.module}`,
        type: item.type,
        title: item.title,
        description: accuracy !== undefined
          ? 'dashboard.dataPlan.descPracticeAccuracy'
          : 'dashboard.dataPlan.descPracticeNone',
        descParams: accuracy !== undefined ? { accuracy: Math.round(accuracy * 100) } : undefined,
        route: item.route,
        priority: 'low',
        estimatedTime: item.time,
        reason: 'dailyPractice',
      });
      usedTypes.add(item.type);
    }
  }

  // 6. 连续天数奖励 — 连续天数高时推荐挑战更高难度
  if (streak >= 7 && recommendations.length < 5) {
    recommendations.push({
      id: 'streak-challenge',
      type: 'gto-practice',
      title: 'dashboard.dataPlan.titleGtoChallenge',
      description: 'dashboard.dataPlan.descStreakChallenge',
      descParams: { streak },
      route: MODULE_PRACTICE_ROUTES['gto-simulator'],
      priority: 'low',
      estimatedTime: '20 min',
      reason: 'streakReward',
    });
  }

  // 按优先级排序（5 卡上限：新增理论卡同样受此约束）
  const priorityOrder = { high: 0, medium: 1, low: 2 };
  return recommendations
    .toSorted((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority])
    .slice(0, 5);
}

/**
 * 获取分类标签颜色（reason 为语义 key：
 * review / theoryReview / nextLesson / theoryChapter / weakSpot / streakReward / dailyPractice）
 */
export function getReasonColor(reason: string): string {
  switch (reason) {
    case 'review':
      return 'text-[var(--poker-terra-bright)] bg-[var(--poker-terra)]/15';
    case 'theoryReview':
      // 与复习项 category=theory 同色（ReviewSession / SpacedRepetitionPanel 的 frost 口径）
      return 'text-[var(--poker-frost)] bg-[var(--poker-frost-bg)]';
    case 'nextLesson':
      return 'text-[var(--poker-info)] bg-[var(--poker-info-bg)]';
    case 'theoryChapter':
      return 'text-[var(--poker-info)] bg-[var(--poker-info-bg)]';
    case 'weakSpot':
      return 'text-[var(--danger-text)] bg-[var(--poker-danger-bg)]';
    case 'streakReward':
      return 'text-[var(--brass-bright)] bg-[var(--poker-warning-bg)]';
    default:
      return 'text-[var(--ivory-muted)] bg-[var(--walnut-raised)]/50';
  }
}

/**
 * 获取类型图标（Lucide 组件；交互 UI 一律 Lucide，禁止 emoji）
 */
export function getTypeIcon(type: DailyRecommendation['type']): LucideIcon {
  switch (type) {
    case 'academy-lesson':
      return BookOpen;
    case 'theory-review':
      return BookOpenCheck;
    case 'theory-chapter':
      return GraduationCap;
    case 'range-quiz':
      return Target;
    case 'pot-odds-quiz':
      return Calculator;
    case 'gto-practice':
      return Bot;
    case 'review':
      return RefreshCw;
    default:
      return ClipboardList;
  }
}

/**
 * 获取优先级颜色
 */
export function getPriorityColor(priority: DailyRecommendation['priority']): string {
  // P2-C: 使用 CSS 变量替代 Tailwind 霓虹类名，遵循反霓虹硬约束
  switch (priority) {
    case 'high':
      return 'border-l-[var(--poker-success)]';
    case 'medium':
      return 'border-l-[var(--brass)]';
    case 'low':
      return 'border-l-[var(--ivory-dim)]';
    default:
      return 'border-l-[var(--ivory-dim)]';
  }
}
