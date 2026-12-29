import { useTranslation } from 'react-i18next';
import { BookOpen } from 'lucide-react';
import { AcademyBridgeCard } from '@/shared/components/academy';
import type { AcademyBridgeItem } from '@/shared/types/academy';

/** 理论章节路由的唯一拼接口径（策略侧只产出路由字符串，不 import 理论模块）。 */
export function theoryChapterRoute(chapterId: string): string {
  return `/theory/chapter/${chapterId}`;
}

export interface TheoryBridgeCardProps {
  /** 理论锚点：理论学院章节 id（事实源 `data/lessonMeta/*`） */
  anchors?: string[];
  /**
   * 当前可访问的理论章节 id 集（来自理论数据源 `isChapterAccessible` 的只读投影）；
   * 提供时不在集合内的兼容锚点渲染为非按钮说明（缺省视为全部可访问）。
   */
  accessibleChapterIds?: readonly string[];
  /** 已带关系类型、理由与可访问性状态的桥接项（新关系消费方传入；缺省时按 anchors 生成兼容旧入口） */
  items?: AcademyBridgeItem[];
  /** 关系为空/不可用/未建立主关联时的说明，追加在副标题后 */
  emptyMessage?: string;
  /** 跳转回调：由调用方注入路由能力（共享层与薄包装都不持有 router） */
  onNavigate: (route: string) => void;
  /** 卡片标题（缺省 `academy.theoryBridge.title`） */
  title?: string;
  /** 卡片副标题（缺省 `academy.theoryBridge.subtitle`） */
  subtitle?: string;
}

/**
 * 策略 → 理论 桥接卡（对外薄包装，展示层复用两院共享 `AcademyBridgeCard`）。
 *
 * 只负责三件事：章节 id → 路由、章节 id → 文案、空锚点不渲染；
 * 不读 store、不 import 理论模块（跨模块只允许 id 字符串）。
 * 章节标题取 `theory.chapterTitle.<id>`；该命名空间未随 `/academy` 路由加载时
 * i18next 会回落成裸 key，此处降级为章节 id，任何情况下都不把裸 key 渲染给用户。
 */
export function TheoryBridgeCard({
  anchors,
  accessibleChapterIds,
  items,
  emptyMessage,
  onNavigate,
  title,
  subtitle,
}: TheoryBridgeCardProps) {
  const { t } = useTranslation();

  const resolvedAnchors = anchors ?? [];
  if (resolvedAnchors.length === 0 && !items && !emptyMessage) return null;

  const accessibleSet = accessibleChapterIds ? new Set(accessibleChapterIds) : null;
  const lockedReason = t('academy.theoryBridge.chapterLocked', {
    defaultValue: '该章尚未解锁',
  });
  const compatItems: AcademyBridgeItem[] = resolvedAnchors.map((chapterId) => {
    const key = `theory.chapterTitle.${chapterId}`;
    const resolved = t(key);
    const locked = accessibleSet !== null && !accessibleSet.has(chapterId);
    return {
      id: chapterId,
      label: resolved === key ? chapterId : resolved,
      route: theoryChapterRoute(chapterId),
      ...(locked ? { disabled: true, disabledReason: lockedReason } : {}),
    };
  });

  const resolvedItems = items ?? compatItems;
  const baseSubtitle = subtitle ?? t('academy.theoryBridge.subtitle');
  if (resolvedItems.length === 0 && !emptyMessage) return null;

  return (
    <AcademyBridgeCard
      title={title ?? t('academy.theoryBridge.title')}
      subtitle={emptyMessage ? `${baseSubtitle} ${emptyMessage}` : baseSubtitle}
      icon={<BookOpen size={16} />}
      items={resolvedItems}
      onNavigate={onNavigate}
    />
  );
}

export default TheoryBridgeCard;
