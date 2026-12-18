import i18n from '@/i18n/config';
import { toast } from '@/shared/components/ui/toast';

export const SW_UPDATE_MESSAGE = 'SKIP_WAITING';
export const SW_UPDATE_CHECK_INTERVAL_MS = 30 * 60 * 1000;

const UPDATE_TOAST_ID = 'sw-update';

export interface ServiceWorkerUpdateOptions {
  reload?: () => void;
  now?: () => number;
}

function isInstalled(worker: ServiceWorker | null): worker is ServiceWorker {
  return worker !== null && worker.state === 'installed';
}

/**
 * 监听等待中的新 Service Worker，用户确认后才让其接管并刷新页面。
 * 不自动 skipWaiting / clients.claim：旧标签页可能仍会懒加载旧 chunk，
 * 必须由用户主动选择更新时机。返回 cleanup 以便卸载监听。
 */
export function setupServiceWorkerUpdates(
  registration: ServiceWorkerRegistration,
  options: ServiceWorkerUpdateOptions = {},
): () => void {
  const container = navigator.serviceWorker;
  const reload = options.reload ?? (() => window.location.reload());
  const now = options.now ?? (() => Date.now());
  let lastUpdateCheckAt = now();
  let promptedWorker: ServiceWorker | null = null;
  let reloadPending = false;
  let reloaded = false;
  let disposed = false;
  const watchedWorkers = new Set<ServiceWorker>();

  const reloadOnce = () => {
    if (reloaded) return;
    reloaded = true;
    reload();
  };

  const handleControllerChange = () => {
    // 仅在用户明确确认本页的更新后刷新；其他标签页触发激活时不要打断当前输入。
    if (reloadPending) reloadOnce();
  };

  const activate = (worker: ServiceWorker) => {
    try {
      reloadPending = true;
      worker.postMessage({ type: SW_UPDATE_MESSAGE });
    } catch (error) {
      reloadPending = false;
      promptedWorker = null;
      console.error('[service-worker] Failed to request activation', error);
      toast.error(i18n.t('common.update.failed'), { id: UPDATE_TOAST_ID });
    }
  };

  const promptUpdate = (worker: ServiceWorker) => {
    if (disposed || !isInstalled(worker) || promptedWorker === worker) return;
    // 首次安装没有旧 controller，不需要提示「更新」；新 worker 会在下次导航接管。
    if (!container.controller) return;
    promptedWorker = worker;
    toast.info(i18n.t('common.update.available'), {
      id: UPDATE_TOAST_ID,
      duration: Infinity,
      action: { label: i18n.t('common.update.reload'), onClick: () => activate(worker) },
      cancel: { label: i18n.t('common.update.later'), onClick: () => {} },
    });
  };

  const watchWorker = (worker: ServiceWorker | null) => {
    if (!worker || watchedWorkers.has(worker)) return;
    watchedWorkers.add(worker);
    if (worker.state === 'installed') {
      promptUpdate(worker);
      return;
    }
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed') promptUpdate(worker);
    });
  };

  const handleUpdateFound = () => watchWorker(registration.installing);

  const checkForUpdate = () => {
    if (disposed) return;
    const at = now();
    if (at - lastUpdateCheckAt < SW_UPDATE_CHECK_INTERVAL_MS) return;
    lastUpdateCheckAt = at;
    void registration.update().catch((error: unknown) => {
      console.warn('[service-worker] Update check failed', error);
    });
  };

  const handleOnline = () => checkForUpdate();
  const handleVisibilityChange = () => {
    if (document.visibilityState === 'visible') checkForUpdate();
  };

  registration.addEventListener('updatefound', handleUpdateFound);
  container.addEventListener('controllerchange', handleControllerChange);
  window.addEventListener('online', handleOnline);
  document.addEventListener('visibilitychange', handleVisibilityChange);
  watchWorker(registration.waiting);
  watchWorker(registration.installing);

  return () => {
    disposed = true;
    registration.removeEventListener('updatefound', handleUpdateFound);
    container.removeEventListener('controllerchange', handleControllerChange);
    window.removeEventListener('online', handleOnline);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
  };
}
