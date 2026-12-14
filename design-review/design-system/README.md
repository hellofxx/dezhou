# PokerLab · 私人牌室设计系统展示页

自包含静态设计规范页：令牌可视化、字体层级、空间与形状、深度与动效、完整组件库与状态、Do's & Don'ts。零依赖，直接双击 `index.html` 即可打开，不参与生产构建。

## 文件

| 文件 | 作用 |
|---|---|
| `index.html` | 规范与组件展示页（纯 HTML + 少量渐进式 JS） |
| `tokens.css` | 令牌层：`:root` 深色 + `html[data-theme="light"]` 白天牌室；字体走 `@font-face` 复用 `src/fonts/*.woff2` |
| `components.css` | 组件类：按钮 / 表单 / 面板 / 卡片 / 徽章 / 导航 / 数据 / 扑克物理件 / 纸条浮层 / 内容块 |
| `app.js` | 主题切换、令牌复制、Toast、原生 `<dialog>` 开合、Pill 选中、滚动目录高亮 |

## 复用

- 直接复制 `tokens.css` + `components.css` 到静态页或原型即可获得同一套视觉语言；类名与 `src/styles/components-*.css` 对齐，便于迁移回 React 应用。
- 主题切换写 `document.documentElement.dataset.theme = 'light' | 'dark'`，值持久化在 `localStorage['poker-design-system-theme']`。
- 令牌的**唯一实现权威**是 `src/styles/tokens.css` 与 `src/styles/light-theme.css`；完整契约与工程细则见根目录 `DESIGN.md`（frontmatter + §1–§13）。本目录与 `src/` 不同步时，以 `src/` 与 `DESIGN.md` 为准。

## 设计要点

- **材质契约**：Walnut 胡桃 = 房间；Felt 绿呢 = 画布；Ivory paper 象牙纸 = 一次性纸条浮层；Brass 黄铜 = 镶嵌 / 主 CTA / 焦点环。
- **三不原则**：无纯黑 `#000`、无纯白 `#fff`、除语义色外只有黄铜一种强调色；禁用霓虹高饱和色。
- **可达性**：对比度 ≥ 4.5:1、`focus-visible` 黄铜焦点环、触摸目标 ≥ 44px、`prefers-reduced-motion` 全局降级。
- **状态演示**：按钮 / 输入 / 错误 / 禁用 / 反馈五级 / 空态语义均有展示；点击色卡可复制 `--token: value`。
