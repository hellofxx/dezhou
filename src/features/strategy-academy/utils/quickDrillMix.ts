/**
 * P1E-04: 快速训练 SRS 复习题混合与回填（纯函数）。
 *
 * 背景：composeDailyMix 按比例分配复习/新题名额，但无 metadata.options 的
 * ReviewItem 无法渲染为选择题会被丢弃。若丢弃后不回填，5 题会话可能缩水
 * 为 3 题，破坏"快速 5 题 / 普通 8 题"的题数契约。
 *
 * 本模块在丢弃后仅从合格新题池按缺口回填；严格池不足时允许少题或空态。
 */
import type { ReviewItem } from '@/shared/utils/spacedRepetition';
import { composeDailyMix } from '@/features/progress';
import { notationToCards } from '@/shared/components/quiz/quizCardModel';
import { cardToString, getAllHandNotations } from '@/shared/utils/deck';
import { Position } from '@/shared/types/position';
import type { PracticeQuestion, QuestionDifficulty } from '../types';
import type { QuickDrillMode } from './quickDrill';

export type QuickDrillTextResolver = (
  text: string,
  params?: Record<string, string | number>,
) => string;

const identityTextResolver: QuickDrillTextResolver = (text) => text;

const REVIEW_ID_MARKERS: Record<Exclude<QuickDrillMode, 'mixed'>, readonly string[]> = {
  range: ['range', 'preflop'],
  odds: ['odds', 'math'],
};

const VALID_HAND_NOTATIONS = new Set(getAllHandNotations());
const VALID_POSITIONS = new Set<string>(Object.values(Position));

type StrictQuickDrillMode = Exclude<QuickDrillMode, 'mixed'>;

/** source 是显式事实源；只有缺失 source 的旧数据才允许按 id 标记推断维度。 */
function resolveReviewMode(item: ReviewItem): StrictQuickDrillMode | null {
  const source = item.metadata?.source;
  if (source !== undefined) {
    return source === 'range' || source === 'odds' ? source : null;
  }

  const idTokens = item.id.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  if (REVIEW_ID_MARKERS.range.some((marker) => idTokens.includes(marker))) return 'range';
  if (REVIEW_ID_MARKERS.odds.some((marker) => idTokens.includes(marker))) return 'odds';
  return null;
}

/**
 * SRS 模式过滤：mixed 全收；严格模式以 metadata.source 为准，
 * 仅 source 缺失的旧数据回退到 id 标记。category 不作为维度证据。
 * 传入 difficulty 时同步执行严格难度过滤，缺难度元数据的旧项不会进入速训。
 */
export function filterQuickDrillReviewItems(
  items: readonly ReviewItem[],
  mode: QuickDrillMode = 'mixed',
  difficulty?: QuestionDifficulty,
): ReviewItem[] {
  if (mode === 'mixed') {
    return difficulty === undefined
      ? [...items]
      : items.filter((item) => item.metadata?.difficulty === difficulty);
  }
  return items.filter((item) =>
    resolveReviewMode(item) === mode &&
    (difficulty === undefined || item.metadata?.difficulty === difficulty),
  );
}

function createEmptyReviewScenario(): PracticeQuestion['scenario'] {
  return {
    heroHand: ['', ''],
    heroPosition: '',
    previousActions: [],
    street: 'preflop',
    potSize: 0,
    effectiveStack: 0,
  };
}

/** range 复习项仅在 notation 与位置都有效时填入真实代表牌面，否则不伪造牌桌信息。 */
function createRangeReviewScenario(params: Record<string, string | number> | undefined): PracticeQuestion['scenario'] {
  const hand = params?.hand;
  const position = params?.position;
  if (
    typeof hand !== 'string' ||
    !VALID_HAND_NOTATIONS.has(hand) ||
    typeof position !== 'string' ||
    !VALID_POSITIONS.has(position)
  ) {
    return createEmptyReviewScenario();
  }

  const cards = notationToCards(hand);
  const first = cards[0];
  const second = cards[1];
  if (!first || !second) return createEmptyReviewScenario();

  return {
    ...createEmptyReviewScenario(),
    heroHand: [cardToString(first), cardToString(second)],
    heroPosition: position,
  };
}

