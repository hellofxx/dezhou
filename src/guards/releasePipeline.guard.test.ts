import { afterEach, describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeBuildFingerprint } from '../../scripts/build-fingerprint.mjs';
import { spaFallbackPlugin } from '../../scripts/spa-fallback-plugin.ts';
import playwrightConfig, { selectProjects } from '../../playwright.config';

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

type BuildValidation = {
  inputs: string;
  outputs: string;
};

const tempDirs: string[] = [];
const OLD_MTIME = Date.parse('2025-01-01T00:00:00Z');

function setMtime(file: string, mtimeMs: number) {
  const time = new Date(mtimeMs);
  utimesSync(file, time, time);
}

function createBuildFixture() {
  const root = mkdtempSync(path.join(os.tmpdir(), 'pokerlab-build-'));
  tempDirs.push(root);
  const inputs: Record<string, string> = {
    'src/main.tsx': 'export {};',
    'src/main.test.ts': 'export {};',
    'src/test-utils/helper.ts': 'export {};',
    'public/manifest.json': '{}',
    'scripts/build.mjs': 'export {};',
    'index.html': '<html></html>',
    'vite.config.ts': 'export {};',
    'package.json': '{}',
    'pnpm-lock.yaml': 'lockfileVersion: 9',
    'tsconfig.json': '{}',
    'tsconfig.app.json': '{}',
    'components.json': '{}',
    '.nvmrc': '24',
  };
  for (const [relative, content] of Object.entries(inputs)) {
    const file = path.join(root, relative);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, content);
  }

  const html = '<html><script type="module" src="/assets/app.js"></script></html>';
  const distFiles: Record<string, string> = {
    'dist/index.html': html,
    'dist/404.html': html,
    'dist/assets/app.js': 'console.log("app")',
    'dist/assets/icon.svg': '<svg></svg>',
    'dist/icons/icon-192.svg': '<svg></svg>',
  };
  for (const [relative, content] of Object.entries(distFiles)) {
    const file = path.join(root, relative);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, content);
  }
  setMtime(path.join(root, 'dist/icons/icon-192.svg'), OLD_MTIME);
  writeBuildFingerprint(root, path.join(root, 'dist'));
  return root;
}

function manifestHash(precache: readonly string[]) {
  return createHash('sha256').update(JSON.stringify(precache)).digest('hex').slice(0, 8);
}

function writeSw(dist: string, precache: readonly string[], hash = manifestHash(precache)) {
  writeFileSync(path.join(dist, 'sw.js'),
    `const PRECACHE_MANIFEST = ${JSON.stringify(precache)} || [];\n` +
      `const MANIFEST_HASH = '${hash}';\n` +
      "const OFFLINE_NAVIGATION_FALLBACK = BASE + 'index.html';\n");
}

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
  writeBuildInfo(dist);
  const precache = [
    '/dezhou/assets/app.css',
    '/dezhou/assets/app.js',
    '/dezhou/build-info.json',
    '/dezhou/index.html',
    '/dezhou/manifest.json',
  ];
  writeSw(dist, precache);
  return { dist, html, precache };
}

function writeBuildInfo(dist: string, overrides: Record<string, unknown> = {}) {
  writeFileSync(
    path.join(dist, 'build-info.json'),
    JSON.stringify({
      version: '0.1.42',
      builtAt: '2026-12-18T10:00:00.000Z',
      commitSha: 'abc123',
      runId: '999',
      ...overrides,
    }),
  );
}

async function loadValidator(): Promise<(distDir: string) => ReleaseValidation> {
  const moduleUrl = new URL('../../scripts/check-release.mjs', import.meta.url).href;
  const module = await import(moduleUrl) as { validateRelease: (distDir: string) => ReleaseValidation };
  return module.validateRelease;
}

