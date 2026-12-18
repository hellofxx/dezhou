import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { renderSwSource, swPrecachePlugin } from '../../scripts/sw-precache-plugin.ts';
import { spaFallbackPlugin } from '../../scripts/spa-fallback-plugin.ts';

/**
 * Service Worker 全量预缓存守卫（P0-1，ADR-0004）。
 *
 * 保护三组不变式：
 * 1. public/sw.js 模板：两个构建占位符各出现一次；不得自动「跳过等待 / 立即接管」
 *    （部署竞态回归锁），SKIP_WAITING 仅由用户确认后的 message 触发；meta 缓存在
 *    activate 清理排除条件中；fetch 三规则保留。
 * 2. renderSwSource 纯函数：注入无残留、清单可回解析、hash = sha256(排序去重 JSON) 前 8 位、
 *    乱序 / 重复输入结果不变（同版本重部署的缓存名稳定性）。
 * 3. 插件钩子：generateBundle 为 post 对象钩子，排除 .map / sw.js 自身，base 前缀正确，
 *    publicDir 文件补入清单；vite.config.ts 已接线（防静默拆除）。
 *
 * 静态 import 插件文件使其纳入 tsc 程序（tsconfig include 仅 src）。
 * 扫描面自检：模板 ≥80 行、假 bundle ≥5 key、public 扫描 ≥4 文件，路径失效即红。
 */

const SW_TEMPLATE_URL = new URL('../../public/sw.js', import.meta.url);
const PUBLIC_DIR = fileURLToPath(new URL('../../public/', import.meta.url));
const VITE_CONFIG_URL = new URL('../../vite.config.ts', import.meta.url);
const TEMPLATE = readFileSync(SW_TEMPLATE_URL, 'utf8');

const MANIFEST_PLACEHOLDER = 'self.__PRECACHE_MANIFEST__';
const HASH_PLACEHOLDER = 'self.__MANIFEST_HASH__';
/** 从注入后的源码回提取清单 JSON（与模板的 `|| []` 降级写法配对） */
const MANIFEST_LINE_RE = /const PRECACHE_MANIFEST = (\[[\s\S]*?\]) \|\| \[\];/;

function countOccurrences(haystack: string, needle: string): number {
  return haystack.split(needle).length - 1;
}

function extractManifest(source: string): string[] {
  const match = MANIFEST_LINE_RE.exec(source);
  if (!match) throw new Error('注入后的 sw.js 中找不到清单行');
  return JSON.parse(match[1] ?? '[]') as string[];
}

