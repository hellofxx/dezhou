import { useMemo, useCallback } from 'react';
import { usePotOddsStore } from '../store';
// P1-B 修复（P1B-01/02/03）：口径计算抽为纯函数 utils/oddsMath.computeOddsResult（可直接单测）
import { computeOddsResult } from '../utils/oddsMath';
import type { OddsResult, PotOddsQuizQuestion } from '../types';
// progress 跨模块公共入口（禁止深引 progress store）：读取走 useProgressState，
// 写入走 progressCommands（仅委托既有 action，三同步时序与结算口径不变）
import { progressCommands, useProgressState } from '@/features/progress/api';
// P1-3.2: SRS 集成
import {
  answerQuality,
  upsertReviewItem,
} from '@/shared/utils/spacedRepetition';
// P2-2.3: 五级反馈
import type { DecisionFeedback } from '@/shared/types/decisionFeedback';
import { buildDecisionFeedback } from '@/shared/types/decisionFeedback';
// 答案位置偏差治理：选项顺序统一由 orderQuizOptions 处理
import { orderQuizOptions } from '../utils/quizOrder';
import { buildOddsReviewItemInput } from '../utils/oddsSrs';

/**
 * 返回最简单的赔率题：底池 100，下注 0，跟注 0，胜率 0% 即可盈利，应该跟注吗？答案=是。
 * 用于"最后一题简单"策略：让用户以正确结束训练。
 *
 * 选项顺序：与题库一致经 orderQuizOptions 确定性洗牌。因本题 id 为 0 占位
 * 且调用方会改写 id，洗牌种子使用固定字符串 'easy-odds'，与最终 id 无关。
 *
 * 注：useOddsCalculation 本身只做数值计算，不管理题目流；
 * 调用方组件（PotOddsQuizPage）使用本辅助函数实现"最后一题简单 + 补救"逻辑。
 */
export function getEasyOddsQuestion(): PotOddsQuizQuestion {
  return orderQuizOptions(
    {
      id: 0, // 调用方负责改写 id 以避免与现有题目冲突
      category: 'odds-judgment',
      // i18n（P1）：文本存 i18n key，渲染端经 t() 解析（potOdds.quizBank.easy.*）
      scenario: 'potOdds.quizBank.easy.scenario',
      question: 'potOdds.quizBank.easy.question',
      options: [
        {
          text: 'potOdds.quizBank.easy.optA.text',
          isCorrect: true,
          explanation: 'potOdds.quizBank.easy.optA.explanation',
        },
        {
          text: 'potOdds.quizBank.easy.optB.text',
          isCorrect: false,
          explanation: 'potOdds.quizBank.easy.optB.explanation',
        },
      ],
    },
    'easy-odds',
  );
}

export function useOddsCalculation(): OddsResult {
  const oddsState = usePotOddsStore((s) => s.oddsState);

  // 口径详见 utils/oddsMath.ts 头注（题库三项式：所需胜率 = bet / (pot + bet + bet)）
  return useMemo(() => computeOddsResult(oddsState), [oddsState]);
}

/**
 * P2-2.3: 根据赔率题答题对错构造五级 DecisionFeedback。
 *
 * pot-odds 题目为选择题，没有 evLoss 字段，使用以下默认映射：
 *  - 答对 → 'best'（evLoss=0）
 *  - 答错 → 'wrong'（默认 evLoss=3 BB，落在 wrong 2-5 区间）
 *
 * 若调用方持有 EV 数值（如 OddsResult.ev），可传入 evLossOverride 进行更精细的分级。
 */
export function buildOddsFeedback(
  isCorrect: boolean,
  correctAction: string,
  evLossOverride?: number,
  explanation?: string,
  relatedLessonId?: string,
): DecisionFeedback {
  return buildDecisionFeedback({
    isCorrect,
    evLoss: evLossOverride,
    correctAction,
    explanation,
    relatedLessonId,
  });
}

/**
 * pot-odds 逐题学习记录器：统一写入 math ELO、SRS 与情绪计数。
 *
 * 题目无统一 difficulty 字段，缺省按当前 math ELO 映射到 [0, 1]；
 * answerKey 由会话层提供，确保同一题在不同训练轮次都能独立记账。
 */
export function useOddsLearningRecorder() {
  const mathElo = useProgressState((s) => s.eloByVariant[s.activeVariant].math);

  return useCallback(
    (
      question: PotOddsQuizQuestion,
      isCorrect: boolean,
      timeTakenMs: number,
      answerKey: string,
      difficulty?: number,
    ) => {
      const diff = typeof difficulty === 'number'
        ? Math.min(1, Math.max(0, difficulty))
        : Math.min(1, Math.max(0, mathElo / 3000));
      const { id, label, metadata } = buildOddsReviewItemInput(question, mathElo);
      const { item } = upsertReviewItem(
        progressCommands.getReviewItemsSnapshot(),
        id,
        label,
        'odds',
        metadata,
        answerQuality(isCorrect, timeTakenMs),
      );

      progressCommands.recordLearningAnswer({
        action: 'training',
        answerKey,
        isCorrect,
        timeTakenMs,
        eloDimension: 'math',
        difficulty: diff,
        reviewItem: item,
      });
    },
    [mathElo],
  );
}
