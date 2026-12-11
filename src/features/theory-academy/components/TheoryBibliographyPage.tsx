import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ComponentSkeleton } from '@/shared/components/feedback/LoadingState';
import { useTheoryContentBundle } from '../hooks/useTheoryContentBundle';
import { TheoryBibliography } from './TheoryBibliography';
import { getTheoryBibliographyEntries } from './theoryOptionalSources';
import { TheoryToolPageShell } from './TheoryToolPageShell';

export default function TheoryBibliographyPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const contentReady = useTheoryContentBundle('glossary');
  return (
    <TheoryToolPageShell backLabel={t('nav.backToTheoryMap')} onBack={() => navigate('/theory')}>
      {contentReady ? (
        <TheoryBibliography entries={getTheoryBibliographyEntries()} />
      ) : (
        <ComponentSkeleton />
      )}
    </TheoryToolPageShell>
  );
}
