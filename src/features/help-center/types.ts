/** 帮助中心模块类型定义 */

/** 模块卡片强调色 */
export type HelpAccent = 'brass' | 'info' | 'success' | 'frost' | 'leather';

/** 文章段落 */
export type HelpSection =
  | { type: 'paragraph'; key: string }
  | { type: 'tip'; key: string }
  | { type: 'steps'; key: string; stepKeys: string[] }
  | { type: 'link'; key: string; modulePath: string };

/** 教程文章 */
export interface HelpArticle {
  id: string;
  titleKey: string;
  introKey: string;
  icon: 'target' | 'calculator' | 'gamepad2' | 'graduation-cap' | 'library' | 'zap' | 'puzzle' | 'clipboard-list' | 'chart-column' | 'book-open' | 'settings';
  accent: HelpAccent;
  sections: HelpSection[];
}

/** FAQ 条目 */
export interface FaqItem {
  questionKey: string;
  answerKey: string;
}

/** 系统概念卡片图标 key（HELP-04：字面量联合，编译期校验） */
export type ConceptIconKey = 'gauge' | 'flame' | 'repeat' | 'award' | 'clock' | 'database';

/** 系统概念卡片 */
export interface ConceptCard {
  key: string;
  iconKey: ConceptIconKey;
}
