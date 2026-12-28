/**
 * 图标体系守卫（全仓）：
 * - 禁止从 lucide-react 导入 14 个旧别名（统一使用规范名）
 * - 禁止在直接 Lucide JSX 上写 strokeWidth（由根部 LucideProvider 统一 1.5px）
 * - 禁止在 Lucide JSX 的 className 上写 w-* / h-* / size-* 尺寸类（用 size={N}）
 * - size 数字字面量只允许交互档 12/14/16/20/24 与插画偶数 28–80；动态表达式与缺省允许
 *
 * 扫描面：src 生产 .ts/.tsx（排除测试 / test-utils / guards）；自检文件与条目下限，防止路径失效空跑。
 * AST 由 typescript-eslint parser 提供（TypeScript 7 不再暴露 JS API）。
 */
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { parser } from 'typescript-eslint';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const SRC_DIR = path.join(ROOT, 'src');

/** 旧别名 → 规范名；新增别名前先改此处与迁移。 */
const LEGACY_ALIASES: Readonly<Record<string, string>> = {
  CheckCircle2: 'CircleCheck',
  AlertTriangle: 'TriangleAlert',
  Home: 'House',
  XCircle: 'CircleX',
  HelpCircle: 'CircleQuestionMark',
  BarChart3: 'ChartColumn',
  PlayCircle: 'CirclePlay',
  AlertCircle: 'CircleAlert',
  Loader2: 'LoaderCircle',
  FileQuestion: 'FileQuestionMark',
  CheckCircle: 'CircleCheckBig',
  Unlock: 'LockOpen',
  ArrowUpCircle: 'CircleArrowUp',
  ArrowDownCircle: 'CircleArrowDown',
};

/** 交互档 12/14/16/20/24 + 插画偶数 28–80（含 76 品牌图示例）。 */
const ALLOWED_SIZES = new Set([12, 14, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64, 68, 72, 76, 80]);
const MIN_PROD_FILES = 700;
const MIN_ICON_FILES = 150;
const MIN_ICON_USAGES = 500;

type EsNode = {
  type: string;
  range?: [number, number];
  loc?: { start: { line: number } };
  name?: string;
  value?: unknown;
  source?: { value?: unknown };
  specifiers?: EsNode[];
  imported?: { name?: string };
  local?: { name?: string };
  attributes?: EsNode[];
  declaration?: EsNode;
  [key: string]: unknown;
};

type Violation = { file: string; line: number; message: string };

function isProductionFile(filePath: string): boolean {
  if (!/\.(ts|tsx)$/.test(filePath) || filePath.endsWith('.d.ts')) return false;
  if (/\.(test|spec)\.(ts|tsx)$/.test(filePath)) return false;
  const relative = path.relative(SRC_DIR, filePath).split(path.sep).join('/');
  return !relative.startsWith('test-utils/') && !relative.startsWith('guards/');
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
  for (const [key, value] of Object.entries(node)) {
    if (key === 'parent') continue;
    if (Array.isArray(value)) {
      for (const child of value) {
        if (child && typeof child === 'object' && typeof (child as EsNode).type === 'string') visit(child as EsNode, callback);
      }
    } else if (value && typeof value === 'object' && typeof (value as EsNode).type === 'string') {
      visit(value as EsNode, callback);
    }
  }
}

const parseForESLint = parser.parseForESLint as unknown as (
  code: string,
  options: Record<string, unknown>,
) => { ast: EsNode };