describe('sw.js 模板不变式', () => {
  it('两个构建占位符各出现一次', () => {
    expect(countOccurrences(TEMPLATE, MANIFEST_PLACEHOLDER)).toBe(1);
    expect(countOccurrences(TEMPLATE, HASH_PLACEHOLDER)).toBe(1);
  });

  it('不得立即接管；跳过等待只能由用户确认的 SKIP_WAITING 消息触发', () => {
    // clients.claim 一律禁止；skipWaiting 只允许出现在 message 协议调用点（共 1 处）
    expect(TEMPLATE.includes('clients.' + 'claim')).toBe(false);
    expect(countOccurrences(TEMPLATE, 'self.' + 'skipWaiting()')).toBe(1);
    expect(TEMPLATE.includes("self.addEventListener('message'")).toBe(true);
    expect(TEMPLATE.includes("event.data?.type === 'SKIP_WAITING'")).toBe(true);
  });

  it('缓存名含清单 hash，meta 缓存在清理排除条件中', () => {
    expect(TEMPLATE.includes("'poker-training-' + CACHE_VERSION + '-' + MANIFEST_HASH")).toBe(true);
    expect(TEMPLATE.includes("const META_CACHE = 'poker-training-meta'")).toBe(true);
    expect(TEMPLATE.includes('key !== CACHE_NAME')).toBe(true);
    expect(TEMPLATE.includes('key !== previous')).toBe(true);
    expect(TEMPLATE.includes('key !== META_CACHE')).toBe(true);
  });

  it('install 分批重试且 shell 强制 reload；fetch 三规则保留、导航写缓存前判 response.ok', () => {
    expect(TEMPLATE.includes("cache: 'reload'")).toBe(true);
    expect(TEMPLATE.includes('PRECACHE_BATCH_SIZE = 32')).toBe(true);
    expect(TEMPLATE.includes("event.request.mode === 'navigate'")).toBe(true);
    expect(TEMPLATE.includes("BASE + 'assets/'")).toBe(true);
    expect(TEMPLATE.includes('url.origin !== self.location.origin')).toBe(true);
    expect(TEMPLATE.includes('if (response.ok)')).toBe(true);
  });

  it('install 复用上一版缓存中的哈希资产，且只复用 /assets/ 不可变资产', () => {
    // ADR-0010：发版时同 URL 的内容哈希资产直接拷入新缓存，避免全量重下；
    // public 文件（图标 / manifest.json 等）无 hash，必须重新拉取。
    expect(TEMPLATE.includes("const REUSABLE_PREFIX = BASE + 'assets/';")).toBe(true);
    expect(TEMPLATE.includes('async function reuseFromPrevious(cache, urls)')).toBe(true);
    expect(TEMPLATE.includes('if (!url.startsWith(REUSABLE_PREFIX)) continue;')).toBe(true);
    expect(TEMPLATE.includes('const reused = await reuseFromPrevious(cache, rest);')).toBe(true);
    expect(TEMPLATE.includes('const missing = rest.filter((url) => !reused.has(url));')).toBe(true);
    // 复用不得绕过 shell 强制 reload
    expect(
      TEMPLATE.includes("cache.addAll(STATIC_ASSETS.map((url) => new Request(url, { cache: 'reload' })))"),
    ).toBe(true);
  });

  it('资产匹配必须 ignoreVary（模块请求带 Origin 头而预缓存请求没有，Vary: Origin 下会离线 miss）', () => {
    expect(TEMPLATE.includes('caches.match(event.request, { ignoreVary: true })')).toBe(true);
  });

  it('兜底分支先查预缓存：public/ 下的图标 / manifest.json 等不在 /assets/ 下，不得离线 503', () => {
    // 回归锁：install 已把 public 文件写入预缓存，fetch 的网络失败分支必须能读到它们
    expect(TEMPLATE.includes('async function matchPrecached(request)')).toBe(true);
    expect(TEMPLATE.includes('const precached = await matchPrecached(event.request);')).toBe(true);
    // 兜底必须先于 503 返回（顺序契约：命中预缓存即返回）
    const fallback = TEMPLATE.slice(TEMPLATE.lastIndexOf('Other same-origin GET'));
    expect(fallback.indexOf('matchPrecached(event.request)')).toBeGreaterThan(-1);
    expect(fallback.indexOf('matchPrecached(event.request)')).toBeLessThan(
      fallback.indexOf("new Response('Offline', { status: 503 })"),
    );
  });

  it('导航离线唯一回退 index，Pages 404 不进入 SW 源码或缓存契约', () => {
    expect(TEMPLATE).toContain("const OFFLINE_NAVIGATION_FALLBACK = BASE + 'index.html';");
    expect(TEMPLATE).not.toContain('404.html');
    expect(TEMPLATE).not.toContain("caches.match(BASE + 'index.html'");
  });

  it('扫描面自检：模板 ≥80 行（防路径失效空跑）', () => {
    expect(TEMPLATE.split('\n').length).toBeGreaterThanOrEqual(80);
  });
});

describe('renderSwSource 确定性与注入', () => {
  const urls = ['/dezhou/index.html', '/dezhou/assets/app.js', '/dezhou/manifest.json'];

  it('注入后无占位符残留，清单 JSON 可回解析且为排序去重结果', () => {
    const { source, urls: rendered } = renderSwSource(TEMPLATE, urls);
    expect(source.includes(MANIFEST_PLACEHOLDER)).toBe(false);
    expect(source.includes(HASH_PLACEHOLDER)).toBe(false);
    expect(extractManifest(source)).toEqual([...urls].toSorted());
    expect(rendered).toEqual([...urls].toSorted());
  });

  it('hash = sha256(排序清单 JSON) 前 8 位，并注入 MANIFEST_HASH 行', () => {
    const { source, hash } = renderSwSource(TEMPLATE, urls);
    const expected = createHash('sha256')
      .update(JSON.stringify([...urls].toSorted()))
      .digest('hex')
      .slice(0, 8);
    expect(hash).toBe(expected);
    expect(hash).toMatch(/^[0-9a-f]{8}$/);
    expect(source.includes(`const MANIFEST_HASH = '${hash}' || 'dev';`)).toBe(true);
  });

  it('显式排除 404.html / sw.js / source map，避免 Pages 壳污染离线导航', () => {
    const { source, urls: rendered } = renderSwSource(TEMPLATE, [
      '/dezhou/index.html',
      '/dezhou/404.html',
      '/dezhou/sw.js',
      '/dezhou/assets/app.js.map',
      '/dezhou/assets/app.js',
    ]);
    expect(rendered).toEqual(['/dezhou/assets/app.js', '/dezhou/index.html']);
    expect(extractManifest(source)).toEqual(rendered);
  });

  it('乱序 / 重复输入结果不变（同版本重部署缓存名稳定）', () => {
    const a = renderSwSource(TEMPLATE, ['/dezhou/b.js', '/dezhou/a.js', '/dezhou/a.js']);
    const b = renderSwSource(TEMPLATE, ['/dezhou/a.js', '/dezhou/b.js']);
    expect(a.source).toBe(b.source);
    expect(a.hash).toBe(b.hash);
    expect(a.urls).toEqual(['/dezhou/a.js', '/dezhou/b.js']);
  });
});

