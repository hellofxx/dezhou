import { beforeAll, describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildCourseRelationAudit,
  COURSE_RELATION_AUDIT_CODES,
  COURSE_RELATION_AUDIT_SEVERITY,
  compareCourseRelationAuditDiagnostics,
} from './courseRelationAudit';
import type { CourseRelationAuditDiagnostic, CourseRelationAuditSummary } from './courseRelationAudit';

const ROOT = fileURLToPath(new URL('../../../../', import.meta.url));
const SCRIPT = path.join(ROOT, 'scripts', 'audit-course-relations.mjs');
const MAX_BUFFER = 32 * 1024 * 1024;
const SCAN_FLOORS = ['scannedChapters', 'scannedLessons', 'scannedRelations', 'scannedConcepts', 'scannedStageChapters'] as const;
const SUM_FIELDS = [...SCAN_FLOORS, 'coreChapters', 'coreLessons'] as const;
const SEVERITIES = ['error', 'warning', 'info'] as const;

interface AuditJson {
  variant: string;
  summary: CourseRelationAuditSummary;
  diagnostics: CourseRelationAuditDiagnostic[];
  audits: { variant: string; summary: CourseRelationAuditSummary; diagnostics: CourseRelationAuditDiagnostic[] }[];
}

interface RunResult {
  status: number | null;
  signal: string | null;
  stdout: string;
  stderr: string;
  error?: Error;
}

function runCli(args: string[]): RunResult {
  const result = spawnSync(process.execPath, [SCRIPT, ...args], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: MAX_BUFFER,
    timeout: 30_000,
  });
  return {
    status: result.status,
    signal: result.signal,
    stdout: result.stdout,
    stderr: result.stderr,
    error: result.error instanceof Error ? result.error : undefined,
  };
}

function envelopeOf(result: RunResult): AuditJson {
  return JSON.parse(result.stdout) as AuditJson;
}

function getRun(result: RunResult | undefined, label: string): RunResult {
  if (result === undefined) throw new Error(`${label} 尚未运行`);
  return result;
}

/** 扫描下限：防止 manifest 路径失效后得到零计数却被当成「干净通过」。 */
function assertScanFloors(summary: CourseRelationAuditSummary, conceptsRequired = true): void {
  const fields = conceptsRequired ? SCAN_FLOORS : SCAN_FLOORS.filter((field) => field !== 'scannedConcepts');
  const failed = fields.filter((field) => summary[field] <= 0);
  if (failed.length > 0) throw new Error(`扫描计数下限未满足：${failed.join('、')}`);
}

const WATCHED_FILES = [
  'scripts/audit-course-relations.mjs',
  'src/shared/data/courseRelations/index.ts',
  'src/shared/data/courseRelations/standard.ts',
  'src/shared/data/courseRelations/short-deck.ts',
  'src/shared/data/courseRelations/heads-up.ts',
  'src/features/theory-academy/data/levels/manifest/index.ts',
  'src/features/theory-academy/utils/chapterCatalog.ts',
  'src/features/strategy-academy/data/lessons/manifest/index.ts',
  'src/features/strategy-academy/data/lessonMeta/index.ts',
  'src/features/strategy-academy/utils/learningStages.ts',
  'src/features/strategy-academy/data/conceptNodes.ts',
  'src/features/strategy-academy/data/conceptChapterLinks.ts',
  'src/i18n/locales/zh/academy.json',
];

function fingerprint(): string {
  return WATCHED_FILES.map((file) => {
    const digest = createHash('sha256').update(readFileSync(path.join(ROOT, file))).digest('hex');
    return `${file}:${digest}`;
  }).join('\n');
}

let beforeFingerprint = '';
let afterFingerprint = '';
let firstJsonRun: RunResult | undefined;
let repeatJsonRun: RunResult | undefined;

beforeAll(() => {
  beforeFingerprint = fingerprint();
  firstJsonRun = runCli(['--json']);
  repeatJsonRun = runCli(['--json']);
  afterFingerprint = fingerprint();
}, 120_000);

