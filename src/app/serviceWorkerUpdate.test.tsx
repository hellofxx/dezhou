/**
 * Service Worker 更新提示：只在已有 controller 时提示；用户确认才 SKIP_WAITING；
 * controllerchange 后仅刷新一次，online / 可见性恢复时按节流窗检查更新。
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const toastMock = vi.hoisted(() => ({
  info: vi.fn(),
  error: vi.fn(),
}));

vi.mock('@/shared/components/ui/toast', () => ({ toast: toastMock }));

import i18n from '@/i18n/config';
import {
  SW_UPDATE_CHECK_INTERVAL_MS,
  SW_UPDATE_MESSAGE,
  setupServiceWorkerUpdates,
} from './serviceWorkerUpdate';

class FakeWorker extends EventTarget {
  state: ServiceWorkerState;
  postMessage = vi.fn();

  constructor(state: ServiceWorkerState = 'installed') {
    super();
    this.state = state;
  }

  becomeInstalled() {
    this.state = 'installed';
    this.dispatchEvent(new Event('statechange'));
  }
}

class FakeRegistration extends EventTarget {
  waiting: FakeWorker | null = null;
  installing: FakeWorker | null = null;
  update = vi.fn((): Promise<unknown> => Promise.resolve(this));
}

class FakeContainer extends EventTarget {
  controller: FakeWorker | null = null;
  register = vi.fn();
}

interface UpdateToastOptions {
  id?: string;
  duration?: number;
  action?: { label: string; onClick: () => void };
  cancel?: { label?: string };
}

function infoOptions(callIndex = 0): UpdateToastOptions {
  return toastMock.info.mock.calls[callIndex]?.[1] as UpdateToastOptions;
}

describe('setupServiceWorkerUpdates', () => {
  let container: FakeContainer;
  let visibilityState: DocumentVisibilityState;
  let serviceWorkerDescriptor: PropertyDescriptor | undefined;
  const visibilityDescriptor = Object.getOwnPropertyDescriptor(document, 'visibilityState');
  let consoleError: ReturnType<typeof vi.spyOn>;
  let consoleWarn: ReturnType<typeof vi.spyOn>;
  let dispose: (() => void) | null = null;

  beforeAll(() => {
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => visibilityState,
    });
  });

  afterAll(() => {
    if (visibilityDescriptor) {
      Object.defineProperty(document, 'visibilityState', visibilityDescriptor);
    } else {
      delete (document as unknown as Record<string, unknown>).visibilityState;
    }
  });

  beforeEach(() => {
    visibilityState = 'visible';
    container = new FakeContainer();
    serviceWorkerDescriptor = Object.getOwnPropertyDescriptor(navigator, 'serviceWorker');
    Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: container });
    toastMock.info.mockReset();
    toastMock.error.mockReset();
    consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    dispose?.();
    dispose = null;
    if (serviceWorkerDescriptor) {
      Object.defineProperty(navigator, 'serviceWorker', serviceWorkerDescriptor);
    } else {
      delete (navigator as unknown as Record<string, unknown>).serviceWorker;
    }
    vi.restoreAllMocks();
  });

  function start(registration: FakeRegistration, reload = vi.fn(), now = () => 0) {
    dispose = setupServiceWorkerUpdates(registration as unknown as ServiceWorkerRegistration, {
      reload,
      now,
    });
    return { reload };
  }

  it('已有 controller 且存在等待中 worker：展示提示，用户确认后才激活并刷新一次', () => {
    const registration = new FakeRegistration();
    const waiting = new FakeWorker('installed');
    registration.waiting = waiting;
    container.controller = new FakeWorker('activated');
    const { reload } = start(registration);

    expect(toastMock.info).toHaveBeenCalledTimes(1);
    expect(toastMock.info.mock.calls[0]?.[0]).toBe(i18n.t('common.update.available'));
    const options = infoOptions();
    expect(options.id).toBe('sw-update');
    expect(options.duration).toBe(Infinity);
    expect(options.action?.label).toBe(i18n.t('common.update.reload'));
    expect(options.cancel?.label).toBe(i18n.t('common.update.later'));

    // 未确认前其他 tab 触发的 controllerchange 不应刷新本页
    container.dispatchEvent(new Event('controllerchange'));
    expect(reload).not.toHaveBeenCalled();

    options.action?.onClick();
    expect(waiting.postMessage).toHaveBeenCalledWith({ type: SW_UPDATE_MESSAGE });
    expect(SW_UPDATE_MESSAGE).toBe('SKIP_WAITING');

    container.dispatchEvent(new Event('controllerchange'));
    container.dispatchEvent(new Event('controllerchange'));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('首次安装没有 controller 时不提示更新', () => {
    const registration = new FakeRegistration();
    registration.waiting = new FakeWorker('installed');
    container.controller = null;
    start(registration);
    expect(toastMock.info).not.toHaveBeenCalled();
  });

  it('updatefound 后 installing worker 变为 installed 才提示，同一 worker 不重复提示', () => {
    const registration = new FakeRegistration();
    container.controller = new FakeWorker('activated');
    start(registration);

    const installing = new FakeWorker('installing');
    registration.installing = installing;
    registration.dispatchEvent(new Event('updatefound'));
    expect(toastMock.info).not.toHaveBeenCalled();

    installing.becomeInstalled();
    expect(toastMock.info).toHaveBeenCalledTimes(1);
    installing.becomeInstalled();
    expect(toastMock.info).toHaveBeenCalledTimes(1);
  });

  it('postMessage 失败：提示失败、记录错误且不因 controllerchange 刷新', () => {
    const registration = new FakeRegistration();
    const waiting = new FakeWorker('installed');
    waiting.postMessage.mockImplementation(() => {
      throw new Error('worker redundant');
    });
    registration.waiting = waiting;
    container.controller = new FakeWorker('activated');
    const { reload } = start(registration);

    infoOptions().action?.onClick();
    expect(toastMock.error).toHaveBeenCalledWith(i18n.t('common.update.failed'), {
      id: 'sw-update',
    });
    expect(consoleError).toHaveBeenCalledWith(
      '[service-worker] Failed to request activation',
      expect.any(Error),
    );

    container.dispatchEvent(new Event('controllerchange'));
    expect(reload).not.toHaveBeenCalled();
  });

  it('online / 可见性恢复按 30 分钟窗节流 update，隐藏时跳过', () => {
    const registration = new FakeRegistration();
    container.controller = new FakeWorker('activated');
    let now = 0;
    const { reload } = start(registration, vi.fn(), () => now);

    // 注册完成时已检查过，节流窗内不重复 update
    window.dispatchEvent(new Event('online'));
    expect(registration.update).not.toHaveBeenCalled();

    now = SW_UPDATE_CHECK_INTERVAL_MS;
    window.dispatchEvent(new Event('online'));
    expect(registration.update).toHaveBeenCalledTimes(1);
    window.dispatchEvent(new Event('online'));
    expect(registration.update).toHaveBeenCalledTimes(1);

    visibilityState = 'hidden';
    now += SW_UPDATE_CHECK_INTERVAL_MS;
    document.dispatchEvent(new Event('visibilitychange'));
    expect(registration.update).toHaveBeenCalledTimes(1);

    visibilityState = 'visible';
    document.dispatchEvent(new Event('visibilitychange'));
    expect(registration.update).toHaveBeenCalledTimes(2);

    now += SW_UPDATE_CHECK_INTERVAL_MS;
    window.dispatchEvent(new Event('online'));
    expect(registration.update).toHaveBeenCalledTimes(3);
    expect(reload).not.toHaveBeenCalled();
  });

  it('后台更新检查失败只告警；cleanup 后不再检查', async () => {
    const registration = new FakeRegistration();
    container.controller = new FakeWorker('activated');
    registration.update.mockRejectedValueOnce(new Error('offline'));
    let now = 0;
    start(registration, vi.fn(), () => now);

    now = SW_UPDATE_CHECK_INTERVAL_MS;
    window.dispatchEvent(new Event('online'));
    await vi.waitFor(() => {
      expect(consoleWarn).toHaveBeenCalledWith('[service-worker] Update check failed', expect.any(Error));
    });

    dispose?.();
    dispose = null;
    now += SW_UPDATE_CHECK_INTERVAL_MS;
    window.dispatchEvent(new Event('online'));
    document.dispatchEvent(new Event('visibilitychange'));
    expect(registration.update).toHaveBeenCalledTimes(1);
  });
});
