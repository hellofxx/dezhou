import { describe, expect, it } from 'vitest';
import { buildIssueMailto, buildIssueReport } from './contentIssueReport';

const BASE = {
  appVersion: '1.2.3',
  locale: 'zh-CN',
  contextId: 'l3-bb-defense',
  note: '  公式有误  ',
  timestamp: Date.UTC(2026, 11, 11, 3, 0, 0),
  includeContext: true,
} as const;

describe('buildIssueReport', () => {
  it('首行按学院作用域区分', () => {
    expect(buildIssueReport({ ...BASE, scope: 'Strategy', contextLabel: 'Lesson' }).split('\n')[0]).toBe(
      '[Strategy Academy content issue]',
    );
    expect(buildIssueReport({ ...BASE, scope: 'Theory', contextLabel: 'Chapter' }).split('\n')[0]).toBe(
      '[Theory Academy content issue]',
    );
  });

  it('附带上下文时输出标签行、段落与题目', () => {
    const report = buildIssueReport({
      ...BASE,
      scope: 'Strategy',
      contextLabel: 'Lesson',
      questionId: 'q-1',
      sectionIndex: 2,
    });

    expect(report).toContain('Lesson: l3-bb-defense');
    expect(report).toContain('Section: 2');
    expect(report).toContain('Question: q-1');
  });

  it('关闭上下文时不输出定位信息，但保留版本与语言', () => {
    const report = buildIssueReport({
      ...BASE,
      scope: 'Theory',
      contextLabel: 'Chapter',
      questionId: 'q-1',
      sectionIndex: 2,
      includeContext: false,
    });

    expect(report).not.toContain('Chapter:');
    expect(report).not.toContain('Section:');
    expect(report).not.toContain('Question:');
    expect(report).toContain('App version: 1.2.3');
    expect(report).toContain('Locale: zh-CN');
  });

  it('附带构建诊断时输出版本 / 提交 / run / 构建时间，空字段省略', () => {
    const withDiagnostics = buildIssueReport({
      ...BASE,
      scope: 'Theory',
      contextLabel: 'Chapter',
      commitSha: 'abc123',
      runId: '999',
      builtAt: '2026-12-18T10:00:00.000Z',
    });
    expect(withDiagnostics).toContain(
      'App version: 1.2.3\nCommit: abc123\nRun ID: 999\nBuilt at: 2026-12-18T10:00:00.000Z\nLocale: zh-CN',
    );
    expect(buildIssueReport({ ...BASE, scope: 'Theory', contextLabel: 'Chapter' })).not.toContain('Commit:');
  });

  it('时间戳转 ISO、备注去首尾空白', () => {
    const report = buildIssueReport({ ...BASE, scope: 'Theory', contextLabel: 'Chapter' });

    expect(report).toContain('Timestamp: 2026-12-11T03:00:00.000Z');
    expect(report.endsWith('Note:\n公式有误')).toBe(true);
  });
});

describe('buildIssueMailto', () => {
  it('主题带学院前缀与可选后缀，正文做 URL 编码', () => {
    const href = buildIssueMailto({
      scope: 'Strategy',
      email: 'issue@example.com',
      report: '第一行\n第二行',
      subjectSuffix: 'l3-bb-defense',
    });

    expect(href.startsWith('mailto:issue@example.com?subject=')).toBe(true);
    expect(decodeURIComponent(href)).toContain('[Strategy Academy] content issue · l3-bb-defense');
    expect(decodeURIComponent(href)).toContain('第一行\n第二行');
  });

  it('无后缀时主题只有学院前缀', () => {
    const href = buildIssueMailto({ scope: 'Theory', email: 'issue@example.com', report: 'x' });

    expect(decodeURIComponent(href)).toContain('[Theory Academy] content issue');
    expect(decodeURIComponent(href)).not.toContain('·');
  });
});