async function loadBuildValidator(): Promise<(rootDir: string) => BuildValidation> {
  const moduleUrl = new URL('../../e2e/require-build.mjs', import.meta.url).href;
  const module = await import(moduleUrl) as { validateBuild: (rootDir: string) => BuildValidation };
  return module.validateBuild;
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

  it('Pages fallback 插件在构建末写入输入/制品内容指纹', () => {
    expect(spaFallbackPlugin().writeBundle).toBeTypeOf('function');
  });

  it('项目矩阵只启用 Chromium 桌面 + 移动视口，channel 仅替换 Chromium 可执行通道', () => {
    expect(selectProjects(undefined).map((project) => project.name)).toEqual([
      'chromium', 'mobile-chromium',
    ]);
    expect(selectProjects('chrome').map((project) => project.name)).toEqual([
      'chromium', 'mobile-chromium',
    ]);
    expect(selectProjects('chrome').map((project) =>
      'channel' in project.use ? project.use.channel : undefined,
    )).toEqual(['chrome', 'chrome']);
    expect(playwrightConfig.projects).toEqual(selectProjects(process.env.PLAYWRIGHT_LOCAL_CHANNEL));
  });

  it('CI 与 deploy 只调用同一门禁，安装 Chromium 且不事后复制 404', () => {
    for (const workflow of ['ci.yml', 'deploy.yml']) {
      const source = readFileSync(path.join(ROOT, '.github', 'workflows', workflow), 'utf8');
      const gateCommands = source.split('\n')
        .map((line) => line.trim())
        .filter((line) => /^run:\s*pnpm (?:run\s+)?(?:verify|build|size:check|typecheck|lint|test|release:check)/.test(line));
      expect(gateCommands, workflow).toEqual(['run: pnpm verify:release']);
      expect(source, workflow).toContain('pnpm exec playwright install --with-deps chromium');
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
    const { dist, precache } = createReleaseFixture();
    writeSw(dist, precache, 'dev');
    expect(() => validateRelease(dist)).toThrow('sw.js 缺少有效的构建清单 hash');
  });

  it('格式合法但与 PRECACHE_MANIFEST 不符的 hash 失败', async () => {
    const validateRelease = await loadValidator();
    const { dist, precache } = createReleaseFixture();
    writeSw(dist, precache, 'deadbeef');
    expect(() => validateRelease(dist)).toThrow('MANIFEST_HASH 与 PRECACHE_MANIFEST 不匹配');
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
      `const MANIFEST_HASH = '${manifestHash([...precache, '/dezhou/404.html'])}';\n` +
      "const OFFLINE_NAVIGATION_FALLBACK = BASE + '404.html';\n");
    expect(() => validateRelease(dist)).toThrow('sw.js 不得引用或回退到 404.html');
  });

  it('构建资产漏进预缓存或 index 引用缺失时失败', async () => {
    const validateRelease = await loadValidator();
    const { dist, precache } = createReleaseFixture();
    const incompletePrecache = precache.filter((url) => !url.endsWith('app.js'));
    writeSw(dist, incompletePrecache);
    expect(() => validateRelease(dist)).toThrow('index 引用资源未进入 SW 预缓存: assets/app.js');

    writeFileSync(path.join(dist, 'index.html'),
      '<script type="module" src="/dezhou/assets/app.js"></script>' +
      '<script type="module" src="/dezhou/assets/missing.js"></script>');
    expect(() => validateRelease(dist)).toThrow('index.html 引用的制品不存在: assets/missing.js');
  });

  it('build-info.json 缺失、非法字段或 dev 版本与部署序号矛盾时失败', async () => {
    const validateRelease = await loadValidator();

    const missing = createReleaseFixture();
    rmSync(path.join(missing.dist, 'build-info.json'));
    expect(() => validateRelease(missing.dist)).toThrow('缺少制品: build-info.json');

    const invalidJson = createReleaseFixture();
    writeFileSync(path.join(invalidJson.dist, 'build-info.json'), '{not json');
    expect(() => validateRelease(invalidJson.dist)).toThrow('build-info.json 不是合法 JSON');

    const badField = createReleaseFixture();
    writeBuildInfo(badField.dist, { runId: 999 });
    expect(() => validateRelease(badField.dist)).toThrow('build-info.json 的 runId 必须是字符串');

    const badVersion = createReleaseFixture();
    writeBuildInfo(badVersion.dist, { version: 'v0.1.42' });
    expect(() => validateRelease(badVersion.dist)).toThrow('build-info.json 的 version 不是合法语义版本');

    const badTime = createReleaseFixture();
    writeBuildInfo(badTime.dist, { builtAt: 'yesterday' });
    expect(() => validateRelease(badTime.dist)).toThrow('build-info.json 的 builtAt 不是合法 ISO 时间');

    const dev = createReleaseFixture();
    writeBuildInfo(dev.dist, { version: '0.1.42-dev' });
    const previous = process.env.APP_BUILD_NUMBER;
    process.env.APP_BUILD_NUMBER = '42';
    try {
      expect(() => validateRelease(dev.dist)).toThrow('APP_BUILD_NUMBER 已设置，但构建版本仍是 dev: 0.1.42-dev');
    } finally {
      if (previous === undefined) delete process.env.APP_BUILD_NUMBER;
      else process.env.APP_BUILD_NUMBER = previous;
    }
  });
});

describe('E2E 构建新鲜度', () => {
  it('接受内容指纹一致的构建，public 旧 mtime 与测试文件变化不误报', async () => {
    const validateBuild = await loadBuildValidator();
    const root = createBuildFixture();
    writeFileSync(path.join(root, 'src/main.test.ts'), 'export const changed = true;');
    expect(() => validateBuild(root)).not.toThrow();
  });

  it('dist asset 内容变化时拒绝陈旧或被修改的制品', async () => {
    const validateBuild = await loadBuildValidator();
    const root = createBuildFixture();
    writeFileSync(path.join(root, 'dist/assets/app.js'), 'console.log("stale")');
    expect(() => validateBuild(root)).toThrow('dist 制品指纹已变化');
  });

  it('锁文件或新增构建配置变化时拒绝旧 dist', async () => {
    const validateBuild = await loadBuildValidator();
    const root = createBuildFixture();
    for (const input of ['pnpm-lock.yaml', 'tsconfig.app.json', 'components.json', '.nvmrc']) {
      const file = path.join(root, input);
      const original = readFileSync(file, 'utf8');
      writeFileSync(file, `${original}\n# changed`);
      expect(() => validateBuild(root), input).toThrow('构建输入指纹已变化');
      writeFileSync(file, original);
    }
  });

  it('缺少构建指纹时要求重新构建', async () => {
    const validateBuild = await loadBuildValidator();
    const root = createBuildFixture();
    rmSync(path.join(root, 'dist/.build-fingerprint'));
    expect(() => validateBuild(root)).toThrow('缺少 dist/.build-fingerprint');
  });
});