describe('relation:audit CLI（真实仓库数据）', () => {
  it('--json 输出可解析、扫描计数达下限、汇总与分项自洽', () => {
    const result = getRun(firstJsonRun, '首次 --json 运行');
    expect(result.error).toBeUndefined();
    expect(result.signal).toBeNull();
    expect(result.stderr).toBe('');
    const full = envelopeOf(result);
    expect(result.status).toBe(full.summary.diagnosticCount > 0 ? 1 : 0);
    expect(full.variant).toBe('all');
    expect(full.audits.map((audit) => audit.variant)).toEqual(['standard', 'short-deck', 'heads-up']);

    assertScanFloors(full.summary);
    expect(full.summary.coreChapters).toBeGreaterThan(0);
    expect(full.summary.coreLessons).toBeGreaterThan(0);
    expect(full.summary.diagnosticCount).toBe(full.diagnostics.length);
    expect(Object.keys(full.summary.byCode)).toEqual([...COURSE_RELATION_AUDIT_CODES]);
    expect(SEVERITIES.reduce((total, severity) => total + full.summary.bySeverity[severity], 0)).toBe(full.summary.diagnosticCount);
    expect(COURSE_RELATION_AUDIT_CODES.reduce((total, code) => total + full.summary.byCode[code], 0)).toBe(full.summary.diagnosticCount);

    for (const field of SUM_FIELDS) {
      expect(full.audits.reduce((total, audit) => total + audit.summary[field], 0)).toBe(full.summary[field]);
    }
    for (const severity of SEVERITIES) {
      expect(full.audits.reduce((total, audit) => total + audit.summary.bySeverity[severity], 0)).toBe(full.summary.bySeverity[severity]);
    }
    for (const code of COURSE_RELATION_AUDIT_CODES) {
      expect(full.audits.reduce((total, audit) => total + audit.summary.byCode[code], 0)).toBe(full.summary.byCode[code]);
    }
    for (const audit of full.audits) {
      // 概念—理论章映射仅覆盖 standard；另两个变体不扫描概念，不能要求 scannedConcepts > 0。
      assertScanFloors(audit.summary, audit.variant === 'standard');
      if (audit.variant !== 'standard') expect(audit.summary.scannedConcepts).toBe(0);
      expect(audit.summary.diagnosticCount).toBe(audit.diagnostics.length);
      expect(audit.summary.byCode).toEqual(Object.fromEntries(COURSE_RELATION_AUDIT_CODES.map((code) => [code, audit.diagnostics.filter((diagnostic) => diagnostic.code === code).length])));
    }

    expect(full.diagnostics.length).toBeGreaterThan(0);
    for (const field of ['chapterId', 'lessonId'] as const) {
      expect(full.diagnostics.some((diagnostic) => diagnostic[field] !== undefined)).toBe(true);
    }
    expect(full.summary.byCode['concept-uncovered']).toBe(0);
    for (const diagnostic of full.diagnostics) {
      expect(COURSE_RELATION_AUDIT_CODES).toContain(diagnostic.code);
      expect(diagnostic.severity).toBe(COURSE_RELATION_AUDIT_SEVERITY[diagnostic.code]);
      expect(diagnostic.variant.length).toBeGreaterThan(0);
      expect(diagnostic.source.length).toBeGreaterThan(0);
      expect(diagnostic.message.length).toBeGreaterThan(0);
      expect(diagnostic.suggestion.length).toBeGreaterThan(0);
      if (diagnostic.code === 'cross-variant-reference') {
        expect(diagnostic.chapterId).toBeTruthy();
        expect(diagnostic.lessonId).toBeTruthy();
      }
      if (diagnostic.code === 'concept-uncovered') expect(diagnostic.conceptId).toBeTruthy();
    }
  });

  it('重复运行 --json 逐字节一致，诊断按稳定全序排列', () => {
    const first = getRun(firstJsonRun, '首次 --json 运行');
    const repeat = getRun(repeatJsonRun, '重复 --json 运行');
    expect(repeat.status).toBe(first.status);
    expect(repeat.stderr).toBe(first.stderr);
    expect(repeat.stdout).toBe(first.stdout);

    const full = envelopeOf(first);
    for (let index = 1; index < full.diagnostics.length; index += 1) {
      const previous = full.diagnostics[index - 1];
      const current = full.diagnostics[index];
      if (previous !== undefined && current !== undefined) {
        expect(compareCourseRelationAuditDiagnostics(previous, current)).toBeLessThanOrEqual(0);
      }
    }
    expect(full.diagnostics).toEqual(
      full.audits.flatMap((audit) => audit.diagnostics).toSorted(compareCourseRelationAuditDiagnostics),
    );
  });

  it('--variant standard 只输出该变体，并与全量输出中的分项完全一致', () => {
    const run = runCli(['--variant', 'standard', '--json']);
    expect(run.error).toBeUndefined();
    expect(run.stderr).toBe('');
    const partial = envelopeOf(run);
    expect(run.status).toBe(partial.summary.diagnosticCount > 0 ? 1 : 0);
    expect(partial.variant).toBe('standard');
    expect(partial.audits).toHaveLength(1);
    expect(partial.audits[0]?.variant).toBe('standard');
    expect(partial.diagnostics.every((diagnostic) => diagnostic.variant === 'standard')).toBe(true);
    assertScanFloors(partial.summary);
    const full = envelopeOf(getRun(firstJsonRun, '首次 --json 运行'));
    expect(partial.audits[0]).toEqual(full.audits.find((audit) => audit.variant === 'standard'));
    expect(partial.summary).toEqual(partial.audits[0]?.summary);
    expect(partial.diagnostics).toEqual(partial.audits[0]?.diagnostics);
  });

  it('默认人类可读输出按诊断类型分组，并列出 variant、标识与 source', () => {
    const run = runCli(['--variant', 'standard']);
    expect(run.error).toBeUndefined();
    expect(run.stderr).toBe('');
    expect(run.status).toBe(1);
    const full = envelopeOf(getRun(firstJsonRun, '首次 --json 运行'));
    const standard = full.audits.find((audit) => audit.variant === 'standard');
    if (standard === undefined) throw new Error('缺少 standard 分项');
    expect(run.stdout).toContain('学习关系体检（只读）');
    expect(run.stdout).toContain('按类别计数');
    expect(run.stdout).toContain('variant=standard');
    expect(run.stdout).toContain('chapterId=');
    expect(run.stdout).toContain('lessonId=');
    expect(run.stdout).not.toContain('conceptId=');
    expect(run.stdout).toContain('source: src/shared/data/courseRelations/standard.ts');
    for (const code of new Set(standard.diagnostics.map((diagnostic) => diagnostic.code))) {
      expect(run.stdout).toContain(`## ${code} ·`);
    }
    expect(run.stdout.match(/^\s+source: /gm) ?? []).toHaveLength(standard.diagnostics.length);
  });

  it('参数错误退出 2，帮助退出 0', () => {
    for (const args of [['--bogus'], ['--variant'], ['--variant', 'not-a-variant'], ['--variant='], ['--json', 'extra']]) {
      const run = runCli(args);
      expect(run.status).toBe(2);
      expect(run.stderr).toContain('参数错误');
      expect(run.stdout).toBe('');
    }
    const help = runCli(['--help']);
    expect(help.status).toBe(0);
    expect(help.stderr).toBe('');
    expect(help.stdout).toContain('--json');
    expect(help.stdout).toContain('退出码');
  });

  it('只读：运行前后被读取输入文件的 SHA-256 全部不变', () => {
    expect(beforeFingerprint.split('\n')).toHaveLength(WATCHED_FILES.length);
    expect(afterFingerprint).toBe(beforeFingerprint);
  });

  it('扫描下限守卫会拒绝伪造的空输入，防止路径失效后空跑通过', () => {
    const real = envelopeOf(getRun(firstJsonRun, '首次 --json 运行'));
    expect(() => assertScanFloors(real.summary)).not.toThrow();
    const empty = buildCourseRelationAudit({
      variant: 'short-deck',
      relations: [], chapters: [], lessons: [], stageTheoryChapterIds: [], conceptLinks: [], rationaleKeys: [],
    });
    expect(empty.summary.diagnosticCount).toBe(1);
    expect(empty.diagnostics.map((diagnostic) => diagnostic.code)).toEqual(['relation-data-uncovered']);
    expect(empty.summary.scannedChapters).toBe(0);
    expect(() => assertScanFloors(empty.summary)).toThrow('扫描计数下限未满足');
  });
});
