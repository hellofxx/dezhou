/**
 * feature 层裸控件棘轮守卫（只降不升）。
 *
 * 依据：DESIGN.md §5.5 按钮（v1.1 全面修订）与根 AGENTS.md「shared 组件必须 dogfood」。
 * `sharedPrimitiveUsage.guard.test.ts` 只扫 `src/shared/components/**`，feature 层完全没有
 * 约束——课程区（strategy-academy 81 / theory-academy 30）与其他 feature 合计 221 处
 * `<button>/<input>/<textarea>/<select>` 直接写在组件里，绕过 ui/Button 等基础件，
 * 焦点环、变体与触摸目标各自漂移。
 *
 * 本守卫**只止血，不改存量**：冻结 2026-12-11 实测的逐文件计数，阻止新增。
 * 真正的替换工程（逐个改用 ui 基础件）单独规划，届时按修复进度同步下调本基线。
 *
 * 棘轮语义（对齐 fontSizeFloor / duplicateLiteralRatchet）：
 * - 任一文件实际计数 > baseline → 回潮，失败
 * - baseline 未登记的新文件出现裸控件 → 失败
 * - 实际计数 < baseline / 条目清零 / 文件消失 → 失败，须同步下调或删除条目（双向校验）
 *
 * 注意：与 sharedPrimitiveUsage 的 allowlist 语义不同——baseline 条目**不代表**这些
 * 控件合理，只代表「已存在、不许再增加」。
 */
import { describe, expect, it } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC_DIR = fileURLToPath(new URL('../', import.meta.url));
const FEATURES_DIR = path.join(SRC_DIR, 'features');

