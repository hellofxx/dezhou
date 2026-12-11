import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ComponentSkeleton } from '@/shared/components/feedback/LoadingState';
import { useTheoryContentBundle } from '../hooks/useTheoryContentBundle';
import { TheorySearch } from './TheorySearch';
import { TheoryToolPageShell } from './TheoryToolPageShell';

export default function TheorySearchPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const contentReady = useTheoryContentBundle('glossary');
  return (
    <TheoryToolPageShell backLabel={t('nav.backToTheoryMap')} onBack={() => navigate('/theory')}>
      {contentReady ? <TheorySearch /> : <ComponentSkeleton />}
    </TheoryToolPageShell>
  );
}
