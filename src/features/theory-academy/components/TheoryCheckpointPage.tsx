import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { TheoryCheckpoint } from './TheoryCheckpoint';
import { TheoryToolPageShell } from './TheoryToolPageShell';

export default function TheoryCheckpointPage() {
  const { t } = useTranslation();
  const { levelId } = useParams<{ levelId: string }>();
  const navigate = useNavigate();
  if (!levelId) return <Navigate to="/theory" replace />;
  return (
    <TheoryToolPageShell backLabel={t('nav.backToTheoryMap')} onBack={() => navigate('/theory')}>
      <TheoryCheckpoint levelId={levelId} onExit={() => navigate('/theory')} />
    </TheoryToolPageShell>
  );
}
