// 一次性只读迁移辅助：把三变体旧映射（lessonMeta.theoryAnchors × chapterPracticeMap）的并集导出为候选关系表。
// 用法：node scripts/migrate-course-relations.mjs [--json] [--out <file>]；不带 --out 只打印摘要，不写任何文件。
// 正式关系表落盘后本脚本仍可用于复核合法并集是否与旧映射一致（只读，不改课程正文）；
// 规范关系 MUST 属于唯一变体，旧映射中的跨变体边在此过滤（与 courseRelationAccess.inferLessonVariantFromId 同口径）。
import { createServer } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeFileSync } from 'node:fs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const VARIANTS = [
  { variant: 'standard', meta: 'getStandardLessonMetaMap' },
  { variant: 'short-deck', meta: 'getShortDeckLessonMetaMap' },
  { variant: 'heads-up', meta: 'getHeadsUpLessonMetaMap' },
];

function matchesVariant(variant, lessonId) {
  if (variant === 'short-deck') return /^l\d+sd-/.test(lessonId);
  if (variant === 'heads-up') return /^l\d+hu-/.test(lessonId);
  return !/^l\d+(?:sd|hu)-/.test(lessonId);
}

export function buildCandidateRelations(variant, metaMap, recommendations) {
  const byKey = new Map();
  const add = (chapterId, lessonId, from, isPrimary) => {
    if (!matchesVariant(variant, lessonId)) return;
    const key = chapterId + '|' + lessonId;
    const existing = byKey.get(key);
    if (existing) {
      if (existing.source !== from) existing.source = 'both';
      if (isPrimary) existing.tier = 'primary';
      return;
    }
    byKey.set(key, {
      variant,
      chapterId,
      lessonId,
      type: 'application',
      tier: isPrimary ? 'primary' : 'supplementary',
      rationaleKey: 'relation.rationale.application',
      source: from,
    });
  };
  for (const [lessonId, meta] of Object.entries(metaMap)) {
    const anchors = meta?.theoryAnchors ?? [];
    anchors.forEach((chapterId, index) =>
      add(chapterId, lessonId, 'lesson-meta', index === 0),
    );
  }
  for (const [chapterId, rec] of Object.entries(recommendations)) {
    for (const item of rec?.lessons ?? []) add(chapterId, item.id, 'chapter-map', false);
  }
  const relations = [...byKey.values()].map((item) => {
    if (item.tier === 'primary') return { ...item, type: 'prerequisite', rationaleKey: 'relation.rationale.prerequisite' };
    if (item.source === 'chapter-map') return { ...item, type: 'extension', rationaleKey: 'relation.rationale.extension' };
    return item;
  });
  return relations;
}

async function main() {
  const outIndex = process.argv.indexOf('--out');
  const outFile = outIndex >= 0 ? process.argv[outIndex + 1] : null;
  const asJson = process.argv.includes('--json') || Boolean(outFile);
  const server = await createServer({ root: ROOT, server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent' });
  try {
    const metaModule = await server.ssrLoadModule('/src/features/strategy-academy/data/lessonMeta/index.ts');
    const result = {};
    for (const { variant, meta } of VARIANTS) {
      const recModule = await server.ssrLoadModule(`/src/features/theory-academy/data/levels/variants/${variant}/chapterPracticeMap.ts`);
      result[variant] = buildCandidateRelations(variant, metaModule[meta](), recModule.CHAPTER_PRACTICE_RECOMMENDATIONS);
    }
    if (outFile) {
      writeFileSync(outFile, JSON.stringify(result, null, 2), 'utf8');
    }
    if (asJson) {
      process.stdout.write(JSON.stringify(result, null, 2));
    } else {
      for (const [variant, relations] of Object.entries(result)) {
        const bySource = relations.reduce((acc, r) => ((acc[r.source] = (acc[r.source] ?? 0) + 1), acc), {});
        const primary = relations.filter((r) => r.tier === 'primary').length;
        process.stdout.write(`${variant}: ${relations.length} relations (primary ${primary}) ${JSON.stringify(bySource)}\n`);
      }
    }
  } finally {
    await server.close();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
