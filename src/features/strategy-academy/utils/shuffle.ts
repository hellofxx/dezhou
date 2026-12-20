/**
 * Fisher-Yates 洗牌（Math.random，非确定性）。
 * 仅用于允许每次随机重排的题序；可复现顺序请用 shared/utils/seededShuffle。
 */
export function shuffleArray<T>(array: readonly T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
  }
  return shuffled;
}
