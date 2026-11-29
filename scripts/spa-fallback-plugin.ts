import type { Plugin } from 'vite';

/**
 * GitHub Pages SPA 深链回退：构建期从最终 index.html 资产字节复制 404.html。
 * 不使用 closeBundle 事后拷贝，保证 Vite 单次构建即可得到完整 Pages 制品。
 */
export function spaFallbackPlugin(): Plugin {
  return {
    name: 'spa-404-fallback',
    apply: 'build',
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
  };
}
