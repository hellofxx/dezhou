import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Library, type LucideIcon } from 'lucide-react';
import { ACTION_ICONS, MODULE_ICONS, NAV_ICONS } from '@/shared/constants/icons';
import type { HelpArticle } from '../types';

const ICON_MAP: Record<HelpArticle['icon'], LucideIcon> = {
  'target': MODULE_ICONS.range,
  'calculator': MODULE_ICONS.odds,
  'gamepad2': MODULE_ICONS.gto,
  'graduation-cap': MODULE_ICONS.academy,
  'library': Library,
  'zap': NAV_ICONS.quick,
  'puzzle': MODULE_ICONS.puzzle,
  'clipboard-list': MODULE_ICONS.handHistory,
  'chart-column': NAV_ICONS.progress,
  'book-open': NAV_ICONS.course,
  'settings': NAV_ICONS.settings,
};

interface Props {
  article: HelpArticle;
}

/** 模块入口卡片 — 复用 globals.css module-card / module-icon 类（强调色走 data-accent 变体） */
export default function ModuleEntryCard({ article }: Props) {
  const { t } = useTranslation();
  const Icon = ICON_MAP[article.icon];

  return (
    <Link
      to={`/help/article/${article.id}`}
      className="module-card w-full text-left min-h-11"
    >
      <span className="module-icon" data-accent={article.accent} aria-hidden="true">
        <Icon size={20} />
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-semibold text-[var(--ivory)] truncate">
          {t(`help.${article.titleKey}`)}
        </span>
        <span className="block text-xs text-[var(--ivory-muted)] truncate mt-0.5">
          {t(`help.${article.introKey}`)}
        </span>
      </span>
      <ACTION_ICONS.next size={14} className="text-[var(--ivory-muted)]" aria-hidden="true" />
    </Link>
  );
}
