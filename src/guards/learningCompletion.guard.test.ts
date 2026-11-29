import { describe, expect, it } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isTestPath, normalizePath, stripComments } from '@/test-utils/admissionGraph';

const SRC_DIR = fileURLToPath(new URL('../', import.meta.url));
const REPO_ROOT = path.resolve(SRC_DIR, '..');

function walk(dir: string, collected: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, collected);
    else if (/\.tsx?$/.test(entry.name) && !entry.name.endsWith('.d.ts')) collected.push(full);
  }
  return collected;
}

const allFiles = walk(SRC_DIR).map((file) => normalizePath(path.relative(REPO_ROOT, file)));
const scanned = allFiles.filter((file) =>
  file.startsWith('src/features/') &&
  !file.startsWith('src/features/progress/') &&
  !isTestPath(file),
);

const expectedCompletionSites = [
  'src/features/range-trainer/components/RangeQuizPage.tsx',
  'src/features/pot-odds/components/PotOddsQuizPage.tsx',
  'src/features/gto-simulator/components/GTOSessionPage.tsx',
  'src/features/puzzle-trainer/hooks/usePuzzleSession.ts',
  'src/features/strategy-academy/store.ts',
  'src/features/strategy-academy/utils/completeCourse.ts',
  'src/features/theory-academy/store.ts',
  'src/features/onboarding/components/FirstDrillStep.tsx',
];

const expectedAnswerSites = [
  'src/features/range-trainer/hooks/useQuizEngine.ts',
  'src/features/pot-odds/hooks/useOddsCalculation.ts',
  'src/features/gto-simulator/hooks/useGTOComparison.ts',
  'src/features/puzzle-trainer/hooks/usePuzzleSession.ts',
  'src/features/strategy-academy/components/LessonQuiz.tsx',
  'src/features/strategy-academy/components/PracticeDrill.tsx',
  'src/features/strategy-academy/components/LevelCheckpointPage.tsx',
  'src/features/theory-academy/components/TheoryQuiz.tsx',
  'src/features/theory-academy/components/TheoryCheckpoint.tsx',
  'src/features/progress/components/srs/ReviewSession.tsx',
];

describe('学习完成协议守卫', () => {
  it('扫描面覆盖各训练模块且排除 progress 内部实现', () => {
    expect(scanned.length).toBeGreaterThan(250);
    expect(scanned.some((file) => file.includes('/range-trainer/'))).toBe(true);
    expect(scanned.some((file) => file.includes('/theory-academy/'))).toBe(true);
    expect(scanned.every((file) => !file.startsWith('src/features/progress/'))).toBe(true);
  });

  it('外部模块不得直接写训练事件、Streak、ELO、Emotion 或 SRS', () => {
    const violations: string[] = [];
    const forbidden = [
      /trainingEvents\.emit\s*\(/,
      /\brecordTrainingDay\s*\(/,
      /progressCommands\.updateElo\s*\(/,
      /progressCommands\.recordAnswer\s*\(/,
      /progressCommands\.addReviewItem\s*\(/,
      /progressCommands\.updateReviewItem\s*\(/,
    ];
    for (const file of scanned) {
      const source = stripComments(fs.readFileSync(path.join(REPO_ROOT, file), 'utf8'));
      if (forbidden.some((pattern) => pattern.test(source))) violations.push(file);
    }
    expect(violations).toEqual([]);
  });

  it('所有完成路径经 progressCommands.completeLearning', () => {
    for (const file of expectedCompletionSites) {
      const source = stripComments(fs.readFileSync(path.join(REPO_ROOT, file), 'utf8'));
      expect(source, file).toMatch(/completeLearning\s*\(/);
    }
  });

  it('所有逐题路径经 progressCommands.recordLearningAnswer', () => {
    for (const file of expectedAnswerSites) {
      const source = stripComments(fs.readFileSync(path.join(REPO_ROOT, file), 'utf8'));
      expect(source, file).toMatch(/recordLearningAnswer\s*\(/);
    }
  });

  it('公共 API 暴露统一完成命令且语义表覆盖复习边界', () => {
    const api = fs.readFileSync(path.join(REPO_ROOT, 'src/features/progress/api.ts'), 'utf8');
    const semantics = fs.readFileSync(path.join(REPO_ROOT, 'src/features/progress/utils/learningSemantics.ts'), 'utf8');
    expect(api).toContain('completeLearning:');
    expect(semantics).toContain('review: {');
    expect(semantics).toContain('record: false');
  });
});
