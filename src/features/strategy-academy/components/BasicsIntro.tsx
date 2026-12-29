import { useState, useMemo, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { PageSkeleton } from '@/shared/components/feedback/LoadingState';
import {
  ChevronLeft,
  ChevronRight,
  Search,
  CircleCheck,
  Lightbulb,
  Target,
  Layers,
  Coins,
  Armchair,
  Trophy,
  BookOpen,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/shared/utils/cn';
import { Button } from '@/shared/components/ui/button';
import { BackLink } from '@/shared/components/layout/BackLink';
import { transitionStandard } from '@/shared/utils/motion';
import { resolveCourseBack } from '@/shared/utils/courseBack';
import { useAcademyStore } from '../store';
import { useAcademyCourseI18n } from '../hooks/useAcademyCourseI18n';
import { BASICS_STEPS, GLOSSARY_TERMS } from '../data/basicsContent';
import { resolveBasicsStepTitle } from '../utils/titleKeys';
import { basicsContentKey, resolveTerm } from '../utils/contentKeys';
import type { BasicsStepIcon, LessonSection, Term } from '../types';
import { Input } from '@/shared/components/ui/input';

const CATEGORY_TABS = [
  { key: 'basic', labelKey: 'academy.basicsIntro.categoryBasic' },
  { key: 'hand', labelKey: 'academy.basicsIntro.categoryHand' },
  { key: 'action', labelKey: 'academy.basicsIntro.categoryAction' },
  { key: 'strategy', labelKey: 'academy.basicsIntro.categoryStrategy' },
] as const;

/** 步骤图标语义名 → Lucide 组件（数据层不存 emoji，语义色由调用处 className 决定） */
const STEP_ICONS: Record<BasicsStepIcon, LucideIcon> = {
  target: Target,
  handRanking: Layers,
  betAction: Coins,
  position: Armchair,
  pot: Trophy,
  glossary: BookOpen,
};

function StepIcon({ name, size, className }: { name: BasicsStepIcon; size: number; className?: string }) {
  const Icon = STEP_ICONS[name] ?? Lightbulb;
  return <Icon size={size} className={className} aria-hidden="true" />;
}

export default function BasicsIntro() {
  const navigate = useNavigate();
  const location = useLocation();
  const back = resolveCourseBack(location.state);
  const { t } = useTranslation();
  const { basicsProgress, updateBasicsStep, completeBasics } = useAcademyStore();
  const [currentStep, setCurrentStep] = useState(basicsProgress.currentStep);
  const [showCompletion, setShowCompletion] = useState(false);
  const [countdown, setCountdown] = useState(3);
  const contentReady = useAcademyCourseI18n(['basics']);

  const totalSteps = BASICS_STEPS.length;
  const step = BASICS_STEPS[currentStep]!;
  const isLastStep = currentStep === totalSteps - 1;
  const isGlossaryStep = step.id === 'basics-glossary';

  const goNext = () => {
    if (isLastStep) {
      handleComplete();
      return;
    }
    const next = currentStep + 1;
    setCurrentStep(next);
    updateBasicsStep(next);
  };

  const goPrev = () => {
    if (currentStep === 0) return;
    const prev = currentStep - 1;
    setCurrentStep(prev);
    updateBasicsStep(prev);
  };

  const handleComplete = () => {
    completeBasics();
    setShowCompletion(true);
  };

  useEffect(() => {
    if (!showCompletion) return;
    if (countdown <= 0) {
      navigate('/lesson/l1-basics', { state: location.state });
      return;
    }
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [showCompletion, countdown, navigate, location.state]);

  if (!contentReady) {
    return (
      <div className="py-6">
        <PageSkeleton />
      </div>
    );
  }

  return (
    <div className="h-full overflow-auto">
      {/* 阅读列宽：正文收窄到 768px（约 65ch），页头/步骤条同列以保持层次 */}
      <div className="py-6 flex flex-col min-h-full w-full max-w-3xl mx-auto">
        {/* 保留进入来源：地图 / 轨道来的仍回原地图，缺失时课程目录兜底；完成后带上同一状态进入首课 */}
        <BackLink to={back.to} label={t(back.labelKey)} className="mb-4" />

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <p className="text-2xs uppercase tracking-[0.22em] text-[var(--brass-text)] font-medium mb-1">
            Poker Basics
          </p>
          <h2 className="font-display text-[22px] md:text-[24px] text-[var(--ivory)] mb-3">
            {t('academy.basicsIntro.title')}
          </h2>
          {/* Progress bar */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-1.5 rounded-full bg-[var(--walnut-raised)] overflow-hidden">
              <motion.div
                className="h-full rounded-full bg-[var(--brass-bright)]"
                initial={{ width: 0 }}
                animate={{ width: `${((currentStep + 1) / totalSteps) * 100}%` }}
                transition={transitionStandard}
              />
            </div>
            <span className="text-xs text-[var(--ivory-muted)] font-numeric shrink-0">
              {t('academy.basicsIntro.stepProgress', { current: currentStep + 1, total: totalSteps })}
            </span>
          </div>
        </motion.div>

        {/* 移动端步骤点仅图标：在步骤条下方显式给出当前步骤名，避免当前位置不可读 */}
        <p className="mb-2 text-xs text-[var(--brass-bright)] md:hidden" aria-live="polite">
          {t('academy.basicsIntro.currentStep', { title: resolveBasicsStepTitle(t, step) })}
        </p>

        {/* Step indicator dots */}
        <div className="flex items-center gap-1.5 mb-6">
          {BASICS_STEPS.map((s, i) => (
            <Button variant="bare"
              key={s.id}
              onClick={() => { setCurrentStep(i); updateBasicsStep(i); }}
              aria-label={resolveBasicsStepTitle(t, s)}
              aria-current={i === currentStep ? 'step' : undefined}
              className={cn(
                'flex items-center justify-center gap-1 px-2 py-1 rounded text-[11px] transition-colors max-md:min-h-11 max-md:min-w-11',
                i === currentStep
                  ? 'bg-[var(--brass-bright)]/15 text-[var(--brass-bright)]'
                  : i < currentStep
                    ? 'text-[var(--ivory-dim)] hover:text-[var(--ivory)]'
                    : 'text-[var(--ivory-muted)] hover:text-[var(--ivory-dim)]'
              )}
            >
              <StepIcon name={s.icon} size={14} className="shrink-0" />
              <span className="hidden md:inline">{resolveBasicsStepTitle(t, s)}</span>
            </Button>
          ))}
        </div>

        {/* Content area */}
        <AnimatePresence mode="wait">
          <motion.div
            key={step.id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={transitionStandard}
            className="flex-1"
          >
            <div className="panel p-5 md:p-6">
              <div className="flex items-center gap-2 mb-4">
                <StepIcon name={step.icon} size={20} className="shrink-0 text-[var(--brass-bright)]" />
                <h2 className="font-display text-lg text-[var(--ivory)]">{resolveBasicsStepTitle(t, step)}</h2>
              </div>

              {/* Render lesson sections */}
              <div className="space-y-3">
                {step.content.map((section, i) => (
                  <SectionRenderer key={i} section={section} contentKey={basicsContentKey(step.id, i)} />
                ))}
              </div>

              {/* Glossary special UI */}
              {isGlossaryStep && <GlossaryGrid />}
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Bottom navigation */}
        <div className="flex items-center justify-between mt-6 pt-4 border-t border-[var(--walnut-border)]">
          <Button
            variant="quiet"
            onClick={goPrev}
            disabled={currentStep === 0}
            className="gap-1.5 px-4 py-2 text-sm"
          >
            <ChevronLeft size={16} />
            {t('academy.basicsIntro.prev')}
          </Button>

          <Button
            variant={isLastStep ? 'default' : 'secondary'}
            onClick={goNext}
            className="gap-1.5 px-5 py-2 text-sm"
          >
            {isLastStep ? t('academy.basicsIntro.finish') : t('academy.basicsIntro.next')}
            {!isLastStep && <ChevronRight size={16} />}
            {isLastStep && <CircleCheck size={16} />}
          </Button>
        </div>
      </div>

      {/* Completion overlay */}
      <AnimatePresence>
        {showCompletion && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--surface-overlay)] backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', damping: 15, stiffness: 300 }}
              className="text-center"
            >
              <CircleCheck size={48}
                className="mx-auto mb-4 text-[var(--poker-success)]"
                aria-hidden="true"
              />
              <h2 className="font-display text-2xl text-[var(--ivory)] mb-2">
                {t('academy.basicsIntro.completionTitle')}
              </h2>
              <p className="text-[var(--ivory-dim)] text-sm">
                {t('academy.basicsIntro.completionRedirect', { countdown })}
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Renders a single LessonSection（contentKey 传入时走 key 优先，fallback 数据层原文） */
function SectionRenderer({ section, contentKey }: { section: LessonSection; contentKey?: string }) {
  const { t } = useTranslation();
  const content = contentKey ? t(contentKey, { defaultValue: section.content }) : section.content;
  switch (section.type) {
    case 'heading':
      return (
        <h3 className="font-display text-[15px] text-[var(--brass-bright)] mt-4 first:mt-0">
          {content}
        </h3>
      );
    case 'text':
      return (
        <p className="content-copy">
          {content}
        </p>
      );
    case 'key-point':
      return (
        <div className="flex items-start gap-2 rounded-md border border-[var(--brass-bright)]/30 bg-[var(--brass-bright)]/5 px-4 py-3 text-sm text-[var(--ivory)]">
          <Lightbulb size={16}
            className="mt-0.5 shrink-0 text-[var(--brass-bright)]"
            aria-hidden="true"
          />
          <span>{content}</span>
        </div>
      );
    case 'highlight':
      return (
        <div className="rounded-md border-l-2 border-[var(--brass-bright)] bg-[var(--walnut-raised)]/50 px-4 py-3 text-sm text-[var(--ivory-dim)]">
          {content}
        </div>
      );
    case 'example':
      return (
        <pre className="rounded-md bg-[var(--felt-deep)]/60 border border-[var(--walnut-border)] px-4 py-3 text-xs text-[var(--ivory-dim)] leading-relaxed whitespace-pre-line overflow-x-auto font-mono">
          {content}
        </pre>
      );
    case 'pro-tip':
      return (
        <div className="flex items-start gap-2 rounded-md bg-[var(--poker-success-bg)] border border-[var(--poker-success)]/30 px-4 py-3 text-sm text-[var(--poker-success)]/90">
          <Target size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{content}</span>
        </div>
      );
    default:
      return (
        <p className="text-sm text-[var(--ivory-dim)]">{content}</p>
      );
  }
}

/** Glossary grid with search and category tabs */
function GlossaryGrid() {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<string>('basic');

  const filteredTerms = useMemo(() => {
    let terms = GLOSSARY_TERMS.filter((t) => t.category === activeTab);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      terms = GLOSSARY_TERMS.filter(
        (t) =>
          t.english.toLowerCase().includes(q) ||
          t.chinese.includes(q) ||
          t.explanation.includes(q)
      );
    }
    return terms;
  }, [search, activeTab]);

  return (
    <div className="mt-6 border-t border-[var(--walnut-border)] pt-5">
      {/* Search */}
      <div className="relative mb-4">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ivory-muted)]" aria-hidden="true" />
        <Input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label={t('academy.basicsIntro.searchLabel')}
          placeholder={t('academy.basicsIntro.searchPlaceholder')}
          className="w-full pl-9 pr-4 py-2 rounded-md bg-[var(--felt-deep)]/60 border border-[var(--walnut-border)] text-sm text-[var(--ivory)] placeholder:text-[var(--ivory-muted)] focus:outline-none focus:border-[var(--brass-bright)]/50 transition-colors"
        />
      </div>

      {/* Category tabs */}
      <div className="flex gap-1 mb-4">
        {CATEGORY_TABS.map((tab) => (
          <Button variant="bare"
            key={tab.key}
            onClick={() => { setActiveTab(tab.key); setSearch(''); }}
            className={cn(
              'px-3 py-1.5 rounded-md text-xs font-medium transition-colors',
              activeTab === tab.key && !search
                ? 'bg-[var(--brass-bright)]/15 text-[var(--brass-bright)]'
                : 'text-[var(--ivory-muted)] hover:text-[var(--ivory-dim)] hover:bg-[var(--walnut-raised)]/50'
            )}
          >
            {t(tab.labelKey)}
          </Button>
        ))}
      </div>

      {/* Term cards grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {filteredTerms.map((term) => (
          <TermCard key={term.id} term={term} />
        ))}
      </div>

      {filteredTerms.length === 0 && (
        <p className="text-center text-sm text-[var(--ivory-muted)] py-6">
          {t('academy.basicsIntro.noTermsFound')}
        </p>
      )}
    </div>
  );
}

function TermCard({ term }: { term: Term }) {
  const { t } = useTranslation();
  const resolved = resolveTerm(t, term);
  return (
    <div className="rounded-md border border-[var(--walnut-border)] bg-[var(--felt-deep)]/40 px-3.5 py-3 transition-all hover:border-[var(--brass-bright)]/40 hover:-translate-y-0.5 hover:shadow-md">
      <div className="text-sm font-semibold text-[var(--ivory)]">{resolved.english}</div>
      <div className="text-xs text-[var(--brass-bright)] mb-1">{resolved.chinese}</div>
      <div className="text-[11px] text-[var(--ivory-muted)] leading-snug">{resolved.explanation}</div>
    </div>
  );
}
