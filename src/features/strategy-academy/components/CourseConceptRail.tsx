import { useTranslation } from 'react-i18next';
import type { AcademyBridgeItem } from '@/shared/types/academy';
import type { PokerVariant } from '@/shared/types/elo';
import { getTheoryDataSource } from '@/shared/stores/theoryDataSourceRegistry';
import { getLessonRelations } from '@/shared/utils/courseRelationGraph';
import { theoryChapterRoute } from './TheoryBridgeCard';
import RelationBridgeDisclosure from './RelationBridgeDisclosure';

interface CourseConceptRailProps {
  lessonId: string;
  /** 课程所属 canonical 变体；缺省 standard 以兼容旧调用 */
  variant?: PokerVariant;
  /** 移动端紧凑入口：默认收起为单条披露按钮，正文优先进入首屏 */
  compact?: boolean;
  onNavigate: (route: string) => void;
}

/**
 * 课程阅读页的「本课概念」桥接块（桌面导轨与移动正文共用）。
 * 默认只给一条规范主锚点「建议先读」入口，按需展开全部锚点；沿用调用方的来源 state 导航。
 * 目标理论章不可进入时禁用链接并说明条件；关系缺失时保留可读提示，不显示假入口。
 */
export default function CourseConceptRail({
  lessonId,
  variant = 'standard',
  compact = false,
  onNavigate,
}: CourseConceptRailProps) {
  const { t } = useTranslation();
  const read = getLessonRelations(variant, lessonId);
  const source = getTheoryDataSource();
  let emptyMessage: string | undefined;
  if (read.status === 'unavailable' || read.status === 'not-found') {
    emptyMessage = t('academy.relation.unavailable');
  } else if (read.status === 'empty') {
    emptyMessage = t('academy.relation.unlinked');
  }

  const items: AcademyBridgeItem[] = read.status === 'ok'
    ? read.items.map((relation) => {
        const key = `theory.chapterTitle.${relation.chapterId}`;
        const resolved = t(key);
        const accessible = source?.isChapterAccessible?.(relation.chapterId) ?? true;
        return {
          id: relation.chapterId,
          label: resolved === key ? relation.chapterId : resolved,
          route: theoryChapterRoute(relation.chapterId),
          meta: t(`academy.${relation.typeKey}`),
          description: t(`academy.${relation.rationaleKey}`),
          disabled: !accessible,
          disabledReason: accessible ? undefined : t('academy.relation.unlockHint'),
        };
      })
    : [];

  return (
    <RelationBridgeDisclosure
      items={items}
      primaryId={read.status === 'ok' ? read.primaryId : undefined}
      emptyMessage={emptyMessage}
      compact={compact}
      onNavigate={onNavigate}
      title={t('academy.courseHub.conceptRail.title')}
      subtitle={t('academy.courseHub.conceptRail.subtitle')}
    />
  );
}