describe('swPrecachePlugin 钩子与接线', () => {
  it('vite.config.ts 已注册插件（防静默拆除）', () => {
    const config = readFileSync(VITE_CONFIG_URL, 'utf8');
    expect(config.includes('swPrecachePlugin()')).toBe(true);
    expect(config.includes('./scripts/sw-precache-plugin.ts')).toBe(true);
    expect(config.includes('spaFallbackPlugin()')).toBe(true);
    expect(config.includes('./scripts/spa-fallback-plugin.ts')).toBe(true);
  });

  it('generateBundle(post)：排除 .map / sw.js，base 前缀，public 文件补入清单', () => {
    const plugin = swPrecachePlugin();
    expect(plugin.apply).toBe('build');

    const configResolved = plugin.configResolved;
    if (typeof configResolved !== 'function') throw new Error('configResolved 应为函数钩子');
    type ResolvedConfigArg = Parameters<typeof configResolved>[0];
    configResolved.call({} as ThisParameterType<typeof configResolved>, {
      base: '/dezhou/',
      publicDir: PUBLIC_DIR,
    } as unknown as ResolvedConfigArg);

    const generateBundle = plugin.generateBundle;
    if (!generateBundle || typeof generateBundle === 'function') {
      throw new Error('generateBundle 应为对象钩子');
    }
    expect(generateBundle.order).toBe('post');

    const handler = generateBundle.handler;
    type HandlerContext = ThisParameterType<typeof handler>;
    type OutputOptionsArg = Parameters<typeof handler>[0];
    type BundleArg = Parameters<typeof handler>[1];
    const emitted: { fileName: string; source: string }[] = [];
    const context = {
      emitFile: (file: { type: string; fileName: string; source: string | Uint8Array }) => {
        emitted.push({ fileName: file.fileName, source: String(file.source) });
        return 'sw-ref';
      },
    } as unknown as HandlerContext;
    const fakeBundle = {
      'assets/app.js': {},
      'assets/style.css': {},
      'assets/app.js.map': {},
      'sw.js': {},
      'index.html': {},
      '404.html': {},
    } as unknown as BundleArg;
    // 扫描面自检：假 bundle ≥5 key
    expect(Object.keys(fakeBundle).length).toBeGreaterThanOrEqual(5);

    handler.call(context, {} as OutputOptionsArg, fakeBundle, true);

    expect(emitted).toHaveLength(1);
    expect(emitted[0]?.fileName).toBe('sw.js');
    const source = emitted[0]?.source ?? '';
    expect(source.includes(MANIFEST_PLACEHOLDER)).toBe(false);
    expect(source.includes(HASH_PLACEHOLDER)).toBe(false);
    const manifest = extractManifest(source);
    expect(manifest).toContain('/dezhou/assets/app.js');
    expect(manifest).toContain('/dezhou/assets/style.css');
    expect(manifest).toContain('/dezhou/index.html');
    expect(manifest.some((url) => url.endsWith('.map'))).toBe(false);
    expect(manifest).not.toContain('/dezhou/sw.js');
    expect(manifest).not.toContain('/dezhou/404.html');
    // public 四文件（sw.js 自身排除）
    for (const file of ['cards/back.svg', 'icons/icon-192.svg', 'icons/icon-512.svg', 'manifest.json']) {
      expect(manifest).toContain('/dezhou/' + file);
    }
    // 扫描面自检：public 扫描 ≥4 文件（清单中非 assets / 非 index.html 的部分）
    const publicFiles = manifest.filter(
      (url) => !url.startsWith('/dezhou/assets/') && url !== '/dezhou/index.html',
    );
    expect(publicFiles.length).toBeGreaterThanOrEqual(4);
  });
});