/**
 * 将 ReviewItem 转换为 PracticeQuestion。
 *
 * 复习原文放入 review 字段，由 PracticeDrill 使用复习专用场景卡；scenario 只保留
 * range 项可验证的真实代表牌面/位置，其余项不伪造手牌、位置或底池。
 * 仅支持带 metadata.options 的选择题，否则返回 null（由组合层统一回填）。
 */
export function reviewItemToPracticeQuestion(
  item: ReviewItem,
  resolveText: QuickDrillTextResolver = identityTextResolver,
): PracticeQuestion | null {
  const metadata = item.metadata;
  if (!metadata?.options || metadata.options.length === 0) return null;

  const params = metadata.params;
  const mode = resolveReviewMode(item);
  const front = resolveText(metadata.front ?? item.label, params);
  const scenario = metadata.scenario ? resolveText(metadata.scenario, params) : undefined;

  return {
    id: `review-${item.id}`,
    scenario: mode === 'range' ? createRangeReviewScenario(params) : createEmptyReviewScenario(),
    review: {
      front,
      ...(scenario ? { scenario } : {}),
    },
    options: metadata.options.map((opt) => ({
      action: resolveText(opt.text, params),
      isCorrect: opt.isCorrect,
      explanation: resolveText(opt.explanation ?? '', params),
    })),
    difficulty: metadata.difficulty,
    relatedLessonId: mode === 'range'
      ? 'l1-hand-selection'
      : mode === 'odds'
        ? 'l1-basics'
        : undefined,
  };
}

export interface QuickDrillMixResult {
  /** 最终题目列表（复习题在前作热身，新题在后；总数不超过 questionCount） */
  questions: PracticeQuestion[];
  /** 实际混入的复习题数量（丢弃不可渲染项之后） */
  reviewCount: number;
}

export interface QuickDrillMixOptions {
  mode?: QuickDrillMode;
  /** 严格速训难度；缺省时保留通用 SRS 混合行为，不猜测旧项难度 */
  difficulty?: QuestionDifficulty;
  resolveText?: QuickDrillTextResolver;
}

/**
 * 组合快速训练题目：SRS 模式过滤 + 复习题混合 + 合格新题缺口回填。
 *
 * 1. 严格模式先过滤 source/id 与难度，mixed 保留全维度复习项
 * 2. 调用 composeDailyMix 决定复习题/新题名额（依据用户最近正确率）
 * 3. 复习项转选择题，无 options 的项被丢弃；缺口仅从传入新题池回填
 */
export function composeQuickDrillQuestions(
  newQuestions: PracticeQuestion[],
  todayReviewItems: ReviewItem[],
  questionCount: number,
  userAccuracy: number,
  options: QuickDrillMixOptions = {},
): QuickDrillMixResult {
  const eligibleReviewItems = filterQuickDrillReviewItems(todayReviewItems, options.mode, options.difficulty);
  if (eligibleReviewItems.length === 0) {
    return { questions: newQuestions.slice(0, questionCount), reviewCount: 0 };
  }

  const mix = composeDailyMix(newQuestions, eligibleReviewItems, questionCount, userAccuracy);

  // 将复习项转换为 PracticeQuestion（仅保留带 options 的选择题）
  const reviewQuestions = eligibleReviewItems
    .slice(0, mix.reviewCount)
    .map((item) => reviewItemToPracticeQuestion(item, options.resolveText))
    .filter((q): q is PracticeQuestion => q !== null);

  // 复习题在前（作为热身），新题在后
  let combined: PracticeQuestion[] = [...reviewQuestions, ...mix.questions];

  // P1E-04: 回填 — 被丢弃的复习项产生的缺口从新题池未使用部分补足
  if (combined.length < questionCount) {
    const usedIds = new Set(combined.map((q) => q.id));
    const backfillPool = newQuestions.filter((q) => !usedIds.has(q.id));
    combined = [...combined, ...backfillPool.slice(0, questionCount - combined.length)];
  }

  return {
    questions: combined.slice(0, questionCount),
    reviewCount: reviewQuestions.length,
  };
}
