import { describe, expect, it } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildGraph, normalizePath, stripComments } from '@/test-utils/admissionGraph';

const SRC_DIR = fileURLToPath(new URL('../', import.meta.url));
const ROOT = path.resolve(SRC_DIR, '..');
const PROGRESS = 'src/features/progress/';

/** 当前实测契约快照；删除导出/字段/命令时同步收紧，禁止新增或上调预算。 */
const EXPORT_SNAPSHOT = {
  'index.ts': [
    'ACHIEVEMENTS', 'ACHIEVEMENTS_BY_CATEGORY', 'Achievement', 'AchievementCategory',
    'AchievementCondition', 'AchievementTier', 'DRILL_MODES', 'DailyMixResult',
    'DailyRecommendation', 'DailyStats', 'LearningWeaknessSnapshot', 'MODULE_DRILL_MODES',
    'MODULE_PRACTICE_ROUTES', 'MODULE_WEAKNESS_MIN_QUESTIONS', 'MODULE_WEAKNESS_WINDOW_DAYS',
    'ModuleDrillMode', 'ModuleStats', 'ModuleWeaknessSnapshot', 'OnboardingAbility',
    'OnboardingState', 'ProgressCommands', 'ProgressReadModel', 'ReviewItem',
    'ReviewItemMetadata', 'StatsSummary', 'TIER_ORDER', 'TRAINING_MODULE_IDS', 'TopicWeakness',
    'TrainingModuleId', 'TrainingRecord', 'UserSettings', 'buildDrillHubPath',
    'buildModuleStatsPath', 'composeDailyMix', 'createReviewItem',
    'generateCrossModuleDailyPlan', 'getDaysSinceLastReview', 'getLearningWeakness',
    'getModuleWeakness', 'getPriorityColor', 'getReasonColor', 'getReviewRatio',
    'getReviewStats', 'getTodayReviewItems', 'getTodayString', 'getTypeIcon', 'processReview',
    'progressCommands', 'toLocalDateString', 'updateReviewQueue', 'useAcademyLearningStages',
    'useAcademyLessonAttemptsSnapshot', 'useAcademyProgressSnapshot', 'useProgressState',
  ],
  'api.ts': [
    'OnboardingAbility', 'ProgressCommands', 'ProgressReadModel', 'progressCommands',
    'useProgressState',
  ],
  'api.types.ts': [
    'LearningActionKind', 'LearningAnswerInput', 'LearningCompletionInput', 'OnboardingAbility',
    'ProgressCommands', 'ProgressReadModel',
  ],
  'ui.ts': [
    'MilestoneCelebrationHost', 'OnboardingGate', 'ProgressPersistErrorNotice', 'SettingsSlip',
    'TiltWarning',
  ],
  'sessionLimit.ts': ['SessionLimitGuard', 'useSessionLimitReached', 'useSessionLimitStatus'],
} as const;

const READ_MODEL_SNAPSHOT = [
  'activeVariant', 'eloByVariant', 'eloRankUp', 'emotion', 'getLearningWeakness',
  'getStatsSummary', 'lastQuickDrillDate', 'mentorStyle', 'onboarding', 'quickDrillBest',
  'quickDrillStreak', 'records', 'recordsLoaded', 'reviewItems', 'settings', 'streak',
] as const;

const COMMANDS_SNAPSHOT = [
  'addReviewItem', 'checkDownswing', 'clearEloRankUp', 'completeLearning',
  'completeOnboardingStep', 'getActiveEloRating', 'getEmotionSnapshot',
  'getOnboardingInitialAbility', 'getReviewItemsSnapshot', 'getSettingsSnapshot',
  'getStandardEloRating', 'recordLearningAnswer', 'recordQuickDrillCompletion', 'recordTrainingDay',
  'seedEloFromOnboardingAbility', 'setDailyQuestionLimit', 'setMentorStyle', 'setTodayMood',
  'shouldDownshiftDifficulty', 'skipOnboarding', 'submitQuickDrillResult',
  'switchActiveVariant', 'updateElo', 'updateReviewItem', 'updateSettings', 'useStreakFreeze',
] as const;

const BUDGET = {
  index: EXPORT_SNAPSHOT['index.ts'].length,
  api: EXPORT_SNAPSHOT['api.ts'].length,
  apiTypes: EXPORT_SNAPSHOT['api.types.ts'].length,
  ui: EXPORT_SNAPSHOT['ui.ts'].length,
  sessionLimit: EXPORT_SNAPSHOT['sessionLimit.ts'].length,
  readModel: READ_MODEL_SNAPSHOT.length,
  commands: COMMANDS_SNAPSHOT.length,
} as const;

function walk(dir: string, collected: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, collected);
    else if (/\.tsx?$/.test(entry.name) && !entry.name.endsWith('.d.ts')) collected.push(full);
  }
  return collected;
}

const files = walk(SRC_DIR).map((file) => normalizePath(path.relative(ROOT, file)));
const graph = buildGraph(files, (file) => fs.readFileSync(path.join(ROOT, file), 'utf8'));
const read = (file: string) => stripComments(fs.readFileSync(path.join(ROOT, file), 'utf8'));

