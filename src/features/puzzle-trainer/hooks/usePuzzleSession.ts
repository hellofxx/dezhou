/**
 * 谜题会话共享接线（P1-D 修复批从 PuzzleRush / DailyPuzzle / ThemeDrill
 * 三组件的相同实现去重下沉，同时满足单文件 ≤200 行）：
 *
 * - 选中项状态（题切换时重置）
 * - 每题作答 → progress.recordLearningAnswer（自适应难度判定输入）
 * - 会话结束 → buildResult → store.submitResult → onComplete 钩子
 *   → progress.completeLearning（统一记录与训练日编排，口径与
 *   buildPuzzleResult / puzzleResultToTrainingRecord 同源）
 * - 重试（onRetry 钩子 + engine.reset）
 */
import { useEffect, useId, useRef, useState } from 'react';
// 跨模块公共入口：progressCommands 为模块级稳定引用（内部委托 progress store 既有 action）
import { progressCommands } from '@/features/progress/api';
import { usePuzzleStore } from '../store';
import { puzzleResultToTrainingRecord } from '../utils/trainingRecord';
import type { PuzzleResult } from '../types';
import type { UsePuzzleEngineReturn } from './usePuzzleEngine';

/** 结果页附加破纪录标记（组件内部流转，不落盘） */
export type EnrichedPuzzleResult = PuzzleResult & { _isNewRecord?: boolean };

interface UsePuzzleSessionOptions {
  /** 会话完成时（submitResult 之后、emit 之前）执行，如 Daily 的 markDailyCompleted */
  onComplete?: (result: PuzzleResult) => void;
  /** 重试时（reset 之前）执行，如 Daily 的 setToday 刷新 */
  onRetry?: () => void;
}

export function usePuzzleSession(
  engine: UsePuzzleEngineReturn,
  options: UsePuzzleSessionOptions = {}
) {
  const submitResult = usePuzzleStore((s) => s.submitResult);
  const { completeLearning, recordLearningAnswer } = progressCommands;
  const mountId = useId();
  const sessionRef = useRef(0);

  const [finalResult, setFinalResult] = useState<EnrichedPuzzleResult | null>(null);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);

  // 当题切换时重置选中项
  useEffect(() => {
    setSelectedOptionId(null);
  }, [engine.state.currentIndex]);

  // 记录答题到 progress store（用于自适应难度判定）
  useEffect(() => {
    if (engine.state.answers.length > 0) {
      const lastAnswer = engine.state.answers[engine.state.answers.length - 1];
      if (lastAnswer) {
        recordLearningAnswer({
          action: 'puzzle',
          answerKey: `${mountId}:${sessionRef.current}:${lastAnswer.questionId}:${engine.state.answers.length}`,
          isCorrect: lastAnswer.isCorrect,
        });
      }
    }
    // 仅在新增作答时触发一次（与原三组件实现同 deps 口径）
  }, [engine.state.answers.length]);

  // 引擎结束时构建结果并提交（finalResult 非空后不重复执行）
  // PZL-02：added submittedRef 防 StrictMode 双跑——首次 effect 即置位，杜绝重复提交/重复 emit
  const submittedRef = useRef(false);
  useEffect(() => {
    if (engine.state.status !== 'playing' && !finalResult && !submittedRef.current) {
      submittedRef.current = true;
      const result = engine.buildResult();
      const submitRes = submitResult(result);
      options.onComplete?.(result);
      setFinalResult({ ...result, _isNewRecord: submitRes.isNewRecord });
      completeLearning({ action: 'puzzle', record: puzzleResultToTrainingRecord(result) });
    }
    // onComplete 为调用方内联钩子，不入 deps（finalResult 非空后不重复执行）
  }, [engine.state.status, engine, finalResult, submitResult, completeLearning]);

  const handleSelect = (optionId: string) => {
    if (engine.isCurrentAnswered) return;
    setSelectedOptionId(optionId);
    engine.answer(optionId);
  };

  const handleRetry = () => {
    options.onRetry?.();
    setFinalResult(null);
    // BUG-PZL-001：重置提交标记，否则重试后的新会话结束时
    // 提交 effect 被 `!submittedRef.current` 挡住，结果不落 store /
    // Streak 漏记 / completeLearning 不执行
    submittedRef.current = false;
    sessionRef.current += 1;
    engine.reset();
  };

  return { finalResult, selectedOptionId, handleSelect, handleRetry };
}
