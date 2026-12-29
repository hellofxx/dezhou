/**
 * 学习时刻的关系桥接折叠：默认只给规范主锚点，按需展开本课全部锚点。
 * 复用 TheoryBridgeCard 的完整列表；选项的可访问性由调用方在 item 上标明。
 */
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BookOpen, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import type { AcademyBridgeItem } from '@/shared/types/academy';
import TheoryBridgeCard from './TheoryBridgeCard';

export interface RelationBridgeDisclosureProps {
  title: string;
  subtitle?: string;
  /** 主锚点在前的全部规范锚点（已带类型、理由与可访问性） */
  items: AcademyBridgeItem[];
  /** 当前规范主锚点 id；缺省或找不到时直接展示全部 items（不猜锚点，也不丢补充关系） */
  primaryId?: string;
  emptyMessage?: string;
  /** 移动端紧凑入口：默认收起为单条 44px 披露按钮，展开后才显示桥接卡 */
  compact?: boolean;
  onNavigate: (route: string) => void;
}

export default function RelationBridgeDisclosure({
  title,
  subtitle,
  items,
  primaryId,
  emptyMessage,
  compact = false,
  onNavigate,
}: RelationBridgeDisclosureProps) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const listId = useId();
  const primary = primaryId ? items.find((item) => item.id === primaryId) : undefined;

  if (!primary && items.length === 0) {
    return (
      <TheoryBridgeCard
        items={[]}
        emptyMessage={emptyMessage}
        onNavigate={onNavigate}
        title={title}
        subtitle={subtitle}
      />
    );
  }

  if (!primary) {
    return (
      <TheoryBridgeCard
        items={items}
        onNavigate={onNavigate}
        title={title}
        subtitle={subtitle}
      />
    );
  }

  const canExpand = items.length > 1;
  if (compact) {
    return (
      <div>
        <Button
          type="button"
          variant="bare"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          aria-controls={listId}
          className="inline-flex min-h-11 w-full items-center gap-2 rounded-lg border border-[var(--walnut-border)] bg-[var(--felt-deep)] px-4 text-sm text-[var(--brass-text)]"
        >
          <BookOpen size={16} aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate text-left">{title}</span>
          {expanded ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
        </Button>
        {expanded ? (
          <div id={listId} className="mt-2">
            <TheoryBridgeCard
              items={items}
              onNavigate={onNavigate}
              title={t('academy.relation.relationsTitle')}
              subtitle={t('academy.relation.relationCount', { count: items.length })}
            />
          </div>
        ) : null}
      </div>
    );
  }
  return (
    <div>
      <div id={listId}>
        {expanded ? (
          <TheoryBridgeCard
            items={items}
            onNavigate={onNavigate}
            title={t('academy.relation.relationsTitle')}
            subtitle={t('academy.relation.relationCount', { count: items.length })}
          />
        ) : (
          <TheoryBridgeCard items={[primary]} onNavigate={onNavigate} title={title} subtitle={subtitle} />
        )}
      </div>
      {canExpand && (
        <div className="mt-2 flex justify-end">
          <Button
            type="button"
            variant="bare"
            onClick={() => setExpanded((value) => !value)}
            aria-expanded={expanded}
            aria-controls={listId}
            className="inline-flex min-h-11 items-center gap-1.5 px-3 text-sm text-[var(--brass-text)]"
          >
            {expanded ? (
              <ChevronUp size={16} aria-hidden="true" />
            ) : (
              <ChevronDown size={16} aria-hidden="true" />
            )}
            <span>{t(expanded ? 'academy.relation.hideLinks' : 'academy.relation.showLinks')}</span>
          </Button>
        </div>
      )}
    </div>
  );
}