/** 逐文件裸控件出现次数基线（2026-12-11 实测 inventory；只降不升，低于实测须同步下调） */
const BASELINE: Readonly<Record<string, number>> = {
  'src/features/gto-simulator/components/ActionSelector.tsx': 7,
  'src/features/gto-simulator/components/GTOResultPage.tsx': 1,
  'src/features/gto-simulator/components/GTOSessionPage.tsx': 4,
  'src/features/gto-simulator/components/GTOSimulatorHome.tsx': 3,
  'src/features/gto-simulator/components/ScenarioSetup.tsx': 11,
  'src/features/gto-simulator/components/SpotTrainer.tsx': 2,
  'src/features/hand-history/components/ActionLog.tsx': 1,
  'src/features/hand-history/components/AnnotationPanel.tsx': 5,
  'src/features/hand-history/components/HandHistoryList.tsx': 8,
  'src/features/hand-history/components/HandImporter.tsx': 3,
  'src/features/hand-history/components/HandReplayPage.tsx': 1,
  'src/features/hand-history/components/HandReplayer.tsx': 6,
  'src/features/hand-history/components/StreetTimeline.tsx': 1,
  'src/features/help-center/components/FaqAccordion.tsx': 1,
  'src/features/onboarding/components/GoalSettingStep.tsx': 1,
  'src/features/onboarding/components/PlacementTestStep.tsx': 1,
  'src/features/onboarding/components/WelcomeStep.tsx': 2,
  'src/features/pot-odds/components/DrawsReference.tsx': 1,
  'src/features/pot-odds/components/EVCalculator.tsx': 1,
  'src/features/pot-odds/components/OddsCalculator.tsx': 4,
  'src/features/pot-odds/components/PotOddsPage.tsx': 2,
  'src/features/pot-odds/components/PotSizeInput.tsx': 2,
  'src/features/progress/components/achievement/AchievementWall.tsx': 1,
  'src/features/progress/components/achievement/DailyChallenge.tsx': 1,
  'src/features/progress/components/achievement/Leaderboard.tsx': 1,
  'src/features/progress/components/celebration/RankUpCelebration.tsx': 1,
  'src/features/progress/components/dashboard/FirstVisitBanner.tsx': 2,
  'src/features/progress/components/dashboard/ModuleGrid.tsx': 2,
  'src/features/progress/components/replay/ProgressOverview.tsx': 3,
  'src/features/progress/components/replay/ProgressPage.tsx': 1,
  'src/features/progress/components/replay/RecentTrainingPanel.tsx': 1,
  'src/features/progress/components/settings/GameVariantSelector.tsx': 2,
  'src/features/progress/components/settings/MoodTracker.tsx': 1,
  'src/features/progress/components/settings/primitives.tsx': 3,
  'src/features/progress/components/settings/sections/CoachSection.tsx': 1,
  'src/features/progress/components/settings/sections/DataSection.tsx': 1,
  'src/features/progress/components/srs/ReviewSession.tsx': 7,
  'src/features/progress/components/srs/SpacedRepetitionPanel.tsx': 1,
  'src/features/progress/components/stats/VariantEloOverview.tsx': 1,
  'src/features/progress/components/training/DailyTrainingPlan.tsx': 4,
  'src/features/progress/components/training/FeltArena.tsx': 1,
  'src/features/puzzle-trainer/components/ActionBoard.tsx': 1,
  'src/features/puzzle-trainer/components/PuzzleHome.tsx': 3,
  'src/features/range-trainer/components/RangeTrainerHome.tsx': 2,
  'src/features/range-trainer/components/TrainingSession.tsx': 1,
  'src/features/strategy-academy/components/AcademyHome.tsx': 1,
  'src/features/strategy-academy/components/BasicsIntro.tsx': 5,
  'src/features/strategy-academy/components/CertificationIntroView.tsx': 1,
  'src/features/strategy-academy/components/CertificationResultView.tsx': 2,
  'src/features/strategy-academy/components/CheckpointQuizView.tsx': 1,
  'src/features/strategy-academy/components/CheckpointResultView.tsx': 1,
  'src/features/strategy-academy/components/ConceptGraph.tsx': 2,
  'src/features/strategy-academy/components/ConceptGraphView.tsx': 1,
  'src/features/strategy-academy/components/CourseDoneSlip.tsx': 1,
  'src/features/strategy-academy/components/CourseDoneView.tsx': 4,
  'src/features/strategy-academy/components/CourseLockedView.tsx': 4,
  'src/features/strategy-academy/components/CourseNotFound.tsx': 1,
  'src/features/strategy-academy/components/EVCalculator.tsx': 3,
  'src/features/strategy-academy/components/LearningTracksView.tsx': 4,
  'src/features/strategy-academy/components/LessonBookmarkButton.tsx': 1,
  'src/features/strategy-academy/components/LessonQuiz.tsx': 2,
  'src/features/strategy-academy/components/LessonUnitSection.tsx': 1,
  'src/features/strategy-academy/components/LevelCard.tsx': 1,
  'src/features/strategy-academy/components/LevelCertification.tsx': 3,
  'src/features/strategy-academy/components/LevelCheckpointPage.tsx': 3,
  'src/features/strategy-academy/components/LevelLadder.tsx': 4,
  'src/features/strategy-academy/components/MDFVisualizer.tsx': 3,
  'src/features/strategy-academy/components/MdfComparisonTable.tsx': 3,
  'src/features/strategy-academy/components/PlacementResultView.tsx': 2,
  'src/features/strategy-academy/components/PlacementTestPage.tsx': 3,
  'src/features/strategy-academy/components/PracticeDrill.tsx': 1,
  'src/features/strategy-academy/components/PredictionPrompt.tsx': 3,
  'src/features/strategy-academy/components/QuickDrill.tsx': 2,
  'src/features/strategy-academy/components/SectionNav.tsx': 1,
  'src/features/strategy-academy/components/StrategyBookmarksPage.tsx': 1,
  'src/features/strategy-academy/components/StrategySearchPage.tsx': 1,
  'src/features/strategy-academy/components/VariantToggle.tsx': 1,
  'src/features/strategy-academy/components/drills/ChoiceDrillRenderer.tsx': 2,
  'src/features/strategy-academy/components/drills/HandRankingDrill.tsx': 2,
  'src/features/strategy-academy/components/drills/OpponentDrill.tsx': 3,
  'src/features/strategy-academy/components/drills/OutsDrill.tsx': 2,
  'src/features/strategy-academy/components/drills/PositionDrill.tsx': 2,
  'src/features/strategy-academy/components/drills/PotOddsDrill.tsx': 2,
  'src/features/strategy-academy/components/hub/CourseStageCard.tsx': 1,
  'src/features/theory-academy/components/TheoryCalcDrill.tsx': 2,
  'src/features/theory-academy/components/TheoryChapterBody.tsx': 3,
  'src/features/theory-academy/components/TheoryChapterChip.tsx': 2,
  'src/features/theory-academy/components/TheoryChapterDone.tsx': 2,
  'src/features/theory-academy/components/TheoryChapterHeader.tsx': 1,
  'src/features/theory-academy/components/TheoryChapterView.tsx': 1,
  'src/features/theory-academy/components/TheoryCheckpoint.tsx': 4,
  'src/features/theory-academy/components/TheoryFlaggedReview.tsx': 2,
  'src/features/theory-academy/components/TheoryGlossary.tsx': 2,
  'src/features/theory-academy/components/TheoryHome.tsx': 1,
  'src/features/theory-academy/components/TheoryLadder.tsx': 2,
  'src/features/theory-academy/components/TheoryPlacementTest.tsx': 4,
  'src/features/theory-academy/components/TheoryQuiz.tsx': 2,
  'src/features/theory-academy/components/TheoryResume.tsx': 1,
  'src/features/theory-academy/components/TheoryStudyTools.tsx': 1,
};

