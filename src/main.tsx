import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@/styles/globals.css'
import '@/i18n/config'
import { APP_VERSION } from '@/shared/constants/app'
import { setLearningArchiveProviderLoader } from '@/shared/stores/learningArchiveRegistry'
import App from './App'

// 启动引导：
// - progress：hydration 完成后后台加载 IndexedDB records + 事件总线订阅 + 成就检查 debounce
// - 三学院 bootstrap：后台注册 achievement & curriculum 数据源 + initial ELO sync
// 首屏只等待 persist hydration（localStorage 同步层）；records 与数据源就绪后经
// store 订阅 / useAcademyDataSource 的 late-registration 自愈触发重渲染。
import { initProgressStore, waitForProgressHydration } from '@/features/progress/store.bootstrap'
import { installWoodTexture } from '@/app/woodTexture';
import { setupServiceWorkerUpdates } from '@/app/serviceWorkerUpdate';

/** 三个 feature 引导同时承担成就 / 数据源 / 学习档案 provider 注册；按需加载可避免设置页深链竞态。 */
function loadFeatureBootstraps(): Promise<unknown[]> {
  return Promise.all([
    import('@/features/strategy-academy/store.bootstrap'),
    import('@/features/puzzle-trainer/store.bootstrap'),
    import('@/features/theory-academy/store.bootstrap'),
  ]);
}

setLearningArchiveProviderLoader(loadFeatureBootstraps);

// 兜底：hydration 回调若因存储异常不触发，3 秒后仍渲染应用，避免永久白屏。
async function bootstrapAndRender() {
  // 后台任务与 hydration 并行启动，不阻塞首屏
  void initProgressStore().catch((err: unknown) => {
    console.error('[bootstrap] Progress init failed:', err);
  });
  void loadFeatureBootstraps().catch((err: unknown) => {
    console.error('[bootstrap] Feature data sources failed:', err);
  });

  try {
    await Promise.race([
      waitForProgressHydration(),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('[bootstrap] HydrationTimeout')), 3000),
      ),
    ]);
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
  } catch (err) {
    // 无论何种异常都渲染应用（可能某些功能不可用），避免白屏
    console.error('[bootstrap] Failed or timed out, rendering anyway:', err);
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <div className="bootstrap-error">
          <h1>平台初始化异常</h1>
          <p>进度数据可能不完整，刷新页面重试。</p>
        </div>
        <App />
      </StrictMode>,
    );
  }
}

// 牌室木纹：把程序化无缝胡桃木瓦片写进 --wood-h / --wood-v（幂等；失败保留 CSS 渐变回退）
installWoodTexture();

// 启动 Bootstrap + 渲染（含 Service Worker 延迟注册）
bootstrapAndRender();

// Register Service Worker（延迟到 bootstrap 后，避免并行竞态）
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const swUrl = import.meta.env.BASE_URL + 'sw.js?v=' + APP_VERSION;
    navigator.serviceWorker
      .register(swUrl)
      .then((registration) => {
        setupServiceWorkerUpdates(registration);
      })
      .catch((error: unknown) => {
        // 注册失败时离线能力不可用，但应用仍可正常在线使用
        console.error('[bootstrap] Service worker registration failed', swUrl, APP_VERSION, error);
      });
  });
}
