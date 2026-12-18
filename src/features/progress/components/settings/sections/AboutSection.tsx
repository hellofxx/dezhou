import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Copy, HelpCircle, Info } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { toast } from '@/shared/components/ui/toast';
import { APP_VERSION, BUILD_INFO, formatBuildDiagnostics, formatBuildTime } from '@/shared/constants/app';
import { SettingsSection } from '../primitives';

export function AboutSection() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const builtAt = formatBuildTime(BUILD_INFO.builtAt, i18n.language);
  const buildLine = [
    builtAt ? t('nav.updatedAt', { time: builtAt }) : '',
    BUILD_INFO.commitSha ? `commit ${BUILD_INFO.commitSha.slice(0, 7)}` : '',
    BUILD_INFO.runId ? `run ${BUILD_INFO.runId}` : '',
  ].filter(Boolean).join(' · ');

  const handleCopyDiagnostics = async () => {
    try {
      if (typeof navigator.clipboard?.writeText !== 'function') throw new Error('clipboard unavailable');
      await navigator.clipboard.writeText(formatBuildDiagnostics(BUILD_INFO));
      toast.success(t('settings.aboutDiagnosticsCopied'));
    } catch {
      toast.error(t('settings.aboutDiagnosticsCopyFailed'));
    }
  };

  return (
    <SettingsSection
      id="about"
      icon={<Info className="h-4 w-4" />}
      title={t('settings.about', { defaultValue: '关于' })}
      summary={`v${APP_VERSION}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm text-[var(--ivory)]">
            {t('settings.aboutVersion', { defaultValue: '德州扑克训练平台 v{{version}}', version: APP_VERSION })}
          </div>
          <p className="mt-0.5 text-xs text-[var(--ivory-muted)]">
            {t('settings.aboutLocalFirst', {
              defaultValue: '纯本地训练工具：进度与牌局只保存在这台设备上。',
            })}
          </p>
          {buildLine && (
            <p className="mt-0.5 text-xs text-[var(--ivory-dim)] font-numeric">
              {buildLine}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleCopyDiagnostics} className="gap-1">
            <Copy className="h-4 w-4" aria-hidden="true" />
            {t('settings.aboutCopyDiagnostics')}
          </Button>
          <Button variant="outline" size="sm" onClick={() => navigate('/help')} className="gap-1">
            <HelpCircle className="h-4 w-4" aria-hidden="true" />
            {t('settings.helpCenter', { defaultValue: '帮助中心' })}
          </Button>
        </div>
      </div>
    </SettingsSection>
  );
}