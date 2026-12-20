import type { OnboardingState, StreakState } from '../types';

// onboarding 默认状态（migrate 与初始化共用）
export const DEFAULT_ONBOARDING: OnboardingState = {
  completed: false,
  currentStep: 0,
  initialAbility: {
    rangeKnowledge: 50,
    oddsCalculation: 50,
    gtoUnderstanding: 50,
    positionalPlay: 50,
  },
  dailyGoalMinutes: 10,
  startedAt: Date.now(),
};

// Streak 默认状态：新用户赠送 2 张冻结卡（migrate 与初始化共用）
export const DEFAULT_STREAK_STATE: StreakState = {
  currentStreak: 0,
  longestStreak: 0,
  lastTrainingDate: null,
  streakFreezes: 2,
  streakFreezeUsedToday: false,
  milestones: {
    day3: false,
    day7: false,
    day30: false,
    day100: false,
    day365: false,
  },
  lastMilestoneCelebrated: null,
  streakStartDate: null,
  streakBrokenAt: null,
};
