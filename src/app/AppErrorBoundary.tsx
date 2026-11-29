import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { ErrorBoundary } from '@/shared/components/system/ErrorBoundary';

type AppErrorBoundaryProps = Omit<ComponentProps<typeof ErrorBoundary>, 't'>;

/** 平台适配器：把当前 i18n 实例的 t 注入 shared 错误边界。 */
export function AppErrorBoundary(props: AppErrorBoundaryProps) {
  const { t } = useTranslation();
  return <ErrorBoundary {...props} t={t} />;
}
