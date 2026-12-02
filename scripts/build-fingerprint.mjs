import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export const BUILD_FINGERPRINT_FILE = '.build-fingerprint';

const INPUT_PATHS = [
  'src',
  'public',
  'index.html',
  'vite.config.ts',
  'scripts',
  'package.json',
  'pnpm-lock.yaml',
  'tsconfig*.json',
  'components.json',
  '.nvmrc',
];
const IGNORED = [/\.test\.(ts|tsx)$/, /[\\/]test-utils([\\/]|$)/];

function walkFiles(target, root, files = []) {
  if (!existsSync(target)) return files;
  const stats = statSync(target);
  if (stats.isFile()) {
    const relative = path.relative(root, target).split(path.sep).join('/');
    if (!IGNORED.some((pattern) => pattern.test(relative))) files.push(relative);
    return files;
  }
  for (const entry of readdirSync(target, { withFileTypes: true })) {
    walkFiles(path.join(target, entry.name), root, files);
  }
  return files;
}

function digestFiles(root, files) {
  const hash = createHash('sha256');
  for (const file of files.toSorted()) {
    hash.update(file);
    hash.update('\0');
    hash.update(readFileSync(path.join(root, file)));
    hash.update('\0');
  }
  return hash.digest('hex');
}

function inputFiles(root) {
  const entries = readdirSync(root, { withFileTypes: true });
  return INPUT_PATHS.flatMap((input) => {
    if (input !== 'tsconfig*.json') return walkFiles(path.join(root, input), root);
    return entries
      .filter((entry) => entry.isFile() && /^tsconfig.*\.json$/.test(entry.name))
      .map((entry) => entry.name);
  });
}

export function fingerprintBuildInputs(root) {
  return digestFiles(root, inputFiles(root));
}

export function fingerprintBuildOutputs(dist) {
  return digestFiles(dist, walkFiles(dist, dist).filter((file) => file !== BUILD_FINGERPRINT_FILE));
}

export function writeBuildFingerprint(root, dist) {
  const fingerprint = {
    version: 1,
    inputs: fingerprintBuildInputs(root),
    outputs: fingerprintBuildOutputs(dist),
  };
  writeFileSync(path.join(dist, BUILD_FINGERPRINT_FILE), `${JSON.stringify(fingerprint)}\n`);
  return fingerprint;
}

export function validateBuildFingerprint(root, dist) {
  const file = path.join(dist, BUILD_FINGERPRINT_FILE);
  if (!existsSync(file)) throw new Error('缺少 dist/.build-fingerprint，请重新运行 pnpm build');
  const stored = JSON.parse(readFileSync(file, 'utf8'));
  if (stored.version !== 1 || typeof stored.inputs !== 'string' || typeof stored.outputs !== 'string') {
    throw new Error('dist/.build-fingerprint 格式无效，请重新运行 pnpm build');
  }
  const inputs = fingerprintBuildInputs(root);
  const outputs = fingerprintBuildOutputs(dist);
  if (stored.inputs !== inputs) throw new Error('构建输入指纹已变化，拒绝用旧 dist 验收');
  if (stored.outputs !== outputs) throw new Error('dist 制品指纹已变化，拒绝用陈旧或被修改的构建验收');
  return { inputs, outputs };
}
