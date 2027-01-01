/**
 * 学习关系体检 CLI（只读）。
 *
 * 通过 Vite SSR 加载仓库真实数据（规范关系表、理论/实战目录、课时锚点、阶段与概念标注），
 * 调用 buildCourseRelationAudit 生成诊断。本脚本不写文件、不接入 verify、不改变任何课程数据。
 *
 * 退出码：0 无诊断；1 有诊断（warning/info 也算）；2 参数错误或数据加载失败。
 * JSON 结构：{ variant, summary, diagnostics, audits }；audits 按变体分项。
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const VARIANTS = ['standard', 'short-deck', 'heads-up'];
const LESSON_MANIFEST_EXPORT = {
  standard: 'STANDARD_LEVEL_SUMMARIES',
  'short-deck': 'SHORT_DECK_LEVEL_SUMMARIES',
  'heads-up': 'HEADS_UP_LEVEL_SUMMARIES',
};
const THEORY_MANIFEST_EXPORT = LESSON_MANIFEST_EXPORT;
const LESSON_META_GETTER = {
  standard: 'getStandardLessonMetaMap',
  'short-deck': 'getShortDeckLessonMetaMap',
  'heads-up': 'getHeadsUpLessonMetaMap',
};

const CODE_TITLES = {
  'dangling-chapter': '悬挂理论章引用',
  'dangling-lesson': '悬挂实战课引用',
  'cross-variant-reference': '跨变体引用',
  'legacy-one-way-chapter-only': '旧数据仅理论章→实战方向',
  'legacy-one-way-lesson-only': '旧数据仅实战课→理论方向',
  'duplicate-relation-type-conflict': '同章同课主关系类型冲突',
  'missing-primary-anchor': '核心实战课缺主锚点',
  'no-practice-exit': '核心理论章缺实践出口',
  'single-anchor-no-extension': '单一主锚点无延伸（信息）',
  'missing-rationale': '学员解释缺失',
  'concept-uncovered': '概念未覆盖',
  'relation-data-uncovered': '关系资料未覆盖该变体',
};

const HELP_TEXT = [
  '学习关系体检（只读，不接入 verify）',
  '',
  '用法：',
  '  pnpm relation:audit',
  '  pnpm relation:audit -- --json',
  '  pnpm relation:audit -- --variant standard --json',
  '',
  '选项：',
  '  --json            仅向 stdout 输出稳定排序的 JSON 文档',
  '  --variant <name>  standard | short-deck | heads-up；缺省检查全部三个变体',
  '  -h, --help        显示本帮助',
  '',
  '退出码：',
  '  0  无诊断',
  '  1  有诊断（warning/info 也算；体检不阻断）',
  '  2  参数错误或数据加载失败',
  '',
  '只读：脚本不写任何文件，也不接受输出路径；需要归档时由调用方重定向 stdout。',
  'JSON 结构：{ variant, summary, diagnostics, audits }（audits 为按变体分项）。',
].join('\n') + '\n';

class UsageError extends Error {}

function parseArgs(argv) {
  const options = { json: false, variant: 'all', help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--json') options.json = true;
    else if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg === '--variant' || arg.startsWith('--variant=')) {
      const value = arg === '--variant' ? argv[i + 1] : arg.slice('--variant='.length);
      if (!value || !VARIANTS.includes(value)) {
        throw new UsageError(`--variant 需要以下值之一：${VARIANTS.join(' | ')}`);
      }
      options.variant = value;
      if (arg === '--variant') i += 1;
    } else {
      throw new UsageError(`未知参数：${arg}`);
    }
  }
  return options;
}

function loadRationaleKeys() {
  const localePath = path.join(ROOT, 'src', 'i18n', 'locales', 'zh', 'academy.json');
  const locale = JSON.parse(readFileSync(localePath, 'utf8'));
  const rationale = locale?.relation?.rationale;
  if (!rationale || typeof rationale !== 'object') {
    throw new Error('src/i18n/locales/zh/academy.json 缺少 relation.rationale，无法校验解释 key。');
  }
  const keys = Object.keys(rationale)
    .filter((key) => typeof rationale[key] === 'string')
    .map((key) => `relation.rationale.${key}`);
  if (keys.length === 0) throw new Error('zh academy locale 的 relation.rationale 为空，无法校验解释 key。');
  return keys;
}

function readManifestLevels(manifest, exportName, label) {
  const levels = manifest?.[exportName];
  if (!Array.isArray(levels) || levels.length === 0) {
    throw new Error(`${label} manifest 缺少非空的 ${exportName}，疑似数据路径失效。`);
  }
  return levels;
}

async function loadAudits(server, requestedVariant) {
  const auditModule = await server.ssrLoadModule('/src/features/strategy-academy/utils/courseRelationAudit.ts');
  const relationModule = await server.ssrLoadModule('/src/shared/data/courseRelations/index.ts');
  const lessonManifest = await server.ssrLoadModule('/src/features/strategy-academy/data/lessons/manifest/index.ts');
  const theoryManifest = await server.ssrLoadModule('/src/features/theory-academy/data/levels/manifest/index.ts');
  const lessonMetaModule = await server.ssrLoadModule('/src/features/strategy-academy/data/lessonMeta/index.ts');
  const stagesModule = await server.ssrLoadModule('/src/features/strategy-academy/utils/learningStages.ts');
  const conceptsModule = await server.ssrLoadModule('/src/features/strategy-academy/data/conceptNodes.ts');
  const conceptLinksModule = await server.ssrLoadModule('/src/features/strategy-academy/data/conceptChapterLinks.ts');
  const catalogModule = await server.ssrLoadModule('/src/features/theory-academy/utils/chapterCatalog.ts');

  const relationTables = relationModule.COURSE_RELATIONS_BY_VARIANT ?? {};
  const rationaleKeys = loadRationaleKeys();
  const allChapters = [];
  const allLessons = [];
  const stageIdsByVariant = {};

  for (const variant of VARIANTS) {
    const lessonLevels = readManifestLevels(lessonManifest, LESSON_MANIFEST_EXPORT[variant], '实战课');
    const theoryLevels = readManifestLevels(theoryManifest, THEORY_MANIFEST_EXPORT[variant], '理论章');
    const lessonMeta = lessonMetaModule[LESSON_META_GETTER[variant]]();
    if (!lessonMeta || typeof lessonMeta !== 'object') {
      throw new Error(`缺少 ${variant} 的课时元数据（${LESSON_META_GETTER[variant]}）。`);
    }
    if (typeof catalogModule.getChapterCatalog !== 'function') {
      throw new Error('theory chapterCatalog 未导出 getChapterCatalog。');
    }
    const catalog = catalogModule.getChapterCatalog(variant);
    const practiceByChapter = new Map(catalog.map((entry) => [entry.chapterId, entry.practiceLessonIds ?? []]));

    for (const level of theoryLevels) {
      for (const chapter of level.chapters ?? []) {
        allChapters.push({
          id: chapter.id,
          variant,
          supplemental: chapter.supplemental === true,
          practiceLessonIds: [...(practiceByChapter.get(chapter.id) ?? [])],
        });
      }
    }
    for (const level of lessonLevels) {
      for (const lesson of level.lessons ?? []) {
        const meta = lessonMeta[lesson.id] ?? { theoryAnchors: [] };
        allLessons.push({
          id: lesson.id,
          variant,
          type: lesson.type === 'drill' ? 'drill' : 'lesson',
          ...(lesson.branch === 'local' ? { branch: 'local' } : {}),
          theoryAnchors: [...(meta.theoryAnchors ?? [])],
        });
      }
    }
    const stages = stagesModule.buildLearningStages(lessonLevels).stages;
    stageIdsByVariant[variant] = [
      ...new Set(stages.flatMap((stage) => stage.theoryChapterIds ?? [])),
    ];
  }

  if (allChapters.length === 0 || allLessons.length === 0) {
    throw new Error('目录加载为空，疑似路径失效；拒绝在零扫描数据上给出体检结论。');
  }
  if (!Array.isArray(conceptsModule.CONCEPT_NODES)) throw new Error('缺少概念节点表 CONCEPT_NODES。');
  if (typeof conceptLinksModule.getConceptTheoryCoverage !== 'function') {
    throw new Error('conceptChapterLinks 未导出 getConceptTheoryCoverage。');
  }
  const conceptLinks = conceptsModule.CONCEPT_NODES.map((node) => {
    const coverage = conceptLinksModule.getConceptTheoryCoverage(node.id);
    return coverage.status === 'linked'
      ? { conceptId: node.id, chapterId: coverage.chapterId, variant: 'standard' }
      : { conceptId: node.id, chapterId: null, variant: 'standard' };
  });

  const variants = requestedVariant === 'all' ? VARIANTS : [requestedVariant];
  const audits = [];
  for (const variant of variants) {
    const relations = relationTables[variant];
    if (!Array.isArray(relations)) {
      throw new Error(`课程关系表缺少 ${variant} 数组（COURSE_RELATIONS_BY_VARIANT）。`);
    }
    audits.push(auditModule.buildCourseRelationAudit({
      variant,
      relations,
      chapters: allChapters,
      lessons: allLessons,
      stageTheoryChapterIds: stageIdsByVariant[variant],
      conceptLinks: variant === 'standard' ? conceptLinks : [],
      rationaleKeys,
    }));
  }

  const codes = auditModule.COURSE_RELATION_AUDIT_CODES;
  const sum = {
    scannedChapters: 0, scannedLessons: 0, scannedRelations: 0, scannedConcepts: 0, scannedStageChapters: 0,
    coreChapters: 0, coreLessons: 0, bySeverity: { error: 0, warning: 0, info: 0 },
    byCode: Object.fromEntries(codes.map((code) => [code, 0])),
  };
  for (const audit of audits) {
    for (const field of ['scannedChapters', 'scannedLessons', 'scannedRelations', 'scannedConcepts', 'scannedStageChapters', 'coreChapters', 'coreLessons']) {
      sum[field] += audit.summary[field];
    }
    for (const severity of ['error', 'warning', 'info']) sum.bySeverity[severity] += audit.summary.bySeverity[severity];
    for (const code of codes) sum.byCode[code] += audit.summary.byCode[code];
  }
  const diagnostics = audits.flatMap((audit) => audit.diagnostics).toSorted(auditModule.compareCourseRelationAuditDiagnostics);
  return { variant: requestedVariant, summary: { ...sum, diagnosticCount: diagnostics.length }, diagnostics, audits };
}

function locator(diagnostic) {
  const parts = [`variant=${diagnostic.variant}`];
  if (diagnostic.chapterId !== undefined) parts.push(`chapterId=${diagnostic.chapterId}`);
  if (diagnostic.lessonId !== undefined) parts.push(`lessonId=${diagnostic.lessonId}`);
  if (diagnostic.conceptId !== undefined) parts.push(`conceptId=${diagnostic.conceptId}`);
  return parts.join(' · ');
}

function formatHuman(envelope) {
  const lines = ['学习关系体检（只读）'];
  lines.push(`范围：${envelope.variant === 'all' ? 'all（standard、short-deck、heads-up）' : envelope.variant}`);
  lines.push('', '变体概览');
  for (const audit of envelope.audits) {
    const s = audit.summary;
    lines.push(`  ${audit.variant}: 章 ${s.scannedChapters}（核心 ${s.coreChapters}） · 课 ${s.scannedLessons}（核心 ${s.coreLessons}） · 关系 ${s.scannedRelations} · 概念 ${s.scannedConcepts} · 阶段章 ${s.scannedStageChapters} → 诊断 ${s.diagnosticCount}（error ${s.bySeverity.error} / warning ${s.bySeverity.warning} / info ${s.bySeverity.info}）`);
  }
  const s = envelope.summary;
  lines.push('', `合计：章 ${s.scannedChapters}（核心 ${s.coreChapters}） · 课 ${s.scannedLessons}（核心 ${s.coreLessons}） · 规范关系 ${s.scannedRelations} · 概念 ${s.scannedConcepts} · 阶段章 ${s.scannedStageChapters} → 诊断 ${s.diagnosticCount}（error ${s.bySeverity.error} / warning ${s.bySeverity.warning} / info ${s.bySeverity.info}）`);
  lines.push('', '按类别计数（D8 的 12 类）');
  for (const code of Object.keys(s.byCode)) lines.push(`  ${code.padEnd(32)} ${String(s.byCode[code]).padStart(3)}  ${CODE_TITLES[code]}`);
  lines.push('');
  if (envelope.diagnostics.length === 0) {
    lines.push('未发现诊断（干净）。');
  } else {
    const grouped = new Map();
    for (const diagnostic of envelope.diagnostics) {
      const items = grouped.get(diagnostic.code) ?? [];
      items.push(diagnostic);
      grouped.set(diagnostic.code, items);
    }
    lines.push(`诊断明细（按 code 分组，组内稳定排序；共 ${envelope.diagnostics.length} 条）`);
    for (const [code, items] of grouped) {
      lines.push('', `## ${code} · ${CODE_TITLES[code]} · ${items[0].severity} × ${items.length}`);
      items.forEach((diagnostic, index) => {
        lines.push(`  ${index + 1}. ${locator(diagnostic)}`);
        lines.push(`     source: ${diagnostic.source}`);
        lines.push(`     message: ${diagnostic.message}`);
        lines.push(`     suggestion: ${diagnostic.suggestion}`);
      });
    }
  }
  lines.push('', '退出码 1 表示有诊断待人工评估，不等于执行失败；本体检不接入 verify。');
  return lines.join('\n') + '\n';
}

async function main() {
  let options;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`参数错误：${error.message}\n\n${HELP_TEXT}`);
    process.exitCode = 2;
    return;
  }
  if (options.help) {
    process.stdout.write(HELP_TEXT);
    return;
  }
  let server;
  try {
    server = await createServer({
      root: ROOT,
      // 只读体检不需要应用插件与文件监听：跳过 vite.config.ts 的构建插件，
      // 并关闭 HMR / watcher，避免每次 CLI 启动都全仓扫描（原本约 8–14s）。
      configFile: false,
      resolve: { alias: { '@': path.join(ROOT, 'src') } },
      server: { middlewareMode: true, hmr: false, watch: null },
      appType: 'custom',
      logLevel: 'silent',
    });
    const envelope = await loadAudits(server, options.variant);
    process.stdout.write(options.json ? JSON.stringify(envelope, null, 2) + '\n' : formatHuman(envelope));
    process.exitCode = envelope.summary.diagnosticCount > 0 ? 1 : 0;
  } catch (error) {
    process.stderr.write(`学习关系体检执行失败：${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 2;
  } finally {
    if (server) {
      try {
        await server.close();
      } catch (error) {
        process.stderr.write(`关闭 Vite 服务失败：${error instanceof Error ? error.message : String(error)}\n`);
        process.exitCode = 2;
      }
    }
  }
}

await main();
