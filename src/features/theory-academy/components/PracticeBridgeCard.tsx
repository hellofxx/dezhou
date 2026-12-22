import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Route } from 'lucide-react';
import { AcademyBridgeCard } from '@/shared/components/academy';
import type { AcademyBridgeCta, AcademyBridgeItem } from '@/shared/types/academy';
import type { PokerVariant } from '@/shared/types/elo';
import { getAcademyDataSource } from '@/shared/stores/academyDataSourceRegistry';
import { getChapterRelations } from '@/shared/utils/courseRelationGraph';
import { hubFrom, practiceBridgeFrom } from '@/shared/utils/courseBack';
import { useAcademyLessonAccess } from '../hooks/useAcademyLessonAccess';
import type { PracticeRecommendation } from '../types';

interface PracticeBridgeCardProps {
  recommendations: PracticeRecommendation;
  /** 副标题 key：章节粒度传 theory.bridge.chapterSubtitle，缺省沿用 Level 粒度文案 */
  subtitleKey?: string;
  /** 章节粒度必须传入；关系资料成为推荐事实源，rec 仅保留课名回退与 Level 汇总入口 */
  chapterId?: string;
  /** 章节所属变体（由 chapter/level 携带，禁止跨变体回退） */
  variant?: PokerVariant;
}

/**
 * "去实践"推荐卡：理论→实践闭环出口，Level 粒度与章节粒度共用。
 *
 * 章节粒度从规范学习关系读取全部实践出口、类型与理由；Level 粒度仍承接聚合推荐。
 * 两粒度都按课程枢纽同一可访问性快照禁用当前不可进入的课时（数据源未就绪时保持旧链接）。
 * 已完成课时不再作为「去实践」任务重复引导（未完成的才出可点击入口；全部完成时如实提示）。
 * Level 粒度引用完整性由 strategy-academy curriculumIntegrity 测试守卫，
 * 标准 / 变体章节的关系覆盖与保真由 theory academy 的桥接卡测试守卫。
 */
export function PracticeBridgeCard({
  recommendations,
  subtitleKey = 'theory.bridge.subtitle',
  chapterId,
  variant = 'standard',
}: PracticeBridgeCardProps) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const access = useAcademyLessonAccess(variant);
  const chapterRead = chapterId ? getChapterRelations(variant, chapterId) : null;
  const relationItems = chapterRead?.status === 'ok' ? chapterRead.items : null;
  const recTitles = new Map(recommendations.lessons.map((lesson) => [lesson.id, lesson.title]));

  const lessonItem = (id: string): AcademyBridgeItem | null => {
    if (access.completedLessonIds.has(id)) return null;
    const fallback = recTitles.get(id) ?? getAcademyDataSource()?.getLessonMeta(id)?.title ?? id;
    const disabled = access.known && access.accessibleLessonIds !== null && !access.accessibleLessonIds.has(id);
    return {
      id,
      label: t(`academy.lessonTitle.${id}`, { defaultValue: fallback }),
      route: `/lesson/${id}`,
      disabled,
      disabledReason: disabled ? t('theory.relation.unlockHint') : undefined,
    };
  };

  const candidateItems: (AcademyBridgeItem | null)[] = relationItems
    ? relationItems.map((relation) => {
        const item = lessonItem(relation.lessonId);
        return item && {
          ...item,
          meta: t(`theory.${relation.typeKey}`),
          description: t(`theory.${relation.rationaleKey}`),
        };
      })
    : chapterId
      ? []
      : recommendations.lessons.map((lesson) => lessonItem(lesson.id));
  const items: AcademyBridgeItem[] = candidateItems.filter((item): item is AcademyBridgeItem => item !== null);

  const emptyMessage = items.length === 0
    ? relationItems !== null
      ? relationItems.length > 0
        ? t('theory.bridge.allPracticeCompleted')
        : t('theory.bridge.noPracticeRelations')
      : chapterId
        ? chapterRead?.status === 'empty'
          ? t('theory.bridge.noPracticeRelations')
          : t('theory.relation.unavailable')
        : recommendations.lessons.length > 0
          ? t('theory.bridge.allPracticeCompleted')
          : null
    : null;
  const subtitle = emptyMessage ? `${t(subtitleKey)} ${emptyMessage}` : t(subtitleKey);

  // P1F-04：携带 ?track= 参数，LearningTracksView（P1E-01）消费后滚动高亮目标轨道
  const cta: AcademyBridgeCta | undefined = recommendations.trackId
    ? {
        label: t('theory.bridge.enterTrack'),
        route: `/academy/tracks?track=${recommendations.trackId}`,
      }
    : undefined;

  // 章节桥接的实战入口单跳回原理论章；Level 粒度与进入轨道 CTA 回到课程主线。
  const onNavigate = (route: string) => {
    const state = chapterId && route.startsWith('/lesson/') ? practiceBridgeFrom(chapterId) : hubFrom();
    navigate(route, { state });
  };

  return (
    <AcademyBridgeCard
      title={t('theory.bridge.applyPractice')}
      subtitle={subtitle}
      items={items}
      cta={cta}
      ctaIcon={<Route className="w-4 h-4" />}
      itemAriaLabel={(item) => t('theory.bridge.gotoLesson', { title: item.label })}
      onNavigate={onNavigate}
    />
  );
}
