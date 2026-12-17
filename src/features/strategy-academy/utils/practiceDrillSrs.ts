/**
 * PracticeDrill / QuickDrill 新题的题级 SRS 构造。
 * 复习项 label / front / options[].text 一律存 i18n key；id 与课堂小测的 strategy:<qid> 同名空间，
 * 便于 QuickDrill 的 review- 题目在答完后按 id 回写同一条复习项。
 */
import {
  answerQuality,
  createReviewItem,
  upsertReviewItem,
  type ReviewItem,
} from '@/shared/utils/spacedRepetition';
import { practiceOptionActionKey, practiceOptionExplanationKey } from './contentKeys';
import type { PracticeQuestion } from '../types';

export const PRACTICE_REVIEW_ID_PREFIX = 'strategy:';

export function buildPracticeDrillReviewItem(
  question: PracticeQuestion,
  routeLessonId?: string,
): ReviewItem {
  const correctIndex = question.options.findIndex((option) => option.isCorrect);
  const metadata: NonNullable<ReviewItem['metadata']> = {
    source: 'strategy',
    route: routeLessonId ? `/lesson/${routeLessonId}` : '/academy',
    front: 'academy.practice.srsFront',
    back: correctIndex >= 0 ? practiceOptionExplanationKey(question.id, correctIndex) : undefined,
    options: question.options.map((option, index) => ({
      text: practiceOptionActionKey(question.id, index),
      isCorrect: option.isCorrect,
      explanation: practiceOptionExplanationKey(question.id, index),
    })),
    params: {
      position: question.scenario.heroPosition,
      hand: question.scenario.heroHand.join(' '),
      pot: question.scenario.potSize,
    },
    difficulty: question.difficulty,
  };
  return createReviewItem(
    `${PRACTICE_REVIEW_ID_PREFIX}${question.id}`,
    'academy.practice.srsLabel',
    'strategy',
    metadata,
  );
}

/** PracticeDrill 错答落 SRS：仅新题 + 答错（含超时）调用；原题取 `questions` 中未排序副本以保留选项 i18n 索引。 */
export function recordPracticeDrillWrongAnswerToSrs(input: {
  question: PracticeQuestion | undefined;
  questions: readonly PracticeQuestion[];
  lessonId: string;
  isCorrect: boolean;
  elapsedMs: number;
  reviewItems: ReviewItem[];
}): ReviewItem | undefined {
  if (input.isCorrect || !input.question || input.question.review) return undefined;
  const sourceQuestion = input.questions.find((q) => q.id === input.question!.id) ?? input.question;
  const routeLessonId =
    input.question.relatedLessonId ?? (input.lessonId === 'quick-drill' ? undefined : input.lessonId);
  const baseItem = buildPracticeDrillReviewItem(sourceQuestion, routeLessonId);
  return upsertReviewItem(
    input.reviewItems,
    baseItem.id,
    baseItem.label,
    baseItem.category,
    baseItem.metadata ?? {},
    answerQuality(false, input.elapsedMs),
  ).item;
}
