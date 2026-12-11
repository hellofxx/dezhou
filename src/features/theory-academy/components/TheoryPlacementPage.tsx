import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { TheoryPlacementTest } from './TheoryPlacementTest';
import { TheoryToolPageShell } from './TheoryToolPageShell';

export default function TheoryPlacementPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <TheoryToolPageShell backLabel={t('nav.backToTheoryMap')} onBack={() => navigate('/theory')}>
      <TheoryPlacementTest onExit={() => navigate('/theory')} />
    </TheoryToolPageShell>
  );
}
