import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parser } from 'typescript-eslint';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUDGET_PATH = path.join(ROOT, 'architecture-budget.json');
const BASELINE_PATH = path.join(ROOT, 'architecture-budget.baseline.json');
const REPORT_PATH = path.join(ROOT, '.playwright', 'architecture', 'report.json');
const RUNTIME_ENTRY = 'src/main.tsx';
const SOURCE_EXTENSIONS = ['.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs', '.json', '.css'];
function toPosix(filePath) {
  return filePath.split(path.sep).join('/');
}
function isProductionSource(relativePath) {
  return /^src\/.+\.(?:ts|tsx)$/.test(relativePath) &&
    !relativePath.endsWith('.d.ts') &&
    !relativePath.includes('/test-utils/') &&
    !/\.(?:test|spec)\.(?:ts|tsx)$/.test(relativePath);
}
function walkSources(srcDir) {
  const files = [];
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const fullPath = path.join(srcDir, entry.name);
    if (entry.isDirectory()) files.push(...walkSources(fullPath));
    else if (entry.isFile()) files.push(fullPath);
  }
  return files.toSorted();
}
export function moduleOf(relativePath) {
  if (relativePath.startsWith('src/features/')) return `feature:${relativePath.split('/')[2]}`;
  if (relativePath.startsWith('src/shared/components/')) {
    return `shared:components:${relativePath.split('/')[3]}`;
  }
  if (relativePath.startsWith('src/shared/')) return `shared:${relativePath.split('/')[2]}`;
  if (relativePath.startsWith('src/app/')) return 'platform:app';
  if (relativePath.startsWith('src/layouts/')) return 'platform:layouts';
  if (relativePath.startsWith('src/i18n/')) return 'platform:i18n';
  if (relativePath.startsWith('src/guards/')) return 'quality:guards';
  if (relativePath.startsWith('src/styles/')) return 'platform:styles';
  return 'platform:root';
}
function resolveInternal(fromFile, specifier, root) {
  const unresolvedBase = specifier.startsWith('@/')
    ? path.join(root, 'src', specifier.slice(2))
    : path.resolve(root, path.dirname(fromFile), specifier);
  const candidates = [
    unresolvedBase,
    ...SOURCE_EXTENSIONS.map((extension) => unresolvedBase + extension),
    ...SOURCE_EXTENSIONS.map((extension) => path.join(unresolvedBase, 'index' + extension)),
  ];
  const resolved = candidates.find((candidate) => {
    try {
      return fs.statSync(candidate).isFile();
    } catch {
      return false;
    }
  });
  if (!resolved) return null;
  const relativePath = toPosix(path.relative(root, resolved));
  return { file: isProductionSource(relativePath) ? relativePath : null };
}
function visitAst(node, visitor) {
  if (Array.isArray(node)) {
    for (const item of node) visitAst(item, visitor);
    return;
  }
  if (!node || typeof node !== 'object') return;
  if (typeof node.type === 'string') visitor(node);
  for (const [key, value] of Object.entries(node)) {
    if (key === 'parent' || key === 'tokens' || key === 'comments') continue;
    visitAst(value, visitor);
  }
}
function stringSpecifier(node) {
  if (!node) return null;
  if (node.type === 'Literal' && typeof node.value === 'string') return node.value;
  if (node.type === 'TemplateLiteral' && node.expressions.length === 0) {
    return node.quasis[0]?.value.cooked ?? null;
  }
  return null;
}
function typeOnlyImport(node) {
  if (node.importKind === 'type') return true;
  return node.specifiers.length > 0 && node.specifiers.every(
    (specifier) => specifier.type === 'ImportSpecifier' && specifier.importKind === 'type',
  );
}
export function scanModuleReferences(text, file) {
  const { ast } = parser.parseForESLint(text, {
    filePath: file,
    sourceType: 'module',
    ecmaFeatures: { jsx: file.endsWith('.tsx') },
  });
  const references = [];
  const add = (node, specifier, kind, typeOnly = false) => {
    references.push({ specifier: specifier ?? '<non-literal>', kind, typeOnly, line: node.loc?.start.line ?? 1 });
  };

  visitAst(ast, (node) => {
    if (node.type === 'ImportDeclaration') {
      add(node, stringSpecifier(node.source), 'static-import', typeOnlyImport(node));
    } else if (node.type === 'ExportNamedDeclaration' || node.type === 'ExportAllDeclaration') {
      if (node.source) add(node, stringSpecifier(node.source), 're-export', node.exportKind === 'type');
    } else if (node.type === 'ImportExpression') {
      add(node, stringSpecifier(node.source) ?? '<non-literal>', 'dynamic-import');
    } else if (node.type === 'TSImportType') {
      add(node, stringSpecifier(node.source ?? node.argument) ?? '<non-literal>', 'type-import', true);
    } else if (node.type === 'TSImportEqualsDeclaration' && node.moduleReference?.type === 'TSExternalModuleReference') {
      add(node, stringSpecifier(node.moduleReference.expression), 'require', node.importKind === 'type');
    } else if (node.type === 'CallExpression' && node.callee?.type === 'Identifier' && node.callee.name === 'require') {
      add(node, stringSpecifier(node.arguments[0]), 'require');
    }
  });
  return references;
}
export function stronglyConnectedComponents(nodes, adjacency) {
  let nextIndex = 0;
  const stack = [];
  const onStack = new Set();
  const indices = new Map();
  const lowLinks = new Map();
  const components = [];
  const visit = (node) => {
    indices.set(node, nextIndex);
    lowLinks.set(node, nextIndex);
    nextIndex += 1;
    stack.push(node);
    onStack.add(node);
    for (const target of [...(adjacency.get(node) ?? [])].toSorted()) {
      if (!indices.has(target)) {
        visit(target);
        lowLinks.set(node, Math.min(lowLinks.get(node) ?? 0, lowLinks.get(target) ?? 0));
      } else if (onStack.has(target)) {
        lowLinks.set(node, Math.min(lowLinks.get(node) ?? 0, indices.get(target) ?? 0));
      }
    }
    if (lowLinks.get(node) === indices.get(node)) {
      const component = [];
      let member;
      do {
        member = stack.pop();
        if (member === undefined) break;
        onStack.delete(member);
        component.push(member);
      } while (member !== node);
      if (component.length > 1 || (adjacency.get(node) ?? new Set()).has(node)) {
        components.push(component.toSorted());
      }
    }
  };
  for (const node of [...nodes].toSorted()) if (!indices.has(node)) visit(node);
  return components.toSorted((a, b) => b.length - a.length || a.join('\0').localeCompare(b.join('\0')));
}
function makeAdjacency(nodes, edges) {
  const adjacency = new Map(nodes.map((node) => [node, new Set()]));
  for (const edge of edges) adjacency.get(edge.from)?.add(edge.to);
  return adjacency;
}
function moduleEdgeSummary(edges) {
  const summaries = new Map();
  for (const edge of edges) {
    const from = moduleOf(edge.from);
    const to = moduleOf(edge.to);
    if (from === to) continue;
    const key = `${from}->${to}`;
    const current = summaries.get(key) ?? { from, to, count: 0, samples: [] };
    current.count += 1;
    const sample = `${edge.from}:${edge.line} -> ${edge.to}`;
    if (current.samples.length < 5 && !current.samples.includes(sample)) current.samples.push(sample);
    summaries.set(key, current);
  }
  return [...summaries.values()].toSorted((a, b) => b.count - a.count || a.from.localeCompare(b.from) || a.to.localeCompare(b.to));
}
function featureName(moduleId) {
  return moduleId.startsWith('feature:') ? moduleId.slice('feature:'.length) : null;
}
export function collectArchitecture(root = ROOT) {
  const srcDir = path.join(root, 'src');
  const allFiles = walkSources(srcDir).map((absolutePath) => toPosix(path.relative(root, absolutePath)));
  const files = allFiles.filter(isProductionSource).toSorted();
  if (!files.includes(RUNTIME_ENTRY)) throw new Error(`运行时入口不存在: ${RUNTIME_ENTRY}`);
  const featureModules = fs.readdirSync(path.join(root, 'src/features'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => `feature:${entry.name}`)
    .toSorted();
  const edges = [];
  const unresolvedInternal = [];
  const externalImports = new Map();

  for (const file of files) {
    const text = fs.readFileSync(path.join(root, file), 'utf8');
    for (const reference of scanModuleReferences(text, file)) {
      if (reference.specifier === '<non-literal>') {
        unresolvedInternal.push({ file, line: reference.line, specifier: reference.specifier, kind: reference.kind });
        continue;
      }
      const internal = reference.specifier.startsWith('.') || reference.specifier.startsWith('@/');
      if (!internal) {
        externalImports.set(reference.specifier, (externalImports.get(reference.specifier) ?? 0) + 1);
        continue;
      }
      const resolution = resolveInternal(file, reference.specifier, root);
      if (!resolution) {
        unresolvedInternal.push({ file, line: reference.line, specifier: reference.specifier, kind: reference.kind });
        continue;
      }
      if (resolution.file) {
        edges.push({ from: file, to: resolution.file, kind: reference.kind, typeOnly: reference.typeOnly, line: reference.line });
      }
    }
  }
  const fanIn = new Map(files.map((file) => [file, new Set()]));
  const fanOut = new Map(files.map((file) => [file, new Set()]));
  for (const edge of edges) {
    fanIn.get(edge.to)?.add(edge.from);
    fanOut.get(edge.from)?.add(edge.to);
  }
  const fileMetrics = files.map((file) => ({
    file,
    module: moduleOf(file),
    lines: fs.readFileSync(path.join(root, file), 'utf8').split(/\r?\n/).length,
    fanIn: fanIn.get(file)?.size ?? 0,
    fanOut: fanOut.get(file)?.size ?? 0,
  })).toSorted((a, b) => a.file.localeCompare(b.file));
  const runtimeEdges = edges.filter((edge) => !edge.typeOnly);
  const runtimeAdjacency = makeAdjacency(files, runtimeEdges);
  const reachable = new Set();
  const queue = [RUNTIME_ENTRY];
  while (queue.length > 0) {
    const file = queue.shift();
    if (!file || reachable.has(file)) continue;
    reachable.add(file);
    for (const target of runtimeAdjacency.get(file) ?? []) {
      if (!reachable.has(target)) queue.push(target);
    }
  }
  const reachableRuntimeEdges = runtimeEdges.filter((edge) => reachable.has(edge.from) && reachable.has(edge.to));
  const reachableFiles = [...reachable].toSorted();
  const moduleIds = [...new Set(files.map(moduleOf))].toSorted();
  const runtimeModuleIds = [...new Set(reachableFiles.map(moduleOf))].toSorted();
  const fileAdjacency = makeAdjacency(files, edges);
  const runtimeFileAdjacency = makeAdjacency(reachableFiles, reachableRuntimeEdges);
  const moduleEdges = moduleEdgeSummary(edges);
  const runtimeModuleEdges = moduleEdgeSummary(reachableRuntimeEdges);
  const moduleAdjacency = new Map(moduleIds.map((id) => [id, new Set()]));
  const runtimeModuleAdjacency = new Map(runtimeModuleIds.map((id) => [id, new Set()]));
  for (const edge of moduleEdges) moduleAdjacency.get(edge.from)?.add(edge.to);
  for (const edge of runtimeModuleEdges) runtimeModuleAdjacency.get(edge.from)?.add(edge.to);
  const crossFeatureEdges = edges.filter((edge) => {
    const from = featureName(moduleOf(edge.from));
    const to = featureName(moduleOf(edge.to));
    return from !== null && to !== null && from !== to;
  });
  const sharedFeatureEdges = edges.filter((edge) =>
    moduleOf(edge.from).startsWith('shared:') && featureName(moduleOf(edge.to)) !== null,
  );
  const crossFeatureSummaries = new Map();
  for (const edge of crossFeatureEdges) {
    const from = featureName(moduleOf(edge.from));
    const to = featureName(moduleOf(edge.to));
    const key = `${from}->${to}`;
    const current = crossFeatureSummaries.get(key) ?? { from, to, count: 0, samples: [] };
    current.count += 1;
    const sample = `${edge.from}:${edge.line} -> ${edge.to}`;
    if (current.samples.length < 5 && !current.samples.includes(sample)) current.samples.push(sample);
    crossFeatureSummaries.set(key, current);
  }
  const modules = moduleIds.map((id) => ({
    id,
    files: fileMetrics.filter((file) => file.module === id).length,
    fanIn: moduleEdges.filter((edge) => edge.to === id).length,
    fanOut: moduleEdges.filter((edge) => edge.from === id).length,
  }));

  return {
    metadata: {
      generatedAt: new Date().toISOString(),
      root: toPosix(root),
      scope: 'production TS/TSX under src; excludes tests, test-utils and declaration files',
      method: 'typescript-eslint AST import/export/dynamic-import scan; fan-in/out count unique files',
    },
    counts: {
      discoveredFiles: allFiles.length,
      productionFiles: files.length,
      dependencyEdges: edges.length,
      staticImports: edges.filter((edge) => edge.kind === 'static-import').length,
      reExports: edges.filter((edge) => edge.kind === 're-export').length,
      dynamicImports: edges.filter((edge) => edge.kind === 'dynamic-import').length,
      typeOnlyEdges: edges.filter((edge) => edge.typeOnly).length,
      runtimeFiles: reachableFiles.length,
      runtimeEdges: reachableRuntimeEdges.length,
      crossFeatureEdges: crossFeatureSummaries.size,
      sharedFeatureEdges: sharedFeatureEdges.length,
      unresolvedInternal: unresolvedInternal.length,
    },
    featureModules,
    modules,
    moduleEdges,
    runtimeModuleEdges,
    cycles: {
      files: stronglyConnectedComponents(files, fileAdjacency),
      modules: stronglyConnectedComponents(moduleIds, moduleAdjacency),
      runtimeFiles: stronglyConnectedComponents(reachableFiles, runtimeFileAdjacency),
      runtimeModules: stronglyConnectedComponents(runtimeModuleIds, runtimeModuleAdjacency),
    },
    crossFeatureEdges: [...crossFeatureSummaries.values()].toSorted((a, b) => a.from.localeCompare(b.from) || a.to.localeCompare(b.to)),
    sharedFeatureEdges,
    files: fileMetrics,
    topFanIn: [...fileMetrics].toSorted((a, b) => b.fanIn - a.fanIn || a.file.localeCompare(b.file)).slice(0, 40),
    topFanOut: [...fileMetrics].toSorted((a, b) => b.fanOut - a.fanOut || a.file.localeCompare(b.file)).slice(0, 40),
    largestFiles: [...fileMetrics].toSorted((a, b) => b.lines - a.lines || a.file.localeCompare(b.file)).slice(0, 50),
    externalImports: [...externalImports.entries()].toSorted((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([specifier, count]) => ({ specifier, count })),
    unresolvedInternal: unresolvedInternal.toSorted((a, b) => a.file.localeCompare(b.file) || a.line - b.line),
  };
}
export function loadBudget(budgetPath = BUDGET_PATH) {
  const budget = JSON.parse(fs.readFileSync(budgetPath, 'utf8'));
  if (budget.version !== 1) throw new Error(`不支持的 architecture-budget version: ${budget.version}`);
  if (budget.limits?.unresolvedInternalImports !== 0 || budget.limits?.runtimeCycles !== 0) {
    throw new Error('未解析内部 import 与运行时文件循环的预算必须为 0');
  }
  return budget;
}
function componentKey(component) {
  return JSON.stringify(component);
}
export function evaluateBudget(report, budget) {
  const violations = [];
  if (report.counts.productionFiles < budget.scan.minProductionFiles) {
    violations.push(`生产文件扫描面不足: ${report.counts.productionFiles} < ${budget.scan.minProductionFiles}`);
  }
  for (const item of report.unresolvedInternal) {
    violations.push(`未解析内部 import: ${item.file}:${item.line} -> ${item.specifier}`);
  }
  if (report.cycles.runtimeFiles.length > budget.limits.runtimeCycles) {
    violations.push(`运行时文件循环超预算: ${report.cycles.runtimeFiles.length}`);
  }

  for (const [graph, actual, allowed] of [
    ['file', report.cycles.files, budget.allowedCycles.files],
    ['module', report.cycles.modules, budget.allowedCycles.modules],
    ['runtime module', report.cycles.runtimeModules, budget.allowedCycles.runtimeModules],
  ]) {
    const allowedKeys = new Set(allowed.map(componentKey));
    const actualKeys = new Set(actual.map(componentKey));
    for (const component of actual) {
      if (!allowedKeys.has(componentKey(component))) violations.push(`未批准的 ${graph} SCC: ${component.join(' -> ')}`);
    }
    for (const component of allowed) {
      if (!actualKeys.has(componentKey(component))) violations.push(`SCC 基线已失效（请删除或收紧）: ${component.join(' -> ')}`);
    }
  }

  for (const edge of report.crossFeatureEdges) {
    if (!budget.allowedCrossFeatureEdges[edge.from]?.includes(edge.to)) {
      violations.push(`未批准的跨 feature 边: ${edge.from} -> ${edge.to}`);
    }
  }
  for (const edge of report.sharedFeatureEdges) {
    violations.push(`shared 禁止依赖 feature: ${edge.from}:${edge.line} -> ${edge.to}`);
  }
  const actualFeatures = new Set(report.featureModules);
  const budgetFeatures = Object.keys(budget.modules);
  const missingBudgets = report.featureModules.filter((id) => !budgetFeatures.includes(id));
  const staleBudgets = budgetFeatures.filter((id) => !actualFeatures.has(id)).toSorted();
  if (missingBudgets.length > 0 || staleBudgets.length > 0) {
    violations.push(`feature 集合与 budget.modules 不一致（缺少预算: ${missingBudgets.join(', ')}；多余预算: ${staleBudgets.join(', ')}）`);
  }

  const filesByPath = new Map(report.files.map((file) => [file.file, file]));
  for (const [file, limits] of Object.entries(budget.files)) {
    const actual = filesByPath.get(file);
    if (!actual) {
      violations.push(`架构预算文件已不存在: ${file}`);
      continue;
    }
    for (const metric of ['lines', 'fanIn', 'fanOut']) {
      const maximum = limits[`max${metric[0].toUpperCase()}${metric.slice(1)}`];
      if (maximum !== undefined && actual[metric] > maximum) {
        violations.push(`${file} ${metric} 超预算: ${actual[metric]} > ${maximum}`);
      }
    }
  }

  const modulesById = new Map(report.modules.map((module) => [module.id, module]));
  for (const [id, limits] of Object.entries(budget.modules)) {
    const actual = modulesById.get(id);
    if (!actual) {
      violations.push(`架构预算模块已不存在: ${id}`);
    } else if (actual.files > limits.maxFiles) {
      violations.push(`${id} 文件数超预算: ${actual.files} > ${limits.maxFiles}`);
    }
  }
  return violations;
}
export function loadBaseline(baselinePath = BASELINE_PATH) {
  const baseline = JSON.parse(fs.readFileSync(baselinePath, 'utf8'));
  if (baseline.version !== 1) throw new Error(`不支持的 architecture-budget.baseline version: ${baseline.version}`);
  if (!baseline.complexity?.files || !baseline.complexity?.modules || !baseline.reuse?.files) {
    throw new Error('architecture-budget.baseline.json 缺少 complexity.files / complexity.modules / reuse.files');
  }
  return baseline;
}

/** 复杂度型指标：增长即负债，只减不增，放宽须先记 ADR 并同步基线。 */
const COMPLEXITY_FILE_METRICS = ['maxLines', 'maxFanOut'];
/** 复用型指标：随共享件被更多模块消费而天然增长，允许上调但必须登记。 */
const REUSE_FILE_METRICS = ['maxFanIn'];
const BASELINE_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * 棘轮锁：预算与基线必须逐项相等。
 * - 放宽（预算 > 基线）一律失败：复杂度型须先记 ADR，复用型须登记新值 + reason + date。
 * - 未同步收紧（预算 < 基线）同样失败：基线条目失效即红，防止基线与预算长期漂移。
 * - 缺项 / 多项 / 指标未声明一律失败。
 */
export function evaluateRatchet(budget, baseline) {
  const violations = [];
  const budgetFiles = budget.files ?? {};
  const baselineComplexity = baseline.complexity.files;
  const baselineReuse = baseline.reuse.files;

  for (const [file, limits] of Object.entries(budgetFiles)) {
    const complexity = baselineComplexity[file];
    for (const metric of COMPLEXITY_FILE_METRICS) {
      const value = limits[metric];
      if (value === undefined) continue;
      const approved = complexity?.[metric];
      if (approved === undefined) {
        violations.push(`棘轮基线缺少复杂度条目: ${file} ${metric}`);
      } else if (value > approved) {
        violations.push(`复杂度指标放宽未登记: ${file} ${metric} ${approved} -> ${value}（须先在 docs/DECISIONS.md 记 ADR 并同步基线）`);
      } else if (value < approved) {
        violations.push(`复杂度基线未同步收紧: ${file} ${metric} 基线 ${approved} > 预算 ${value}（请同步下调基线）`);
      }
    }

    const reuse = baselineReuse[file];
    for (const metric of REUSE_FILE_METRICS) {
      const value = limits[metric];
      if (value === undefined) continue;
      const registered = reuse?.[metric];
      if (registered === undefined) {
        violations.push(`棘轮基线缺少复用登记: ${file} ${metric}`);
        continue;
      }
      if (value > registered) {
        violations.push(`复用型上调未登记: ${file} ${metric} ${registered} -> ${value}（须在基线登记新值、reason 与 date）`);
      } else if (value < registered) {
        violations.push(`复用登记已失效: ${file} ${metric} 登记 ${registered} > 预算 ${value}（请同步收紧登记）`);
      }
      if (typeof reuse.reason !== 'string' || reuse.reason.trim().length === 0) {
        violations.push(`复用登记缺少 reason: ${file} ${metric}`);
      }
      if (typeof reuse.date !== 'string' || !BASELINE_DATE_RE.test(reuse.date)) {
        violations.push(`复用登记 date 非法（须 YYYY-MM-DD）: ${file} ${metric}`);
      }
    }
  }

  for (const [file, entry] of Object.entries(baselineComplexity)) {
    if (!budgetFiles[file]) {
      violations.push(`棘轮基线条目已失效（预算中不存在该文件）: complexity ${file}`);
      continue;
    }
    for (const metric of COMPLEXITY_FILE_METRICS) {
      if (entry[metric] !== undefined && budgetFiles[file][metric] === undefined) {
        violations.push(`棘轮基线条目已失效（预算未声明 ${metric}）: ${file}`);
      }
    }
  }
  for (const [file, entry] of Object.entries(baselineReuse)) {
    if (!budgetFiles[file]) {
      violations.push(`棘轮基线条目已失效（预算中不存在该文件）: reuse ${file}`);
      continue;
    }
    for (const metric of REUSE_FILE_METRICS) {
      if (entry[metric] !== undefined && budgetFiles[file][metric] === undefined) {
        violations.push(`棘轮基线条目已失效（预算未声明 ${metric}）: ${file}`);
      }
    }
  }

  const budgetModules = budget.modules ?? {};
  const baselineModules = baseline.complexity.modules;
  for (const [id, limits] of Object.entries(budgetModules)) {
    const approved = baselineModules[id]?.maxFiles;
    if (approved === undefined) {
      violations.push(`棘轮基线缺少模块条目: ${id} maxFiles`);
    } else if (limits.maxFiles > approved) {
      violations.push(`复杂度指标放宽未登记: ${id} maxFiles ${approved} -> ${limits.maxFiles}（须先在 docs/DECISIONS.md 记 ADR 并同步基线）`);
    } else if (limits.maxFiles < approved) {
      violations.push(`复杂度基线未同步收紧: ${id} maxFiles 基线 ${approved} > 预算 ${limits.maxFiles}（请同步下调基线）`);
    }
  }
  for (const id of Object.keys(baselineModules)) {
    if (!budgetModules[id]) violations.push(`棘轮基线条目已失效（预算中不存在该模块）: module ${id}`);
  }

  return violations;
}

/** 余量告警阈值：剩余余量占上限不足 2% 时告警（只告警，不失败）。 */
export const HEADROOM_WARN_RATIO = 0.02;

/**
 * 逼近上限告警：ADR-0007 授予的余量带用尽前提前可见。
 * 只覆盖复杂度型指标（行数 / fan-out / 模块文件数）；复用型 fan-in 随共享件消费增长，
 * 到登记值时由棘轮锁直接要求登记，不在此告警。
 */
export function evaluateHeadroom(report, budget) {
  const warnings = [];
  const filesByPath = new Map(report.files.map((file) => [file.file, file]));
  for (const [file, limits] of Object.entries(budget.files ?? {})) {
    const actual = filesByPath.get(file);
    if (!actual) continue;
    for (const [metric, key] of [['lines', 'maxLines'], ['fanOut', 'maxFanOut']]) {
      const maximum = limits[key];
      if (maximum === undefined || maximum <= 0) continue;
      const remaining = maximum - actual[metric];
      if (remaining / maximum < HEADROOM_WARN_RATIO) {
        warnings.push(`余量告警: ${file} ${metric} ${actual[metric]}/${maximum}（剩余 ${remaining}，不足 ${HEADROOM_WARN_RATIO * 100}%）`);
      }
    }
  }
  const modulesById = new Map(report.modules.map((module) => [module.id, module]));
  for (const [id, limits] of Object.entries(budget.modules ?? {})) {
    const actual = modulesById.get(id);
    if (!actual || limits.maxFiles === undefined || limits.maxFiles <= 0) continue;
    const remaining = limits.maxFiles - actual.files;
    if (remaining / limits.maxFiles < HEADROOM_WARN_RATIO) {
      warnings.push(`余量告警: ${id} 文件数 ${actual.files}/${limits.maxFiles}（剩余 ${remaining}，不足 ${HEADROOM_WARN_RATIO * 100}%）`);
    }
  }
  return warnings;
}

export function checkArchitecture(root = ROOT, budgetPath = BUDGET_PATH, baselinePath = BASELINE_PATH) {
  const budget = loadBudget(budgetPath);
  const baseline = loadBaseline(baselinePath);
  const report = collectArchitecture(root);
  report.budget = { version: budget.version, path: toPosix(path.relative(root, budgetPath)) };
  report.ratchet = { version: baseline.version, path: toPosix(path.relative(root, baselinePath)) };
  report.violations = [...evaluateBudget(report, budget), ...evaluateRatchet(budget, baseline)];
  report.warnings = evaluateHeadroom(report, budget);
  return report;
}
function main() {
  try {
    const report = checkArchitecture();
    fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
    fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2) + '\n');
    console.log(`[arch:check] production=${report.counts.productionFiles} edges=${report.counts.dependencyEdges} ` +
      `runtimeFiles=${report.counts.runtimeFiles} crossFeature=${report.counts.crossFeatureEdges}`);
    console.log(`[arch:check] report=${toPosix(path.relative(ROOT, REPORT_PATH))}`);
    if (report.violations.length > 0) {
      console.error(`[arch:check] 失败:\n- ${report.violations.join('\n- ')}`);
      process.exitCode = 1;
    } else {
      console.log('[arch:check] 通过');
    }
    if (report.warnings.length > 0) {
      console.warn(`[arch:check] 余量告警（不阻断，共 ${report.warnings.length} 项）:\n- ${report.warnings.join('\n- ')}`);
    }
  } catch (error) {
    console.error(`[arch:check] ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main();
}
