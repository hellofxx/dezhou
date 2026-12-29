/** 课程枢纽掌握度展示辅助（纯函数，不改判定口径）：弱项链接按最近一次成绩优先排序。 */

type ScoreMap = Readonly<Record<string, number | undefined>>;

/**
 * 选出“巩固”入口指向的最弱项：分数取 latestScore ?? firstScore（非有限值忽略），
 * 仅在低于 passing 的项中取最低分；同分保留 ids 顺序靠前者。仅展示，不参与门禁或汇总计数。
 */
export function pickWeakestByLatest(
  ids: readonly string[],
  firstScores: ScoreMap,
  latestScoreOf: (id: string) => number | undefined,
  passing: number,
): string | undefined {
  let weakestId: string | undefined;
  let weakestScore = Number.POSITIVE_INFINITY;
  for (const id of ids) {
    const latest = latestScoreOf(id);
    const first = firstScores[id];
    const score =
      typeof latest === 'number' && Number.isFinite(latest)
        ? latest
        : typeof first === 'number' && Number.isFinite(first)
          ? first
          : undefined;
    if (score === undefined || score >= passing) continue;
    if (score < weakestScore) {
      weakestScore = score;
      weakestId = id;
    }
  }
  return weakestId;
}
