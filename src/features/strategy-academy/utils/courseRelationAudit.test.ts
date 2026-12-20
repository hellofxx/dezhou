import { describe, expect, it } from 'vitest';

import {
  buildCourseRelationAudit,
  compareCourseRelationAuditDiagnostics,
  COURSE_RELATION_AUDIT_CODES,
  COURSE_RELATION_AUDIT_SEVERITY,
  type CourseRelationAuditCode,
  type CourseRelationAuditDiagnostic,
  type CourseRelationAuditInput,
  type CourseRelationAuditRelation,
  type CourseRelationAuditResult,
} from './courseRelationAudit';

const RATIONALE_KEYS = [
  'relation.rationale.prerequisite',
  'relation.rationale.application',
  'relation.rationale.extension',
] as const;
const RATIONALE = RATIONALE_KEYS[0];
const RELATION_SOURCE = 'src/shared/data/courseRelations/standard.ts';
const CONCEPT_SOURCE = 'src/features/strategy-academy/data/conceptChapterLinks.ts';

function edge(
  chapterId: string,
  lessonId: string,
  overrides: Partial<CourseRelationAuditRelation> = {},
): CourseRelationAuditRelation {
  return {
    variant: 'standard',
    chapterId,
    lessonId,
    type: 'prerequisite',
    tier: 'primary',
    rationaleKey: RATIONALE,
    source: 'both',
    ...overrides,
  };
}

function codesOf(result: CourseRelationAuditResult): CourseRelationAuditCode[] {
  return result.diagnostics.map((diagnostic) => diagnostic.code);
}

function byCode(result: CourseRelationAuditResult, code: CourseRelationAuditCode): CourseRelationAuditDiagnostic[] {
  return result.diagnostics.filter((diagnostic) => diagnostic.code === code);
}

/** 干净样例：两个核心章都提供 primary 出口，核心课有 1 条 primary + 1 条延伸关系。 */
function cleanInput(): CourseRelationAuditInput {
  return {
    variant: 'standard',
    chapters: [{ id: 't1-clean-one', supplemental: false }, { id: 't1-clean-two', supplemental: false }],
    lessons: [
      { id: 'l1-clean', variant: 'standard', type: 'lesson', theoryAnchors: ['t1-clean-one', 't1-clean-two'] },
    ],
    relations: [
      edge('t1-clean-one', 'l1-clean'),
      edge('t1-clean-two', 'l1-clean', {
        type: 'extension',
        tier: 'supplementary',
        rationaleKey: 'relation.rationale.extension',
      }),
    ],
    stageTheoryChapterIds: ['t1-clean-one', 't1-clean-two'],
    conceptLinks: [{ conceptId: 'concept-clean', chapterId: 't1-clean-one', variant: 'standard' }],
    rationaleKeys: RATIONALE_KEYS,
  };
}

describe('COURSE_RELATION_AUDIT_CODES', () => {
  it('固定列出 D8 的 12 类诊断码', () => {
    expect(COURSE_RELATION_AUDIT_CODES).toEqual([
      'dangling-chapter',
      'dangling-lesson',
      'cross-variant-reference',
      'legacy-one-way-chapter-only',
      'legacy-one-way-lesson-only',
      'duplicate-relation-type-conflict',
      'missing-primary-anchor',
      'no-practice-exit',
      'single-anchor-no-extension',
      'missing-rationale',
      'concept-uncovered',
      'relation-data-uncovered',
    ]);
    expect(new Set(COURSE_RELATION_AUDIT_CODES).size).toBe(12);
    expect(Object.keys(COURSE_RELATION_AUDIT_SEVERITY).toSorted()).toEqual(COURSE_RELATION_AUDIT_CODES.toSorted());
  });
});

describe('buildCourseRelationAudit — 干净样例', () => {
  it('没有诊断，计数与输入条目一一对应', () => {
    const input = cleanInput();
    const snapshot = structuredClone(input);
    const result = buildCourseRelationAudit(input);

    expect(result.variant).toBe('standard');
    expect(result.diagnostics).toEqual([]);
    expect(result.summary).toEqual({
      scannedChapters: 2,
      scannedLessons: 1,
      scannedRelations: 2,
      scannedConcepts: 1,
      scannedStageChapters: 2,
      coreChapters: 2,
      coreLessons: 1,
      diagnosticCount: 0,
      bySeverity: { error: 0, warning: 0, info: 0 },
      byCode: Object.fromEntries(COURSE_RELATION_AUDIT_CODES.map((code) => [code, 0])),
    });
    expect(input).toEqual(snapshot);
  });
});