describe('install 预缓存复用行为（沙箱执行 public/sw.js）', () => {
  const MANIFEST = [
    '/dezhou/index.html',
    '/dezhou/assets/app-aaa.js',
    '/dezhou/assets/level1-bbb.js',
    '/dezhou/icons/icon-192.svg',
  ];
  /** 模板的 STATIC_ASSETS 三件套：install 时强制 reload，始终进入当前缓存。 */
  const SHELL = ['/dezhou/index.html', '/dezhou/', '/dezhou/manifest.json'];
  const EXPECTED_KEYS = [...new Set([...MANIFEST, ...SHELL])].toSorted();

  type Store = Map<string, string>;

  function createSandbox(options: { manifest: string[]; previous?: Record<string, string> }) {
    const stores = new Map<string, Store>();
    const fetched: string[] = [];
    const listeners = new Map<string, Array<(event: { data?: unknown }) => void>>();
    let skipWaitingCalls = 0;

    const toUrl = (key: unknown): string =>
      typeof key === 'string' ? key : (key as { url: string }).url;

    class FakeRequest {
      url: string;
      cache?: string;
      constructor(input: string | { url: string }, init?: { cache?: string }) {
        this.url = typeof input === 'string' ? input : input.url;
        this.cache = init?.cache;
      }
    }

    const fetchImpl = async (input: unknown): Promise<Response> => {
      const url = toUrl(input);
      fetched.push(url);
      if (url.includes('missing')) return new Response('not found', { status: 404 });
      return new Response(`fresh:${url}`, { status: 200 });
    };

    const caches = {
      open: async (name: string) => {
        if (!stores.has(name)) stores.set(name, new Map());
        const store = stores.get(name) as Store;
        return {
          addAll: async (requests: unknown[]) => {
            for (const request of requests) {
              const url = toUrl(request);
              const response = await fetchImpl(request);
              if (!response.ok) throw new Error(`addAll 失败: ${url}`);
              store.set(url, await response.text());
            }
          },
          put: async (key: unknown, response: Response) => {
            store.set(toUrl(key), await response.text());
          },
          match: async (key: unknown) => {
            const body = store.get(toUrl(key));
            return body === undefined ? undefined : new Response(body);
          },
        };
      },
      keys: async () => [...stores.keys()],
      delete: async (name: string) => stores.delete(name),
      match: async (key: unknown) => {
        for (const store of stores.values()) {
          const body = store.get(toUrl(key));
          if (body !== undefined) return new Response(body);
        }
        return undefined;
      },
    };

    const self = {
      location: { pathname: '/dezhou/sw.js', origin: 'https://example.test', search: '?v=1' },
      addEventListener: (type: string, listener: (event: { data?: unknown }) => void) => {
        const registered = listeners.get(type) ?? [];
        registered.push(listener);
        listeners.set(type, registered);
      },
      skipWaiting: () => {
        skipWaitingCalls += 1;
      },
      __PRECACHE_MANIFEST__: options.manifest,
      __MANIFEST_HASH__: 'deadbeef',
    };

    // 在隔离的 vm 上下文中执行仓库内的 public/sw.js（可信源文件，非外部输入），
    // 顶层函数声明成为上下文属性，便于直接调用 precacheAll 做行为验证。
    const context = vm.createContext({
      self,
      caches,
      fetch: fetchImpl,
      Request: FakeRequest,
      Response,
      URL,
      URLSearchParams,
    });
    vm.runInContext(TEMPLATE, context);
    const api = context as unknown as {
      precacheAll: () => Promise<void>;
      reuseFromPrevious: (cache: unknown, urls: string[]) => Promise<Set<string>>;
    };

    return {
      api,
      stores,
      fetched,
      caches,
      dispatchMessage: (data: unknown) => {
        for (const listener of listeners.get('message') ?? []) listener({ data });
      },
      skipWaitingCalls: () => skipWaitingCalls,
    };
  }

  it('安装不自动 skipWaiting；只有页面发送 SKIP_WAITING 消息才激活新 SW', () => {
    const sandbox = createSandbox({ manifest: MANIFEST });
    expect(sandbox.skipWaitingCalls()).toBe(0);

    sandbox.dispatchMessage({ type: 'OTHER' });
    sandbox.dispatchMessage(undefined);
    expect(sandbox.skipWaitingCalls()).toBe(0);

    sandbox.dispatchMessage({ type: 'SKIP_WAITING' });
    expect(sandbox.skipWaitingCalls()).toBe(1);
  });

  it('上一版缓存已有的哈希资产直接复用，不再重新下载', async () => {
    const sandbox = createSandbox({ manifest: MANIFEST });
    // 预置上一版缓存与 meta 当前缓存名
    const previous = await sandbox.caches.open('poker-training-1-oldhash');
    await previous.put('/dezhou/assets/app-aaa.js', new Response('old:app'));
    await previous.put('/dezhou/assets/level1-bbb.js', new Response('old:level1'));
    const meta = await sandbox.caches.open('poker-training-meta');
    await meta.put('/dezhou/.sw-meta-current', new Response('poker-training-1-oldhash'));

    await sandbox.api.precacheAll();

    const current = sandbox.stores.get('poker-training-1-deadbeef') as Store;
    expect(current.get('/dezhou/assets/app-aaa.js')).toBe('old:app');
    expect(current.get('/dezhou/assets/level1-bbb.js')).toBe('old:level1');
    // 复用的资产不得重新请求
    expect(sandbox.fetched).not.toContain('/dezhou/assets/app-aaa.js');
    expect(sandbox.fetched).not.toContain('/dezhou/assets/level1-bbb.js');
    // 未命中的哈希资产与 public 文件仍要拉取
    expect(sandbox.fetched).toContain('/dezhou/icons/icon-192.svg');
    expect(sandbox.fetched).toContain('/dezhou/index.html');
  });

  it('public 文件即使上一版已缓存也必须重新拉取（无内容 hash）', async () => {
    const sandbox = createSandbox({ manifest: MANIFEST });
    const previous = await sandbox.caches.open('poker-training-1-oldhash');
    await previous.put('/dezhou/icons/icon-192.svg', new Response('old:icon'));
    const meta = await sandbox.caches.open('poker-training-meta');
    await meta.put('/dezhou/.sw-meta-current', new Response('poker-training-1-oldhash'));

    await sandbox.api.precacheAll();

    const current = sandbox.stores.get('poker-training-1-deadbeef') as Store;
    expect(current.get('/dezhou/icons/icon-192.svg')).toBe('fresh:/dezhou/icons/icon-192.svg');
    expect(sandbox.fetched).toContain('/dezhou/icons/icon-192.svg');
  });

  it('无上一版缓存时全量拉取，且 shell 强制 reload', async () => {
    const sandbox = createSandbox({ manifest: MANIFEST });

    await sandbox.api.precacheAll();

    const current = sandbox.stores.get('poker-training-1-deadbeef') as Store;
    expect([...current.keys()].toSorted()).toEqual(EXPECTED_KEYS);
    expect(sandbox.fetched).toContain('/dezhou/index.html');
    expect(sandbox.fetched).toContain('/dezhou/assets/app-aaa.js');
  });

  it('复用失败或缓存缺失时退化为全量拉取，不使 install 失败', async () => {
    const sandbox = createSandbox({ manifest: MANIFEST });
    const meta = await sandbox.caches.open('poker-training-meta');
    await meta.put('/dezhou/.sw-meta-current', new Response('poker-training-1-missing-cache'));

    await expect(sandbox.api.precacheAll()).resolves.toBeUndefined();
    const current = sandbox.stores.get('poker-training-1-deadbeef') as Store;
    expect([...current.keys()].toSorted()).toEqual(EXPECTED_KEYS);
  });
});

