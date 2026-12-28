import { motion } from 'framer-motion';
// UI-01: 动效单源 — 统一使用 motion.ts 预设，禁止内联 duration/ease 字面量
import { transitionSlow, transitionStandard } from '@/shared/utils/motion';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BackLink } from '@/shared/components/layout/BackLink';
import { academyMapFrom } from '@/shared/utils/courseBack';
import { Brain, BookOpen, Lock, Link2 } from 'lucide-react';
import { ConceptGraph } from './ConceptGraph';
import { useAcademyStore } from '../store';
import { getTotalLessonCount } from '../utils/academyMeta';
import { CONCEPT_NODES } from '../data/conceptNodes';
import { getConceptChapterLink } from '../data/conceptChapterLinks';
import { resolveConceptName, resolveConceptDescription } from '../utils/titleKeys';
import { Button } from '@/shared/components/ui/button';
import { theoryChapterRoute } from './TheoryBridgeCard';

export default function ConceptGraphView() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { progress } = useAcademyStore();

  const totalLessons = getTotalLessonCount();
  const completedCount = progress.completedLessons.length;
  const remainingCount = totalLessons - completedCount;

  const handleNodeClick = (lessonId: string) => {
    navigate(`/lesson/${lessonId}`, { state: academyMapFrom() });
  };

  const handleChapterClick = (chapterId: string) => {
    navigate(theoryChapterRoute(chapterId), { state: academyMapFrom() });
  };

  return (
    <div className="h-full overflow-auto">
      <div className="py-6 space-y-6">
        {/* Header */}
        <motion.section
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={transitionSlow}
          className="panel p-0 relative brass-rail overflow-hidden"
        >
          <div className="p-5 md:p-6">
            <BackLink
              onClick={() => navigate('/academy')}
              label={t('academy.conceptGraph.backToAcademy')}
              className="mb-4"
            />

            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-[var(--brass-bright)]/10 flex items-center justify-center">
                <Brain size={24} className="text-[var(--brass-bright)]" />
              </div>
              <div>
                <h2 className="font-display text-2xl text-[var(--ivory)]">{t('academy.conceptGraph.title')}</h2>
                <p className="text-sm text-[var(--ivory-dim)] mt-0.5">
                  {t('academy.conceptGraph.subtitle')}
                </p>
              </div>
            </div>
          </div>
        </motion.section>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...transitionStandard, delay: 0.1 }}
          className="grid grid-cols-1 sm:grid-cols-3 gap-3"
        >
          <div className="rounded-lg bg-[var(--walnut-raised)] border border-[var(--walnut-border)] p-4 text-center">
            <div className="flex items-center justify-center gap-1.5 mb-1">
              <BookOpen size={16} className="text-[var(--poker-success)]" />
              <span className="font-numeric text-2xl text-[var(--poker-success)]">{completedCount}</span>
            </div>
            <p className="text-xs text-[var(--ivory-muted)]">{t('academy.conceptGraph.learned')}</p>
          </div>
          <div className="rounded-lg bg-[var(--walnut-raised)] border border-[var(--walnut-border)] p-4 text-center">
            <div className="flex items-center justify-center gap-1.5 mb-1">
              <Lock size={16} className="text-[var(--ivory-dim)]" />
              <span className="font-numeric text-2xl text-[var(--ivory-dim)]">{remainingCount}</span>
            </div>
            <p className="text-xs text-[var(--ivory-muted)]">{t('academy.conceptGraph.notLearned')}</p>
          </div>
          <div className="rounded-lg bg-[var(--walnut-raised)] border border-[var(--walnut-border)] p-4 text-center">
            <div className="flex items-center justify-center gap-1.5 mb-1">
              <Brain size={16} className="text-[var(--brass-bright)]" />
              <span className="font-numeric text-2xl text-[var(--brass-bright)]">{totalLessons}</span>
            </div>
            <p className="text-xs text-[var(--ivory-muted)]">{t('academy.conceptGraph.totalCourses')}</p>
          </div>
        </motion.div>

        {/* Concept Graph */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...transitionStandard, delay: 0.2 }}
          className="panel p-4 md:p-6"
        >
          <ConceptGraph onNodeClick={handleNodeClick} />
        </motion.section>

        {/* Tips */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ ...transitionStandard, delay: 0.3 }}
          className="text-center text-xs text-[var(--ivory-dim)] pb-2"
        >
          {t('academy.conceptGraph.hint')}
        </motion.div>

        {/* Concept Nodes - 跨模块概念关联 */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...transitionStandard, delay: 0.35 }}
          className="panel p-4 md:p-6"
        >
          <div className="flex items-center gap-2 mb-4">
            <Link2 size={16} className="text-[var(--brass-bright)]" />
            <h2 className="font-display text-[16px] text-[var(--ivory)]">{t('academy.conceptGraph.coreConcepts')}</h2>
          </div>
          <p className="text-xs text-[var(--ivory-muted)] mb-4">
            {t('academy.conceptGraph.coreConceptsDesc')}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
            {CONCEPT_NODES.map((concept) => {
              const categoryColors: Record<string, string> = {
                fundamental: 'bg-[var(--poker-success-bg)] border-[var(--poker-success)]/30 text-[var(--poker-success)]',
                mathematical: 'bg-[var(--poker-info-bg)] border-[var(--poker-info)]/30 text-[var(--poker-info)]',
                strategic: 'bg-[var(--poker-indigo)]/15 border-[var(--poker-indigo)]/40 text-[var(--poker-indigo-bright)]',
                psychological: 'bg-[var(--poker-terra)]/15 border-[var(--poker-terra)]/40 text-[var(--poker-terra-bright)]',
              };
              const colorClass = categoryColors[concept.category] ?? categoryColors.fundamental;
              const relatedLessonExists = concept.relatedLessons[0];
              const chapterId = getConceptChapterLink(concept.id);
              const chapterTitleKey = chapterId ? `theory.chapterTitle.${chapterId}` : undefined;
              const resolvedChapterTitle = chapterTitleKey ? t(chapterTitleKey) : undefined;
              // 理论章标题命名空间未加载时降级为 id，绝不把裸 key 渲染给学员。
              const chapterTitle =
                chapterId && resolvedChapterTitle !== chapterTitleKey ? resolvedChapterTitle : chapterId;

              return (
                <div
                  key={concept.id}
                  className={`flex flex-col rounded-md border transition-all hover:-translate-y-0.5 hover:shadow-md ${colorClass}`}
                >
                  <Button
                    variant="bare"
                    onClick={() => {
                      if (relatedLessonExists) {
                        handleNodeClick(relatedLessonExists);
                      }
                    }}
                    className="flex-1 text-left px-3 pt-2.5 pb-2"
                  >
                    <div className="text-xs font-semibold mb-0.5">{resolveConceptName(t, concept)}</div>
                    <div className="text-[11px] opacity-70 leading-snug">{resolveConceptDescription(t, concept)}</div>
                    {concept.relatedModules.length > 0 && (
                      <div className="flex gap-1 mt-1.5 flex-wrap">
                        {concept.relatedModules.map((mod) => (
                          <span key={mod} className="text-[11px] px-1.5 py-0.5 rounded bg-[var(--room-inset)]">
                            {mod === 'pot-odds' ? t('academy.conceptGraph.moduleOdds') : mod === 'range-trainer' ? t('academy.conceptGraph.moduleRange') : mod === 'gto-simulator' ? t('academy.conceptGraph.moduleGto') : t('academy.conceptGraph.moduleReview')}
                          </span>
                        ))}
                      </div>
                    )}
                  </Button>
                  <div className="border-t border-[var(--walnut-border)] px-3 py-2">
                    {chapterId ? (
                      <Button
                        variant="link"
                        size="sm"
                        onClick={() => handleChapterClick(chapterId)}
                        className="w-full min-h-0 justify-start whitespace-normal px-0 py-0 text-left text-[11px] font-normal leading-snug underline underline-offset-2"
                      >
                        {t('academy.conceptGraph.theoryChapterLink', { title: chapterTitle })}
                      </Button>
                    ) : (
                      <span className="text-[11px] leading-snug opacity-60">
                        {t('academy.conceptGraph.theoryChapterUncovered')}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </motion.section>
      </div>
    </div>
  );
}
