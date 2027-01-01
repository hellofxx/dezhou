/**
 * onboarding 模块公共导出
 *
 * 纯静态模块，豁免 store.ts（无独立模块 store；步骤与题目为静态组件/数据，
 * 引导进度与完成标记经 progress 公共 API `progressCommands` 写入 progress store；AGENTS.md §代码组织）。
 */
export { default as OnboardingFlow } from './components/OnboardingFlow';
export { default as WelcomeStep } from './components/WelcomeStep';
export { default as PlacementTestStep } from './components/PlacementTestStep';
export { default as FirstDrillStep } from './components/FirstDrillStep';
export { default as CelebrationStep } from './components/CelebrationStep';
export { default as GoalSettingStep } from './components/GoalSettingStep';
export { placementQuestions } from './data/placementQuestions';
export type { PlacementQuestion, PlacementDimension, QuizQuestion } from './types';
