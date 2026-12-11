import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * 减少动效（prefers-reduced-motion）兜底守卫。
 *
 * 防的缺陷：课程区有约 170 处内联 framer-motion 字面量（initial / animate / exit /
 * transition）。`base.css` 的 `@media (prefers-reduced-motion: reduce)` 只压 CSS
 * transition / animation，**压不住 framer-motion 写入的 inline transform**，
 * 所以真正的兜底是 `providers.tsx` 的 `<MotionConfig reducedMotion="user">`。
 * 这层兜底当前没有任何守卫断言：被删掉或改成 `reducedMotion="never"` 不会有人发现，
 * 只会静默让前庭敏感用户失去整站的动效降级。
 *
 * 本守卫锁定两层兜底同时在位，并自检扫描面防止路径失效时空跑通过。
 */

const read = (rel: string) => readFileSync(fileURLToPath(new URL(`../${rel}`, import.meta.url)), 'utf8');

const PROVIDERS = 'app/providers.tsx';
const BASE_CSS = 'styles/base.css';

/** 扫描面下限（路径失效 / 文件被清空时先失败，禁止空洞通过） */
const MIN_PROVIDERS_CHARS = 400;
const MIN_BASE_CSS_CHARS = 2000;

describe('减少动效兜底（prefers-reduced-motion）', () => {
  it('扫描面自检：两个兜底文件存在且非空', () => {
    const providers = read(PROVIDERS);
    const baseCss = read(BASE_CSS);
    expect(providers.length, `${PROVIDERS} 内容过短，疑似路径失效`).toBeGreaterThan(MIN_PROVIDERS_CHARS);
    expect(baseCss.length, `${BASE_CSS} 内容过短，疑似路径失效`).toBeGreaterThan(MIN_BASE_CSS_CHARS);
  });

  it('providers.tsx 必须以 reducedMotion="user" 包住整棵子树', () => {
    const src = read(PROVIDERS);
    expect(src, `${PROVIDERS} 缺少 <MotionConfig reducedMotion="user">`).toMatch(
      /<MotionConfig\s+reducedMotion="user">\s*\{children\}\s*<\/MotionConfig>/,
    );
    // 不得出现绕过用户偏好、强制开启动效的写法
    expect(src, `${PROVIDERS} 出现 reducedMotion="never"，会关闭整站动效降级`).not.toMatch(
      /reducedMotion=["']never["']/,
    );
  });

  it('providers.tsx 必须从 framer-motion 导入 MotionConfig', () => {
    const src = read(PROVIDERS);
    expect(src, `${PROVIDERS} 未从 framer-motion 导入 MotionConfig`).toMatch(
      /import\s*\{[^}]*\bMotionConfig\b[^}]*\}\s*from\s*['"]framer-motion['"]/,
    );
  });

  it('base.css 必须保留 reduced-motion 的 CSS kill switch', () => {
    const css = read(BASE_CSS);
    const block = css.match(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{([\s\S]*?)\n\}/);
    expect(block, `${BASE_CSS} 缺少 @media (prefers-reduced-motion: reduce) 块`).not.toBeNull();
    const body = block?.[1] ?? '';
    // 必须同时压 animation 与 transition，且带 !important（否则被组件级规则盖回）
    expect(body, `${BASE_CSS} reduced-motion 块未压 animation-duration`).toMatch(/animation-duration:[^;]*!important/);
    expect(body, `${BASE_CSS} reduced-motion 块未压 transition-duration`).toMatch(/transition-duration:[^;]*!important/);
    expect(body, `${BASE_CSS} reduced-motion 块未压 animation-iteration-count`).toMatch(
      /animation-iteration-count:[^;]*!important/,
    );
  });
});
