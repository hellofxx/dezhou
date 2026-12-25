import type { ReviewItem } from './spacedRepetition';

/** 一轮复习已作答的题目记录（仅随本轮导航状态存活，不入 persist）。 */
export interface ReviewAnswerRecord {
  itemId: string;
  isCorrect: boolean;
  timeTakenMs: number;
}

/** 回看来源前的会话快照：题目顺序不变，恢复当前题与反馈态，并承接本轮已用时间。 */
export interface ReviewResumeSnapshot {
  items: ReviewItem[];
  answers: ReviewAnswerRecord[];
  currentIndex: number;
  selectedOption: number | null;
  showAnswer: boolean;
  elapsedMs: number;
}

export interface ReviewResumeLocationState {
  reviewResume: ReviewResumeSnapshot;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isAnswerRecord(value: unknown): value is ReviewAnswerRecord {
  if (!isRecord(value)) return false;
  return (
    typeof value.itemId === 'string' &&
    typeof value.isCorrect === 'boolean' &&
    typeof value.timeTakenMs === 'number' &&
    Number.isFinite(value.timeTakenMs) &&
    value.timeTakenMs >= 0
  );
}

function isReviewResumeSnapshot(value: unknown): value is ReviewResumeSnapshot {
  if (!isRecord(value)) return false;
  const { items, answers, currentIndex, selectedOption, showAnswer, elapsedMs } = value;
  if (!Array.isArray(items) || items.length === 0 || !Array.isArray(answers)) return false;
  if (!items.every((item) => isRecord(item) && typeof item.id === 'string')) return false;
  if (
    typeof currentIndex !== 'number' ||
    !Number.isInteger(currentIndex) ||
    currentIndex < 0 ||
    currentIndex >= items.length
  ) {
    return false;
  }
  if (
    answers.length < currentIndex ||
    answers.length > currentIndex + 1 ||
    !answers.every((answer, index) => isAnswerRecord(answer) && answer.itemId === items[index]?.id)
  ) {
    return false;
  }
  if (selectedOption !== null) {
    if (
      typeof selectedOption !== 'number' ||
      !Number.isInteger(selectedOption) ||
      selectedOption < 0
    ) {
      return false;
    }
    const current = items[currentIndex];
    const metadata = isRecord(current) && isRecord(current.metadata) ? current.metadata : undefined;
    const options = metadata && Array.isArray(metadata.options) ? metadata.options : [];
    if (selectedOption >= options.length || answers.length !== currentIndex + 1) return false;
  }
  return (
    typeof showAnswer === 'boolean' &&
    typeof elapsedMs === 'number' &&
    Number.isFinite(elapsedMs) &&
    elapsedMs >= 0
  );
}

/** 只接受本会话产生的快照形状；损坏 / 外来 location.state 一律忽略并回退普通首页。 */
export function readReviewResume(state: unknown): ReviewResumeSnapshot | null {
  if (!isRecord(state)) return null;
  const snapshot = state.reviewResume;
  return isReviewResumeSnapshot(snapshot) ? snapshot : null;
}

/** 创建独立于 store 的本轮快照；复制数组，避免离开页面后的状态更新改写已导航数据。 */
export function createReviewResumeSnapshot(input: ReviewResumeSnapshot): ReviewResumeSnapshot {
  return {
    ...input,
    items: [...input.items],
    answers: input.answers.map((answer) => ({ ...answer })),
  };
}
