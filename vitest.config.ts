import { defineConfig } from 'vitest/config';
import path from 'path';

// 测试独立配置：不加载 react/tailwind 插件
// 双项目划分：纯函数 / store migrate 测试运行于 Node 环境；
// tsx 组件冒烟测试运行于 jsdom 环境（Vitest 4 已移除 environmentMatchGlobs，改用 projects）
// 分层、命名与执行矩阵见 docs/TDD.md §18
export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    // 并发 verify 下，首个动态 import 会集中加载 store / 组件依赖，5s 默认会偶发误伤；
    // 20s / 30s 仅用于吸收冷加载，不放宽任何断言，也不启用重试。
    testTimeout: 20_000,
    hookTimeout: 30_000,
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          environment: 'node',
          include: ['src/**/*.test.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'component',
          environment: 'jsdom',
          include: ['src/**/*.test.tsx'],
          setupFiles: ['src/setupTests.components.ts'],
        },
      },
    ],
    coverage: {
      provider: 'v8',
      reporter: ['text-summary', 'json-summary'],
      reportsDirectory: 'coverage',
      // 覆盖率仅用于审计，不作为门禁（见 docs/TDD.md §18）
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/**/*.test.{ts,tsx}',
        'src/setupTests.components.ts',
        'src/test-utils/**',
        'src/i18n/locales/**',
      ],
      all: true,
    },
  },
});
