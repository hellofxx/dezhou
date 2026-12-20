/**
 * 只读学习关系体检：把规范关系表与理论目录 / 实战目录 / 阶段锚点 / 概念标注核对，
 * 输出可定位、稳定排序的诊断。纯函数，不读 store、不写文件；脚本负责加载真实数据。
 * 诊断不阻断开发，退出码由 scripts/audit-course-relations.mjs 决定。
 */
import type { CourseRelation } from '@/shared/types/courseRelation';
import type { PokerVariant } from '@/shared/types/elo';
import { inferLessonVariantFromId } from '@/shared/utils/courseRelationAccess';

export const COURSE_RELATION_AUDIT_CODES = [
  'dangling-chapter', 'dangling-lesson', 'cross-variant-reference', 'legacy-one-way-chapter-only',
  'legacy-one-way-lesson-only', 'duplicate-relation-type-conflict', 'missing-primary-anchor', 'no-practice-exit',
  'single-anchor-no-extension', 'missing-rationale', 'concept-uncovered', 'relation-data-uncovered',
] as const;

export type CourseRelationAuditCode = (typeof COURSE_RELATION_AUDIT_CODES)[number];
export type CourseRelationAuditSeverity = 'error' | 'warning' | 'info';

export type CourseRelationAuditRelation = Omit<CourseRelation, 'variant'> & { readonly variant?: PokerVariant };

export interface CourseRelationAuditChapter {
  readonly id: string; readonly variant?: PokerVariant;
  readonly supplemental?: boolean; readonly practiceLessonIds?: readonly string[];
}

export interface CourseRelationAuditLesson {
  readonly id: string; readonly variant?: PokerVariant;
  readonly type?: 'lesson' | 'drill'; readonly branch?: 'local';
  /** 缺省按「非 drill、非 local」判定；显式覆盖只供测试与未来分类使用。 */
  readonly core?: boolean; readonly theoryAnchors?: readonly string[];
}

export interface CourseRelationAuditConceptLink {
  readonly conceptId: string; readonly chapterId?: string | null; readonly variant?: PokerVariant;
}

export interface CourseRelationAuditInput {
  readonly variant?: PokerVariant;
  readonly relations: readonly CourseRelationAuditRelation[];
  readonly chapters: readonly CourseRelationAuditChapter[];
  readonly lessons: readonly CourseRelationAuditLesson[];
  readonly stageTheoryChapterIds?: readonly string[];
  readonly conceptLinks?: readonly CourseRelationAuditConceptLink[];
  /** zh academy locale 中可用的 `relation.rationale.*` key；缺省跳过解释检查。 */
  readonly rationaleKeys?: readonly string[];
}

export interface CourseRelationAuditDiagnostic {
  readonly code: CourseRelationAuditCode; readonly severity: CourseRelationAuditSeverity; readonly variant: PokerVariant;
  readonly chapterId?: string; readonly lessonId?: string; readonly conceptId?: string;
  readonly source: string; readonly message: string; readonly suggestion: string;
}

export interface CourseRelationAuditSummary {
  readonly scannedChapters: number; readonly scannedLessons: number; readonly scannedRelations: number;
  readonly scannedConcepts: number; readonly scannedStageChapters: number;
  readonly coreChapters: number; readonly coreLessons: number; readonly diagnosticCount: number;
  readonly bySeverity: Readonly<Record<CourseRelationAuditSeverity, number>>;
  readonly byCode: Readonly<Record<CourseRelationAuditCode, number>>;
}

export interface CourseRelationAuditResult {
  readonly variant: PokerVariant; readonly summary: CourseRelationAuditSummary;
  readonly diagnostics: readonly CourseRelationAuditDiagnostic[];
}

export const COURSE_RELATION_AUDIT_SEVERITY: Readonly<Record<CourseRelationAuditCode, CourseRelationAuditSeverity>> = {
  'dangling-chapter': 'error', 'dangling-lesson': 'error', 'cross-variant-reference': 'error',
  'legacy-one-way-chapter-only': 'warning', 'legacy-one-way-lesson-only': 'warning',
  'duplicate-relation-type-conflict': 'error', 'missing-primary-anchor': 'warning', 'no-practice-exit': 'warning',
  'single-anchor-no-extension': 'info', 'missing-rationale': 'warning', 'concept-uncovered': 'warning',
  'relation-data-uncovered': 'warning',
};

