import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ContentIssueReportDialog } from '@/shared/components/academy';
import { toast } from '@/shared/components/ui/toast';
import { APP_VERSION, BUILD_INFO } from '@/shared/constants/app';
import { buildIssueMailto, buildIssueReport } from '@/shared/utils/contentIssueReport';

/** 报告附带的环境上下文（纯前端静态信息，无用户标识） */
export interface ContentIssueReportInput {
  appVersion: string;
  commitSha?: string;
  runId?: string;
  builtAt?: string;
  locale: string;
  chapterId: string;
  questionId?: string;
  /** 正文段落下标（0 起、含 heading 段） */
  sectionIndex?: number;
  note: string;
  /** 报告生成时间戳（毫秒） */
  timestamp: number;
  /** 是否附带章节 / 段落 / 题目上下文 */
  includeContext: boolean;
}

export function buildContentIssueReport(input: ContentIssueReportInput): string {
  return buildIssueReport({
    scope: 'Theory',
    contextLabel: 'Chapter',
    contextId: input.chapterId,
    appVersion: input.appVersion,
    commitSha: input.commitSha,
    runId: input.runId,
    builtAt: input.builtAt,
    locale: input.locale,
    questionId: input.questionId,
    sectionIndex: input.sectionIndex,
    note: input.note,
    timestamp: input.timestamp,
    includeContext: input.includeContext,
  });
}

export function buildContentIssueMailto(
  email: string,
  report: string,
  subjectSuffix = '',
): string {
  return buildIssueMailto({ scope: 'Theory', email, report, subjectSuffix });
}

/** 举报邮箱（构建期注入；未配置时只提供剪贴板通道） */
function readReportEmail(): string {
  const raw: unknown = import.meta.env['VITE_THEORY_REPORT_EMAIL'];
  return typeof raw === 'string' ? raw.trim() : '';
}

interface ContentIssueReportProps {
  chapterId: string;
  /** 可选：具体题 id（章末小测 / 检查点题目） */
  questionId?: string;
  /** 可选：正文段落下标 */
  sectionIndex?: number;
  /** 触发按钮形态：inline 文本按钮（默认）/ icon 图标按钮 */
  variant?: 'inline' | 'icon';
  className?: string;
}

/**
 * 内容问题上报（纯前端静态通道）——共享 ContentIssueReportDialog 的理论薄包装。
 *
 * 本层负责：拼装报告文本（版本 / 语言 / 时间戳恒定，章节 / 段落 / 题目按勾选附带）、
 * 生成 mailto 链接、写剪贴板与 toast 兜底；弹层只做展示与回调。
 * 无后端，故报告以**文本**形式产出：剪贴板优先（失败降级为手动复制提示），
 * 配置了 `VITE_THEORY_REPORT_EMAIL` 时额外提供 mailto 通道。
 */
export function ContentIssueReport({
  chapterId,
  questionId,
  sectionIndex,
  variant = 'inline',
  className,
}: ContentIssueReportProps) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [includeContext, setIncludeContext] = useState(true);
  const [timestamp, setTimestamp] = useState(() => Date.now());

  const email = readReportEmail();
  const report = buildContentIssueReport({
    appVersion: APP_VERSION,
    commitSha: BUILD_INFO.commitSha,
    runId: BUILD_INFO.runId,
    builtAt: BUILD_INFO.builtAt,
    locale: i18n.language,
    chapterId,
    questionId,
    sectionIndex,
    note,
    timestamp,
    includeContext,
  });

  const handleOpenChange = (next: boolean) => {
    if (next) setTimestamp(Date.now());
    setOpen(next);
  };

  const handleCopy = async () => {
    try {
      if (typeof navigator.clipboard?.writeText !== 'function') throw new Error('clipboard unavailable');
      await navigator.clipboard.writeText(report);
      toast.success(t('theory.report.copied'));
    } catch {
      toast.error(t('theory.report.failure'));
    }
  };

  return (
    <ContentIssueReportDialog
      open={open}
      onOpenChange={handleOpenChange}
      reportText={report}
      note={note}
      onNoteChange={setNote}
      includeContext={includeContext}
      onIncludeContextChange={setIncludeContext}
      mailtoHref={email ? buildContentIssueMailto(email, report, chapterId) : undefined}
      labels={{
        title: t('theory.report.title'),
        subtitle: t('theory.report.subtitle'),
        placeholder: t('theory.report.placeholder'),
        includeContext: t('theory.report.includeContext'),
        copy: t('theory.report.copy'),
        mailto: t('theory.report.mailto'),
        success: t('theory.report.success'),
        copied: t('theory.report.copied'),
        failure: t('theory.report.failure'),
        trigger: t('theory.report.title'),
        reportIssue: t('theory.contentMeta.reportIssue'),
      }}
      onCopy={handleCopy}
      variant={variant}
      className={className}
    />
  );
}

export default ContentIssueReport;