function exportNames(source: string): string[] {
  const names = new Set<string>();
  if (/export\s+default\b/.test(source)) names.add('default');
  if (/export\s*\*\s*from\b/.test(source)) names.add('*');
  for (const match of source.matchAll(/export\s+(?:type\s+)?\{([\s\S]*?)\}(?:\s*from\s*['"][^'"]+['"])?/g)) {
    for (const item of match[1]!.split(',')) {
      const name = item.trim().replace(/^type\s+/, '').split(/\s+as\s+/).at(-1)?.trim();
      if (name) names.add(name);
    }
  }
  for (const match of source.matchAll(
    /export\s+(?:declare\s+)?(?:async\s+)?(?:function|class|const|let|var|interface|type|enum)\s+([A-Za-z_$][\w$]*)/g,
  )) {
    names.add(match[1]!);
  }
  return [...names].sort();
}

function interfaceMembers(source: string, name: string): string[] {
  const start = source.indexOf(`export interface ${name} {`);
  if (start < 0) return [];
  const end = source.indexOf('\n}', start);
  if (end < 0) return [];
  const body = source.slice(start, end);
  return [...body.matchAll(/^  (?:readonly\s+)?([A-Za-z_$][\w$]*)(?:\(|:|\?)/gm)]
    .map((match) => match[1]!)
    .sort();
}

function commandObjectKeys(source: string): string[] {
  const match = /export const progressCommands: ProgressCommands = \{([\s\S]*?)^\};/m.exec(source);
  if (!match) return [];
  return [...match[1]!.matchAll(/^  ([A-Za-z_$][\w$]*):/gm)]
    .map((entry) => entry[1]!)
    .sort();
}

describe('progress 公共契约预算', () => {
  it('扫描面与统一 import 图覆盖五个公共入口及外部消费者', () => {
    expect(files.length).toBeGreaterThan(300);
    const publicFiles = Object.keys(EXPORT_SNAPSHOT).map((file) => `${PROGRESS}${file}`);
    for (const file of publicFiles) expect(graph.edges.has(file), file).toBe(true);
    expect(graph.edges.get(`${PROGRESS}index.ts`)).toContain(`${PROGRESS}api.ts`);
    expect(graph.edges.get(`${PROGRESS}api.ts`)).toContain(`${PROGRESS}api.types.ts`);
    const consumers = files.filter((file) =>
      graph.edges.get(file)?.some((target) => publicFiles.includes(target)),
    );
    expect(consumers.length).toBeGreaterThan(20);
  });

  it('解析器自检：别名、type 导出与接口嵌套成员不误报', () => {
    const source = stripComments(`export { foo, type Bar, baz as qux } from './demo';
export const local = 1;
export { localAlias };
export * from './star';
export default function App() {}
export interface Sample {
  field: { nested: string };
  method(input: { value: number }): { result: number };
}`);
    expect(exportNames(source)).toEqual(['*', 'Bar', 'Sample', 'default', 'foo', 'local', 'localAlias', 'qux']);
    expect(interfaceMembers(source, 'Sample')).toEqual(['field', 'method']);
  });

  it('五个入口导出名精确匹配快照且不超过只减不增预算', () => {
    const actual = {
      index: exportNames(read(`${PROGRESS}index.ts`)),
      api: exportNames(read(`${PROGRESS}api.ts`)),
      apiTypes: exportNames(read(`${PROGRESS}api.types.ts`)),
      ui: exportNames(read(`${PROGRESS}ui.ts`)),
      sessionLimit: exportNames(read(`${PROGRESS}sessionLimit.ts`)),
    };
    expect(actual.index).toEqual([...EXPORT_SNAPSHOT['index.ts']].sort());
    expect(actual.api).toEqual([...EXPORT_SNAPSHOT['api.ts']].sort());
    expect(actual.apiTypes).toEqual([...EXPORT_SNAPSHOT['api.types.ts']].sort());
    expect(actual.ui).toEqual([...EXPORT_SNAPSHOT['ui.ts']].sort());
    expect(actual.sessionLimit).toEqual([...EXPORT_SNAPSHOT['sessionLimit.ts']].sort());
    expect(actual.index.length).toBeLessThanOrEqual(BUDGET.index);
    expect(actual.api.length).toBeLessThanOrEqual(BUDGET.api);
    expect(actual.apiTypes.length).toBeLessThanOrEqual(BUDGET.apiTypes);
    expect(actual.ui.length).toBeLessThanOrEqual(BUDGET.ui);
    expect(actual.sessionLimit.length).toBeLessThanOrEqual(BUDGET.sessionLimit);
  });

  it('ProgressReadModel 字段精确匹配快照且不超预算', () => {
    const fields = interfaceMembers(read(`${PROGRESS}api.types.ts`), 'ProgressReadModel');
    expect(fields).toEqual([...READ_MODEL_SNAPSHOT].sort());
    expect(fields.length).toBeLessThanOrEqual(BUDGET.readModel);
  });

  it('ProgressCommands 方法与 progressCommands 对象 key 精确 parity', () => {
    const methods = interfaceMembers(read(`${PROGRESS}api.types.ts`), 'ProgressCommands');
    const keys = commandObjectKeys(read(`${PROGRESS}api.ts`));
    expect(methods).toEqual([...COMMANDS_SNAPSHOT].sort());
    expect(keys).toEqual(methods);
    expect(methods.length).toBeLessThanOrEqual(BUDGET.commands);
  });
});