describe('buildCourseRelationAudit — 缺口样例', () => {
  it('核心课缺 primary 报 missing-primary-anchor；仅单主锚点报 info 的 single-anchor-no-extension', () => {
    const result = buildCourseRelationAudit({
      variant: 'standard',
      chapters: [{ id: 't1-gap' }],
      lessons: [
        { id: 'l1-no-primary', type: 'lesson' },
        { id: 'l1-single', type: 'lesson' },
        { id: 'l1-drill', type: 'drill' },
        { id: 'l1-local', branch: 'local' },
      ],
      relations: [
        edge('t1-gap', 'l1-no-primary', {
          type: 'extension',
          tier: 'supplementary',
          rationaleKey: 'relation.rationale.extension',
        }),
        edge('t1-gap', 'l1-single'),
        edge('t1-gap', 'l1-drill'),
      ],
      stageTheoryChapterIds: ['t1-gap'],
      rationaleKeys: RATIONALE_KEYS,
    });

    expect(codesOf(result)).toEqual(['missing-primary-anchor', 'single-anchor-no-extension']);
    const missing = byCode(result, 'missing-primary-anchor');
    expect(missing).toHaveLength(1);
    expect(missing[0]).toMatchObject({
      severity: 'warning',
      variant: 'standard',
      lessonId: 'l1-no-primary',
      source: RELATION_SOURCE,
    });
    expect(missing[0]?.chapterId).toBeUndefined();
    expect(missing[0]?.message).toContain('l1-no-primary');

    const single = byCode(result, 'single-anchor-no-extension');
    expect(single).toHaveLength(1);
    expect(single[0]).toMatchObject({
      severity: 'info',
      variant: 'standard',
      chapterId: 't1-gap',
      lessonId: 'l1-single',
      source: RELATION_SOURCE,
    });
    expect(single[0]?.message).toContain('t1-gap');
    // drill 与 local 不属于核心课：不因它们没有主锚点或没有第二条关系而报缺口。
    expect(result.diagnostics.some((diagnostic) => diagnostic.lessonId?.startsWith('l1-drill'))).toBe(false);
    expect(result.diagnostics.some((diagnostic) => diagnostic.lessonId?.startsWith('l1-local'))).toBe(false);

    expect(result.summary).toMatchObject({
      scannedChapters: 1,
      scannedLessons: 4,
      scannedRelations: 3,
      scannedConcepts: 0,
      scannedStageChapters: 1,
      coreChapters: 1,
      coreLessons: 2,
      diagnosticCount: 2,
      bySeverity: { error: 0, warning: 1, info: 1 },
    });
    expect(result.summary.byCode['missing-primary-anchor']).toBe(1);
    expect(result.summary.byCode['single-anchor-no-extension']).toBe(1);
  });

  it('核心章无出口报 no-practice-exit，并给出可推断的候选课；补充章不强制', () => {
    const result = buildCourseRelationAudit({
      variant: 'standard',
      chapters: [
        { id: 't1-exit' },
        { id: 't1-no-exit', practiceLessonIds: ['l1-exit', 'l1-not-present'] },
        { id: 't1-no-candidate' },
        { id: 't1-supplemental', supplemental: true },
      ],
      lessons: [
        { id: 'l1-exit', type: 'lesson', theoryAnchors: ['t1-exit', 't1-no-exit'] },
        { id: 'l1-second', type: 'lesson', theoryAnchors: ['t1-exit'] },
      ],
      relations: [edge('t1-exit', 'l1-exit'), edge('t1-exit', 'l1-second')],
      stageTheoryChapterIds: ['t1-exit'],
      rationaleKeys: RATIONALE_KEYS,
    });

    const noExit = byCode(result, 'no-practice-exit');
    expect(noExit).toHaveLength(2);
    expect(noExit.map((diagnostic) => diagnostic.chapterId)).toEqual(['t1-no-candidate', 't1-no-exit']);
    expect(noExit.every((diagnostic) => diagnostic.severity === 'warning')).toBe(true);
    expect(noExit.every((diagnostic) => diagnostic.lessonId === undefined)).toBe(true);
    expect(noExit.every((diagnostic) => diagnostic.source === RELATION_SOURCE)).toBe(true);

    const withCandidate = noExit.find((diagnostic) => diagnostic.chapterId === 't1-no-exit');
    expect(withCandidate?.message).toContain('可推断的候选课');
    expect(withCandidate?.message).toContain('l1-exit');
    expect(withCandidate?.message).not.toContain('l1-not-present');
    expect(withCandidate?.suggestion).toContain('t1-no-exit');

    const withoutCandidate = noExit.find((diagnostic) => diagnostic.chapterId === 't1-no-candidate');
    expect(withoutCandidate?.message).toContain('未给出可推断的候选课');
    expect(withoutCandidate?.suggestion).toContain('需课程负责人确认');

    expect(noExit.some((diagnostic) => diagnostic.chapterId === 't1-supplemental')).toBe(false);
    expect(result.summary).toMatchObject({
      scannedChapters: 4,
      scannedLessons: 2,
      scannedRelations: 2,
      scannedStageChapters: 1,
      coreChapters: 3,
      coreLessons: 2,
      diagnosticCount: 4,
      bySeverity: { error: 0, warning: 2, info: 2 },
    });
    expect(result.summary.byCode['no-practice-exit']).toBe(2);
    expect(result.summary.byCode['single-anchor-no-extension']).toBe(2);
  });

  it('悬挂章 / 悬挂课 / 跨变体引用各自归类和定位', () => {
    const result = buildCourseRelationAudit({
      variant: 'standard',
      chapters: [{ id: 't1-real' }, { id: 't1sd-other', variant: 'short-deck' }],
      lessons: [{ id: 'l1-real' }, { id: 'l1sd-other', variant: 'short-deck' }],
      relations: [
        edge('t1-real', 'l1-real'),
        edge('t1-missing', 'l1-real'),
        edge('t1-real', 'l9-missing'),
        edge('t1sd-other', 'l1-real', { variant: 'short-deck' }),
        edge('t1sd-other', 'l1-real'),
        edge('t1-real', 'l1sd-other'),
      ],
      stageTheoryChapterIds: ['t1-real'],
      rationaleKeys: RATIONALE_KEYS,
    });

    const danglingChapter = byCode(result, 'dangling-chapter');
    expect(danglingChapter).toHaveLength(1);
    expect(danglingChapter[0]).toMatchObject({
      severity: 'error',
      variant: 'standard',
      chapterId: 't1-missing',
      lessonId: 'l1-real',
      source: RELATION_SOURCE,
    });
    expect(danglingChapter[0]?.message).toContain('t1-missing');

    const danglingLesson = byCode(result, 'dangling-lesson');
    expect(danglingLesson).toHaveLength(1);
    expect(danglingLesson[0]).toMatchObject({
      severity: 'error',
      chapterId: 't1-real',
      lessonId: 'l9-missing',
      source: RELATION_SOURCE,
    });

    const cross = byCode(result, 'cross-variant-reference');
    expect(cross).toHaveLength(3);
    expect(cross.every((diagnostic) => diagnostic.severity === 'error' && diagnostic.variant === 'standard')).toBe(true);
    expect(cross).toContainEqual(expect.objectContaining({
      chapterId: 't1sd-other',
      lessonId: 'l1-real',
      source: 'src/shared/data/courseRelations/short-deck.ts',
    }));
    expect(cross.filter((diagnostic) => diagnostic.source === RELATION_SOURCE)).toHaveLength(2);
    expect(cross.some((diagnostic) => diagnostic.chapterId === 't1-real' && diagnostic.lessonId === 'l1sd-other')).toBe(true);
    expect(cross.some((diagnostic) => diagnostic.chapterId === 't1sd-other' && diagnostic.lessonId === 'l1-real')).toBe(true);

    expect(codesOf(result)).toContain('single-anchor-no-extension');
    expect(result.summary).toMatchObject({
      scannedChapters: 1,
      scannedLessons: 1,
      scannedRelations: 6,
      scannedStageChapters: 1,
      coreChapters: 1,
      coreLessons: 1,
      diagnosticCount: 6,
      bySeverity: { error: 5, warning: 0, info: 1 },
    });
    expect(result.summary.byCode['cross-variant-reference']).toBe(3);
  });

  it('同对章-课主类型冲突报 duplicate-relation-type-conflict，同类型重复不报，先出现者为准', () => {
    const result = buildCourseRelationAudit({
      variant: 'standard',
      chapters: [{ id: 't1-dup' }],
      lessons: [{ id: 'l1-dup' }],
      relations: [
        edge('t1-dup', 'l1-dup'),
        edge('t1-dup', 'l1-dup', { type: 'application', rationaleKey: 'relation.rationale.application' }),
        edge('t1-dup', 'l1-dup'),
      ],
      stageTheoryChapterIds: ['t1-dup'],
      rationaleKeys: RATIONALE_KEYS,
    });

    const conflicts = byCode(result, 'duplicate-relation-type-conflict');
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0]).toMatchObject({
      severity: 'error',
      variant: 'standard',
      chapterId: 't1-dup',
      lessonId: 'l1-dup',
      source: RELATION_SOURCE,
    });
    expect(conflicts[0]?.message).toContain('prerequisite');
    expect(conflicts[0]?.message).toContain('application');
    expect(conflicts[0]?.message).toContain('第 1 行');
    expect(conflicts[0]?.message).toContain('第 2 行');

    // 第 3 行与首行同类型，属于无冲突重复，不产生第二份诊断；规范边以首行为准。
    expect(result.summary.scannedRelations).toBe(3);
    expect(result.summary.byCode['duplicate-relation-type-conflict']).toBe(1);
    expect(byCode(result, 'single-anchor-no-extension')).toHaveLength(1);
    expect(result.summary.diagnosticCount).toBe(2);
  });

  it('只在 chapter-map 方向出现的边报 legacy-one-way-chapter-only，只在 lesson-meta 方向报 legacy-one-way-lesson-only', () => {
    const result = buildCourseRelationAudit({
      variant: 'standard',
      chapters: [{ id: 't1-c' }, { id: 't1-l' }],
      lessons: [{ id: 'l1-c' }, { id: 'l1-l' }],
      relations: [
        edge('t1-c', 'l1-c', { source: 'chapter-map' }),
        edge('t1-l', 'l1-l', { source: 'lesson-meta' }),
      ],
      stageTheoryChapterIds: ['t1-c', 't1-l'],
      rationaleKeys: RATIONALE_KEYS,
    });

    const chapterOnly = byCode(result, 'legacy-one-way-chapter-only');
    expect(chapterOnly).toHaveLength(1);
    expect(chapterOnly[0]).toMatchObject({
      severity: 'warning',
      chapterId: 't1-c',
      lessonId: 'l1-c',
      source: RELATION_SOURCE,
    });
    expect(chapterOnly[0]?.message).toContain('chapter-map');
    expect(chapterOnly[0]?.suggestion).toContain('lessonMeta.theoryAnchors');

    const lessonOnly = byCode(result, 'legacy-one-way-lesson-only');
    expect(lessonOnly).toHaveLength(1);
    expect(lessonOnly[0]).toMatchObject({
      severity: 'warning',
      chapterId: 't1-l',
      lessonId: 'l1-l',
      source: RELATION_SOURCE,
    });
    expect(lessonOnly[0]?.message).toContain('lesson-meta');
    expect(lessonOnly[0]?.suggestion).toContain('章节实践推荐');

    expect(codesOf(result)).toEqual([
      'legacy-one-way-chapter-only',
      'legacy-one-way-lesson-only',
      'single-anchor-no-extension',
      'single-anchor-no-extension',
    ]);
    expect(result.summary.bySeverity).toEqual({ error: 0, warning: 2, info: 2 });
  });

  it('缺失 / 空白的 rationaleKey 报 missing-rationale；补回合法 key 后诊断消失', () => {
    const input = cleanInput();
    const broken: CourseRelationAuditInput = {
      ...input,
      relations: [
        edge('t1-clean-one', 'l1-clean', { rationaleKey: 'relation.rationale.missing' }),
        edge('t1-clean-two', 'l1-clean', {
          type: 'extension',
          tier: 'supplementary',
          rationaleKey: '   ',
        }),
      ],
    };
    const result = buildCourseRelationAudit(broken);
    const missing = byCode(result, 'missing-rationale');
    expect(missing).toHaveLength(2);
    expect(missing.map((diagnostic) => diagnostic.chapterId)).toEqual(['t1-clean-one', 't1-clean-two']);
    expect(missing.every((diagnostic) => diagnostic.lessonId === 'l1-clean')).toBe(true);
    expect(missing.every((diagnostic) => diagnostic.severity === 'warning')).toBe(true);
    expect(missing.every((diagnostic) => diagnostic.source === RELATION_SOURCE)).toBe(true);
    expect(missing.every((diagnostic) => diagnostic.suggestion.includes('中英双语'))).toBe(true);
    expect(missing.every((diagnostic) => diagnostic.suggestion.includes('relation.rationale'))).toBe(true);
    expect(missing[0]?.message).toContain('relation.rationale.missing');
    expect(missing[1]?.message).toContain('为空');
    expect(codesOf(result)).toEqual(['missing-rationale', 'missing-rationale']);

    const repaired = buildCourseRelationAudit({
      ...broken,
      relations: broken.relations.map((relation) => ({ ...relation, rationaleKey: RATIONALE })),
    });
    expect(repaired.diagnostics).toEqual([]);
    expect(repaired.summary.diagnosticCount).toBe(0);

    // 未提供 rationaleKeys（缺省）时不检查解释，避免调用方未给 locale 时误报。
    const unchecked = buildCourseRelationAudit({ ...broken, rationaleKeys: undefined });
    expect(byCode(unchecked, 'missing-rationale')).toHaveLength(0);
  });

  it('概念无标注报 concept-uncovered；标注了不存在的章同时报 dangling-chapter；跨变体章报 cross-variant-reference', () => {
    const result = buildCourseRelationAudit({
      variant: 'standard',
      chapters: [{ id: 't1-concept' }, { id: 't1-concept-second' }, { id: 't1sd-concept', variant: 'short-deck' }],
      lessons: [{ id: 'l1-concept' }],
      relations: [
        edge('t1-concept', 'l1-concept'),
        edge('t1-concept-second', 'l1-concept', {
          type: 'extension',
          tier: 'supplementary',
          rationaleKey: 'relation.rationale.extension',
        }),
      ],
      stageTheoryChapterIds: ['t1-concept', 't1-concept-second'],
      conceptLinks: [
        { conceptId: 'concept-covered', chapterId: 't1-concept', variant: 'standard' },
        { conceptId: 'concept-null', chapterId: null, variant: 'standard' },
        { conceptId: 'concept-empty', chapterId: '', variant: 'standard' },
        { conceptId: 'concept-dangling', chapterId: 't1-missing', variant: 'standard' },
        { conceptId: 'concept-cross', chapterId: 't1sd-concept', variant: 'standard' },
      ],
      rationaleKeys: RATIONALE_KEYS,
    });

    const uncovered = byCode(result, 'concept-uncovered');
    expect(uncovered.map((diagnostic) => diagnostic.conceptId)).toEqual([
      'concept-cross',
      'concept-dangling',
      'concept-empty',
      'concept-null',
    ]);
    expect(uncovered.every((diagnostic) => diagnostic.severity === 'warning')).toBe(true);
    expect(uncovered.every((diagnostic) => diagnostic.source === CONCEPT_SOURCE)).toBe(true);
    expect(uncovered.every((diagnostic) => diagnostic.chapterId === undefined && diagnostic.lessonId === undefined)).toBe(true);

    const dangling = byCode(result, 'dangling-chapter');
    expect(dangling).toHaveLength(1);
    expect(dangling[0]).toMatchObject({
      severity: 'error',
      conceptId: 'concept-dangling',
      chapterId: 't1-missing',
      source: CONCEPT_SOURCE,
    });
    expect(dangling[0]?.lessonId).toBeUndefined();

    const cross = byCode(result, 'cross-variant-reference');
    expect(cross).toHaveLength(1);
    expect(cross[0]).toMatchObject({
      conceptId: 'concept-cross',
      chapterId: 't1sd-concept',
      source: CONCEPT_SOURCE,
    });

    expect(codesOf(result)).toEqual([
      'concept-uncovered',
      'concept-uncovered',
      'concept-uncovered',
      'concept-uncovered',
      'cross-variant-reference',
      'dangling-chapter',
    ]);
    expect(result.summary).toMatchObject({
      scannedChapters: 2,
      scannedLessons: 1,
      scannedRelations: 2,
      scannedConcepts: 5,
      scannedStageChapters: 2,
      coreChapters: 2,
      coreLessons: 1,
      diagnosticCount: 6,
      bySeverity: { error: 2, warning: 4, info: 0 },
    });
    expect(result.summary.byCode['concept-uncovered']).toBe(4);
  });

  it('缺口的候选改动会改变结果：删一条边出现单锚提示，降级主锚点后出现缺主锚点', () => {
    const base = buildCourseRelationAudit(cleanInput());
    expect(base.diagnostics).toEqual([]);

    const oneEdge: CourseRelationAuditInput = { ...cleanInput(), relations: cleanInput().relations.slice(0, 1) };
    const dropped = buildCourseRelationAudit(oneEdge);
    expect(codesOf(dropped)).toContain('single-anchor-no-extension');
    expect(codesOf(dropped)).not.toContain('missing-primary-anchor');
    expect(dropped.summary.diagnosticCount).toBe(2);

    const downgraded: CourseRelationAuditInput = {
      ...oneEdge,
      relations: oneEdge.relations.map((relation) => ({ ...relation, tier: 'supplementary' as const })),
    };
    const result = buildCourseRelationAudit(downgraded);
    expect(codesOf(result)).toContain('missing-primary-anchor');
    expect(codesOf(result)).not.toContain('single-anchor-no-extension');
    expect(codesOf(result)).toContain('no-practice-exit');
    const missing = byCode(result, 'missing-primary-anchor');
    expect(missing).toHaveLength(1);
    expect(missing[0]?.lessonId).toBe('l1-clean');
    expect(result.summary.byCode['missing-primary-anchor']).toBe(1);
  });
});

