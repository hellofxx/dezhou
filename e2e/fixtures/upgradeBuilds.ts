import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

/**
 * 升级用例（AC E4）的构建产物读取器。
 *
 * A / B 由 `e2e/scripts/build-e2e-variants.mjs` 用 `e2e/fixtures/vite.e2e.config.ts` 产出，
 * 输出在 gitignored 的 `.playwright/e2e-upgrade-builds/<A|B>`。本模块只读产物，供用例断言：
 * 主入口 hash、SW 预缓存清单 hash、缓存名、以及「A 独有 / B 缺失」的 chunk。
 */
export const REPO_ROOT = process.cwd();
export const BUILD_ROOT = path.join(REPO_ROOT, '.playwright', 'e2e-upgrade-builds');

export type BuildVariant = 'A' | 'B';

export interface BuildInfo {
  variant: BuildVariant;
  dir: string;
  /** index.html 中 `<script type="module" src>` 指向的主入口，如 /dezhou/assets/index-xxx.js */
  mainScript: string;
  /** 构建注入标记的标识符（chunk 内出现；值随变体不同，minify 后引号形式不固定） */
  marker: string;
  /** 构建期写出的 build-info.json 中的版本（含 -dev 或部署构建序号） */
  version: string;
  /** sw.js 注入的预缓存清单 hash（8 位） */
  manifestHash: string;
  /** SW 缓存名：poker-training-<version>-<manifestHash> */
  cacheName: string;
  /** sw.js 预缓存清单（/dezhou/ 前缀） */
  precache: string[];
}

/**
 * 构建版本事实源：Vite 构建期写出产物 build-info.json（version / builtAt / commitSha / runId），
 * 用例只读产物，不再在 e2e 内镜像 resolveAppVersion 或读取 GITHUB_RUN_NUMBER。
 */
function readArtifactVersion(dir: string): string {
  const raw = readFileSync(path.join(dir, 'build-info.json'), 'utf8');
  const meta = JSON.parse(raw) as { version?: unknown };
  if (typeof meta.version !== 'string' || meta.version.length === 0) {
    throw new Error(`${dir} 的 build-info.json 缺少有效 version`);
  }
  return meta.version;
}

export function variantDir(variant: BuildVariant): string {
  return path.join(BUILD_ROOT, variant);
}

export function readBuildInfo(variant: BuildVariant): BuildInfo {
  const dir = variantDir(variant);
  const version = readArtifactVersion(dir);
  const indexHtml = readFileSync(path.join(dir, 'index.html'), 'utf8');
  const swSource = readFileSync(path.join(dir, 'sw.js'), 'utf8');

  const scriptMatch = /<script[^>]*type="module"[^>]*src="([^"]+)"/.exec(indexHtml);
  const mainScript = scriptMatch?.[1];
  if (!mainScript) throw new Error(`变体 ${variant} 的 index.html 未找到 module 入口`);
  const manifestMatch = /const MANIFEST_HASH = '([^']+)'/.exec(swSource);
  const manifestHash = manifestMatch?.[1];
  if (!manifestHash) throw new Error(`变体 ${variant} 的 sw.js 未找到注入的 MANIFEST_HASH`);
  // 注入后的清单行形如：const PRECACHE_MANIFEST = [...] || [];
  const manifestJsonMatch = /const PRECACHE_MANIFEST = (\[.*?\]) \|\| \[\];/.exec(swSource);
  const manifestJson = manifestJsonMatch?.[1];
  if (!manifestJson) throw new Error(`变体 ${variant} 的 sw.js 未找到预缓存清单`);
  const precache = JSON.parse(manifestJson) as string[];

  return {
    variant,
    dir,
    mainScript,
    marker: '__E2E_BUILD_VARIANT__',
    version,
    manifestHash,
    cacheName: `poker-training-${version}-${manifestHash}`,
    precache,
  };
}

/** 读取变体主入口 chunk 内容（用于断言构建标记确实进入产物） */
export function readMainChunk(info: BuildInfo): string {
  return readFileSync(path.join(info.dir, info.mainScript.replace(/^\/dezhou\//, '')), 'utf8');
}

/**
 * 找「A 有、B 没有」的 JS chunk（按文件名前缀，如 HelpHome）。
 * 这些文件名 hash 由 chunk 内容（含构建标记）决定，因此 A / B 必然不同名；
 * 切到 B 后该 URL 在服务器上真 404，只能从 A 的旧 SW 缓存取得。
 */
export function findAOnlyChunk(
  a: BuildInfo,
  b: BuildInfo,
  filePrefix: string,
): { file: string; url: string } {
  const aAssets = readdirSync(path.join(a.dir, 'assets'));
  const bAssets = new Set(readdirSync(path.join(b.dir, 'assets')));
  const file = aAssets.find(
    (name) => name.startsWith(filePrefix) && name.endsWith('.js') && !bAssets.has(name),
  );
  if (!file) throw new Error(`未在 A 中找到 B 缺失的 ${filePrefix}*.js chunk`);
  if (existsSync(path.join(b.dir, 'assets', file))) {
    throw new Error(`变体 B 意外包含 A 的 chunk：${file}`);
  }
  return { file, url: `/dezhou/assets/${file}` };
}