const RAW_CONTROL = /<(button|input|textarea|select)\b/g;

/** 扫描面下限（路径失效 / 目录被清空时先失败，禁止空洞通过；实测 240） */
const MIN_SCANNED_FILES = 200;

function toPosix(filePath: string): string {
  return filePath.split(path.sep).join('/');
}

function walk(dirPath: string, collected: string[] = []): string[] {
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      walk(full, collected);
    } else if (/\.tsx$/.test(entry.name) && !/\.test\.tsx$/.test(entry.name)) {
      collected.push(full);
    }
  }
  return collected;
}

function repoRelative(filePath: string): string {
  return toPosix(path.relative(path.resolve(SRC_DIR, '..'), filePath));
}

describe('feature 层裸控件棘轮（只降不升）', () => {
  const files = walk(FEATURES_DIR);
  const actual = new Map<string, number>();
  for (const full of files) {
    const content = fs.readFileSync(full, 'utf8');
    const count = (content.match(RAW_CONTROL) ?? []).length;
    if (count > 0) actual.set(repoRelative(full), count);
  }

  it('扫描面自检：覆盖全部 feature 组件源文件', () => {
    expect(files.length, 'feature 扫描面过小，疑似路径失效').toBeGreaterThanOrEqual(MIN_SCANNED_FILES);
    const keys = [...actual.keys()];
    expect(keys).toContain('src/features/strategy-academy/components/SectionNav.tsx');
    expect(keys).toContain('src/features/theory-academy/components/TheoryChapterBody.tsx');
  });

  it('基线卫生：登记条目必须指向真实存在且仍有裸控件的文件', () => {
    const stale = Object.keys(BASELINE).filter((file) => !actual.has(file));
    expect(stale, '以下 baseline 条目已无裸控件或文件消失，须从 BASELINE 删除').toEqual([]);
  });

  it('不得新增：未登记的文件出现裸控件即失败', () => {
    const unregistered = [...actual.keys()].filter((file) => !(file in BASELINE));
    expect(
      unregistered,
      [
        '新文件不得手写 <button>/<input>/<textarea>/<select>，请改用 ui/Button、ui/Input、ui/Textarea、ui/Select。',
        ...unregistered,
      ].join('\n')
    ).toEqual([]);
  });

  it('不得回潮：任一文件实际计数超过 baseline 即失败', () => {
    const regressions = [...actual.entries()]
      .filter(([file, count]) => count > (BASELINE[file] ?? 0))
      .map(([file, count]) => `${file}：实际 ${count} > 基线 ${BASELINE[file] ?? 0}`);
    expect(regressions, '裸控件回潮，feature 层存量只允许减少').toEqual([]);
  });

  it('双向校验：实际计数低于 baseline 时须同步下调', () => {
    const lowered = [...actual.entries()]
      .filter(([file]) => file in BASELINE)
      .filter(([file, count]) => count < (BASELINE[file] ?? 0))
      .map(([file, count]) => `${file}：实际 ${count} < 基线 ${BASELINE[file] ?? 0}，须下调 BASELINE`);
    expect(lowered, '存量已减少，请同步下调 BASELINE 以免棘轮失效').toEqual([]);
  });
});
