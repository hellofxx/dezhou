import { mergeQuizBank } from '@/shared/utils/academyQuizBank';
import type { TheoryChapter, TheoryQuizQuestion } from '../../../types';

/**
 * 理论题库注入器（三变体共用，无副作用纯函数）。
 *
 * 运行时只做组合：替换已登记章节的 quiz、按题 id 去重、按 `<chapterId>-q<n>` 题号排序。
 * 未知章节键与题 id 格式校验由生成器和测试承担；缺省章节沿用原 quiz。
 */
function questionNumber(chapterId: string, questionId: string): number {
  const prefix = `${chapterId}-q`;
  if (!questionId.startsWith(prefix)) return 0;
  const suffix = questionId.slice(prefix.length);
  return /^\d+$/.test(suffix) ? Number(suffix) : 0;
}

export function applyTheoryQuizBank(
  chapters: TheoryChapter[],
  bank: Readonly<Record<string, TheoryQuizQuestion[]>>,
): TheoryChapter[] {
  const numbers = new Map<string, number>();
  return mergeQuizBank(chapters, bank, {
    validate: (chapterId, question) => {
      numbers.set(question.id, questionNumber(chapterId, question.id));
    },
    sort: (a, b) => (numbers.get(a.id) ?? 0) - (numbers.get(b.id) ?? 0),
  });
}
