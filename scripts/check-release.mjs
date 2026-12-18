import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ASSET_EXT_RE = /\.(?:js|css|woff2?|svg|html|json|png)$/;
const MANIFEST_LINE_RE = /const PRECACHE_MANIFEST = (\[[\s\S]*?\]) \|\| \[\];/;

function toPosix(filePath) {
  return filePath.split(path.sep).join('/');
}

function walkFiles(dirPath) {
  const files = [];
  for (const entry of readdirSync(dirPath, { withFileTypes: true })) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkFiles(fullPath).map((file) => `${entry.name}/${file}`));
    } else if (entry.isFile()) files.push(toPosix(path.relative(dirPath, fullPath)));
  }
  return files.toSorted();
}

function localReferences(html, base) {
  const references = new Set();
  for (const match of html.matchAll(/\b(?:src|href)="([^"]+)"/g)) {
    const value = match[1];
    if (!value || value.startsWith('#') || /^[a-z][a-z\d+.-]*:/i.test(value)) continue;
    if (!value.startsWith(base)) continue;
    references.add(value.slice(base.length).split(/[?#]/, 1)[0]);
  }
  return [...references].toSorted();
}

/**
 * 校验 Pages 制品与 SW 契约：
 * - index.html / 404.html 字节一致；
 * - index 引用的本地资源存在且全部预缓存；
 * - SW 清单覆盖构建资产，但显式排除 404.html / sw.js / source map；
 * - 导航离线回退唯一为 index.html。
 */
export function validateRelease(distDir) {
  const root = path.resolve(distDir);
  const indexPath = path.join(root, 'index.html');
  const fallbackPath = path.join(root, '404.html');
  const swPath = path.join(root, 'sw.js');
  const violations = [];

  for (const file of [indexPath, fallbackPath, swPath]) {
    if (!existsSync(file) || !statSync(file).isFile()) {
      violations.push(`缺少制品: ${toPosix(path.relative(root, file))}`);
    }
  }
  if (violations.length > 0) throw new Error(violations.join('\n'));

  const indexBuffer = readFileSync(indexPath);
  const fallbackBuffer = readFileSync(fallbackPath);
  if (!indexBuffer.equals(fallbackBuffer)) {
    violations.push('404.html 必须与 index.html 字节一致');
  }

  const html = indexBuffer.toString('utf8');
  const moduleScript = /<script\b[^>]*type="module"[^>]*src="([^"]+)"/.exec(html)?.[1];
  if (!moduleScript) throw new Error('index.html 未找到 module 入口脚本');
  const assetsMarker = moduleScript.indexOf('assets/');
  const base = assetsMarker > 0 ? moduleScript.slice(0, assetsMarker) : '/';
  if (!base.startsWith('/') || !base.endsWith('/')) {
    throw new Error(`无法从 module 入口推导合法 base: ${moduleScript}`);
  }

  const references = localReferences(html, base);
  const diskFiles = walkFiles(root);
  for (const reference of references) {
    if (!diskFiles.includes(reference)) {
      violations.push(`index.html 引用的制品不存在: ${reference}`);
    }
  }

  // 构建期写出的 build-info.json 是版本 / 提交 / run id 的事实源（e2e 不再镜像解析规则），
  // 必须随制品存在、字段类型正确，并由下方「所有 json 资产必须入预缓存」约束纳入 SW。
  if (!diskFiles.includes('build-info.json')) {
    violations.push('缺少制品: build-info.json');
  } else {
    let buildInfo;
    try {
      buildInfo = JSON.parse(readFileSync(path.join(root, 'build-info.json'), 'utf8'));
    } catch (error) {
      violations.push(`build-info.json 不是合法 JSON: ${error instanceof Error ? error.message : String(error)}`);
    }
    if (buildInfo !== undefined) {
      if (typeof buildInfo !== 'object' || buildInfo === null || Array.isArray(buildInfo)) {
        violations.push('build-info.json 必须是对象');
      } else {
        for (const field of ['version', 'builtAt', 'commitSha', 'runId']) {
          if (typeof buildInfo[field] !== 'string') {
            violations.push(`build-info.json 的 ${field} 必须是字符串`);
          }
        }
        const { version, builtAt } = buildInfo;
        if (typeof version === 'string' &&
            !/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(version)) {
          violations.push(`build-info.json 的 version 不是合法语义版本: ${version}`);
        }
        if (typeof builtAt === 'string' && builtAt !== '') {
          const timestamp = Date.parse(builtAt);
          if (Number.isNaN(timestamp) || new Date(timestamp).toISOString() !== builtAt) {
            violations.push(`build-info.json 的 builtAt 不是合法 ISO 时间: ${builtAt}`);
          }
        } else if (typeof builtAt === 'string') {
          violations.push('build-info.json 的 builtAt 不能为空');
        }
        if ((process.env.APP_BUILD_NUMBER ?? '').trim() !== '' && typeof version === 'string' &&
            (/-dev(?:\+.*)?$/.test(version) || /\.dev(?:\+.*)?$/.test(version))) {
          violations.push(`APP_BUILD_NUMBER 已设置，但构建版本仍是 dev: ${version}`);
        }
      }
    }
  }

  const swSource = readFileSync(swPath, 'utf8');
  if (swSource.includes('self.__PRECACHE_MANIFEST__') || swSource.includes('self.__MANIFEST_HASH__')) {
    violations.push('sw.js 仍含未注入的构建占位符');
  }
  const manifestHash = /const MANIFEST_HASH = '([^']+)'/.exec(swSource)?.[1];
  if (!manifestHash || !/^[0-9a-f]{8}$/.test(manifestHash)) {
    violations.push('sw.js 缺少有效的构建清单 hash');
  }
  if (swSource.includes('404.html')) {
    violations.push('sw.js 不得引用或回退到 404.html');
  }
  if (!swSource.includes("const OFFLINE_NAVIGATION_FALLBACK = BASE + 'index.html';")) {
    violations.push('sw.js 缺少唯一导航离线回退 index.html');
  }

  const manifestJson = MANIFEST_LINE_RE.exec(swSource)?.[1];
  if (!manifestJson) throw new Error('sw.js 中找不到已注入的 PRECACHE_MANIFEST');
  let precache;
  try {
    precache = JSON.parse(manifestJson);
  } catch (error) {
    throw new Error(`PRECACHE_MANIFEST 不是合法 JSON: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (!Array.isArray(precache) || precache.some((url) => typeof url !== 'string')) {
    throw new Error('PRECACHE_MANIFEST 必须是字符串数组');
  }
  if (JSON.stringify(precache) !== JSON.stringify([...new Set(precache)].toSorted())) {
    violations.push('PRECACHE_MANIFEST 必须排序且去重');
  }
  const expectedManifestHash = createHash('sha256')
    .update(JSON.stringify(precache))
    .digest('hex')
    .slice(0, 8);
  if (manifestHash && /^[0-9a-f]{8}$/.test(manifestHash) && manifestHash !== expectedManifestHash) {
    violations.push(
      `sw.js MANIFEST_HASH 与 PRECACHE_MANIFEST 不匹配: 期望 ${expectedManifestHash}，实际 ${manifestHash}`,
    );
  }

  const precacheSet = new Set(precache);
  const expectedFiles = diskFiles.filter((file) =>
    file !== '404.html' && !file.endsWith('/404.html') &&
    file !== 'sw.js' && !file.endsWith('/sw.js') &&
    !file.endsWith('.map') && ASSET_EXT_RE.test(file));
  for (const file of expectedFiles) {
    if (!precacheSet.has(base + file)) violations.push(`构建资产未进入 SW 预缓存: ${file}`);
  }
  for (const reference of references) {
    if (!precacheSet.has(base + reference)) violations.push(`index 引用资源未进入 SW 预缓存: ${reference}`);
  }
  for (const url of precache) {
    if (!url.startsWith(base)) {
      violations.push(`SW 预缓存 URL 越出部署 base: ${url}`);
      continue;
    }
    const file = url.slice(base.length).split(/[?#]/, 1)[0];
    if (file === '404.html' || file === 'sw.js' || file.endsWith('.map')) {
      violations.push(`SW 预缓存包含禁止项: ${url}`);
    } else if (!diskFiles.includes(file)) {
      violations.push(`SW 预缓存 URL 无对应制品: ${url}`);
    }
  }

  if (violations.length > 0) {
    throw new Error(`发布制品校验失败:\n- ${violations.join('\n- ')}`);
  }
  return { base, references, precache };
}

function main() {
  const distDir = path.resolve(process.argv[2] ?? 'dist');
  try {
    const result = validateRelease(distDir);
    console.log(`[release:check] 通过: index/404 一致，${result.precache.length} 个 URL 已预缓存，404 已排除`);
  } catch (error) {
    console.error(`[release:check] ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main();
}