const SOURCE = {
  relations: 'src/shared/data/courseRelations',
  relationIndex: 'src/shared/data/courseRelations/index.ts',
  learningStages: 'src/features/strategy-academy/utils/learningStages.ts',
  conceptLinks: 'src/features/strategy-academy/data/conceptChapterLinks.ts',
} as const;

function inferChapterVariant(chapterId: string): PokerVariant {
  if (/^t\d+sd-/.test(chapterId)) return 'short-deck';
  if (/^t\d+hu-/.test(chapterId)) return 'heads-up';
  return 'standard';
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** 全序比较：D8 的 code/variant/chapterId/lessonId 之后用其余字段打破平局，重复运行逐字节一致。 */
export function compareCourseRelationAuditDiagnostics(a: CourseRelationAuditDiagnostic, b: CourseRelationAuditDiagnostic): number {
  return (
    compareText(a.code, b.code) ||
    compareText(a.variant, b.variant) ||
    compareText(a.chapterId ?? '', b.chapterId ?? '') ||
    compareText(a.lessonId ?? '', b.lessonId ?? '') ||
    compareText(a.conceptId ?? '', b.conceptId ?? '') ||
    compareText(a.source, b.source) ||
    compareText(a.message, b.message) ||
    compareText(a.suggestion, b.suggestion)
  );
}

function diagnosticKey(diagnostic: CourseRelationAuditDiagnostic): string {
  return [
    diagnostic.code, diagnostic.variant, diagnostic.chapterId ?? '', diagnostic.lessonId ?? '',
    diagnostic.conceptId ?? '', diagnostic.source, diagnostic.message, diagnostic.suggestion,
  ].join('\u0000');
}

type AuditCounts = Omit<CourseRelationAuditSummary, 'diagnosticCount' | 'bySeverity' | 'byCode'>;

function isCoreLesson(lesson: CourseRelationAuditLesson): boolean {
  return lesson.core ?? (lesson.type !== 'drill' && lesson.branch !== 'local');
}

function resolveVariant(input: CourseRelationAuditInput): PokerVariant {
  return (
    input.variant ??
    input.relations[0]?.variant ??
    input.chapters.find((chapter) => chapter.variant !== undefined)?.variant ??
    input.lessons.find((lesson) => lesson.variant !== undefined)?.variant ??
    'standard'
  );
}

export function buildCourseRelationAudit(input: CourseRelationAuditInput): CourseRelationAuditResult {
  const variant = resolveVariant(input);
  const chapters = input.chapters.filter((c) => c.variant === undefined || c.variant === variant);
  const lessons = input.lessons.filter((l) => l.variant === undefined || l.variant === variant);
  const chapterById = new Map(chapters.map((c) => [c.id, c] as const));
  const lessonById = new Map(lessons.map((l) => [l.id, l] as const));
  const otherChapterIds = new Set(input.chapters.filter((c) => c.variant !== undefined && c.variant !== variant).map((c) => c.id));
  const otherLessonIds = new Set(input.lessons.filter((l) => l.variant !== undefined && l.variant !== variant).map((l) => l.id));
  const stageIds = [...new Set(input.stageTheoryChapterIds ?? [])];
  const conceptLinks = (input.conceptLinks ?? []).filter((link) => link.variant === undefined || link.variant === variant);
  const rationaleKeys = input.rationaleKeys === undefined ? undefined : new Set(input.rationaleKeys);
  const relationSource = `${SOURCE.relations}/${variant}.ts`;
  const counts: AuditCounts = {
    scannedChapters: chapters.length,
    scannedLessons: lessons.length,
    scannedRelations: input.relations.length,
    scannedConcepts: conceptLinks.length,
    scannedStageChapters: stageIds.length,
    coreChapters: chapters.filter((c) => c.supplemental !== true).length,
    coreLessons: lessons.filter(isCoreLesson).length,
  };

  const diagnostics: CourseRelationAuditDiagnostic[] = [];
  const add = (
    code: CourseRelationAuditCode,
    source: string,
    message: string,
    suggestion: string,
    fields: { chapterId?: string; lessonId?: string; conceptId?: string } = {},
  ): void => {
    diagnostics.push({ code, severity: COURSE_RELATION_AUDIT_SEVERITY[code], variant, source, message, suggestion, ...fields });
  };
  const finalize = (): CourseRelationAuditResult => {
    const unique = [...new Map(diagnostics.map((d) => [diagnosticKey(d), d])).values()];
    const sorted = unique.toSorted(compareCourseRelationAuditDiagnostics);
    const bySeverity = { error: 0, warning: 0, info: 0 };
    const byCode = Object.fromEntries(COURSE_RELATION_AUDIT_CODES.map((code) => [code, 0])) as Record<CourseRelationAuditCode, number>;
    for (const d of sorted) {
      bySeverity[d.severity] += 1;
      byCode[d.code] += 1;
    }
    return {
      variant,
      summary: { ...counts, diagnosticCount: sorted.length, bySeverity, byCode },
      diagnostics: sorted,
    };
  };

  // 无关系资料的变体只报「资料未覆盖」，不把空表误报成大量悬挂引用。
  if (input.relations.length === 0) {
    add(
      'relation-data-uncovered',
      SOURCE.relationIndex,
      `变体 ${variant} 没有任何规范学习关系数据（关系表为空），无法执行关系一致性体检。`,
      `本项仅表示资料未覆盖，不推断悬挂引用；补齐 ${variant} 的关系表后再复跑。`,
    );
    return finalize();
  }

  const isOtherVariantChapter = (id: string): boolean =>
    otherChapterIds.has(id) || inferChapterVariant(id) !== variant;
  const isOtherVariantLesson = (id: string): boolean =>
    otherLessonIds.has(id) || inferLessonVariantFromId(id) !== variant;

  // 阶段声明的理论章：先核对存在性，再把有效章纳入「必须有实践出口」的集合。
  for (const chapterId of stageIds) {
    if (chapterById.has(chapterId)) continue;
    const cross = isOtherVariantChapter(chapterId);
    add(
      cross ? 'cross-variant-reference' : 'dangling-chapter',
      SOURCE.learningStages,
      cross
        ? `阶段 theoryChapterIds 引用的理论章 ${chapterId} 属于其他变体，不属于 ${variant} 目录。`
        : `阶段 theoryChapterIds 引用的理论章 ${chapterId} 不在 ${variant} 目录中。`,
      `核对 src/features/strategy-academy/utils/learningStages.ts 的 theoryAnchors 数据，修正或移除 ${chapterId}。`,
      { chapterId },
    );
  }

  // 规范关系行：先定位悬挂 / 跨变体引用，再做同对去重与主类型冲突检查。
  const canonical = new Map<string, { relation: CourseRelationAuditRelation; index: number }>();
  for (const [index, relation] of input.relations.entries()) {
    if (relation.variant !== undefined && relation.variant !== variant) {
      add(
        'cross-variant-reference',
        `${SOURCE.relations}/${relation.variant}.ts`,
        `关系行的 variant 标记为 ${relation.variant}，与当前体检变体 ${variant} 不一致（${relation.chapterId} → ${relation.lessonId}）。`,
        `把该行移回 ${relation.variant} 的关系表，或改为 ${variant} 的合法章-课对。`,
        { chapterId: relation.chapterId, lessonId: relation.lessonId },
      );
      continue;
    }
    const hasChapter = chapterById.has(relation.chapterId);
    const hasLesson = lessonById.has(relation.lessonId);
    if (!hasChapter) {
      const cross = isOtherVariantChapter(relation.chapterId);
      add(
        cross ? 'cross-variant-reference' : 'dangling-chapter',
        relationSource,
        cross
          ? `关系 ${relation.chapterId} → ${relation.lessonId} 引用的理论章 ${relation.chapterId} 属于其他变体，不属于 ${variant} 目录。`
          : `关系 ${relation.chapterId} → ${relation.lessonId} 引用的理论章 ${relation.chapterId} 不在 ${variant} 目录中。`,
        cross
          ? `将关系表中的 ${relation.chapterId} 改为 ${variant} 目录中的理论章，或移除这条跨变体关系。`
          : `核对章 id 拼写；若章节已删除或改名，从关系表移除该引用或补全章节数据。`,
        { chapterId: relation.chapterId, lessonId: relation.lessonId },
      );
    }
    if (!hasLesson) {
      const cross = isOtherVariantLesson(relation.lessonId);
      add(
        cross ? 'cross-variant-reference' : 'dangling-lesson',
        relationSource,
        cross
          ? `关系 ${relation.chapterId} → ${relation.lessonId} 引用的实战课 ${relation.lessonId} 属于其他变体，不属于 ${variant} 目录。`
          : `关系 ${relation.chapterId} → ${relation.lessonId} 引用的实战课 ${relation.lessonId} 不在 ${variant} 目录中。`,
        cross
          ? `将关系表中的 ${relation.lessonId} 改为 ${variant} 目录中的实战课，或移除这条跨变体关系。`
          : `核对课 id 拼写；若课时已删除或改名，从关系表移除该引用或补全课时数据。`,
        { chapterId: relation.chapterId, lessonId: relation.lessonId },
      );
    }
    if (!hasChapter || !hasLesson) continue;
    const key = `${relation.chapterId}|${relation.lessonId}`;
    const first = canonical.get(key);
    if (first === undefined) {
      canonical.set(key, { relation, index });
      continue;
    }
    if (first.relation.type !== relation.type) {
      add(
        'duplicate-relation-type-conflict',
        relationSource,
        `同一对章-课 ${relation.chapterId} → ${relation.lessonId} 的主关系类型冲突：第 ${first.index + 1} 行为 ${first.relation.type}，第 ${index + 1} 行为 ${relation.type}；以先出现者为准。`,
        `删除重复行或统一主类型，并把次要类型移入 secondaryTypes。`,
        { chapterId: relation.chapterId, lessonId: relation.lessonId },
      );
    }
  }
  const edges = [...canonical.values()].map((entry) => entry.relation);
  const edgesByChapter = new Map<string, CourseRelationAuditRelation[]>();
  const edgesByLesson = new Map<string, CourseRelationAuditRelation[]>();
  for (const edge of edges) {
    const byChapter = edgesByChapter.get(edge.chapterId);
    if (byChapter) byChapter.push(edge);
    else edgesByChapter.set(edge.chapterId, [edge]);
    const byLesson = edgesByLesson.get(edge.lessonId);
    if (byLesson) byLesson.push(edge);
    else edgesByLesson.set(edge.lessonId, [edge]);
  }

  for (const edge of edges) {
    if (edge.source === 'chapter-map') {
      add(
        'legacy-one-way-chapter-only',
        relationSource,
        `关系 ${edge.chapterId} → ${edge.lessonId} 只出现在章节实践推荐（chapter-map）方向，课时理论锚点未包含该章。`,
        `确认是否需要把 ${edge.chapterId} 补回 lessonMeta.theoryAnchors；否则移除这条单向边，使其不再只来自一个方向。`,
        { chapterId: edge.chapterId, lessonId: edge.lessonId },
      );
    } else if (edge.source === 'lesson-meta') {
      add(
        'legacy-one-way-lesson-only',
        relationSource,
        `关系 ${edge.chapterId} → ${edge.lessonId} 只出现在课时理论锚点（lesson-meta）方向，章节实践推荐未包含该课。`,
        `确认是否需要在章节实践推荐中补上 ${edge.lessonId}；否则评估该理论锚点是否仍成立，并更新关系表。`,
        { chapterId: edge.chapterId, lessonId: edge.lessonId },
      );
    }
    if (rationaleKeys !== undefined) {
      const key = edge.rationaleKey?.trim() ?? '';
      if (key === '' || !rationaleKeys.has(edge.rationaleKey)) {
        add(
          'missing-rationale',
          relationSource,
          key === ''
            ? `关系 ${edge.chapterId} → ${edge.lessonId} 的 rationaleKey 为空，学员没有可读解释。`
            : `关系 ${edge.chapterId} → ${edge.lessonId} 的 rationaleKey "${edge.rationaleKey}" 在 zh academy locale 的 relation.rationale 中不存在。`,
          `缺的是解释而不是正文：为该 key 补写中英双语的 relation.rationale.* 文案，或改用已存在的通用说明 key。`,
          { chapterId: edge.chapterId, lessonId: edge.lessonId },
        );
      }
    }
  }

  const hasPracticeExit = (chapterId: string): boolean => (edgesByChapter.get(chapterId)?.length ?? 0) > 0;
  for (const lesson of lessons) {
    if (!isCoreLesson(lesson)) continue;
    const lessonEdges = edgesByLesson.get(lesson.id) ?? [];
    if (!lessonEdges.some((edge) => edge.tier === 'primary')) {
      add(
        'missing-primary-anchor',
        relationSource,
        `核心实战课 ${lesson.id} 在规范关系表中没有 primary 主锚点。`,
        `从 lessonMeta.theoryAnchors 或章节实践推荐确认最相关的理论章，并为 ${lesson.id} 补一条 tier 为 primary 的关系。`,
        { lessonId: lesson.id },
      );
    }
    if (lessonEdges.length === 1 && lessonEdges[0]?.tier === 'primary') {
      add(
        'single-anchor-no-extension',
        relationSource,
        `核心实战课 ${lesson.id} 只有一条 primary 关系（${lessonEdges[0].chapterId}），没有补充或延伸关系。`,
        `可评估为 ${lesson.id} 补充第二条理论锚点（application/extension），或在课程中补充说明；信息性提示，不阻塞。`,
        { lessonId: lesson.id, chapterId: lessonEdges[0].chapterId },
      );
    }
  }

  const requiredExit = new Set<string>();
  for (const chapter of chapters) if (chapter.supplemental !== true) requiredExit.add(chapter.id);
  for (const chapterId of stageIds) if (chapterById.has(chapterId)) requiredExit.add(chapterId);
  for (const chapterId of requiredExit) {
    if (hasPracticeExit(chapterId)) continue;
    const chapter = chapterById.get(chapterId);
    const candidateIds = new Set<string>();
    for (const lessonId of chapter?.practiceLessonIds ?? []) if (lessonById.has(lessonId)) candidateIds.add(lessonId);
    for (const lesson of lessons) {
      if (lesson.theoryAnchors?.includes(chapterId)) candidateIds.add(lesson.id);
    }
    const candidates = [...candidateIds];
    add(
      'no-practice-exit',
      relationSource,
      candidates.length > 0
        ? `理论章 ${chapterId} 在规范关系表中没有实战出口；现有数据可推断的候选课：${candidates.join('、')}。`
        : `理论章 ${chapterId} 在规范关系表中没有实战出口，且现有旧映射未给出可推断的候选课。`,
      candidates.length > 0
        ? `核对候选课 ${candidates.join('、')} 的主题相关性后，为 ${chapterId} 补一条实践关系（type 与 tier 由课程负责人确认）；不要为凑数强行关联。`
        : `需课程负责人确认 ${chapterId} 是否应有实践出口，并补充配套实战内容或关系；不要编造不存在的课时。`,
      { chapterId },
    );
  }

  for (const link of conceptLinks) {
    const chapterId = link.chapterId ?? '';
    let covered = chapterId !== '' && chapterById.has(chapterId);
    if (chapterId !== '' && !chapterById.has(chapterId)) {
      const cross = isOtherVariantChapter(chapterId);
      add(
        cross ? 'cross-variant-reference' : 'dangling-chapter',
        SOURCE.conceptLinks,
        cross
          ? `概念 ${link.conceptId} 标注的理论章 ${chapterId} 属于其他变体，不属于 ${variant} 目录。`
          : `概念 ${link.conceptId} 标注的理论章 ${chapterId} 不在 ${variant} 目录中。`,
        `在 conceptChapterLinks.ts 中把 ${link.conceptId} 指向 ${variant} 目录内的理论章；没有证据时移除标注并保持未覆盖。`,
        { chapterId, conceptId: link.conceptId },
      );
    }
    if (!covered) {
      add(
        'concept-uncovered',
        SOURCE.conceptLinks,
        `概念 ${link.conceptId} 没有对应的理论章标注。`,
        `评审是否为 ${link.conceptId} 登记同主题且 relatedLessons 与理论锚点有交集的理论章；没有证据则保持未覆盖，不要硬配。`,
        { conceptId: link.conceptId },
      );
    }
  }

  return finalize();
}