describe('spaFallbackPlugin 构建期 404 制品', () => {
  it('generateBundle(post) 从最终 index 资产复制字节一致的 404.html', () => {
    const plugin = spaFallbackPlugin();
    expect(plugin.apply).toBe('build');
    const generateBundle = plugin.generateBundle;
    if (!generateBundle || typeof generateBundle === 'function') {
      throw new Error('generateBundle 应为对象钩子');
    }
    expect(generateBundle.order).toBe('post');

    const handler = generateBundle.handler;
    type HandlerContext = ThisParameterType<typeof handler>;
    type OutputOptionsArg = Parameters<typeof handler>[0];
    type BundleArg = Parameters<typeof handler>[1];
    const indexSource = new TextEncoder().encode('<html>final index</html>');
    const emitted: Array<{ fileName: string; source: string | Uint8Array }> = [];
    const context = {
      emitFile: (file: { type: string; fileName: string; source: string | Uint8Array }) => {
        emitted.push({ fileName: file.fileName, source: file.source });
        return 'fallback-ref';
      },
    } as unknown as HandlerContext;
    const bundle = {
      'index.html': { type: 'asset', fileName: 'index.html', source: indexSource },
    } as unknown as BundleArg;

    handler.call(context, {} as OutputOptionsArg, bundle, true);
    expect(emitted).toHaveLength(1);
    expect(emitted[0]?.fileName).toBe('404.html');
    expect(emitted[0]?.source).toBe(indexSource);
  });
});