describe('buildCourseRelationAudit — 无资料变体', () => {
  it('relations 为空时只报一条 relation-data-uncovered，不制造悬挂 / 缺出口 / 概念噪声', () => {
    const input: CourseRelationAuditInput = {
      ...cleanInput(),
      relations: [],
      stageTheoryChapterIds: ['t1-clean-one', 't9-does-not-exist'],
      conceptLinks: [{ conceptId: 'concept-unmapped', chapterId: null }],
    };
    const result = buildCourseRelationAudit(input);

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0]).toMatchObject({
      code: 'relation-data-uncovered',
      severity: 'warning',
      variant: 'standard',
      source: 'src/shared/data/courseRelations/index.ts',
    });
    expect(result.diagnostics[0]?.chapterId).toBeUndefined();
    expect(result.diagnostics[0]?.lessonId).toBeUndefined();
    expect(result.diagnostics[0]?.message).toContain('standard');
    expect(result.diagnostics[0]?.suggestion).toContain('资料未覆盖');
    expect(result.summary).toMatchObject({
      scannedChapters: 2,
      scannedLessons: 1,
      scannedRelations: 0,
      scannedConcepts: 1,
      scannedStageChapters: 2,
      coreChapters: 2,
      coreLessons: 1,
      diagnosticCount: 1,
      bySeverity: { error: 0, warning: 1, info: 0 },
    });
    expect(result.summary.byCode['relation-data-uncovered']).toBe(1);
    expect(result.summary.byCode['dangling-chapter']).toBe(0);
    expect(result.summary.byCode['concept-uncovered']).toBe(0);
    expect(result.summary.byCode['no-practice-exit']).toBe(0);
  });
});

