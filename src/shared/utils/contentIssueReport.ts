/**
 * 内容问题报告文本与邮件通道（纯函数）。
 *
 * 两院的内容纠错薄包装各自只负责 i18n 与举报邮箱读取；报告正文与 mailto 的拼装
 * 结构完全一致，差异仅在学院前缀与上下文标签（课时 / 章节），故收敛到此处。
 */

import { formatBuildDiagnostics } from '../constants/app';

/** 报告归属的学院：决定报告首行与邮件主题前缀 */
export type IssueReportScope = 'Strategy' | 'Theory';

export interface IssueReportInput {
  scope: IssueReportScope;
  /** 上下文行标签：Lesson（策略课时）/ Chapter（理论章节） */
  contextLabel: 'Lesson' | 'Chapter';
  contextId: string;
  appVersion: string;
  /** 构建元数据（可选，旧调用 / 测试缺省时只输出 App version）。 */
  commitSha?: string;
  runId?: string;
  builtAt?: string;
  locale: string;
  questionId?: string;
  /** 正文段落下标（0 起、含 heading 段） */
  sectionIndex?: number;
  note: string;
  /** 报告生成时间戳（毫秒） */
  timestamp: number;
  /** 是否附带课时 / 章节、段落与题目上下文 */
  includeContext: boolean;
}

/**
 * 生成可粘贴的内容问题报告。
 * 上下文可关：用户只想描述问题时不强塞定位信息；App 版本与语言始终附带（复现必需）。
 */
export function buildIssueReport(input: IssueReportInput): string {
  const lines = [
    `[${input.scope} Academy content issue]`,
    ...formatBuildDiagnostics({
      version: input.appVersion,
      commitSha: input.commitSha ?? '',
      runId: input.runId ?? '',
      builtAt: input.builtAt ?? '',
    }).split('\n'),
    `Locale: ${input.locale}`,
  ];
  if (input.includeContext) {
    lines.push(`${input.contextLabel}: ${input.contextId}`);
    if (typeof input.sectionIndex === 'number') lines.push(`Section: ${input.sectionIndex}`);
    if (input.questionId) lines.push(`Question: ${input.questionId}`);
  }
  lines.push(`Timestamp: ${new Date(input.timestamp).toISOString()}`);
  lines.push('', 'Note:', input.note.trim());
  return lines.join('\n');
}

export interface IssueMailtoInput {
  scope: IssueReportScope;
  email: string;
  report: string;
  subjectSuffix?: string;
}

/** 邮件通道 URL（subject 与 body 均做 URL 编码，换行不会破坏 mailto） */
export function buildIssueMailto({ scope, email, report, subjectSuffix = '' }: IssueMailtoInput): string {
  const subject = `[${scope} Academy] content issue${subjectSuffix ? ` · ${subjectSuffix}` : ''}`;
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(report)}`;
}
