import { afterEach, describe, expect, it } from 'vitest';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const EXPECTED_STEPS = [
  'verify',
  'typecheck:e2e',
  'lint:e2e',
  'build',
  'release:check',
  'size:check',
  'test:e2e',
] as const;

type ReleaseValidation = {
  base: string;
  references: string[];
  precache: string[];
};

const tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function createReleaseFixture() {
  const root = mkdtempSync(path.join(os.tmpdir(), 'pokerlab-release-'));
  tempDirs.push(root);
  const dist = path.join(root, 'dist');
  mkdirSync(path.join(dist, 'assets'), { recursive: true });
  const html = '<html><head><link rel="manifest" href="/dezhou/manifest.json"></head>' +
    '<body><script type="module" src="/dezhou/assets/app.js"></script></body></html>';
  writeFileSync(path.join(dist, 'index.html'), html);
  writeFileSync(path.join(dist, '404.html'), html);
  writeFileSync(path.join(dist, 'assets', 'app.js'), 'console.log("app")');
  writeFileSync(path.join(dist, 'assets', 'app.css'), 'body{}');
  writeFileSync(path.join(dist, 'manifest.json'), '{}');
  const precache = [
    '/dezhou/assets/app.css',
    '/dezhou/assets/app.js',
    '/dezhou/index.html',
    '/dezhou/manifest.json',
  ];
  writeFileSync(path.join(dist, 'sw.js'),
    `const PRECACHE_MANIFEST = ${JSON.stringify(precache)} || [];\n` +
    "const MANIFEST_HASH = 'abcdef12';\n" +
    "const OFFLINE_NAVIGATION_FALLBACK = BASE + 'index.html';\n");
  return { dist, html, precache };
}

async function loadValidator(): Promise<(distDir: string) => ReleaseValidation> {
  const moduleUrl = new URL('../../scripts/check-release.mjs', import.meta.url).href;
  const module = await import(moduleUrl) as { validateRelease: (distDir: string) => ReleaseValidation };
  return module.validateRelease;
}

describe('唯一发布入口与 workflow 接线', () => {
  it('verify:release 顺序固定，verify 含 arch:check，verify:e2e 只是别名', async () => {
    const pkg = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8')) as {
      scripts: Record<string, string>;
    };
    expect(pkg.scripts['verify:release']).toBe('node scripts/verify-release.mjs');
    expect(pkg.scripts['verify:e2e']).toBe('pnpm verify:release');
    expect(pkg.scripts['arch:check']).toBe('node scripts/check-architecture.mjs');
    expect(pkg.scripts['lint:e2e']).toBe('eslint e2e playwright.config.ts');
    expect(pkg.scripts['release:check']).toBe('node scripts/check-release.mjs');
    const verifySteps = pkg.scripts.verify?.split(' && ') ?? [];
    const requiredVerifySteps = [
      'pnpm arch:check',
      'pnpm typecheck',
      'pnpm lint',
      'pnpm repo:check',
      'pnpm docs:check',
      'pnpm agents:map:check',
      'pnpm test',
    ];
    expect(verifySteps[0]).toBe('pnpm arch:check');
    expect(verifySteps.filter((step) => requiredVerifySteps.includes(step))).toEqual(requiredVerifySteps);

    const runnerUrl = new URL('../../scripts/verify-release.mjs', import.meta.url).href;
    const runner = await import(runnerUrl) as { RELEASE_STEPS: readonly string[] };
    expect(runner.RELEASE_STEPS).toEqual(EXPECTED_STEPS);
  });

  it('CI 与 deploy 只调用同一门禁，安装三内核且不事后复制 404', () => {
    for (const workflow of ['ci.yml', 'deploy.yml']) {
      const source = readFileSync(path.join(ROOT, '.github', 'workflows', workflow), 'utf8');
      const gateCommands = source.split('\n')
        .map((line) => line.trim())
        .filter((line) => /^run:\s*pnpm (?:run\s+)?(?:verify|build|size:check|typecheck|lint|test|release:check)/.test(line));
      expect(gateCommands, workflow).toEqual(['run: pnpm verify:release']);
      expect(source, workflow).toContain(
        'pnpm exec playwright install --with-deps chromium firefox webkit',
      );
      expect(source, workflow).not.toContain('cp dist/index.html dist/404.html');
      expect(source, workflow).not.toContain('run: pnpm exec eslint e2e playwright.config.ts');
    }
  });
});

describe('release:check 制品契约', () => {
  it('接受 index/404 字节一致且完整预缓存的 Pages 制品', async () => {
    const validateRelease = await loadValidator();
    const { dist, precache } = createReleaseFixture();
    expect(validateRelease(dist)).toEqual({
      base: '/dezhou/',
      references: ['assets/app.js', 'manifest.json'],
      precache,
    });
  });

  it('SW 清单 hash 未构建注入时失败', async () => {
    const validateRelease = await loadValidator();
    const { dist } = createReleaseFixture();
    const swPath = path.join(dist, 'sw.js');
    writeFileSync(swPath, readFileSync(swPath, 'utf8').replace("'abcdef12'", "'dev'"));
    expect(() => validateRelease(dist)).toThrow('sw.js 缺少有效的构建清单 hash');
  });

  it('404 与 index 不一致时失败', async () => {
    const validateRelease = await loadValidator();
    const { dist } = createReleaseFixture();
    writeFileSync(path.join(dist, '404.html'), '<html>stale fallback</html>');
    expect(() => validateRelease(dist)).toThrow('404.html 必须与 index.html 字节一致');
  });

  it('404 进入 SW 清单或源码回退时失败', async () => {
    const validateRelease = await loadValidator();
    const { dist, precache } = createReleaseFixture();
    writeFileSync(path.join(dist, 'sw.js'),
      `const PRECACHE_MANIFEST = ${JSON.stringify([...precache, '/dezhou/404.html'])} || [];\n` +
      "const MANIFEST_HASH = 'abcdef12';\n" +
      "const OFFLINE_NAVIGATION_FALLBACK = BASE + '404.html';\n");
    expect(() => validateRelease(dist)).toThrow('sw.js 不得引用或回退到 404.html');
  });

  it('构建资产漏进预缓存或 index 引用缺失时失败', async () => {
    const validateRelease = await loadValidator();
    const { dist, precache } = createReleaseFixture();
    writeFileSync(path.join(dist, 'sw.js'),
      `const PRECACHE_MANIFEST = ${JSON.stringify(precache.filter((url) => !url.endsWith('app.js')))} || [];\n` +
      "const MANIFEST_HASH = 'abcdef12';\n" +
      "const OFFLINE_NAVIGATION_FALLBACK = BASE + 'index.html';\n");
    expect(() => validateRelease(dist)).toThrow('index 引用资源未进入 SW 预缓存: assets/app.js');

    writeFileSync(path.join(dist, 'index.html'),
      '<script type="module" src="/dezhou/assets/app.js"></script>' +
      '<script type="module" src="/dezhou/assets/missing.js"></script>');
    expect(() => validateRelease(dist)).toThrow('index.html 引用的制品不存在: assets/missing.js');
  });
});
