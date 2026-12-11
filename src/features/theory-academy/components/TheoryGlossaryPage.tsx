import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ComponentSkeleton } from '@/shared/components/feedback/LoadingState';
import { useTheoryContentBundle } from '../hooks/useTheoryContentBundle';
import { TheoryGlossary } from './TheoryGlossary';
import { getTheoryGlossaryTerms } from './theoryOptionalSources';
import { TheoryToolPageShell } from './TheoryToolPageShell';

export default function TheoryGlossaryPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const contentReady = useTheoryContentBundle('glossary');
  return (
    <TheoryToolPageShell backLabel={t('nav.backToTheoryMap')} onBack={() => navigate('/theory')}>
      {contentReady ? <TheoryGlossary terms={getTheoryGlossaryTerms()} /> : <ComponentSkeleton />}
    </TheoryToolPageShell>
  );
}
