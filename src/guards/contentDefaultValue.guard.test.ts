import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { parser } from 'typescript-eslint';
import { fileURLToPath } from 'node:url';

/**
 * 数据派生内容 key 的 t() 调用必须带 defaultValue（建议 1 的前置证据）。
 *
 * 背景：课程内容以数据层中文为唯一事实源，zh locale 是它的逐字镜像
 * （contentAlignment 强制）。但渲染侧统一走 `t(key, { defaultValue: <数据层中文> })`，
 * 中文环境在 key 缺失时回退数据层原文 —— 也就是说 zh 镜像在运行时是冗余副本，
 * 真正的成本是「改一次正文要同步三处」。
 *
 * 本守卫证明该前提：生产代码中每个**数据派生内容 key**（由 src/test-utils/contentKeyEntries.ts
 * 消费的 key 构造器产出）的 t() 调用都必须显式传 defaultValue。前提成立时，
 * zh 内容镜像可以退场（见 ADR-0008），zh 渲染行为不变。
 *
 * 判定口径：只认 key 构造器白名单（数据派生），不按 `academy.drill.` / `theory.quiz.` 等
 * 前缀判定 —— 这些前缀同时被 UI chrome key 占用（如 `academy.drill.correct`、
 * `theory.quiz.firstAttempt`），它们本就只存在于 locale，不属于数据镜像。
 *
 * 扫描面：src/**\/*.{ts,tsx} 生产文件（排除测试与 test-utils）；自检条目数下限防空跑。
 * AST 由 typescript-eslint parser 提供（TypeScript 7 为原生编译器，不再暴露 JS API）。
 */

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const SRC_DIR = path.join(ROOT, 'src');

/** 数据派生内容 key 构造器白名单（与 src/test-utils/contentKeyEntries.ts 消费集合同源）。 */
const CONTENT_KEY_BUILDERS = [
  'basicsContentKey', 'drillExplanationKey', 'drillOptionKey', 'drillQuestionKey', 'drillScenarioKey',
  'exampleCorrectActionKey', 'exampleCorrectAmountKey', 'exampleMistakeActionKey', 'exampleMistakeEvLossKey',
  'exampleMistakeReasoningKey', 'exampleOpponentHistoryKey', 'exampleReasoningKey', 'exampleStackDescKey',
  'exampleTableDescKey', 'exampleTitleKey', 'lessonContentKey', 'lessonObjectivesKey', 'lessonTitleKey',
  'opponentDescriptionKey', 'opponentDrillExplanationKey', 'opponentDrillRecentActionKey',
  'opponentDrillScenarioKey', 'opponentDrillStrategyKey', 'opponentExploitableKey', 'opponentNameKey',
  'opponentShortNameKey', 'opponentTendencyKey', 'practiceOpponentHistoryKey', 'practiceOptionActionKey',
  'practiceOptionAmountKey', 'practiceOptionEvImpactKey', 'practiceOptionExplanationKey',
  'practiceStackDescKey', 'practiceTableDescKey', 'quizExplanationKey', 'quizOptionKey', 'quizQuestionKey',
  'termChineseKey', 'termExplanationKey', 'theoryContentKey', 'theoryObjectiveKey', 'theoryQuizExplanationKey',
  'theoryQuizOptionKey', 'theoryQuizQuestionKey', 'unitTitleKey',
] as const;

const BUILDER_SET = new Set<string>(CONTENT_KEY_BUILDERS);

/** 扫描面下限：防止路径失效导致空跑通过。 */
const MIN_CALL_SITES = 20;
const MIN_BUILDERS = 40;

type EsNode = {
  type: string;
  loc?: { start: { line: number } };
  callee?: EsNode;
  arguments?: EsNode[];
  name?: string;
  value?: unknown;
  properties?: EsNode[];
  key?: EsNode;
  [key: string]: unknown;
};

type Violation = { file: string; line: number; builder: string };

function isProductionFile(filePath: string): boolean {
  if (!/\.tsx?$/.test(filePath)) return false;
  if (/\.(test|spec)\.tsx?$/.test(filePath)) return false;
  const relative = path.relative(SRC_DIR, filePath).split(path.sep).join('/');
  return !relative.startsWith('test-utils/');
}

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

function visit(node: EsNode, callback: (node: EsNode) => void): void {
  callback(node);
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) {
      for (const child of value) {
        if (child && typeof child === 'object' && typeof (child as EsNode).type === 'string') {
          visit(child as EsNode, callback);
        }
      }
    } else if (value && typeof value === 'object' && typeof (value as EsNode).type === 'string') {
      visit(value as EsNode, callback);
    }
  }
}

function builderName(node: EsNode | undefined): string | null {
  if (!node || node.type !== 'CallExpression') return null;
  if (node.callee?.type !== 'Identifier' || typeof node.callee.name !== 'string') return null;
  return BUILDER_SET.has(node.callee.name) ? node.callee.name : null;
}

function hasDefaultValue(node: EsNode): boolean {
  const options = node.arguments?.[1];
  if (!options || options.type !== 'ObjectExpression') return false;
  return (options.properties ?? []).some((property) => {
    if (property.type !== 'Property') return false;
    const key = property.key;
    if (key?.type === 'Identifier') return key.name === 'defaultValue';
    if (key?.type === 'Literal') return key.value === 'defaultValue';
    return false;
  });
}

/**
 * typescript-eslint 的 parseForESLint 类型签名只声明 1 个参数，但运行时支持
 * （code, options）；scripts/check-architecture.mjs 同样传两个参数。此处显式收窄为本地签名。
 */
const parseForESLint = parser.parseForESLint as unknown as (
  code: string,
  options: Record<string, unknown>,
) => { ast: EsNode };

function scanFile(filePath: string): { callSites: number; violations: Violation[] } {
  const { ast } = parseForESLint(readFileSync(filePath, 'utf8'), {
    filePath,
    sourceType: 'module',
    ecmaFeatures: { jsx: filePath.endsWith('.tsx') },
  });
  const relative = path.relative(ROOT, filePath).split(path.sep).join('/');
  const violations: Violation[] = [];
  let callSites = 0;

  visit(ast, (node) => {
    if (node.type !== 'CallExpression') return;
    if (node.callee?.type !== 'Identifier' || node.callee.name !== 't') return;
    const builder = builderName(node.arguments?.[0]);
    if (!builder) return;
    callSites += 1;
    if (!hasDefaultValue(node)) {
      violations.push({ file: relative, line: node.loc?.start.line ?? 1, builder });
    }
  });

  return { callSites, violations };
}

describe('数据派生内容 key 的 t() 调用必须带 defaultValue', () => {
  it('白名单自检：构造器数量达到下限', () => {
    expect(BUILDER_SET.size).toBeGreaterThanOrEqual(MIN_BUILDERS);
  });

  it('生产代码全部数据派生内容 key 调用点均显式回退数据层原文', () => {
    const files = walk(SRC_DIR).filter(isProductionFile);
    const violations: Violation[] = [];
    let callSites = 0;

    for (const file of files) {
      const result = scanFile(file);
      callSites += result.callSites;
      violations.push(...result.violations);
    }

    expect(callSites).toBeGreaterThanOrEqual(MIN_CALL_SITES);
    expect(
      violations.map((violation) => `${violation.file}:${violation.line} ${violation.builder} 缺少 defaultValue`),
    ).toEqual([]);
  }, 60_000);
});