describe('buildCourseRelationAudit — 稳定顺序', () => {
  function sortingInput(): CourseRelationAuditInput {
    return {
      variant: 'standard',
      chapters: [{ id: 't1-zeta' }, { id: 't1-alpha' }, { id: 't1-orphan' }],
      lessons: [
        { id: 'l1-single' },
        { id: 'l1-extra' },
        { id: 'l1-no-primary' },
        { id: 'l1-other-no-primary' },
      ],
      relations: [
        edge('t1-zeta', 'l1-single'),
        edge('t1-zeta', 'l1-extra'),
        edge('t1-alpha', 'l1-no-primary', {
          type: 'extension',
          tier: 'supplementary',
          rationaleKey: 'relation.rationale.extension',
        }),
        edge('t1-alpha', 'l1-other-no-primary', {
          type: 'extension',
          tier: 'supplementary',
          rationaleKey: 'relation.rationale.extension',
        }),
        edge('t1-missing-chapter', 'l1-single'),
        edge('t1-alpha', 'l1-missing-lesson'),
      ],
      stageTheoryChapterIds: ['t1-zeta', 't1-alpha'],
      conceptLinks: [
        { conceptId: 'concept-b', chapterId: null },
        { conceptId: 'concept-a', chapterId: null },
      ],
      rationaleKeys: RATIONALE_KEYS,
    };
  }

  it('按 code → variant → chapterId → lessonId … 全序输出；重复运行与打乱输入顺序结果一致', () => {
    const input = sortingInput();
    const first = buildCourseRelationAudit(input);
    const second = buildCourseRelationAudit(input);
    expect(second).toEqual(first);

    const shuffled: CourseRelationAuditInput = {
      ...input,
      chapters: input.chapters.toReversed(),
      lessons: input.lessons.toReversed(),
      relations: input.relations.toReversed(),
      stageTheoryChapterIds: input.stageTheoryChapterIds?.toReversed(),
      conceptLinks: input.conceptLinks?.toReversed(),
    };
    expect(buildCourseRelationAudit(shuffled)).toEqual(first);

    const codes = codesOf(first);
    expect(codes).toEqual([
      'concept-uncovered',
      'concept-uncovered',
      'dangling-chapter',
      'dangling-lesson',
      'missing-primary-anchor',
      'missing-primary-anchor',
      'no-practice-exit',
      'single-anchor-no-extension',
      'single-anchor-no-extension',
    ]);
    expect(codes).toEqual(codes.toSorted());
    expect(first.diagnostics).toEqual(first.diagnostics.toSorted(compareCourseRelationAuditDiagnostics));

    expect(byCode(first, 'concept-uncovered').map((diagnostic) => diagnostic.conceptId)).toEqual([
      'concept-a',
      'concept-b',
    ]);
    expect(byCode(first, 'missing-primary-anchor').map((diagnostic) => diagnostic.lessonId)).toEqual([
      'l1-no-primary',
      'l1-other-no-primary',
    ]);
    expect(byCode(first, 'single-anchor-no-extension').map((diagnostic) => diagnostic.lessonId)).toEqual([
      'l1-extra',
      'l1-single',
    ]);
    expect(first.diagnostics.every((diagnostic) => diagnostic.severity === COURSE_RELATION_AUDIT_SEVERITY[diagnostic.code])).toBe(true);

    expect(first.summary).toMatchObject({
      scannedChapters: 3,
      scannedLessons: 4,
      scannedRelations: 6,
      scannedConcepts: 2,
      scannedStageChapters: 2,
      coreChapters: 3,
      coreLessons: 4,
      diagnosticCount: 9,
      bySeverity: { error: 2, warning: 5, info: 2 },
    });
    expect(first.summary.byCode).toEqual({
      'dangling-chapter': 1,
      'dangling-lesson': 1,
      'cross-variant-reference': 0,
      'legacy-one-way-chapter-only': 0,
      'legacy-one-way-lesson-only': 0,
      'duplicate-relation-type-conflict': 0,
      'missing-primary-anchor': 2,
      'no-practice-exit': 1,
      'single-anchor-no-extension': 2,
      'missing-rationale': 0,
      'concept-uncovered': 2,
      'relation-data-uncovered': 0,
    });
  });
});
