// useDrillFlow — strategy-academy drills 作答流程状态（feature-local hook）
//
// 收编 6 个 drill 的「题号推进 + 已答锁定 + 答对计数 + 完成态 + 总耗时」：
// - `answer` 幂等：已答后再次调用不重复计数；各 drill 的选择态（selectedIndex /
//   selectedSeat / selectedType + selectedStrategy）仍留在调用点。
// - `next` 末题置 finished，否则推进并解除已答锁定。
// - `startedAt` / `elapsedMs` 供结果页与 DrillResult 计时。
//
// 归属：单模块（strategy-academy drills）消费，按 P3/P12 留在 feature 内，不进 shared。

import { useCallback, useRef, useState } from 'react';

export interface DrillFlow {
  currentIndex: number;
  isAnswered: boolean;
  correctCount: number;
  finished: boolean;
  /** 本轮开始时间戳（毫秒），结果页计时用 */
  startedAt: number;
  /** 记录一次作答；已答后幂等 */
  answer: (isCorrect: boolean) => void;
  /** 进入下一题；末题置 finished */
  next: () => void;
  /** 本轮已耗时（毫秒） */
  elapsedMs: () => number;
  /** 回到首题并重置计数与计时 */
  reset: () => void;
}

export function useDrillFlow(total: number): DrillFlow {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAnswered, setIsAnswered] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const answeredRef = useRef(false);
  const startRef = useRef<number>(Date.now());

  const answer = useCallback((isCorrect: boolean) => {
    if (answeredRef.current) return;
    answeredRef.current = true;
    setIsAnswered(true);
    if (isCorrect) setCorrectCount((c) => c + 1);
  }, []);

  const next = useCallback(() => {
    if (currentIndex + 1 >= total) {
      setFinished(true);
      return;
    }
    setCurrentIndex((i) => i + 1);
    answeredRef.current = false;
    setIsAnswered(false);
  }, [currentIndex, total]);

  const elapsedMs = useCallback(() => Date.now() - startRef.current, []);

  const reset = useCallback(() => {
    setCurrentIndex(0);
    setIsAnswered(false);
    setCorrectCount(0);
    setFinished(false);
    answeredRef.current = false;
    startRef.current = Date.now();
  }, []);

  return {
    currentIndex,
    isAnswered,
    correctCount,
    finished,
    startedAt: startRef.current,
    answer,
    next,
    elapsedMs,
    reset,
  };
}
