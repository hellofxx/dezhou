import path from 'node:path';
import type { Plugin } from 'vite';
import { writeBuildFingerprint } from './build-fingerprint.mjs';

/**
 * GitHub Pages SPA 深链回退：构建期从最终 index.html 资产字节复制 404.html。
 * 不使用 closeBundle 事后拷贝，保证 Vite 单次构建即可得到完整 Pages 制品。
 */
export function spaFallbackPlugin(): Plugin {
  let root = process.cwd();
  return {
    name: 'spa-404-fallback',
    apply: 'build',
    configResolved(config) {
      root = config.root;
    },
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const index = bundle['index.html'];
        if (!index || index.type !== 'asset') {
          this.error('spa-404-fallback: generateBundle(post) 未找到 index.html 资产');
          return;
        }
        this.emitFile({ type: 'asset', fileName: '404.html', source: index.source });
      },
    },
    writeBundle(options) {
      const dist = options.dir ? path.resolve(root, options.dir) : path.join(root, 'dist');
      writeBuildFingerprint(root, dist);
    },
  };
}