function scanFile(filePath: string): { iconFiles: number; iconUsages: number; violations: Violation[] } {
  const source = readFileSync(filePath, 'utf8');
  const { ast } = parseForESLint(source, {
    filePath,
    sourceType: 'module',
    ecmaFeatures: { jsx: filePath.endsWith('.tsx') },
  });
  const relative = path.relative(ROOT, filePath).split(path.sep).join('/');
  const violations: Violation[] = [];
  const iconLocalNames = new Map<string, string>();
  const wrapperLocalNames = new Set<string>();

  visit(ast, (node) => {
    if (node.type !== 'ImportDeclaration' || typeof node.source?.value !== 'string') return;
    const moduleName = node.source.value;
    if (moduleName === 'lucide-react') {
      for (const spec of node.specifiers ?? []) {
        if (spec.type !== 'ImportSpecifier') continue;
        const imported = spec.imported?.name ?? spec.local?.name ?? '';
        const local = spec.local?.name ?? imported;
        if (Object.prototype.hasOwnProperty.call(LEGACY_ALIASES, imported)) {
          violations.push({
            file: relative,
            line: spec.loc?.start.line ?? 1,
            message: `旧别名 ${imported} 应改为 ${LEGACY_ALIASES[imported]}`,
          });
        }
        if (imported && imported !== 'LucideIcon' && imported !== 'LucideProps' && imported !== 'LucideProvider') {
          iconLocalNames.set(local, imported);
        }
      }
    }
    if (moduleName.endsWith('/GradeIcon') || moduleName.endsWith('/RankIcon') || moduleName.endsWith('/OpponentGlyph') || moduleName.endsWith('/VariantGlyph')) {
      for (const spec of node.specifiers ?? []) {
        if (spec.type === 'ImportSpecifier' && spec.local?.name) wrapperLocalNames.add(spec.local.name);
      }
    }
  });

  let iconUsages = 0;
  visit(ast, (node) => {
    if (node.type !== 'JSXOpeningElement') return;
    const tagName = (node.name as EsNode | undefined);
    const localName = tagName?.type === 'JSXIdentifier' ? tagName.name ?? '' : '';
    if (!localName) return;
    const isDirectIcon = iconLocalNames.has(localName);
    const isWrapper = wrapperLocalNames.has(localName);
    if (!isDirectIcon && !isWrapper) return;
    if (isDirectIcon) iconUsages += 1;
    const line = node.loc?.start.line ?? 1;
    for (const attribute of node.attributes ?? []) {
      if (attribute.type !== 'JSXAttribute') continue;
      const attrName = attribute.name as EsNode | undefined;
      const name = attrName?.type === 'JSXIdentifier' ? attrName.name ?? '' : '';
      const valueNode = attribute.value as EsNode | undefined;
      if (isDirectIcon && name === 'strokeWidth') {
        violations.push({ file: relative, line, message: `<${localName}> 不得写 strokeWidth（Provider 统一 1.5px）` });
      }
      if (isDirectIcon && name === 'className' && valueNode) {
        const raw = source.slice(valueNode.range?.[0] ?? 0, valueNode.range?.[1] ?? 0);
        if (/(?:^|[\s'"`{])(?:w|h|size)-[^\s'"`}]+/.test(raw)) {
          violations.push({ file: relative, line, message: `<${localName}> className 不得写 w/h/size 尺寸类，请用 size={N}` });
        }
      }
      if (name === 'size' && valueNode?.type === 'JSXExpressionContainer') {
        const expression = (valueNode as EsNode).expression as EsNode | undefined;
        if (expression?.type === 'Literal' && typeof expression.value === 'number') {
          if (!ALLOWED_SIZES.has(expression.value)) {
            violations.push({ file: relative, line, message: `<${localName}> size={${expression.value}} 不在尺寸档内` });
          }
        }
      }
    }
  });

  return { iconFiles: iconLocalNames.size > 0 ? 1 : 0, iconUsages, violations };
}

describe('图标体系守卫（Lucide 规范名、描边、尺寸档）', () => {
  it('扫描自检：生产文件与图标条目达到下限，且生产代码无旧别名 / 裸描边 / className 尺寸 / 非法尺寸', () => {
    const files = walk(SRC_DIR).filter(isProductionFile);
    const violations: Violation[] = [];
    let iconFiles = 0;
    let iconUsages = 0;

    for (const file of files) {
      const result = scanFile(file);
      iconFiles += result.iconFiles;
      iconUsages += result.iconUsages;
      violations.push(...result.violations);
    }

    expect(files.length).toBeGreaterThanOrEqual(MIN_PROD_FILES);
    expect(iconFiles).toBeGreaterThanOrEqual(MIN_ICON_FILES);
    expect(iconUsages).toBeGreaterThanOrEqual(MIN_ICON_USAGES);
    expect(violations.map((violation) => `${violation.file}:${violation.line} ${violation.message}`)).toEqual([]);
  }, 60_000);

  it('守卫自检：旧别名与尺寸白名单映射保持完整', () => {
    expect(Object.keys(LEGACY_ALIASES)).toHaveLength(14);
    expect(ALLOWED_SIZES.has(12)).toBe(true);
    expect(ALLOWED_SIZES.has(24)).toBe(true);
    expect(ALLOWED_SIZES.has(18)).toBe(false);
    expect(ALLOWED_SIZES.has(13)).toBe(false);
  });
});
