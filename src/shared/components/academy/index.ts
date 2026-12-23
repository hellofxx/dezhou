/** 两院共用的学院展示组件（理论 / 策略薄包装的共享底座，禁止反向 import feature）。 */
export { AcademyBridgeCard } from './AcademyBridgeCard';
export type { AcademyBridgeCardProps } from './AcademyBridgeCard';

export { AcademyMasteryCard } from './AcademyMasteryCard';
export type {
  AcademyMasteryCardProps,
  AcademyMasteryLabels,
  AcademyMasteryWeakest,
} from './AcademyMasteryCard';

export { AcademyVariantRuleCard } from './AcademyVariantRuleCard';
export type {
  AcademyVariantRuleCardProps,
  AcademyVariantRuleItem,
} from './AcademyVariantRuleCard';

export { AcademySearchShell } from './AcademySearchShell';
export type { AcademySearchShellProps } from './AcademySearchShell';

export { AcademyBookmarksPanel } from './AcademyBookmarksPanel';
export type {
  AcademyBookmarksPanelProps,
  AcademyBookmarksLabels,
  AcademyBookmarkItem,
} from './AcademyBookmarksPanel';

export { AcademyNotesPanel } from './AcademyNotesPanel';
export type { AcademyNotesPanelProps, AcademyNotesLabels } from './AcademyNotesPanel';

export { ContentIssueReportDialog } from './ContentIssueReportDialog';
export type {
  ContentIssueReportDialogProps,
  ContentIssueReportDialogLabels,
} from './ContentIssueReportDialog';

// 课程内容块（LabeledBlock / AsciiMonoText）：理论 / 策略课程渲染链路共用
export { AsciiMonoText, LabeledBlock } from './ContentBlocks';

// 阅读页双栏骨架：主阅读列 + 学习导轨（理论章节页 / 策略课时页共用）
export { AcademyReadingPlane } from './AcademyReadingPlane';

// 课程阅读页四件（理论 / 策略两院共用）：公式推导单源 / 章末要点卡 / quiz 原文折叠壳 / 移动 sticky CTA
export { FormulaDerivation, HighlightFormulaLine } from './FormulaDerivation';
export { AcademyTakeawayCard } from './AcademyTakeawayCard';
export { AcademyPeek } from './AcademyPeek';
export { AcademyStickyCta } from './AcademyStickyCta';

// 答题选项与解析框（两院 6 处答题卡共用；无障碍口径单源）
export { AcademyQuizOption } from './AcademyQuizOption';
export type { AcademyQuizOptionProps, QuizOptionState } from './AcademyQuizOption';
export { AcademyQuizExplanation } from './AcademyQuizExplanation';
export type { AcademyQuizExplanationProps, QuizExplanationTone } from './AcademyQuizExplanation';

// 错题复盘（理论章末小测 / 策略课后测验共用）：只读本轮错题，文案与解析器由两院薄包装注入
export { AcademyMistakeReview } from './AcademyMistakeReview';
export type { AcademyMistakeReviewLabels, AcademyMistakeReviewProps } from './AcademyMistakeReview';

// 学习导轨（理论章节页 / 策略课时页共用；路由与文案由消费者注入）
export { AcademyStudyRail } from './AcademyStudyRail';
export type { AcademyStudyRailProps, AcademyStudyRailItem } from './AcademyStudyRail';
