---
version: alpha
name: PokerLab-Private-Card-Room
description: "PokerLab 德州扑克训练平台的「私人牌室」设计系统：胡桃木房间、绒布绿呢牌桌、象牙纸条与单一黄铜强调。深色为默认主题，浅色「白天牌室」只翻转原语；包含完整组件令牌与状态（金属按钮族、纸张浮层、导航、反馈、数据与扑克物理件）。"
colors:
  primary: "#c9a25e"
  primary-hover: "#e8c97e"
  primary-active: "#a07d3d"
  primary-disabled: "#8a6b30"
  on-primary: "#1a1612"
  ink: "#f3ebd9"
  ink-dim: "#cabf9f"
  ink-muted: "#b0a68c"
  canvas: "#0e1a14"
  surface: "#15301f"
  surface-raised: "#1d4029"
  surface-wood: "#241a10"
  surface-wood-raised: "#3a2a18"
  hairline: "#4a3825"
  hairline-strong: "#4d3a24"
  success: "#7fb883"
  success-bg: "rgba(127,184,131,0.12)"
  danger: "#c25a4c"
  danger-bg: "rgba(194,90,76,0.12)"
  danger-text: "#e3907b"
  warning: "#c9a25e"
  warning-bg: "color-mix(in srgb, var(--brass) 14%, transparent)"
  info: "#8ba59b"
  info-bg: "rgba(139,165,155,0.12)"
  freeze: "#a8c4cf"
  accent-text: "#c9a25e"
  muted-text: "#b0a68c"
  card-face: "#f8f2e2"
  paper: "#f4ecda"
  paper-raised: "#faf4e6"
  paper-ink: "#241c10"
  paper-ink-dim: "#4f452f"
  paper-edge: "#d6c8a8"
  paper-brass: "#8a641f"
typography:
  display-hero:
    fontFamily: "Fraunces, 'Source Han Serif SC', 'Songti SC', serif"
    fontSize: 48px
    fontWeight: 500
    lineHeight: 1.05
    letterSpacing: "-0.01em"
  display-page:
    fontFamily: "Fraunces, 'Source Han Serif SC', 'Songti SC', serif"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0px"
  display-panel:
    fontFamily: "Fraunces, 'Source Han Serif SC', 'Songti SC', serif"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "0px"
  heading-section:
    fontFamily: "Inter Tight, system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "0px"
  body-md:
    fontFamily: "Inter Tight, system-ui, sans-serif"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0px"
  body-sm:
    fontFamily: "Inter Tight, system-ui, sans-serif"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0px"
  reading-md:
    fontFamily: "Inter Tight, system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.7
    letterSpacing: "0px"
  caption:
    fontFamily: "Inter Tight, system-ui, sans-serif"
    fontSize: 11px
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "0px"
  eyebrow:
    fontFamily: "Inter Tight, system-ui, sans-serif"
    fontSize: 10px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.2em"
  numeric-lg:
    fontFamily: "'JetBrains Mono', 'Cascadia Code', Consolas, monospace"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0px"
  numeric-md:
    fontFamily: "'JetBrains Mono', 'Cascadia Code', Consolas, monospace"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0px"
  code-md:
    fontFamily: "'JetBrains Mono', 'Cascadia Code', Consolas, monospace"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0px"
  button-md:
    fontFamily: "Inter Tight, system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0px"
  motto-sm:
    fontFamily: "Fraunces, 'Source Han Serif SC', 'Songti SC', serif"
    fontSize: 11px
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "0.15em"
rounded:
  none: 0px
  sm: 4px
  md: 8px
  lg: 12px
  xl: 16px
  full: 9999px
spacing:
  xxs: 4px
  xs: 8px
  sm: 12px
  md: 16px
  lg: 20px
  xl: 24px
  xxl: 32px
  section: 40px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button-md}"
    rounded: "{rounded.md}"
    padding: "10px 18px"
    height: 40px
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button-md}"
    rounded: "{rounded.md}"
    padding: "10px 18px"
    height: 40px
  button-primary-active:
    backgroundColor: "{colors.primary-active}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button-md}"
    rounded: "{rounded.md}"
    padding: "10px 18px"
    height: 40px
  button-primary-disabled:
    backgroundColor: "{colors.primary-disabled}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.button-md}"
    rounded: "{rounded.md}"
    padding: "10px 18px"
    height: 40px
  button-secondary:
    backgroundColor: "{colors.surface-wood-raised}"
    textColor: "{colors.primary-hover}"
    typography: "{typography.button-md}"
    rounded: "{rounded.md}"
    padding: "10px 18px"
    height: 40px
  button-quiet:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink-dim}"
    typography: "{typography.button-md}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
    height: 40px
  button-destructive:
    backgroundColor: "{colors.danger-bg}"
    textColor: "{colors.danger-text}"
    typography: "{typography.button-md}"
    rounded: "{rounded.md}"
    padding: "10px 18px"
    height: 40px
  text-input:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
    height: 40px
  text-input-focused:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
  text-input-error:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.danger-text}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
  panel:
    backgroundColor: "{colors.surface-wood}"
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: "20px"
  dealer-slip:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.paper-ink}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    padding: "24px"
  badge-success:
    backgroundColor: "{colors.success-bg}"
    textColor: "{colors.success}"
    typography: "{typography.caption}"
    rounded: "{rounded.sm}"
    padding: "4px 10px"
  badge-danger:
    backgroundColor: "{colors.danger-bg}"
    textColor: "{colors.danger-text}"
    typography: "{typography.caption}"
    rounded: "{rounded.sm}"
    padding: "4px 10px"
  badge-info:
    backgroundColor: "{colors.info-bg}"
    textColor: "{colors.info}"
    typography: "{typography.caption}"
    rounded: "{rounded.sm}"
    padding: "4px 10px"
  nav-item:
    backgroundColor: "{colors.surface-wood}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    padding: "8px 12px"
    height: 32px
  nav-item-active:
    backgroundColor: "{colors.surface-wood-raised}"
    textColor: "{colors.primary-hover}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.sm}"
    padding: "8px 12px"
    height: 32px
  progress-bar:
    backgroundColor: "{colors.surface-wood-raised}"
    textColor: "{colors.ink-dim}"
    typography: "{typography.numeric-md}"
    rounded: "{rounded.sm}"
    height: 4px
  playing-card:
    backgroundColor: "{colors.card-face}"
    textColor: "{colors.canvas}"
    typography: "{typography.numeric-md}"
    rounded: "{rounded.md}"
    height: 80px
    width: 56px
  casino-plaque:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.paper-ink}"
    typography: "{typography.display-page}"
    rounded: "{rounded.sm}"
    padding: "8px 14px"
---

# PokerLab · 设计语言文档

> 状态：Current · 最后复核：2027-01-01 · 设计契约版本 v1.16.1
> 品牌主题：**Private Card Room（私人牌室）**
> 核心隐喻：胡桃木扶手、绒布绿呢、象牙牌面、黄铜点缀 — 复刻高端私人牌局的真实触感
> 机器可读契约：文首 YAML frontmatter（DESIGN.md schema）是令牌与组件的机器入口；下列标准章节（Overview–Known Gaps）面向工具与代理，工程细则仍以 §1–§13 为唯一详述。
> 可视化组件展示页：`design-review/design-system/index.html`（令牌、组件与状态，自包含静态页，不参与生产构建）。
> 历史版本摘要见 git 历史；当前契约以本文正文为准。

---

## Overview

**Private Card Room（私人牌室）** 是 PokerLab 的唯一视觉世界：**胡桃木房间**包住**绒布绿呢牌桌**，一次性信息由**象牙纸条**递出，**黄铜**只做镶嵌、发线、主 CTA 与焦点环。打开 App 不是「使用软件」，而是「落座牌桌」；默认深色模拟台灯下的牌室，浅色「白天牌室」只翻转原语，绿呢牌桌、牌背与场景卡仍是深色物理物件。

- **三不原则**：不出现纯黑 `#000`、不出现纯白 `#fff`、除语义色外只使用黄铜一种强调色；高对比可访问性例外：`prefers-contrast: high` 下 `--ivory` 置 `#ffffff`（§1.2）。
- **材质契约**：Walnut 胡桃 = 房间（侧栏 / 顶栏 / 木框）；Felt 绿呢 = 画布（页面 / 牌桌 / 训练台面）；Ivory paper 象牙纸 = 纸条（Dialog / Sheet / 结果纸条 / 快捷键浮层）；Brass 黄铜 = 镶嵌（发线 / 主 CTA / 焦点环），不做大面积表面；例外仅限令牌表登记的蜜金填充件（`.quick-drill-card` 习惯横幅、`--brass-fill` 选中态与小型 chip），金属渐变不得用于主 CTA 之外的大面积块。
- **单一强调**：主色 `{colors.primary}`（`#c9a25e` 黄铜）；语义色只用于反馈与状态，低饱和牌室化，绝不当作主 CTA。
- **跨页签名**：顶栏正下方的桌沿铜钉 `.table-rail` 是所有页面共享印记，不可删除。
- **实现权威**：色彩令牌 `src/styles/tokens.css` 与 `src/styles/light-theme.css`；组件样式 `src/styles/components-*.css`；React 基础件 `src/shared/components/ui/`；细粒度规则见 §1–§13。

## Colors

色彩分五层：**原语**（`--felt-*` / `--walnut-*` / `--ivory-*` / `--brass-*` / `--suit-*`）、**语义**（`--room-*`）、**文本专用阶**（`*-text`，只用于 `color`）、**纸张**（`--paper*`，只在纸条作用域重锚）与**功能色**。`{colors.canvas}`（felt-deep）是页面底，`{colors.surface}` / `{colors.surface-wood}` 是牌桌面板与房间面板，`{colors.ink}` / `{colors.ink-dim}` / `{colors.ink-muted}` 是文本三阶。

- **主强调**：`{colors.primary}` 是黄铜；hover 用 `{colors.primary-hover}`，active 用 `{colors.primary-active}`。主 CTA 与蜜金实底上的文字只走 `--brass-fill-ink`（暗色 = `--primary-foreground` `#1a1612`，浅色由 `light-theme.css` 重锚）；`--stable-ink`（`#2a2113`）是象牙铭牌/纸面墨色，与前者职责不同（§2.7）。按钮主 CTA 是金属渐变件，不是平涂色块。
- **语义反馈**：`{colors.success}`（苔藓绿）/ `{colors.danger}`（陶土红）/ `{colors.warning}`（黄铜）/ `{colors.info}`（鼠尾草灰绿）/ `{colors.freeze}`（霜钢蓝，实际 token 名为 `--poker-frost`，见 §2.2）；语义色配约 12% 透明 `-bg` 底（warning 例外：`color-mix(in srgb, var(--brass) 14%, transparent)`，与主强调同源），hover 提至 18–20%，禁止霓虹高饱和色。
- **文字纪律**：`{colors.danger-text}`、`{colors.accent-text}`、`{colors.muted-text}` 等 `*-text` 阶只用于文字；填充、描边与渐变停靠继续用原语，保证深/浅主题 ≥4.5:1（主文字 ≥7:1）。
- **纸条作用域**：`{colors.paper}` / `{colors.paper-ink}` / `{colors.paper-brass}` 只在 `.dealer-slip` 内生效并重锚 ink / brass / 语义 token；纸上禁止复用暗色房间亮阶语义色。
- **浅色主题**：`html[data-theme="light"]` 仅翻转原语（如 `{colors.canvas}` 在浅色为 `#ebe5d7`），并改用 `--brass-fill*` 蜜金填充族；物理物件保持深色。令牌数值以 `src/styles/tokens.css` 与 `src/styles/light-theme.css` 为唯一实现权威；本文只写设计意图与语义，不复制易变数值副本。

## Typography

三族分工：**Fraunces**（`.font-display`，标题 / 品牌 / 铭牌 / 大数字）、**Inter Tight**（正文 / 按钮 / UI 控件）、**JetBrains Mono**（`.font-numeric`，筹码、BB、胜率、计时器等一切数值，`tabular-nums`）。中文回退 `'Source Han Serif SC','Songti SC',serif`（display）与 `system-ui`（sans）；**禁止中文斜体**，中文格言用 `.motto-engraved`。

- 字号层级以 frontmatter `typography` 为准：`{typography.display-hero}`（48px / 500 / 1.05）用于开局大标题，`{typography.display-page}`（22px / 600）用于壳层页名，`{typography.display-panel}`（16px）用于面板标题，`{typography.body-md}`（13px）为默认正文，`{typography.reading-md}`（14px / 1.7，65ch 阅读列）用于课程正文，`{typography.eyebrow}`（10px / 600 / tracking 0.2em）仅作装饰性分组标签。
- 功能信息微文字（导航标签、选项字母、图例释义、数值、徽章计数、术语别名）**下限 11px**（`{typography.caption}` / `--text-2xs`）；10px（`--text-3xs`）只留给装饰性 eyebrow，9px 字号档已废止（§3.3）。
- 数值、货币、百分比与计时一律 `{typography.numeric-lg}` / `{typography.numeric-md}`（JetBrains Mono）；中文段落中的强调用 `{colors.accent-text}` 而非斜体。
- 格言用 `{typography.motto-sm}` + 两侧黄铜发线，英文可 italic，中文保持正体。

## Layout

布局基于 **4px 基准**（frontmatter `spacing`: 4 / 8 / 12 / 16 / 20 / 24 / 32 / 40），8px 圆角为控件默认（Tailwind `rounded-lg` 也实际渲染 8px，映射见 §4.1），间距与组件内部 padding 取 `spacing` 档位；禁止出现 17px 等游离字号或非 4 倍间距。

- **壳层**：桌面侧栏 168px（折叠 64px）+ 顶栏 56px + 桌沿 12px，构成包住绿呢画布的 L 形木框；移动 `<768px` 隐藏侧栏，底栏 5 项接管，顶栏 48px、桌沿 10px。
- **内容宽度三档**：L1 操作台 `max-w-[1400px]`；L2 课程主线与地图 `max-w-[1680px]`（内部必须自适应分栏）；L3 阅读 / 作答 `max-w-prose`（65ch）或 `max-w-3xl`。阅读页 `xl` 起为 768px 阅读列 + 264px 学习导轨。
- **断点**：`xl 1280` / `lg 1024` / `md 768` / `480` 小屏；桌面 ≥1024，平板 768–1023，移动 <768。
- **触摸目标**：触控场景（`<768px` 或粗指针设备）所有可点元素最小命中区域 44×44px（视觉尺寸可小于 44px，用 padding 或伪元素补足）；桌面主操作与图标按钮 ≥44px，侧栏导航等紧凑列表保留 32px 行高但整行可点。

## Elevation & Depth

阴影统一走 `--shadow-*` token，深色为带绿/棕调的暖投影，浅色改为暖棕投影；**禁止纯黑冷投影**，也禁止新增黄铜字面 rgba（用 `color-mix(in srgb, var(--brass) …)`）。

- **层级**：`--shadow-sm`（卡片内小元素）→ `--shadow`（面板、按钮默认；纸条也用此投影）→ `--shadow-lg`（弹窗、牌桌）→ `--shadow-brass-btn`（一级金属 CTA 的浮起）。暗/浅两套数值只在 `src/styles/tokens.css` 与 `src/styles/light-theme.css` 定义（§4.2）；纸条阴影额外带顶高光 `inset 0 1px 0 rgba(255,250,235,.55)`（§5.23）。
- **Z 轴**：背景 0 / 灯晕 1 / 壳层 2 / 桌沿 3 / 牌桌物件 5 / 顶栏·侧栏 10–20 / 移动底栏·Toast 50 / 纸张浮层·下拉·Tooltip 100。
- **材质层级**：房间面板（胡桃木渐变）→ 绿呢牌桌（内阴影暗角 + 双层胡桃木轨）→ 纸条浮层（象牙纸 + 暖投影 = 离用户最近的「发牌员递过来」层）。浮层与提示属于房间面控件，使用 `--color-popover`，不套纸张材质。
- **动效**：缓动 `standard` / `out` / `in` / `spring`，时长 fast 200ms、standard 300ms、slow 500ms、loop 1800ms；只动 `transform` 与 `opacity`，`prefers-reduced-motion` 全局降级，详见 §8。

## Shapes

- **圆角**：原始刻度为 0 / 4 / 8 / 12 / 16 / full（`--poker-radius-sm/md/lg/xl`，`tokens.css`）；8px 是按钮、输入框、面板默认，4px 是纸条与紧凑标签，胶囊用 full。**Tailwind 映射**以 `globals.css` 的 `@theme inline` 为准：`sm 4 / md 8 / lg 8 / xl 12`（`rounded-lg` 实际渲染 8px，不是 12px），大面板 / 弹窗需要 12/16px 时直接用 `--poker-radius-lg/xl`。保留 8px 渲染是紧致纸签/卡牌手感的有意裁定，不全局改 `rounded-lg`；组件内部的 6px / 10px 属特化几何，不新增全局圆角档（详见 §4.1）。
- **牌桌**：真椭圆牌桌使用 CSS `border-radius`：桌面 `50% / 50%`，移动 `50% / 40%`（`.felt-arena` / `responsive.css`，设计与尺寸单源见 §5.24），禁止用图片。
- **纸牌**：5:7.1 比例，小 42×60 / 中 56×80 / 大 76×108，圆角 7px；牌背胡桃底 + 45° 条纹 + 2px 黄铜边。筹码与庄码为正圆。
- **镶嵌线**：黄铜发线 `.hairline-brass` 为 1px 居中渐隐线；牌桌木边为内描双环（桌面 8px 胡桃轨 + 10px 轨边，移动 5px + 6px，由 `--scene-rail*` 与 `.felt-arena` 实现）；面板与卡片顶边用发线模拟嵌铜工艺。

## Components

组件库以 **class 分片 + React 基础件** 双轨实现：样式在 `src/styles/components-*.css`（或 Tailwind token 任意值），React 基础件在 `src/shared/components/ui/`（Button / Input / Textarea / Select / Dialog / Progress / Toast / Tooltip），领域组件在 `src/shared/components/{poker,feedback,academy,data-display,layout}/`。frontmatter `components` 是机器可读的组件令牌子集；具体视觉以 §5 与展示页为准。

| 组件族 | frontmatter 令牌 | 变体 / 状态与规则 |
|---|---|---|
| Button 金属族 | `{components.button-primary}`、`{components.button-primary-hover}`、`{components.button-primary-active}`、`{components.button-primary-disabled}`、`{components.button-secondary}`、`{components.button-quiet}`、`{components.button-destructive}` | 一级 `.btn-brass` 金属渐变（每屏唯一主动作）、二级 `.btn-metal` 深胡桃金属、三级 `.btn-quiet` 透明；状态：hover 渐变提亮、active 下沉 1px、disabled opacity 50% + 禁点、focus-visible 黄铜 2px ring；`hover` / `focus-visible` / `disabled` 不得省略。 |
| Input / Textarea / Select | `{components.text-input}`、`{components.text-input-focused}`、`{components.text-input-error}` | 胡桃 / 深底、1px 输入边、8px 圆角；focus-visible 黄铜 ring；error 用 `danger-text` 文案 + 语义边；disabled opacity 50%；placeholder 使用 `muted-text`。 |
| 面板与卡片 | `{components.panel}` | `.panel` 表面 `var(--hero-surface-gradient)` + 20px padding（§5.6）；`.panel-live` 顶部 2px 黄铜亮线 + 呼吸 `.live-dot`；`.module-card` 40px 图标方块（≤8% 微纹理）；`.rec-item` 3px 左侧色条；`.scenario-card` 绿呢微观场景。 |
| 纸张浮层 | `{components.dealer-slip}` | `.dealer-slip` 象牙纸 + 顶部内缩黄铜发线 + 中央 10px 黄铜钉 + 暖投影；Dialog / 移动 Sheet（顶部 8px 圆角）/ 结果纸条共用；loading / 空态 / 错误态使用同一纸张壳层；入场 300ms 上浮 + 淡入，退场 200ms 淡出。 |
| 导航 | `{components.nav-item}`、`{components.nav-item-active}` | 侧栏六项扁平导航（学习首页 / 课程主线 / 训练 / 速训 / 进度中心 / 帮助），设置走顶栏齿轮；active 为黄铜亮字 + 12–14% 黄铜渐底胶囊 + 1px 黄铜内描边 + 左侧 3px 黄铜竖条 + 右侧庄码 D；折叠态仅图标 + 3px 黄铜圆点（§5.7 / §5.24）；移动底栏 ≥44px；顶栏只放快捷入口，不承载主导航。 |
| 徽章与状态 | `{components.badge-success}`、`{components.badge-danger}`、`{components.badge-info}` | 语义 12% 底 + 同色文字 + 11px 下限；五级反馈 `.grade-best` ~ `.grade-blunder` 统一左色条；冻结卡用霜钢蓝、已完成用黄铜钢印 `.stamp`（不用绿色对勾）；warning 与主强调同色但只用于提示。 |
| 数据展示 | `{components.progress-bar}` | 进度条 / 进度环 / 铭牌 / 统计卡 / 微图 / 权益条全部用 `font-numeric`；进度填充为黄铜渐变 + 弱 glow；空态与未开始用 `hairline` 虚线 / 低透明度轨道。 |
| 扑克物理件 | `{components.playing-card}`、`{components.casino-plaque}` | 牌面象牙渐变 + 45° 暗纹；筹码径向渐变；庄码正圆黄铜 D；铭牌象牙底 + 内描双环 + Fraunces 数值；纸牌 / 筹码 / 牌桌全部 CSS 或 SVG，不用位图。 |
| 教学与内容块 | `{colors.info}` / `{colors.success}` / `{colors.warning}` 语义组合 | `.content-block` 统一 `rounded-lg p-4` + 20px 图标 + 标签 + 正文；`key-point` / `pro-tip` / `formula` / `counter-intuitive` / `theory-reference` 等类型只在色相区分，不改骨架。 |

**状态矩阵**：`focus-visible` 统一黄铜 2px outline + 2px offset（禁止默认蓝）；中性 hover 用 3–4% ivory 提亮或胡桃边亮化，语义元素 hover 仅抬升 `-bg` 透明度；active / selected 用黄铜填充族 + 深墨字；disabled 40–60% opacity + 禁点；loading 用骨架呼吸 / `.live-dot`；error 使用 `danger-text` + 语义边，绝不仅靠颜色传达（配图标与文案）。

## Do's and Don'ts

**Do**
- 主 CTA 使用金属渐变族 `{components.button-primary}`，每屏只保留一个主 CTA；次要动作用 `{components.button-secondary}` 或 quiet。分段/选项选中态优先黄铜描边 + 12–15% 黄铜底或小型蜜金 chip，避免与主 CTA 争夺金属渐变。
- 一次性信息载体（Dialog / Sheet / 结果 / 提示）用 `{components.dealer-slip}` 象牙纸条；常驻导航与外壳用胡桃木。
- 用 `{colors.ink}` / `{colors.ink-dim}` / `{colors.ink-muted}` 建立文本层级，用 `{colors.accent-text}` 做黄铜强调文字。
- 所有数值（筹码、BB、胜率、计时器）使用 JetBrains Mono + tabular-nums；所有交互图标使用 Lucide（1.5px stroke）。
- 强调可达性：WCAG 2.1 AA、44px 触摸目标、focus-visible 黄铜焦点环、`prefers-reduced-motion` 降级、颜色之外提供图标 / 文案。

**Don't**
- 不出现纯黑 `#000`、纯白 `#fff`（高对比可访问性例外：`prefers-contrast: high` 下 `--ivory` 置 `#ffffff`，见 §1.2）、高饱和霓虹色（`#4ade80` / `#f87171` / `#60a5fa` / `#fbbf24` 等）或蓝紫主 CTA。
- 不用扁平纯色做一级主按钮；不把纸张材质用于常驻导航或大面积页面底色；不在纸上复用暗色房间亮阶语义色。
- 不用 emoji 充当交互图标；不使用中文斜体；不用图片绘制椭圆牌桌；不删除 `.table-rail`。
- 不新增第二套强调色、重复导航层或游离 token；改动画参数必须引用 `src/shared/utils/motion.ts` 与动效 token。

## Responsive Behavior

- **桌面 ≥1024px**：侧栏 + 顶栏构成 L 形木框，内容按 L1/L2/L3 三档限宽居中；课程主线与地图展宽到 L2 时内部用自适应分栏承接。
- **平板 768–1023px**：侧栏保留，网格降为单列，训练场 2 列，桌沿保留。
- **移动 <768px**：侧栏切换为底部导航（5 项，≥44px）；顶栏 48px；面板 padding 12px；训练场保持 2 列；答题按钮 2×2 grid、min-height 44px；所有区域不得出现横向滚动；椭圆牌桌保持真椭圆并按移动口径收窄为 `50% / 40%`（§5.24 / §6.3）。
- **阅读**：移动端顶部 2px 黄铜阅读进度条；正文阅读列 max 65ch；`prefers-reduced-motion: reduce` 下去掉位移动画并保留淡入淡出或直接切换。

## Known Gaps

- `needs-design-decision`：当前无 Figma Variables / 外部令牌导出，色彩与尺寸的唯一权威是 `src/styles/tokens.css` 与 `src/styles/light-theme.css`；如引入设计工具，需先对齐本 frontmatter 与 CSS 变量名。
- `needs-design-decision`：扩展主题（如 `[data-theme="vip"]`）仅在 §10.3 预留 token 入口，尚无视觉稿与对比度验证。
- 组件展示页 `design-review/design-system/index.html` 是静态设计参考，不参与生产构建，不与 `src/` 组件共享运行时；实现行为以 `src/` 与测试为准。
- 本版已校对浅色主题表格与 `light-theme.css` 的差异（§2.8）；如后续调整原语，须同步本文、frontmatter 与展示页。

---

## 1. 设计哲学

### 1.1 核心气质
- **场域感优先**：打开 App 即"落座牌桌"，不是在"使用软件"，而是在"进入一场牌局"
- **物理质感**：所有组件对应真实牌室实物（牌、筹码、庄码、铭牌、木框、铜灯）
- **单重点缀**：整屏只有一个高亮色（黄铜），所有视觉重心由它引导
- **克制的奢华**：不滥用金色渐变/高光/立体，多数时间沉在胡桃木与绿呢暗色里
- **跨页签名**：Tab 栏下方的"桌沿铜钉"（`.table-rail`）是所有页面共享印记
- **雕刻感细节**：横幅顶边、卡片顶边、铭文两侧使用黄铜发线 `linear-gradient(90deg, transparent, brass, transparent)`，模拟木框嵌铜工艺

### 1.2 三不原则
1. **不出现纯黑 `#000`**：最深色 `--poker-felt-deep #0e1a14`（深墨绿），阴影带绿/棕调
2. **不出现纯白 `#fff`**：最亮色 `--poker-ivory #f3ebd9`（象牙米白）。**高对比可访问性例外**：`prefers-contrast: high` 下 `:root` 将 `--ivory` 置 `#ffffff`（`src/styles/base.css:175-188`），只在用户开启系统高对比时生效，不改变默认主题
3. **不使用第二种强调色**：除语义色外，所有可交互/高亮/装饰只用黄铜色系

### 1.3 反 SaaS 饱和色禁令
禁止高饱和霓虹色（`#4ade80`/`#f87171`/`#60a5fa`/`#fbbf24`）。所有语义色必须用"牌室化"低饱和变体（见 §2.2），模拟陶土筹码、苔藓地毯、霜钢灯座的真实色彩。

### 1.4 空间隐喻
- **页面 = 牌室**：暗角晕影模拟台灯只照亮牌桌
- **侧边栏 = 牌室墙面/酒柜**：胡桃木深色（程序化竖向木纹），固定在左，168px 宽（折叠 64px），桌面端唯一导航权威
- **顶部栏 = 牌桌上方横梁**：56px（移动 48px），薄，仅显示当前页名+状态图标，不承载导航
- **Table Rail（桌沿铜钉）**：顶部 header 正下方，全宽 12px 高，左右胡桃渐变+中央黄铜铆钉；跨所有页面的视觉锚点，模拟木桌包边，绝不可删
- **主内容 = 牌桌**：椭圆绿呢为视觉核心，面板环绕"桌下"
- **弹窗/浮层 = 发牌员递过来的纸条**：象牙纸材质浮在绿呢上方，带暖色阴影（材质契约见 §1.5，规格见 §5.23）
- **移动端底栏**：<768px 替代侧边栏，固定在底；桌面端不出现

### 1.5 材质契约（v1.8.0）

三类材质各自绑定固定角色，不得互相顶替：

| 材质 | 角色 | 承载元素 |
|---|---|---|
| **Walnut 胡桃** | 房间 | 侧边栏、顶栏（胡桃梁）、外壳框架（包住绿呢的 L 形木框） |
| **Felt 绿呢** | 画布 | 页面画布、牌桌、训练台面 |
| **Ivory paper 象牙纸** | 纸条 | Dialog、移动端反馈 Sheet、ResultSummary、快捷键浮层 |
| **Brass 黄铜** | 镶嵌 | 只做镶嵌 / 发线 / 主 CTA / 焦点环，不做大面积表面 |

> 核心句：**「牌室是深色的，但发牌员递给你的东西是纸。」**

- 判定规则：任何「发牌员递给你」的一次性信息载体（对话、结果、提示、快捷键）用纸张材质；常驻导航与外壳用胡桃木；训练台面用绿呢。
- **浮层材质边界（v1.9.2）**：下拉菜单（Select）与悬停提示（Tooltip）属于房间面控件（房间色 `--color-popover`），不属纸条；二者层级统一 z-100（§6.4）。
- 纸张作用域内必须把 ink / brass / 语义 / 表面 token 重锚为 §2.6 的 paper 值（见 §5.23），禁止逐处写死字面色值。
- 反模式：把纸张用于常驻导航或大面积页面底色；在纸上直接沿用暗色房间的亮阶语义色。

---

## 2. 色彩系统（Color Tokens）

所有颜色以 CSS 变量定义在 `:root`，前缀 `--poker-`。

### 2.1 主色板（4 大家族）

| 家族 | Token | HEX | 用途 |
|---|---|---|---|
| **Felt 绿呢** | `--poker-felt-deep` | `#0e1a14` | 页面底色、最深暗角 |
| | `--poker-felt` | `#15301f` | 卡片底色、面板底 |
| | `--poker-felt-raised` | `#1d4029` | 悬停态、次级表面 |
| | `--poker-felt-light` | `#245035` | 边框、分割线（亮侧） |
| | `--poker-felt-center` | `#1f5233` | 牌桌中心最亮绿 |
| | `--poker-felt-glow` | `rgba(224,189,117,0.07)` | 黄铜灯光晕染 |
| **Walnut 胡桃** | `--poker-walnut` | `#241a10` | 侧边栏底、深色面板 |
| | `--poker-walnut-raised` | `#3a2a18` | 面板抬升态、hover 底 |
| | `--poker-walnut-border` | `#4a3825` | 所有 1px 边框 |
| | `--poker-walnut-light` | `#4d3a24` | 边框亮侧、刻印文字 |
| **Ivory 象牙** | `--poker-ivory` | `#f3ebd9` | 主文字、牌面 |
| | `--poker-ivory-dim` | `#cabf9f` | 次级文字、按钮默认 |
| | `--poker-ivory-muted` | `#b0a68c` | 说明、禁用、占位（felt 5.89:1 / felt-raised 4.78:1，见 §2.7） |
| **Brass 黄铜** | `--poker-brass` | `#c9a25e` | 主强调、CTA 默认、图标（作文字时用 `--brass-text`，§2.7） |
| | `--poker-brass-bright` | `#e8c97e` | 高亮态、active、glow |
| | `--poker-brass-deep` | `#a07d3d` | 黄铜暗侧、按压态、渐变停靠（不作文字色 —— 文字用 `--brass-text`，§2.7） |
| | `--poker-brass-dark` | `#8a6b30` | 黄铜最深、暗纹 |
| | `--poker-brass-muted` | `#b09050` | 黄铜中阶、次级强调 |
| | `--poker-brass-glow` | `color-mix(in srgb, var(--brass-bright) 12%, transparent)`（`--brass-glow`，`tokens.css:34`） | 黄铜辉光背景 |

### 2.2 语义色（低饱和牌室化，v1.1）

| Token | HEX | -bg（12% 透明） | 用途 |
|---|---|---|---|
| `--poker-success` | `#7fb883`（苔藓绿） | `rgba(127,184,131,0.12)` | +EV、正确、已掌握、完成 |
| `--poker-danger` | `#c25a4c`（陶土红） | `rgba(194,90,76,0.12)` | 弃牌、错误、-EV、严重警告 |
| `--poker-warning` | `#c9a25e`（黄铜同色） | `color-mix(in srgb, var(--brass) 14%, transparent)`（`--poker-warning-bg`；light 同为 14%） | 注意、计时器紧迫（与主强调色统一） |
| `--poker-info` | `#8ba59b`（鼠尾草灰绿） | `rgba(139,165,155,0.12)`（`--poker-info-bg`） | 提示、中性说明、GTO 推荐 |
| `--poker-frost`（深阶 `--poker-frost-deep` `#5e8796`） | `#a8c4cf`（霜钢蓝） | `rgba(168,196,207,0.12)`（`--poker-frost-bg`） | 冻结卡、保护类状态（非 CTA） |

> 语义 token 以 `src/styles/tokens.css:68-88` 为准（light 覆盖见 `light-theme.css:31-52`）。冻结色唯一命名是 `--poker-frost` / `--poker-frost-deep` / `--poker-frost-bg`，`--poker-freeze` 不存在；`--poker-moss`（`#6a8a5a`）与 `--poker-success`（`#7fb883`）是两个独立 token（§2.4）。

使用规则：
- 必须搭配 `-bg` 变体作底色，禁止大面积纯语义色做背景
- 语义色仅用于反馈/状态，绝不可做主 CTA 或导航高亮
- 反馈条用 `linear-gradient(90deg, semantic-bg, transparent)` 横向渐变
- 图标跟随语义色（对勾=success、叉=danger、i=info、雪花=freeze）
- **hover/active 变体规则（v1.3.2）**：语义色可交互元素 hover 时底色透明度由 12% 提升至 18–20%（如 `success-bg` → `rgba(success, 0.18)`），文字色不变；active/选中态可叠加 1px 同色边框（40–60% 透明）；禁止 hover 切换为更高饱和的异色，禁止各模块自造 hover 色值
- **暗底文字亮阶（v1.3.2）**：`--poker-indigo` / `--poker-terra` 作大面积底色时文字用对应亮阶 token（`--poker-indigo-bright` / `--poker-terra-bright`），保证暗底对比度

### 2.3 花色
| Token | 颜色 | 花色 |
|---|---|---|
| `--suit-heart` / `--suit-diamond` | `#d04545`（酒红，非正红） | ♥ ♦ |
| `--suit-club` / `--suit-spade` | `#f3ebd9`（象牙白；light 重锚 `#2a2113`，`light-theme.css:68-70`） | ♣ ♠ |

> **v1.3.1 变更**：♣♠ 在暗色由深棕近黑改为象牙白 `#f3ebd9`（`tokens.css:111-115`）。原因：本平台默认暗底（felt 绿呢），深棕色花色在暗底几乎不可见；象牙白花色在绿呢/胡桃暗底上对比度充足（≥7:1），同时与牌面象牙色系一致。浅色主题下 ♣♠ 自动翻为深墨 `#2a2113` 保证可读；亮底场景（如分享卡片 canvas）需单独覆盖为深色花色。花色 token 的唯一命名是 `--suit-*`，无 `--poker-heart` / `--poker-diamond` / `--poker-club` / `--poker-spade` 别名。

### 2.4 功能装饰色（慎用）
| Token | HEX | 用途 |
|---|---|---|
| `--poker-gold` | `#d4a84b` | 金牌/成就徽章（`tokens.css:87`） |
| `--poker-bronze` | `#cd7f32` | 铜牌徽章；银牌用 `--poker-ivory-dim` 暖银、钻石用 `--poker-frost` |
| `--clay` | `#a83838` | 红色筹码（黏土红）；作文字时用 `--clay-text`（§2.7） |
| `--sage` | `#6b8e7a` | 中性数据 / 策略条；作文字时用 `--sage-text`（§2.7） |
| `--poker-indigo` / `--poker-indigo-bright` | `#4a5a7a` / `#8ea4c4` | 石板靛（策略/进阶类标签底 / 暗底文字亮阶） |
| `--poker-terra` / `--poker-terra-bright` | `#965a3e` / `#c98a63` | 陶土赭（心理/弱项类标签底 / 暗底文字亮阶） |
| `--poker-frost` / `--poker-frost-deep` | `#a8c4cf` / `#5e8796` | 霜钢蓝（冻结卡；`--poker-frost-bg` 为 12% 底） |
| `--poker-moss` | `#6a8a5a` | 苔藓绿（辅助图表 / 低优先级语义） |
| `--poker-success` | `#7fb883` | 成功态（与 `--poker-moss` 分开定义，见 §2.2） |
| `--poker-danger` | `#c25a4c` | 陶土红（危险态） |
| `--poker-leather` | `#c08a5a` | 皮革赭（hand-history 模块主题色，§5.18） |

> **命名唯一性**：上表为 `src/styles/tokens.css` 的实际 token 名，禁止复活已废弃或从未落地的别名（`--poker-clay`、`--poker-sage`、`--poker-terracotta`、`--poker-freeze`、`--poker-heart` / `--poker-diamond` / `--poker-club` / `--poker-spade`、`--poker-shadow` / `--poker-shadow-sm` / `--poker-shadow-lg` / `--poker-shadow-brass`）。`src/shared/components/poker/Chip.test.tsx` 已断言红色筹码只引用 `--clay`、不得出现 `--poker-clay`。

### 2.5 渐变规范
- **页面底暗角**（`base.css` `body::after`）：`radial-gradient(ellipse 65% 55% at 50% 30%, transparent 50%, rgba(6,13,9,0.35) 78%, rgba(6,13,9,0.55) 100%)`（端色即 `--grad-felt-deep-2` `#060d09`）
- **页面灯晕**（`base.css` `body::before`）：`radial-gradient(ellipse 75% 55% at 50% 25%, color-mix(in srgb, var(--brass-bright) 6%, transparent) 0%, transparent 65%)`
- **黄铜按钮 / 横幅**：统一读 `var(--brass-fill-gradient)`（`tokens.css:274`；dark `#f0d48a → #c9a25e → #a07d3d`，light 由 `light-theme.css:99` 重锚）。`.btn-brass`、`.path-banner`、`.quick-drill-card`、`.streak-dot.today` 共用同一渐变，不存在「横幅略深于按钮」的第二套渐变；hover / active 用 `--brass-fill-gradient-hover` / `-active`。
- **胡桃面板**：`.panel` 读 `var(--hero-surface-gradient)`（`tokens.css:224`：dark `--walnut → --felt-deep`；light `light-theme.css:77`：`--felt → --felt-raised`），不单独写 `#241a10 → #1a1308` 私有渐变。
- **雕刻发线**：`.hairline-brass` 用 `linear-gradient(90deg, transparent, color-mix(in srgb, var(--brass) 50%, transparent), transparent)`（`components-core.css:648`）；禁止新增黄铜字面 rgba（§2.8）。
- **牌桌绿呢**：多层 radial-gradient 叠加，中心亮边缘暗（`--grad-felt-1..5`，见 `.felt-arena`）。
- **深色金属按钮**：`.btn-metal` 用 `linear-gradient(180deg, var(--grad-walnut-dark-1), var(--grad-walnut-dark-2))` + 黄铜 inset 高光（`components-core.css:601-606`）。

### 2.6 纸张色板（v1.8.0）

「发牌员纸条」专用表面与文字色，独立于 §2.1–§2.4 的暗色房间色板；仅在纸张作用域内生效（重锚方式见 §5.23）。

| Token | Dark（默认） | 用途 |
|---|---|---|
| `--paper` | `#f4ecda` | 纸条底 |
| `--paper-raised` | `#faf4e6` | 纸条内抬升块（表头、代码块） |
| `--paper-edge` | `#d6c8a8` | 纸条 1px 边、内外分隔 |
| `--paper-ink` | `#241c10` | 纸条主文字 |
| `--paper-ink-dim` | `#4f452f` | 纸条次级文字 |
| `--paper-ink-muted` | `#6f6449` | 纸条说明 / 禁用 |
| `--paper-rule` | `rgba(90,70,35,.22)` | 纸条内发线 / 分隔线 |
| `--paper-brass` | `#8a641f` | 纸条上的黄铜强调（深阶） |
| `--paper-success` | `#2f6b3a` | 纸条语义成功 |
| `--paper-danger` | `#a63f30` | 纸条语义危险 |
| `--paper-warning` | `#8a641f` | 纸条语义警告 |
| `--paper-info` | `#3f6b5c` | 纸条语义信息 |

**Light theme 差异**：仅调底色与边 —— `--paper #fbf6e8` / `--paper-raised #fffaf0` / `--paper-edge #cdbb95` / `--paper-brass #7d5c22`；ink 与四个语义色不变。

硬性要求：
- 纸上文字对比度 ≥ 4.5:1；主文字（`--paper-ink` 落于 `--paper`）≥ 7:1。
- 纸上语义色只使用上表深阶值，禁止直接复用暗色房间的亮阶语义色（`--poker-success` 等）作为纸上文字色。
- 纸条作用域内须重锚 ink / brass / 语义 / 表面 token，含 globals.css alias 与 Tailwind `@theme` 颜色别名；§2.7 的文本色阶同样要重锚（`--clay-text` / `--danger-text` → `--paper-danger`，`--sage-text` → `--paper-success`，`--brass-text` → `--paper-brass`，`--ivory-muted` → `--paper-ink-muted`）。

### 2.7 文本专用色阶（对比度纪律）

部分色板原语兼作「填充 + 文字」，在 felt 上作文字时达不到 AA（`--clay` 2.23:1、`--poker-danger` 3.30:1、`--sage` 3.92:1、`--brass-deep` 3.73:1）；light theme 下 `--brass` 落于羊皮底仅 3.43:1。文字统一改用下列专用阶，原语保留作填充 / 描边 / 渐变停靠。

| Token | Dark（默认） | Light theme | 用途 |
|---|---|---|---|
| `--clay-text` | `#e3907b` | `#a8442f` | 文字色：clay 语义文字（felt 5.79:1 / felt-raised 4.70:1） |
| `--danger-text` | `#e3907b` | `#a63f30` | 文字色：错误 / 亏损 / -EV（felt 5.79:1；danger-bg 底 5.23:1） |
| `--sage-text` | `#9fc0a9` | `#2f6b3a` | 文字色：中性数据 / 辅助说明（felt 7.18:1 / felt-raised 5.82:1） |
| `--brass-text` | `#c9a25e` | `#75531d`（`light-theme.css:58`） | 文字色：黄铜强调文字（eyebrow / 小标签 / 数值 / 链接）（dark felt 5.98:1、felt-raised 4.85:1；light felt 6.13:1、felt-raised 6.58:1、walnut 5.80:1、walnut-raised 5.12:1；纸上落 `--paper-brass`） |
| `--ivory-muted` | `#b0a68c` | `#665b43`（`light-theme.css:22`） | 最低阶说明文字（dark felt 5.89:1 / felt-raised 4.78:1；light felt-deep 5.13:1 / walnut-raised 4.80:1） |

> **浅色同源**：`#7d5c22` 在浅色是 `--brass-deep`（`light-theme.css:26`，也等于纸面 `--paper-brass`），不是 `--brass-text`；`--brass-text` 浅色值为 `#75531d`，`--ivory-muted` 浅色值为 `#665b43`（§2.8 同值）。

**墨色职责（两种墨不混用）**：

- `--primary-foreground`（dark `#1a1612`）→ `--brass-fill-ink`（light 重锚 `#241c10`）：黄铜渐变 / 蜜金实底上的文字（`.btn-brass`、`.pill.active`、侧栏庄码 D）；frontmatter `colors.on-primary` 指此墨色。
- `--stable-ink`（`#2a2113`，主题不变）：象牙铭牌、纸面深墨与 brass / ivory 上的稳定墨色。`globals.css:36` 的 `--color-primary-foreground: var(--stable-ink)` 是 shadcn 遗留映射，实测 `text-primary-foreground` / `bg-primary` 在 `src/**/*.tsx` 中 0 处使用，当前无视觉影响；后续可清理该死映射（本任务不改代码）。文档以实际 token 映射为准，不以 `--color-primary-foreground` 反推 `--brass-fill-ink`。

使用规则：
- 四个 `*-text` 只用于 `color` / `text-[...]`，**禁止**用作 `bg-*` / `border-*` / `fill-*`；填充、描边、渐变停靠继续用 `--clay` / `--danger` / `--sage` / `--brass` / `--brass-deep` / `--poker-danger` 原值。
- 黄铜文字一律 `--brass-text`（dark felt 5.98:1 / felt-raised 4.85:1；light felt 6.13:1 / felt-raised 6.58:1 / walnut-raised 5.12:1），`text-[var(--brass-text)]` 取代 `text-[var(--brass)]`；`--brass` / `--brass-deep` 只作填充、描边、图标与渐变停靠，不得作正文文字色。`--brass-text` 在 dark 与 `--brass` 同值（`#c9a25e`），暗色观感零变化，仅在 light / 纸面 / 高对比档切换。
- 纸张作用域（`.dealer-slip`）内三者重锚为 `--paper-danger` / `--paper-success`，`--brass-text` 重锚为 `--paper-brass`，`--ivory-muted` 重锚为 `--paper-ink-muted`（§5.23、§2.6）。
- `prefers-contrast: high` 下再提亮一档（dark）/ 加深一档（light），与 `--ivory-muted` 的高对比处理同步。

### 2.8 浅色主题「白天牌室」（v1.9.0）

浅色主题不是暗色的简单反相，而是「同一间牌室拉开窗帘」：页面与面板变为羊皮纸/浅木，绿呢牌桌、牌背、场景卡仍是深色物理物件，黄铜加深为可读的深黄铜。

**架构（三层）**

1. **Primitive**：`--felt-*` / `--walnut-*` / `--ivory-*` / `--brass-*` / `--poker-*`。`html[data-theme="light"]` 只覆盖这些原语。
2. **Semantic**：组件只读 `--room-page` / `--room-surface` / `--room-surface-raised` / `--room-inset` / `--room-line` / `--room-ink*` / `--room-accent-text` / `--room-hairline` / `--hero-surface-gradient` / `--question-card-gradient`。
3. **Component**：`.panel`、`.course-card`、`.theme-card`、`.puzzle-card`、`.opponent-card`、`.mentor-card`、各 Hero 使用 semantic gradient；light 主题不再逐个组件写 surface 补丁。

**Light token 要点**

| Token | Light 值 | 说明 |
|---|---|---|
| `--felt-deep` | `#ebe5d7` | 页面羊皮纸底 |
| `--felt` / `--felt-raised` | `#f5f0e4` / `#fcf8ee` | 面板 / 抬升面 |
| `--walnut` / `--walnut-raised` | `#f0ead9` / `#e6dcc7` | 浅木侧栏 / 抬升 |
| `--ivory` / `--ivory-dim` / `--ivory-muted` | `#2a2113` / `#4c4230` / `#665b43` | 深墨文字；muted 在 felt-deep 5.13:1、walnut-raised 4.80:1（§2.7 同值） |
| `--brass-text` | `#75531d` | 黄铜文字深阶（felt 6.13:1 / felt-raised 6.58:1 / walnut-raised 5.12:1；`#7d5c22` 是 `--brass-deep`，勿混） |
| `--clay-text` / `--danger-text` / `--sage-text` | `#a8442f` / `#a63f30` / `#2f6b3a` | 语义文字深阶 |
| `--hero-surface-gradient` | `felt → felt-raised` | Hero/panel 线性底；dark 为 `walnut → felt-deep` |
| `--question-card-gradient` | `walnut → walnut-raised` | 题目卡专用 |
| `--room-inset` | `rgba(90, 70, 35, 0.1)` | 通用内嵌压暗块（统计小格 / 胶囊标签）；dark 为 `rgba(20, 14, 6, 0.28)` |
| `--plaque-ink-muted` / `--frost-chip-ink` | `#6e6553` / `#2c4f5e` | 物理铭牌 / 冻结筹码固定文字色（不随主题翻转） |
| `--chip-inset` | `var(--walnut-raised)` | 课程阶梯章节 / 课时 chip 基础态表面；dark 为 `rgba(0,0,0,0.16)` 压暗层 |
| `--level-active-shadow` | `inset 发线 + var(--shadow)` | 当前 Level 行抬升；dark 为 `inset 发线 + 0 6px 22px rgba(0,0,0,0.25)` |

**硬性规则**

- light 主题块只允许 token 声明 + 物理物件白名单；新增组件级补丁必须先登记 `src/guards/README.md` 与本文档。
- 物理物件保持深色：`.felt-arena` / `.mini-felt` / `.scenario-card` / 牌背 / HandReplayer 桌面 / 分享卡。
- 黄铜发线、glow、alpha 背景统一用 `color-mix(in srgb, var(--brass) …)`；禁止新增黄铜字面 rgba。
- 阴影使用 `--shadow-*` 或深棕 rgba；禁止新增纯黑冷投影。
- 组件表面浅色差异统一由语义 token 承担（`--module-card-bg` / `--rec-item-bg` / `--streak-rail-bg` / `--first-visit-banner-bg` / `--rp-metric-bg` / `--concept-card-*` / `--faq-item-*` / `--puzzle-card-border` / `--quick-path-num-bg`）；组件分片禁止新增 `html[data-theme="light"]` 补丁，仅环境光 `body::before/after` 与 `.felt-ambient` 保留白名单。
- 对比度：light 房间正文/次级/说明/黄铜/语义文本 ≥ 4.5:1；主文字 ≥ 7:1；说明文字在浅木侧栏 ≥ 4.5:1。
- PWA `manifest.json` 的 `background_color` 保持品牌深绿（启动屏是品牌时刻）；浏览器 chrome 的 `theme-color` 由 `useThemeApplier` 随主题切换。

### 2.8.1 牌桌控件与金属填充（v1.9.1）

「白天牌室」下大面黄铜不再直接使用 `--brass` 原语（其浅色值为可读深阶，作大面填充会形成深芥末色块），统一改读填充族：

| Token | Dark | Light | 用途 |
|---|---|---|---|
| `--brass-fill` | `var(--brass)` | `#c9a25e` | 选中态 / 次按钮的蜜金实底 |
| `--brass-fill-ink` | `var(--primary-foreground)` | `#241c10` | 蜜金实底上的墨色文字（≥ 7:1） |
| `--brass-fill-border` | `var(--brass-dark)` | `#96712c` | 蜜金实底 1px 描边 |
| `--brass-fill-gradient` / `-hover` / `-active` | 既有金属渐变 | 柔和蜜金渐变 | `.btn-brass`、`.action-mini`、streak today、路径/速训横幅 |

- `.btn-brass`、`.pill.active`、`.action-mini`、RangeGrid 选中格、各训练器与学院 CTA 只读填充族；`--brass` / `--brass-text` 继续用于图标、文字、发线与 focus ring。
- **牌桌物理件**：新增 `--scene-vignette*` / `--scene-drop-*` / `--scene-rail*`。light 下绿呢仍为深色，但去掉近黑收边、改用暖棕投影与胡桃木轨；dark 值等于原实现，观感不变。
- **位置语义**：`--position-selected-bg/ink` 在 light 下取蜜金（dark 保留 sage）；`--sage-fill`（light `#4f7059`）承载 sage 实底徽章/策略条上的象牙字；`PositionBadge` 的 clay / sage 实底文字改用 `--stable-ivory`，避免 light 下 `--ivory` 翻成深墨导致对比不足。
- **条带材质**：`.difficulty-ladder` / `.streak-dot.missed` / `.rec-item:hover` / 移动端 `.quick-path-node` 改由 `var(--walnut*)` 混色，不再使用深棕字面 rgba。
- 守卫白名单只减不增：本节全部为 token 声明与既有规则的 token 化；`lightThemeSurfaceGuard` 的组件级浅色选择器只允许环境光 3 条（`.felt-ambient` / `body::before` / `body::after`，见 `src/guards/README.md`），黄铜字面 rgba 清零与黑色 rgba 棘轮保持不变，不得新增。

---

## 3. 字体系统

### 3.1 三族分工
| CSS 类 | 字体族 | 用途 |
|---|---|---|
| `.font-display` | **Fraunces**（基线 `base.css:64-70`：`opsz 96`、`SOFT 50`、`letter-spacing -0.012em`、`font-weight 500`；无 `WONK`；标题类组件可按需覆盖 `opsz 144`） | 标题、品牌名、大数字、铭牌 |
| `body / 默认` | **Inter Tight** 400/500/600 | 正文、按钮、UI 控件 |
| `.font-numeric` | **JetBrains Mono** (tabular-nums) | 筹码、BB、胜率、百分比、计时器 |

中文回退：`'Source Han Serif SC','Songti SC',serif`（display）/ `system-ui,-apple-system,sans-serif`（sans）

### 3.2 禁用规则（v1.1）
- **禁止中文斜体**：中文字形无斜体设计，浏览器合成 italic 会产生锯齿伪斜。中文格言必须使用 `.motto-engraved` 组件，不得用 `font-style: italic`
- 英文格言 italic 仅在 Fraunces 上使用，沿用 `.font-display` 的 `opsz 96` / `SOFT 50` 基线（`base.css`）；组件可单独覆盖 `opsz 144`，不写 `WONK`

### 3.3 字号层级
| 层级 | 字号 | 字族 | 字重 | 行高 | 用途 |
|---|---|---|---|---|---|
| Hero | 48–60px | Fraunces | 500 | 1.05 | 登录/开局大标题 |
| H1 / Page Title | 20–22px | Fraunces | 600 | 1.2 | 顶栏页面名 |
| H2 / Panel Title | 15–16px | Fraunces | 600 | 1.3 | 面板标题 |
| H3 / Section | 13–14px | Inter Tight | 600 | 1.4 | 小节标题、标签 |
| Body | 12–13px | Inter Tight | 400/500 | 1.5 | 正文 |
| Caption / 微文字 | 11px 起 | Inter Tight | 400 | 1.4 | 注释、次要信息；**功能性微文字下限 11px**（导航标签、选项字母、图例释义、数值、徽章计数、术语别名等承载功能信息的微文字，详见 §13.3.3） |
| Eyebrow | 10px | Inter Tight | 600 uppercase | 1.2 | 使用 `text-3xs`（`--text-3xs: 10px`，`globals.css:59-62`），tracking 0.18–0.2em，**仅限装饰性分组标签**（aria-hidden 或非信息承载）；`text-2xs` 是 11px 功能下限，功能性微文字一律 `text-[11px]` / `text-xs`；9px 字号档已废止 |
| Numeric Big | 28–36px | Fraunces/JetBrains | 600/700 | 1 | 铭牌数值、关键数据 |
| Lesson Reading / 课程阅读正文 | 14px | Inter Tight | 400/500 | 1.7 | 课程理论讲解正文（max-w-prose 65ch 阅读列） |
| Lesson Heading / 课程内容标题 | 20px | Fraunces | 600 | 1.4 | 课程内容 heading 段 |
| Motto | 11px | Fraunces italic | 400 | 1 | 两侧发线包裹格言，letter-spacing 0.15em |

---

## 4. 间距、圆角、阴影

### 4.1 间距与圆角（4px 基准）
| 代号 | 值 | 用途 |
|---|---|---|
| `--poker-radius-sm` | 4px | 小芯片、tag、纸条（`.dealer-slip`） |
| `--poker-radius-md` | 8px | 按钮、输入框、徽章、面板默认（`.panel` / `.btn-brass` 等实际消费） |
| `--poker-radius-lg` | 12px | 大卡片、弹窗（显式使用） |
| `--poker-radius-xl` | 16px | 大面板、大弹窗（显式使用） |
| 真椭圆牌桌 | 桌面 `50% / 50%` · 移动 `50% / 40%` | 真椭圆牌桌，设计单源见 §5.24 |
| 筹码/庄码 | 50% | 正圆 |

**Tailwind 映射（实际渲染）**：`globals.css:67-71` 的 `--radius-sm/md/lg/xl` 分别映射到 `--poker-radius-sm/md/md/lg`，即 `sm 4 / md 8 / lg 8 / xl 12`；`rounded-md` 与 `rounded-lg` 都渲染 8px，12px 只由 `--poker-radius-lg` 显式使用。**设计理由**：紧致纸签 / 卡牌手感，控件与常规卡片统一收在 8px；大面板与弹窗用 `--poker-radius-lg`（12px）/ `--poker-radius-xl`（16px）拉开层级。全仓 `rounded-lg` 保持 8px 渲染，不做全局迁移；如未来把 `--radius-lg` 改为 12px，需单独立项并复核所有纸质表面。

布局间距使用 `4/8/12/16/20/24/32/40`，保持 4px 倍数。

### 4.2 阴影层级
| Token | 单源 | 语义 |
|---|---|---|
| `--shadow-sm` | `tokens.css:254`（light `light-theme.css:82`） | 卡片内小元素、chip |
| `--shadow` | `tokens.css:255`（light `light-theme.css:83`） | 面板、按钮默认、纸条投影 |
| `--shadow-lg` | `tokens.css:256`（light `light-theme.css:84`） | 弹窗、悬浮面板、牌桌 |
| `--shadow-brass` | `tokens.css:257`（light `light-theme.css:85`） | 黄铜高亮（CTA glow） |
| `--shadow-brass-btn` | `tokens.css:264`（light `light-theme.css:86`） | 一级黄铜主 CTA 的金属浮起（§5.5）；dark 为 `0 3px 10px color-mix(in srgb, var(--brass) 25%, transparent), inset 0 1px 0 rgba(255,240,200,0.55)` |

> **命名**：阴影 token 的唯一前缀是 `--shadow-*`（无 `--poker-shadow*` 别名）；数值只在 `tokens.css` / `light-theme.css` 定义，本文不复制两套副本。

特殊（均以 token 表达）：
- **牌桌投影**：`var(--scene-drop-md), var(--scene-drop-lg)`（双层浮起，`tokens.css:272`）
- **inset 绿呢暗角**：`inset 0 0 100px var(--scene-vignette)`（`tokens.css:270`）
- **黄铜横幅深投影**：`rgba(10,8,4,.3)` 暖阴影，`.path-banner` 用 `0 4px 18px`、`.quick-drill-card` 用 `0 4px 16px`（`components-academy.css:6` / `components-core.css:525`，§5.9）

### 4.3 边框与雕刻线
- 默认边框：`1px solid var(--walnut-border)`
- 黄铜发光边：`1px solid var(--brass)` + `box-shadow: var(--shadow-brass-glow-sm)`（`0 0 8px color-mix(in srgb, var(--brass) 50%, transparent)`，`tokens.css:259`）
- 双线木边（牌桌 rail）：桌面 `inset 0 0 0 8px var(--scene-rail), inset 0 0 0 10px var(--scene-rail-edge)`（移动 5px + 6px，`components-core.css:270-273` / `responsive.css:28-34`）
- 金色内描线（牌面）：`inset 0 0 0 3px rgba(255,255,255,0.4), inset 0 0 0 4px color-mix(in srgb, var(--brass) 30%, transparent)`（`components-core.css:348`）
- 黄铜雕刻发线 `.hairline-brass`：`height:1px; background:linear-gradient(90deg, transparent, color-mix(in srgb, var(--brass) 50%, transparent), transparent);`（`components-core.css:648`）

---

## 5. 组件库

### 5.1 扑克牌 `.playing-card`
- 尺寸：`.small 42×60` / `.medium 56×80` / `.large 76×108`（5:7.1）
- 牌面：象牙白渐变 `#f8f2e2→#e5dcc4`，圆角 7px，45° 暗斜纹
- 角落：绝对定位 top/bottom 5px，rank+suit 竖排，右下角旋转 180°
- 牌背 `.card-back`：胡桃底+45°条纹，2px 黄铜边+内描金
- 阴影：三层投影（近1px/中4px/远8px），模拟纸卡漂浮
- 动画：`.card-wait` 呼吸缩放+明暗交替 1.8s 循环

### 5.2 筹码 `.chip`
- 正圆，径向渐变 `circle at 35% 35%, 亮, 基色 55%, 暗色 100%`
- 面值数字居中 `font-numeric`，28/32/36px
- 基础色：`.chip-brass` 黄铜 / `.chip-red` 黏土红 / `.chip-frost` 霜钢蓝（冻结卡，v1.1）/ `.chip-green/.chip-black`（预留）
- 堆叠：`.chip-stack` 负 margin 垂直叠放，单 chip 间 2–3px 可见边
- **数字禁忌**：普通筹码不叠印数字，仅特殊用途（如连击天数 top chip）允许 8px 小号

### 5.3 庄码 Dealer Button
- 正圆 22–36px，黄铜渐变
- 居中斜体 Fraunces "D" 字，颜色 `text-[var(--primary-foreground)]`（`AppLayout.tsx:139-141`；与 §2.7 的蜜金实底墨色同源）
- 用于：导航 active 指示、座位庄家位
- **折叠态降级例外**：侧边栏折叠（仅图标，w-16）时庄码降级为激活项图标下方 3px 黄铜小圆点（`--brass`），避免 22px 庄码与 20px 图标重叠；展开态恢复完整庄码

### 5.4 赌场铭牌 `.casino-plaque`
- 象牙白底 `var(--stable-ivory) → var(--grad-plaque)`（`tokens.css:168/126`），1px 黄铜边（`color-mix(in srgb, var(--brass) 50%, transparent)`），6px 圆角
- 内描金双环（3px 白 + 4px 黄铜半透明；`components-core.css:348`）
- 三层结构：大数值（Fraunces 22px；`plaque-sm` 18px / 移动 15px）/ 标签（11px uppercase，`--plaque-ink-muted`）/ 副标（JetBrains 11px，`--ivory-muted`）——功能性微文字 11px 下限，无 8–9px 档
- 黄铜变体 `.casino-plaque-brass`：金底棕字+外发光（v1.1 起慎用，避免与 ELO 徽章重复）
- 小尺寸 `.plaque-sm`：用于椭圆牌桌四角
- **ELO 徽章专用** `.elo-badge`：♠+段位+数字，独立使用，不与 brass plaque 重复展示

### 5.5 按钮（金属族，单一实现）

当前样式只保留三级金属族（`components-core.css` 的 `.btn-brass` / `.btn-metal` / `.btn-quiet`，均入 `@layer components`）；旧 `.btn-fold` / `.btn-call` / `.btn-allin` / `.btn-ghost` 已不存在，禁止在文档或组件中引用。

| 类 | 表面 | 文字 | 边框 / 阴影 | 用途 |
|---|---|---|---|---|
| `.btn-brass` 主 CTA | `var(--brass-fill-gradient)`（`tokens.css:274`） | `var(--brass-fill-ink)`（dark `#1a1612` / light `#241c10`） | `1px solid var(--brass-fill-border)` + `var(--shadow-brass-btn)` | "在范围内" / "开始训练" / "继续学习"等每屏唯一主动作 |
| `.btn-metal` 次级 / 高风险 | `linear-gradient(180deg, var(--grad-walnut-dark-1), var(--grad-walnut-dark-2))` | `var(--brass-bright)` | `1px color-mix(in srgb, var(--brass) 40%, transparent)` + `inset 0 1px 0 color-mix(in srgb, var(--brass-bright) 18%, transparent)` | 同组次动作、高风险动作、结果页次级动作 |
| `.btn-quiet` 三级 | transparent；hover `color-mix(in srgb, var(--ivory) 6%, transparent)` | `var(--ivory-dim)`；hover `var(--ivory)` | 无边框 | 取消 / 跳过 / 链接类 |
| `.pill` 筛选 / 标签 | transparent；hover 边框黄铜 30% | `var(--ivory-muted)`；hover `var(--ivory-dim)` | `1px solid var(--walnut-border)` | 位置选择、模式切换 |
| `.pill.active` | `var(--brass-fill)` | `var(--brass-fill-ink)` | `1px solid var(--brass-fill-border)` | 选中态 |
| `.pill.active-soft` | `color-mix(in srgb, var(--brass) 12%, transparent)` | `var(--brass-bright)` | `1px color-mix(in srgb, var(--brass) 50%, transparent)` | 柔和选中态 |

**按钮金属族（三级层次）**：主按钮是金属件，不是色块。

| 层级 | 实现 | 规格 | 用途 |
|---|---|---|---|
| 一级 主 CTA | `.btn-brass` | `var(--brass-fill-gradient)` + `var(--shadow-brass-btn)` + 1px `var(--brass-fill-border)` | 每屏唯一主动作 |
| 二级 次级 | `.btn-metal` | 深胡桃金属 `--grad-walnut-dark-1/2` + 黄铜字 `--brass-bright` + 黄铜 inset 高光 | 同组次动作、高风险动作 |
| 三级 quiet | `.btn-quiet` | 透明底、无边，hover 中性提亮（`var(--ivory)` 6%） | 取消 / 跳过 / 链接类 |

- **墨色（§2.7）**：`.btn-brass` / `.pill.active` 的文字统一取 `--brass-fill-ink`，不写 `#1a1308` 或 `#1a1612` 字面量；`#1a1612` 是 `--primary-foreground` 的暗色值，浅色下由 `light-theme.css` 重锚为 `#241c10`。
- **反模式（v1.8.0）**：纯色平铺主按钮（黄铜实底、无渐变、无投影）一律不合规，必须落回一级金属族。

**行动按钮色阶**：fold=陶土红 → call=深胡桃 → raise=黄铜 → all-in=深胡桃嵌黄铜，按风险递增排列。

**Puzzle ActionTier（v1.9.0，防答案暗示）**：谜题选项按行动强度分三档，边框/背景/标签/gauge/图标统一读 `--tier-*`，不得各自取色。

| 档位 | 语义 | 色族 | 说明 |
|---|---|---|---|
| `passive` | 弃守 / 过牌 | 石板靛 indigo | 低权重、保守 |
| `standard` | 跟注 / 下注 / 加注 | 黄铜 brass | 中等权重 |
| `aggressive` | 全下 | 陶土赭 terra | 高权重，与 danger 反馈保持可辨差异 |

- 答题前**不得**出现 success / danger 语义色；正确/错误反馈只在答后覆盖 tier。
- `DifficultyTier`（题目难度：beginner / intermediate / advanced）是另一套语义，不与 ActionTier 混用颜色。
- light 主题通过 token 自动联动，不再为 action tile 写组件级补丁。

**平权答题选项按钮（v1.3.2）**：range-trainer QuizCard 等「三选一」答题场景中，fold/call/raise 是三个**平权选项**（非一个主 CTA + 两个次要动作），须保证三者视觉权重相当且互相可区分——三色相并立、都明显浮于呢面背景之上：
- fold：陶土红透底 `rgba(194,90,76,0.16)` + 陶土红字 `--poker-danger` + **陶土红边 0.55**（红调明确）
- call：**胡桃木不透明实色** `--walnut-raised`（不可用半透明沉底，否则墨绿背景透上来会与 fold 糊成一团暗棕）+ 象牙字 `--ivory-dim`
- raise：黄铜渐变 `--brass-bright→--brass` + 深墨字
- 反模式：直接套用「一亮 CTA + 两沉底次要」的 CTA 色阶（导致两个暗按钮低对比、区分度不足）

**React 组件实现契约（2026-11，V1 已执行）**：`Button` 的 `default` / `secondary` 继续消费 `.btn-brass` / `.btn-metal`，`quiet` / `link` 为结构变体；shared 组件禁止手写按钮等价样式。金属族已进入 `@layer components`，尺寸由 Button size 管理；平铺主 CTA 已收敛为金属渐变，`ghost` / `outline` / `destructive` 已完成 `.btn-quiet` / 透明胡桃描边 / danger 底字统一。

### 5.6 面板 `.panel`

> 页面面板统一使用 `.panel`；木纹表面 `.walnut-surface` 仅供牌室壳层 / 移动底栏等常驻导航表面使用，不得再作为页面卡片容器。
- 表面 `var(--hero-surface-gradient)`（dark `--walnut → --felt-deep`；light `--felt → --felt-raised`，单源 `tokens.css:224` / `light-theme.css:77`），边框 `1px solid var(--room-line)`，圆角 `var(--poker-radius-md)`（8px），padding 20px（移动 12px，`responsive.css:13`）
- 标题 `.panel-title`：Fraunces 15px 600，前带 15px Lucide 图标（`color-mix(in srgb, var(--brass) 70%, transparent)`）；组件可覆盖 `opsz 144`
- 活面板 `.panel-live`：顶部 2px 黄铜亮线 `::before`（`height: 2px`、左右各留 10%、带 glow、`panel-glow` 呼吸，`components-core.css:42-52`）
- 主题卡片 `.theme-card`：同底，顶边 2px 半透明黄铜发线 `::before`（黄铜 35%、opacity .5），hover 点亮为实色黄铜（`components-academy.css:52-58`）
- **课程内 Tab 导航（v1.4.0）**：课程内容区的阶段页签（理论讲解/示例演示/实战练习），属内容区组件而非页面导航（不与 §5.7 侧边栏导航权威冲突）
  - `TabsList`：`sticky top-0 z-20`（内容滚动时 Tab 条悬浮）+ `walnut-raised` 底 + 1px `walnut-border` 边；active 项黄铜亮底 `--brass-bright` + 深墨字 `--felt-deep`，未选态 `ivory-muted`
  - Tab 项 = Lucide 图标（20px）+ 短词标签（理论=BookOpen / 示例=PlayCircle / 实战=Flame）；<640px 隐藏文字仅图标（文字 `hidden sm:inline`）
  - 底部推进 CTA：黄铜主按钮，动词式「进入{下一段完整词}」（如"进入示例演示"）；末段为「完成学习」；返回用胡桃次级按钮 + ArrowLeft

### 5.7 导航

> 壳层密度（侧栏 168/64px、顶栏 56/48px、桌沿 12px、六项扁平、移动底栏 5 项、设置走顶栏齿轮）的设计单源是 §5.24；本节聚焦导航本体与激活 / 折叠契约，两节如有冲突以代码与 §5.24 为准。

**导航权威唯一原则（v1.2）**：桌面端只允许一个主导航（侧边栏），不得出现顶部 Tab/底栏/抽屉等冗余导航层。移动端 `<768px` 侧边栏隐藏 → 底部 `.mobile-nav` 接管；设置由顶栏齿轮打开纸条浮层，不占侧栏一格。

- **侧边栏 `.sidebar`**：168px 宽（折叠 64px，`--sidebar-w` / `--sidebar-w-collapsed`），程序化竖向胡桃木纹；右侧为 1px 胡桃边框 `border-r border-[var(--walnut-border)]`（`AppLayout.tsx:189`），不是黄铜渐变分隔线。
- **六项扁平导航**：`AppLayout.tsx:90-102` 冻结为学习首页 `/`、课程主线 `/lesson`、训练 `/drill`、速训 `/quick`、进度中心 `/progress`、帮助 `/help` 六项，**无二级分组**；全仓不存在 `.nav-section-label` / `.nav-section`，侧栏不渲染分组标题或逐项序号。分组关系只由顶栏分组眉标（`AppLayout.tsx:235-241` + `navSections.ts:13-22`）承担：`01` 课程主线（`/lesson` `/academy` `/theory`，`nav.study`）、`02` 训练（`/drill` `/quick` `/puzzle` `/range-trainer` `/pot-odds` `/gto-simulator`，`nav.training`）、`03` 进度（`/progress` `/leaderboard` `/hand-history`，`nav.data`）、`04` 设置·帮助（`/settings` `/help`，`nav.settingsGroup`）；首页回退 `00`。序号是分组位置的固定标识，不随语言变化。
- **侧边栏项（激活态 `.nav-item-active`）**：
  - 默认 `--ivory-dim` 无背景；hover 文字 `--ivory` + `bg-[var(--walnut-light)]/40`（`AppLayout.tsx:130`）
  - Active：`--brass-bright` 文字；`.nav-item-active` 胶囊底 `linear-gradient(90deg, color-mix(in srgb, var(--brass) 14%, transparent), color-mix(in srgb, var(--brass) 4%, transparent))` + `inset 0 0 0 1px color-mix(in srgb, var(--brass) 24%, transparent)`（`components-room.css:580-588`）；左侧 3px 黄铜竖条（`AppLayout.tsx:133-135`）；展开态右侧 22px 庄码 D（`AppLayout.tsx:139-141`，字色 `--primary-foreground`）
  - **折叠态**：只保留图标；激活项在图标下方显示 3px 黄铜小圆点（`AppLayout.tsx:142-144`），无逐项序号、无庄码；hover 经 Tooltip 显示名称（`AppLayout.tsx:149-153`）
  - 课程主线激活判定为 `isCourseSectionPath`（`/lesson` `/academy` `/theory` 及子路由；`AppLayout.tsx:113-115`、`navSections.ts:24-34`），与顶栏 `01` 眉标同源；移动底栏同口径（§5.25.1）。
- **顶栏（胡桃梁，v1.8.0 / 密度 v1.11.0）**：`h-12 md:h-[var(--topbar-h)]` = 桌面 56px / 移动 48px（`AppLayout.tsx:233`），与侧边栏同胡桃材质（横向木纹）——侧边栏 + 顶栏构成包住绿呢画布的 L 形木框；底部 1px 胡桃边框；右侧为 streak 徽章（有连续天数时）、移动端语言切换，以及 `HeaderQuickActions`（设置齿轮全端 + 帮助图标仅移动端；设置以纸条浮层 `/settings` 打开，`AppLayout.tsx:246-263`、`HeaderQuickActions.tsx:41-42`）；顶栏图标仅作快捷入口，不是主导航。
- **壳层标题（v1.8.0，全站唯一 h1）**：页名由壳层统一渲染（各页面不得再渲染同级 h1），Fraunces 600，桌面 22px / 移动 19px；标题左侧为 `font-numeric text-3xs`（10px）黄铜分组眉标 `section.index` + 1px 发线 + 分组名 `section.label`（首页不渲染分组名），`AppLayout.tsx:235-244`；眉标用 `--brass-text`。
- **侧边栏折叠态**：折叠时隐藏文字、保留图标与 Tooltip；激活提示降级为图标下方 3px 黄铜小圆点（见上），不保留序号。
- **壳层 h1 唯一，内容用 h2**：壳层顶栏 h1 是全站唯一的一级标题；内容区所有区块标题一律降级为 h2（视觉类名保持不变），禁止页面再渲染同级 h1。BlankLayout 训练页（赔率作答 / 范围学习 / 结算 / 欢迎引导）由壳层 `sr-only` h1 承担页名，内容区同样不得重复 h1
  - **h2 保留例外（v1.9.0）**：内容区视觉标题保留 h2，允许与壳层 h1 同义/同名；**不做文案去重**。该例外由产品决策锁定，优先于 §10.6 的旧反模式条目，后续代理不得以「去重」为由删除内容标题
- **桌沿铜钉 `.table-rail`**（v1.1 新增，v1.2 位置调整）：
  - 顶部 header 正下方，全宽，高度 12px（v1.11.0），暗胡桃横梁 + 浅色牌室浅木横梁
  - 中心胡桃分隔线 + 一颗 8px 黄铜铆钉（radial 渐变+glow）
  - 跨所有页面的视觉签名锚点
- **移动端底栏 `.mobile-nav`**：fixed bottom，胡桃色，<768px 显示，触摸目标 ≥44px
- **导航冗余禁令（v1.2）**：禁止在桌面端同时出现侧边栏与顶部 Tab、侧边栏与底栏、顶部 Tab 与底栏等多层重复导航

### 5.8 黄铜雕刻铭文 `.motto-engraved`（v1.1）
- 用于欢迎标题下格言（如"知其道者·不惑于局"）
- 结构：两侧 `.motto-line`（黄铜发线 32–48px）夹 `.motto-text`
- 文字：Fraunces 11px（英文 italic，中文正体），`color-mix(in srgb, var(--brass) 80%, transparent)`，letter-spacing 0.15em（`components-core.css:255-258`）
- 居中，margin-top 10px
- **禁用**：中文 `font-style: italic`

### 5.9 黄铜横幅 `.path-banner` / `.quick-drill-card`（金属件同源）

- 背景：`var(--brass-fill-gradient)`（与 `.btn-brass` 同一蜜金渐变，`tokens.css:274`；light 由 `light-theme.css:99` 重锚），不再单独写 `#d4b068 → #c9a25e → #b48f44` 的「略深于按钮」渐变
- 边框 `1px solid var(--brass-fill-border)`，圆角 8px，文字 `var(--brass-fill-ink)`
- 投影：暖阴影 `rgba(10,8,4,0.3)` + `inset 0 1px 0 rgba(255,240,200,0.45)` 顶高光 + `inset 0 -1px 0 rgba(10,8,4,0.12)` 底暗影；`.path-banner` 扩散 18px（`components-academy.css:2-11`），`.quick-drill-card` 扩散 16px（`components-core.css:519-528`）
- `::before`：顶部 4px 处一道 1px 白高光细线（`rgba(255,255,255,0.22)`；`.quick-drill-card` 为 0.25；金属打磨边）
- `::after`：`repeating-linear-gradient` 4px 周期微妙竖纹（金属拉丝）
- 内部 pill：默认 `color-mix(in srgb, var(--brass-fill-ink) 8%, transparent)` 底 + 12% 同色边；active `var(--stable-ink)` 底 + `var(--brass-fill)` 字（`.path-pill.active`，`components-academy.css:15-17`）
- 完成戳记：深胡桃半透明底 + 深墨字 + 细边（钢印），非绿色对勾（`.quick-drill-done`）

### 5.10 表单控件
- 滑块：track `--poker-walnut-border`，thumb 黄铜渐变 16px 圆+glow
- 输入框：胡桃底，1px 黄铜/胡桃边（focus 变亮），圆角 8px
- 开关/checkbox：未选胡桃色，选中黄铜色+辉光

### 5.11 进度与数据可视化
- 进度条：track 使用 `--progress-track`（`tokens.css:92` / light `light-theme.css:61`），圆角 2px；fill 用 `linear-gradient(90deg, var(--brass), var(--brass-bright))` + glow `0 0 6px color-mix(in srgb, var(--brass-bright) 30%, transparent)`（`components-core.css:644-645`）
- 图表：网格线黄铜 8%（`color-mix(in srgb, var(--brass) 8%, transparent)`）；轴文字 `--ivory-muted` 11–12px（`fontSize` 以图表组件实际配置为准）；主线 `--brass-bright` 2px tension 0.4；填充 0→30% brass opacity
- 范围表格 13×13 gap 1px：选中=黄铜三档色阶（对子亮/同花中/杂色暗）；未选=深红棕半透+弱边框

### 5.12 徽章与状态
- **连击徽章 `.streak-badge`**：黄铜渐变底+火图标，60px pill
- **位置徽章 `.position-badge`**：圆/椭圆，brass 边框，brass 8% 底，大写 serif
- **冻结卡 `.freeze-chip`**（v1.1 修订，保留物理冰面反光）：径向渐变 `radial-gradient(circle at 35% 35%, var(--grad-frost-light), var(--poker-frost) 55%, var(--poker-frost-deep) 100%)`，字色 `--frost-chip-ink`，冷色低透明光晕 `box-shadow: 0 0 8px rgba(168,196,207,0.35), inset 0 1px 1px rgba(255,255,255,0.4)`，`::after` 为 inset 4px 的 1px 虚线环（`rgba(44,79,94,0.3)`），雪花图标 + JetBrains 数字（`components-core.css:394-405`）。这是物理冰面反光而非霓虹：只允许低饱和霜钢蓝与低透明冷晕，禁止升级为高饱和 glow
- **段位 `.rank-badge`**（v1.1）：三档环色：松绿=已掌握/黄铜=学习中/胡桃=未解锁；用于知识图谱、课程节点、导师头像

### 5.13 导师人格（v1.1 低饱和）
| 风格 | 头像底色 | 徽章色 | 气质 |
|---|---|---|---|
| `strict-math` 严谨数学 | `#4a5a7a` 石板靛（低饱和） | 同色环 | 冷静理性 |
| `old-school` 老牌黑手 | `#9a6b4a` 陶土赭（低饱和） | 同色环 | 老派锐利 |
| `encouraging` 鼓励伙伴 | `#6a9a7a` 苔藓松绿（低饱和） | 同色环 | 温和支持 |

饱和度 25–35%；active 导师加黄铜外环 2px + brass-glow。

### 5.14 情绪按钮（`MoodTracker` 三列卡片，v1.1 修订）

实际渲染组件是 `src/features/progress/components/settings/MoodTracker.tsx`：三列等宽卡片按钮（`grid grid-cols-3 gap-2`），每项为 Lucide 图标（Smile / Meh / Frown，20px）+ 12px 标签，`aria-pressed` 标注选中态。

- 默认：`--background` 底 + `--walnut-border` 1px 边 + `--ivory-muted` 图标 / 文字
- Hover：边框 `--brass-muted`，图标 / 文字 `--ivory`
- 选中态：8% 同色透底 + 总计 2px 同色环（1px 边框 + 1px 同色 `ring` 叠加实现，`box-shadow` 不产生布局位移）+ 同色图标 / 文字，无外发光：
  - 好：`--success` 环与图标，`color-mix(in srgb, var(--success) 8%, transparent)` 底
  - 一般：`--brass-bright` 环与图标，`color-mix(in srgb, var(--brass-bright) 8%, transparent)` 底
  - 差：`--danger` 环 + `--danger-text` 图标 / 文字，`color-mix(in srgb, var(--danger) 8%, transparent)` 底
- **设计理由**：情绪只是低权重自评，只用低饱和同色系做轻提示，不抢页面主信息；禁止用高饱和填充、彩色外发光或把情绪色当作 CTA。
- **实现注记**：旧 `.mood-btn` 圆形 CSS 已无消费方并已删除，不得再引用；选中态由内联 Tailwind 类实现（不新增专用 CSS 类），8% / 2px / 同色 / 无外发光的契约以本节为准。

### 5.15 微型桌 `.mini-felt`
- 椭圆绿呢 `50% / 30%`（`.mini-felt` 与其 `::after` 同为 `50% / 30%`，`components-core.css:693-700`），用于 GTO、复盘等子场景
- 座位 6–9 个围绕椭圆绝对定位

### 5.16 场景卡 `.scenario-card`（v1.2）
- 用于训练题面板内的"当前手牌场景"，模拟绿呢微观视角
- 背景：`radial-gradient(ellipse at top left, rgba(48,98,66,0.18) 0%, transparent 60%)` + 深绿渐变（`components-core.css:470`）
- 边框：`1px solid color-mix(in srgb, var(--brass) 22%, transparent)`，圆角 10px，padding 16px 18px
- `::before`：3px inset 虚线黄铜边（`color-mix(in srgb, var(--brass) 12%, transparent)`，发牌员虚线圈）
- 内阴影：inset 顶高光 `rgba(255,240,200,0.06)` + 外阴影 `0 2px 12px rgba(10,8,4,0.2)`
- 组成：位置徽章（BTN/SB/BB）+ 2 张手牌 + 底池/手牌/对手说明（font-numeric）
- 复用（v1.4.0）：PracticeDrill 场景面板已复用本类（`scenario-card p-5 md:p-6` 覆盖 padding 保持内部宽松；压力模式可覆盖边框为 `var(--danger)`/30）

### 5.17 推荐项 `.rec-item`（v1.2）
- 今日训练计划列表的单条项
- 结构：3px 左侧色条（优先级色：弱项=黄铜/SRS=鼠尾草绿/课程=苔藓绿）+ 图标圆 + 文本（标题+标签+时长）+ 右侧箭头按钮
- 背景：`var(--rec-item-bg)`（`tokens.css:208`），边框 `1px solid color-mix(in srgb, var(--brass) 8%, transparent)`，左侧 3px 色条 `var(--rec-accent, var(--brass))`，圆角 8px，padding `10px 10px 10px 12px`（`components-core.css:481-486`）
- Hover：背景 `color-mix(in srgb, var(--walnut-raised) 75%, transparent)` + `translateX(2px)` + 边框提升至黄铜 18%
- 标签 pill：11px uppercase（功能性微文字下限，§3.3），对应色 12% 透底
- 箭头 `.rec-go`：24×24px 方，hover 变 `var(--brass)` 底 + `var(--stable-ink)` 图标（`components-core.css:490-491`）

### 5.18 模块入口卡 `.module-card`（v1.2）
- 训练场 6 模块入口网格（2 列/3 列响应式）
- 结构：40×40 图标方块（径向渐变底+主题色图标+黄铜细边）+ 文本（标题+说明）+ 右侧箭头
- 背景：`var(--module-card-bg)`（`tokens.css:206`），边框 `1px solid var(--module-card-border)`（黄铜 12%），圆角 10px，padding 14px 16px（`components-core.css:494-498`）
- `::before`：左上 0% 0% 黄铜径向高光，默认 opacity 0，hover 渐显
- Hover：边框亮化为黄铜 30% + `translateY(-2px)` + 外阴影 `0 8px 24px rgba(10,8,4,0.4)` + 1px 黄铜 10% 内环 + 箭头变黄铜色（`components-core.css:508`）
- 主题色规则：范围训练=黄铜 / 赔率=鼠尾草绿 / GTO=霜钢蓝 / 学院=苔藓绿 / 谜题=黄铜 / 复盘=皮革赭 `var(--poker-leather)`

### 5.19 周打卡条 `.streak-rail`（v1.2 新增，v1.3 位置调整）
- 仪表盘 arena 下方的黄铜-苔藓双色渐变横条（v1.3 从页面底部上移至 hero 区下方），整合 7 日打卡+冻结卡+今日正确率
- 位置：`.felt-arena-wrap` 结束后、`.quick-drill-card` 之前；移动端上移 14px 骑椭圆下缘，桌面端留白衔接（今日目标卡在牌桌内），形成 arena→streak-rail→quick-drill 的紧凑首屏序列
- 背景：`var(--streak-rail-bg)`（`tokens.css:209`；黄铜 6% → 胡桃半透 → 苔藓 5% 的横向渐变），边框 1px `color-mix(in srgb, var(--brass) 12%, transparent)`，圆角 10px，padding 12px 18px（`components-core.css:365-370`；移动见 §6.3）
- 结构：左段（火焰+连续天数数字）+ 中段（7 个 `.streak-dot` 紧凑圆点，flex:1 自适应填充）+ 冻结卡项 + 黄铜分隔线 + 今日正确率（苔藓绿大数字）
- `.streak-rail-dots .streak-dot` 桌面更紧凑：`padding: 4px 3px 3px`，`span` / `em` 均 11px（`components-core.css:374-376`）；移动 `<768px` `padding: 3px 2px 2px`、`<480px` `padding: 2px 1px 1px`，`span` / `em` 仍 11px !important（`responsive.css:86-93 / 254-256`）——功能微文字不缩小
- 手机端规则：隐藏文字标签（"连续天数/冻结卡/今日正确率"）只保留图标+数字，`flex-wrap:nowrap`+`overflow:visible` 保证不横向滚动
- 桌面端与 arena 间距 6px，与下方 quick-drill 间距 12px

### 5.20 Live 呼吸点 `.live-dot`（v1.2）
- 8px 黄铜圆点，用于 SRS/实时待办面板右上角
- 动画：`live-pulse` 1.8s ease-out 无限（box-shadow 0→8px brass 透明扩散）
- 与 `.panel-live` 顶部黄铜发线配合使用，标示"进行中/待办"状态

### 5.21 交互状态矩阵（v1.3.2）

全局交互状态的统一规范（实现权威：`src/styles/components-core.css` 等分片，入口 `globals.css`）：

| 状态 | 规范 | 实现 |
|---|---|---|
| focus-visible | 黄铜 2px outline + 2px offset，禁止浏览器默认蓝 | `*:focus-visible { outline: 2px solid var(--brass) }` |
| hover（中性元素） | 底色 `color-mix(in srgb, var(--ivory) 3–6%, transparent)` 或边框亮化为黄铜 30% | `.pill:hover` / 侧栏项 hover |
| hover（语义色元素） | 底色透明度 12%→18–20%，文字色不变（§2.2） | quiz 选项 / 自评按钮 |
| active/选中 | 黄铜填充 / 金属渐变底 + 深色文字（`.pill.active`）或黄铜边框 + glow | `.mentor-card.active` |
| disabled | `opacity 40–60%` + `cursor-not-allowed`，锁定类附锁图标 | 位置解锁按钮 / 答题后选项 |
| loading | 骨架用 `--walnut-raised` 底 + 呼吸动画；等待用 `.card-wait` / `.live-dot` | LoadingState 组件 |
| **五级反馈** | 唯一样式事实源为 `.grade-best`~`.grade-blunder`（苔藓绿/黄铜/陶土红低透底+左侧色条）；`GRADE_DISPLAY_CONFIG` 引用这些类，禁止霓虹类 | `shared/types/decisionFeedback.ts` |

**守卫机制（v1.3.2）**：`src/guards/designTokenGuard.test.ts` 在 `pnpm test` 中强制断言 src 内零 Tailwind 霓虹调色板类、零纯黑白类与 hex 字面量；豁免白名单只删不加，新增豁免须先在本文档登记设计依据。

### 5.22 教学内容块 `.content-block`（v1.4.0）

用于课程理论讲解（LessonContent 理论 Tab）的内容块视觉词汇，九种类型共享统一骨架：
- **统一骨架**：`rounded-lg p-4` + 20px 图标（语义色，`shrink-0 mt-0.5`）+ 标签 `text-xs font-semibold`（部分类型无标签）+ 正文 `text-sm text-[var(--ivory-dim)] leading-relaxed whitespace-pre-line`
- **实现位置**：`src/features/strategy-academy/components/content/`（模块内私有，跨模块复用时升级 `shared/components/`）

类型规范（token 均来自 §2，语义色短名 `--warning` / `--info` / `--success` / `--brass` 定义在 `tokens.css:47-54`，不是 `globals.css`）：

| 类型 | 底色 | 边框 | 图标（Lucide） | 标签色 |
|---|---|---|---|---|
| `highlight` | `var(--warning)`/10 | `var(--warning)`/30 | AlertTriangle（warning） | 无标签 |
| `key-point` | `var(--poker-success-bg)` | `var(--poker-success)`/30 | KeyRound（success） | success「关键要点」 |
| `pro-tip` | `var(--brass)`/5 | `var(--brass)`/40 | Lightbulb（brass-bright） | brass-bright「职业牌手说」uppercase |
| `formula` | `var(--felt-deep)` | `var(--brass-deep)`/40 | Sigma（brass-bright） | brass-bright「公式推导」 |
| `theory-reference` | `var(--info)`/10 | `var(--info)`/30 | ExternalLink（info） | info「理论支撑」 |
| `counter-intuitive` | `var(--poker-terra)`/15 | `var(--poker-terra)`/40 | Lightbulb（terra-bright） | terra-bright「反直觉点」 |
| `example` | `var(--felt-deep)` | `var(--walnut-border)` | 无（文本块） | 无标签 |
| `diagram` | `var(--felt-deep)` | `var(--walnut-border)` | Table2（brass-bright） | 无 |
| `hand-example` | 同 example 块 | 同 example 块 | Hand（brass-bright） | 无 |

规则细节：
- **theory-reference 跳转规则**：`data.lessonId` 存在（string 非空）时标签为可点击链接（info 色虚线 underline + 小号 ExternalLink）：`data.target==='theory'` → `/theory/chapter/{lessonId}`；其他/缺失 → `/academy/lesson/{lessonId}`
- **diagram 表格规则**：`data.headers`（string[]）+ `data.rows`（数组的数组）双守卫均非空 → 渲染简化表格（表头 ivory-muted、单元格 ivory-dim、行分隔 `walnut-border` 60%，容器 `overflow-x-auto`）；否则渲染 content 文本 + 可选 caption（ivory-muted 小字）
- **formula / example 等宽规则**：行级 `AsciiMonoText` — 仅含 ASCII 字母/数字的行使用 font-mono，中文行保持无衬线（避免中文等宽无意义）
- **hand-example 内容优先级**：content → `data.scenario`（string 非空）→ 占位「（手牌示例数据待补充）」

### 5.23 发牌员纸条 `.dealer-slip`（v1.8.0）

承载「发牌员递给你的一次性信息」：Dialog、移动端反馈 Sheet、ResultSlip（overlay / page）、快捷键浮层。材质契约见 §1.5，色板见 §2.6。

- **表面**：`--paper` 底、`--paper-edge` 1px 边、`var(--poker-radius-sm)`（4px；Sheet 变体顶部 8px，见 §13.7.2）；内部抬升块用 `--paper-raised`
- **顶部内缩黄铜发线** `::before`：`height:1px`，`top:10px`，`left/right:18px`，`opacity:.45`，`linear-gradient(90deg, transparent, var(--paper-brass), transparent)`（`components-core.css:164-174`）
- **顶部中央黄铜钉** `::after`：10px 圆点（由 `--paper-brass` 派生的径向渐变 + `var(--shadow-brass-glow-dot)` 弱 glow），水平居中、`top:-5px`，呼应 TableRail 铆钉（§5.7）（`components-core.css:177-194`）
- **阴影**：`var(--shadow)`（dark `0 4px 14px rgba(0,0,0,0.45)`，light `light-theme.css:83`）+ 内顶高光 `inset 0 1px 0 rgba(255,250,235,.55)`（`components-core.css:65`），不用纯黑冷投影
- **排版作用域**：条目内必须把 `--ink` / `--brass` / `--success` / `--danger` / `--warning` / `--info` / 表面 token 重锚为 §2.6 的 paper 值（含 globals.css alias 与 Tailwind `@theme` 颜色别名）；禁止在纸条内部逐处写死字面色值
- **入场**：300ms `translateY(8px)` + fade in（缓动 token 见 §8.1.1）；**退场**：200ms fade out；Sheet 变体从屏幕底部上滑
- **无障碍 / 层级**：尊重 `prefers-reduced-motion: reduce`（去掉位移，仅保留透明度变化或直接切换）；`z-index: 100`（§6.4）
- **反模式**：纸上复用暗色房间的亮阶语义色（对比度不足）；把纸片用于常驻导航或面板背景

### 5.25 课程枢纽与双泳道（v1.13.0）

- **布局**：完整地图视图为阶段头部（当前阶段 + 双维进度 + 变体 canonical 切换控件 + ProgressRing）→ 任务卡（唯一主 CTA + 一句理由）→ 四段阶段卡（概念/实战双泳道）→ 双维掌握卡（概念 × 实战）→ 目录入口。任务视图默认只呈现精简阶段头部 + 单一任务卡（`grid gap-3` 单列，完整地图按需经「查看完整课程地图」展开）；卡片外下方是单一「自由浏览」quiet 链接组（`Compass` 小标签 + 实战地图 / 理论地图两个 `min-h-11` quiet 链接，带 `Target` / `BookOpen` 与 `ArrowUpRight`），不再有 `2xl` 右栏 300px 面板，也不在任务视图展示 `mapHint`（仅保留在完整地图）。变体切换随阶段头同屏，不单独占一块面板；覆盖报告默认折叠。移动端双泳道改为上下两行，卡片纵列，无横向溢出；总进度环与标题改为 flex 行内流式布局（不再绝对定位到右上，标题容器不再预留右侧内边距），变体切换与进度环在同一 flex 组内换行；紧凑任务视图在进度环旁用一行带「课程完成度」`aria-label` 的概念 x/y · 实战 x/y 展示双维进度，不再渲染与进度环重复的描边胶囊。
- **阶段卡**：`panel` 胡桃木表面 + 四段序号；概念泳道用 `BookOpen` 线稿图标，实战泳道用 `Target`；未读 chip 黄铜透底、已完成 chip 降饱和；Drill 课带小徽章；未锚定的基础层章节在阶段卡内以「基础必读」默认收起的紧凑 `details` 展示（`/theory` 目录页的基础必读仍常驻），其余未入边章折叠为「补充阅读」，均不计入顶部计数。
- **学习闭环（2026-11）**：泳道标题带步骤序号 `01 概念` → `02 实战` → `03 自查与认证`；步骤③仅标准变体显示，链接实战地图评估区锚点 `/academy#assessment`（不直链检查点页——工具页按 R2 回地图会打断「回主线」闭环；评估区聚合入口 + 地图根 R3 回主线使闭环闭合）。非标准变体呈两步闭环。
- **双泳道进度环**：阶段卡头部并列两个迷你 `ProgressRing`（理论 `BookOpen` / 实战 `Target`，中心为完成数），各自独立 `aria-label`；理论未就绪或短牌无锚点时以「—」占位，不伪造数据。完成态与解锁语义仍由实战完成态驱动，双环只做呈现。
- **课时级概念配对**：实战 chip 增加 11px「前置概念：{chapter}」副标题（取 `lessonMeta.theoryAnchors[0]`，标题经枢纽既有 `chapterLabels` 翻译）；Drill / 无锚点课时降级不显示，chip 保持 ≥44px 触摸目标。
- **状态**：锁定态**降饱和度**（`saturate-50`）并保留数据，**不得对整块加 `opacity`**——实测 `opacity-60` 会把锁定态文字压到 3.45:1，低于 WCAG AA；降饱和只改色相不改亮度，文字对比度不受影响。当前段唯一；完成后 `ProgressRing` 用 success 收口。概念泳道无任何锚点时显示「概念关联待补充」（短牌课时锚点已登记，常态不再触发），不隐藏实战泳道。
- **理论阶梯 / 课程节点状态显示（2026-12）**：节点显示状态统一由 `shared/utils/courseNodeStatus.ts` 的 `getCourseNodeStatus` 派生（`exempt` 已免修 / `completed` 已读无首考 / `mastered` ≥80 已掌握 / `passing` 60–79 通过 / `needs-review` <60 待复习 / `unread` 可访问未读 / `locked` 不可访问）；`isCurrentStep` 独立输出 `aria-current="step"` / 当前高亮，不改变节点状态。徽章只读首考 `firstScore`（如首考 55、最佳 90 → 显示「待复习 55」低档，不得按最佳分显示绿色通过）；免修徽标用 brass token（`--brass-deep` / `--brass-glow` / `--brass-text`）而非 info 蓝，实际完成徽标用 success 12% 底 pill，二者不混用；章节 chip 为统一胶囊（`rounded-full`，`min-h-11` ≥44px）。仅不可访问节点落 `locked`，可访问未读节点不得假锁定（aria-label 用「未读」）；锁定态按上文用 `saturate-50`，不得整块 `opacity`（B3-1 已清理 `StageLane` / `CourseStageCard` 的 `opacity-60`，锁定态统一 `saturate-50`）。
- **任务卡**：`panel` 全宽容器（`px-5 py-6 md:px-7 md:py-7`）+ 左侧 3px 黄铜渐变条；`h2` 直接是含目标 / 动作的具体标题（如「课时：{课名}」「复习今日到期题」「先读这一章：{章名}」），使用 `font-display` 22px（`md` 26px）与 `tracking-wide`，不再另起一行 `text-lg` 重复目标名；理由文案必须可解释（SRS 到期 / 下一实战 / 先读主章 / 基础先修）；「下一实战」必须指名具体课时；复习到期的唯一 CTA 是「开始复习」，不沿用泛化的「继续学习」；完成标准用黄铜标签 + 柔和正文，按 kind + 目标动态带章名 / 课名；`chapter` / `lesson` 类型在完成标准下另以只读「掌握目标（按首次小测）」展示 `ACADEMY_MASTERY_THRESHOLDS`（≥80 已掌握 / 60–79 通过 / <60 待复习），不参与完成、解锁或 SRS 判定；完整地图入口为共享 `Button`（行动态 `quiet`、完成 / 阻塞态 `secondary`，均 `min-h-11`），done / blocked 态保留一枚主按钮（学习轨道 / 实战地图）+ 一枚次级地图按钮；全任务视图只有一枚 default 主 CTA，卡片外两院地图入口为单一 quiet 链接组（不出现 `.btn-brass`）；`xl` 起正文右侧 220px「所处环节」侧栏仅对 `basics` / `concept` / `practice` 渲染（`border-l` 分隔并垂直居中，三项基础入门 / 概念 / 实战为等宽圆角条，当前项黄铜边框 + 10% 底 + 圆点，非当前项 `border-transparent`，窄屏隐藏），到期复习与 done / blocked 隐藏侧栏且不保留 220px 空列；底部提示 `asideHint` 保持 11px 柔和说明并注明「仅表示当前所在环节，不是学习进度条」。
- **课程阅读页**：`AcademyReadingPlane` 的 rail 内先放「本课概念」桥接卡，再放本 Level 学习轨；理论章完成页保留直接「去实战」卡，并新增「回到课程枢纽」。
- **可访问性**：所有 CTA/chip ≥44px；阶段标题 h3、泳道 h4、页面唯一 h1 仍由壳层持有；折叠项使用原生 `summary` 语义；概念/实战泳道的「查看全部 / 收起」按钮带泳道上下文 aria-label。
- **课程地图泳道降噪（2026-12）**：泳道项保持目录固定顺序（不按未完成重排）；chip 视觉样式只加在 `Link` 或锁定元素本身，外层仅布局容器；理论标题自然换行（`line-clamp-2`），不截断；锁定原因除 `title` 外提供 `aria-describedby` 指向的可读提示；学习关系默认折叠为原生 `details` disclosure（summary 用 `academy.relation.relationCount` 计数），不平铺 rationale，不使用 `bg-felt/50` 双层内框。阶段状态按免修 / 已完成 / 当前 / 已解锁未开始 / 锁定五态输出；基础必读在阶段卡内默认收起（`/theory` 目录页常驻规格不变）。

### 5.25.1 课程区地图角色与返回 / 锚点语义（v1.14.0）

- **角色收敛**：`/lesson`（枢纽 + `/lesson/:id` 执行页）是课程 IA 的唯一主线；`/academy`、`/theory` 保留页面但降为「地图」——浏览、检索、工具与恢复入口，不再承担课程主线职责。
- **地图角色文案**：`/academy` = **实战地图**，`/theory` = **理论地图**（英文 Practice map / Theory map）。枢纽目录入口、地图页标题、返回文案一律使用角色名；禁止再称「学院目录 / 策略学院目录 / 理论学院目录」。角色名与返回文案以 `nav.*` 为唯一事实源，组件不写散落字面量。
- **地图根返回**：两地图页头部各一个 pill 返回「返回课程目录」→ `/lesson`（显式 `to`），与执行页返回并列，不互相替代。
- **覆盖与评估（批次 3）**：枢纽提供只读「理论 · 实战覆盖」指标卡（`StatPair`，不门禁，默认折叠为 `details`）；两张地图用统一 `SectionLabel`「评估」聚合检查点 / 认证 / 定位（理论无认证），入口最小 44px + focus ring；地图不重复续学 Hero / 每日计划。

**返回入口规范**

- **一律显式返回**：目标路由写死（`to`），不使用 `historyBack` / `navigate(-1)`；保证刷新、深链、PWA 冷启动后仍回到正确上级。特殊视图（如训练子视图）需要「退出当前流程」时才允许回调式退出。
- **目标与文案随来源**（`resolveCourseBack` 单源，禁止各页自解析）：

  | 进入来源 | 返回目标 | 文案 |
  |---|---|---|
  | 主线阶段（hub，带 stageIndex） | `/lesson#hub-stage-N` | 返回原课程阶段 |
  | 理论地图（theory-map） | `/theory` | 返回理论地图 |
  | 实战地图（academy-map） | `/academy` | 返回实战地图 |
  | 深链 / 刷新 / 非法 state | `/lesson` | 返回课程目录 |

- **单源组件**：统一 `shared/components/layout/BackLink`（`to` + `variant`：页头默认 `text`，地图根用 `pill`）。触摸目标 ≥44px（`min-h-11`）；icon-only 必填 `aria-label` 且与目标一致；焦点环用 `BackLink` 内置的 `FOCUS_RING_VISIBLE`，禁止另写 ring 字面量。
- **同页四处一致**：执行页的页头 breadcrumb、xl 学习导轨底部、完成页动作组、ResultSlip 动作组必须渲染同一份解析结果（目标 + 文案），不得出现「导轨回地图、完成页回主线」的错位。
- **工具页回所属地图**：书签 / 书目 / 搜索 / 定位 / 检查点等二级工具页返回各自地图根；只有用户从主线进入时才回主线。

**锚点回位**

- `/lesson#hub-stage-N` 由枢纽在挂载后主动回位：页面滚动容器是壳层 main 或模块内 `overflow-auto`，原生 hash 不保证滚动内层容器，必须 `document.getElementById('hub-stage-N')?.scrollIntoView({ block:'start' })`，延迟约 50ms 等阶段卡挂载。
- `prefers-reduced-motion: reduce` 时 `behavior: 'auto'`（瞬移），否则 `smooth`；`scrollIntoView` 是 JS API，不受全局 CSS reduced-motion 兜底约束，必须显式判定。
- 阶段卡必须携带稳定 `id="hub-stage-N"`；锚点只负责滚动，不改变当前阶段、`aria-current` 或任何 store 状态。

**变体切换**

- 主线 `/lesson` 顶部是唯一 canonical 变体入口（批次 2 落地，驱动两院 variant）；`/academy`、`/theory` 的变体为**只读展示**（当前值 + 去主线切换的提示），不得保留第二处可点击切换器。
- 只读态沿用既有 variant panel 表面与排版，仅移除开关交互；不新增第三种变体胶囊样式。

**侧栏「课程主线」激活（01 组）**

- 侧栏「课程主线」项覆盖 `/lesson`、`/academy`、`/theory` 及其子路由；移动底栏同口径。激活态保持既有语义：`--brass-bright` 文字 + 左侧 3px 黄铜条 + 右侧庄码 D，不新增第二项导航。
- 顶栏分组眉标 `01 / 研习` 与侧栏 active 必须同源判定，禁止出现「眉标 01 已亮、导航无 active」的错位。

### 5.24 牌室壳层与学习旅程（v1.11.0 / v1.12.0）

- **IA 五视图**：学习首页 `/`、课程主线 `/lesson`（含 `/lesson/:id` 执行页）、训练 `/drill`、速训 `/quick`、进度中心 `/progress`；设置以纸条浮层 `/settings` 打开。
- **训练二级站（v1.12.0）**：`/drill` 四张模式卡进入 `/drill/range`、`/drill/odds`、`/gto-simulator`、`/drill/puzzle`；站首页保留学习/工具/测验入口。旧 `/range-trainer`、`/pot-odds`、`/puzzle` 重定向到对应二级站并保留 query。
- **恢复深链（v1.12.0）**：学院 `/academy/tracks|concept-graph|search|placement|checkpoint/:level|certification/:level|bookmarks|bibliography` 与理论 `/theory/placement|checkpoint/:levelId|glossary|search|bibliography` 全部恢复为 canonical 二级深链；旧 `/academy/lesson/:id`、`/academy/quick-drill` 仅保留重定向。
- **壳层密度**：侧栏 168px / 折叠 64px，顶栏 56px（移动 48px），桌沿横梁 12px；导航行高 32px，字号 13px，分组间距 16px。侧栏 6 项（学习首页 / 课程主线 / 训练 / 速训 / 进度中心 / 帮助中心），设置走顶栏齿轮；移动底栏 5 项（去掉帮助与设置）。
- **程序化木纹**：`src/app/woodNoise.ts` 生成逐轴周期回绕的整数频率 value-noise fbm（512²，LCG 种子固定），`woodTexture.ts` 启动时写入 `--wood-h/--wood-v`；侧栏用 `--room-wood-v`（竖向导管），顶栏用 `--room-wood-h`（横向）。无 2D context 时回退到 tokens 里的轴向细纹；浅色牌室按 §2.8 使用「浅木漆面」，不叠深色导管噪波。
- **真椭圆牌桌**：`.felt-arena` 桌面 `border-radius: 50%/50%`、移动 `50%/40%`；顶部 Rim 光弧（`::after` 2px 边框 + 顶部亮阶）替代双细环；桌面端牌桌与周条坐在胡桃木地台上（`.home-hero-deck`，移动端保持绿呢）；左右象牙铭牌承载 ELO 与连续训练，状态注贴桌沿下缘。
- **学习旅程**：阶段来自 `AcademyDataSource.getLearningStagesSnapshot()`（按 `activeVariant` 稳定引用），展示层按 Level 序号 1 / 2–3 / 4 / 5+ 归并为四段（入门·识局 / 基础·算赔 / 进阶·谋势 / 精通·无惑），先修按段串行；桌面横向四列轨道，≤767 纵列（环形在左、铭牌在右）；每段 48px 环形进度 + 单色线稿图标 + 2 个课时 chip，面板头「全部课程」进入 `/academy`。
 - **学习旅程首屏主入口**：面板头之后、阶段网格之前固定显示「现在学什么？」入口条（标题为 `h3` + 副文案「到期复习、先读章节和下一课，统一在课程主线按当前进度安排。」+ 唯一主 CTA「去课程主线」→ `/lesson`）；首页不再自算下一步或显示「继续学习」，到期复习、先读主章与下一课统一由课程主线按进度安排；阶段卡未锁课时 chip 仍可直达 `/lesson/:id`，`nextLessonId` 仅用于当前课时高亮；全部完成时入口条仍保留。
- **训练枢纽**：四张模式卡（范围 / 赔率 / GTO / 谜题）进入二级站首页，站内再一键开练；`?mode=` 仍可高亮当前卡；底部弱项入口只经 progress 公共 API 读记录。
- **结果纸条（v1.12.0）**：课程完成、范围/赔率/谜题/速训结算统一为 `shared/components/feedback/ResultSlip.tsx` 的 dealer-slip overlay；GTO 结果保留独立整页并使用 `page` 变体。标题固定 h2（壳层持有唯一 h1），关闭/焦点返回按 §5.23 纸张浮层规则执行。

---

## 6. 布局系统

### 6.1 桌面（≥1024px）
```
┌─────────┬──────────────────────────────────────────┐
│         │  Header (56px: 页名 + streak + 图标)     │
│ Sidebar ├──────────────────────────────────────────┤
│  168px  │  Table Rail（桌沿铜钉，跨页签名锚点）      │
│ 胡桃木   ├──────────────────────────────────────────┤
│ sticky  │  Oval Felt Arena (hero 全宽椭圆)          │
│         ├──────────────────────────────────────────┤
│         │  Streak Rail（周打卡条，骑 arena 下缘）    │
│         ├──────────────────────────────────────────┤
│         │  Quick-drill Brass Banner（主 CTA）       │
│         ├──────────────────────────────────────────┤
│         │  Row 1: Live Practice (2fr : 1fr)        │
│         │  ┌─────────────────┬────────────────┐    │
│         │  │  今日训练题      │  SRS 间隔复习   │    │
│         │  └─────────────────┴────────────────┘    │
│         ├──────────────────────────────────────────┤
│         │  Row 2: Data & Plan (2fr : 1fr)         │
│         │  ┌─────────────────┬────────────────┐    │
│         │  │  正确率趋势      │  今日推荐       │    │
│         │  └─────────────────┴────────────────┘    │
│         ├──────────────────────────────────────────┤
│         │  Training Grounds (6 模块卡 3×2 网格)    │
└─────────┴──────────────────────────────────────────┘
```

- **L 形木框（v1.8.0）**：侧边栏与顶栏同为胡桃材质，二者在左上角相接，构成包住绿呢画布的 L 形木框（见 §1.5 / §5.7）。

### 6.2 平板（768–1023px）
侧边栏保留，grid 降为 1fr，侧栏堆叠主面板下；Table Rail 保留；训练场网格 2 列；streak-rail 与 arena 间距维持 12px。

### 6.3 移动（<768px）
- 侧边栏隐藏→底部 mobile-nav（fixed bottom，≥44px 触摸目标）
- **触摸目标（v1.8.0）**：移动/触控场景（`<768px` 或粗指针）所有可点元素最小命中区域 44×44px（图标按钮、Sheet 手柄周边、答题按钮、底栏项均适用）；视觉尺寸可小于 44px，但须用 padding / 伪元素补足命中区；范围矩阵在窄屏允许容器内横向滚动，以保持单元格 ≥44px
- Table Rail 保留（视觉锚点不可删），高度 10px（`responsive.css:18`），rail-stud 7px
- Header 高度：`h-12 md:h-[var(--topbar-h)]` = 移动 48px / 桌面 56px（`AppLayout.tsx:233`）
- **真椭圆牌桌 arena**：桌面 `border-radius: 50% / 50%`；移动 `<768px` `50% / 40% !important`、`min-height: 172px !important`、`padding: 10px 8px 8px !important`、`margin-top: -12px !important`（`responsive.css:22-35`）；`<480px` 保持 `50% / 40%`、`min-height: 160px`、`padding: 2px 12px 8px`、`margin-top: -14px`（`responsive.css:225-230`）。设计与口径单源见 §5.24；禁止再写旧 `50% / 28%` 或 `100/88px`
- arena 内部：居中单核心（eyebrow + 路径标题 `h2` + `MottoEngraved` + 牌堆 / 筹码装饰，`FeltArena.tsx:69-92`）；底部状态注 `.arena-note` 在 `<640px` 隐藏（`hidden sm:block`）；`.felt-suit-row` 在移动隐藏（`responsive.css:59-60`，当前 hero 不渲染该行）
- 移动端隐藏两侧 `.arena-side-plaque`（左侧 ELO、右侧连续训练铭牌，`components-room.css:547`）；`FeltArena.tsx:17-18` 已明确统计条与今日目标卡不再进入 hero，hero 内无 ELO 徽章 / `daily-progress-chip` / A♠ 今日挑战卡 DOM。`responsive.css:5-6` 关于 `daily-progress-chip` 保留可见的注释与 `:46-52` 的 `.felt-arena-stats` 规则属历史残留（TSX 0 引用），不作为设计依据
- **streak-rail 周打卡条在 arena 下方**：形成 arena → streak-rail → quick-drill 的紧凑首屏序列，首屏即可见本周打卡记录（间距由 `.home-hero-deck` / 布局容器承担，`components-room.css:589-611`）
- streak-rail 在手机端 `padding: 8px 14px`、`gap: 6px`，`<480px` `padding: 6px 8px`、`gap: 4px`（`responsive.css:70-76 / 251`）；隐藏"连续天数/冻结卡/今日正确率"文字标签，只保留图标+数字；`.streak-dot` `padding: 3px 2px 2px`（`<480px` `2px 1px 1px`），`span` / `em` 保持 11px `!important`（`responsive.css:86-93 / 254-256`），整个条 `scrollWidth=clientWidth` 无横向滚动
- **训练场模块网格 2 列**（非 1 列）：`.grid.grid-cols-2.md\:grid-cols-3` 必须 `grid-template-columns:repeat(2,minmax(0,1fr)) !important`，覆盖 `.md\:grid-cols-3 { grid-template-columns:1fr !important }` 的特异性
- **取消等高拉伸**：手机端只设 `.panel.h-full { height: auto !important }`（`responsive.css:207`），避免单列下面板被强行拉长产生空白；不存在 `grid-auto-rows:auto` 或 `.panel .mt-auto` 规则，不得写入文档
- 其他面板 padding 12px（vs 桌面 20px）；module-card padding 10px 12px、icon 28px；quick-drill padding 10px 14px、gap 6px、按钮 `.quick-drill-mode` min-height 44px；`.pill` / `.path-pill` 同样 min-height 44px（`responsive.css:115 / 145 / 167`）；scenario-card padding 10px 12px；rec-item padding 8px 10px、gap 6px
- 图表 canvas max-height 180px；action-btn-row 改 2×2 grid（gap 6px）；按钮 min-height 44px（触摸目标）
- gap/mb 压缩：gap-5→12px、gap-4→10px、gap-3→8px
- 所有 grid 规则在手机端必须用 `!important` 覆盖 Tailwind md:/lg: 断点类带 `!important` 的基础规则（见 §10.5 特异性规则）

### 6.4 Z 轴
| z-index | 元素 |
|---|---|
| 0 | 页面背景、暗角伪元素 |
| 1 | body::before/after 灯晕 |
| 2 | `#app-shell` |
| 3 | `.table-rail`（桌沿） |
| 5 | 铭牌、卡片（在 felt 上） |
| 10 | 顶栏、侧栏用户区 |
| 20 | 侧边栏 |
| 50 | 移动端底栏、Toast（nav 与 toast 同层，浮层不得低于此层） |
| 100 | 弹窗、Modal、`.dealer-slip` 纸条、下拉菜单、Tooltip 提示层 |

> 顶栏 / 侧边栏的 10 / 20 层在实现中由 DOM 顺序承担（无显式 `z-index`），层级以 `src/layouts` 实现为准。

### 6.5 内容宽度分级（v1.6.0 新增）

全局限宽由 AppLayout 主内容盒统一承担，按**视图用途**分三档，兼顾「超宽屏不出现大段 felt 空洞」与「正文不被过度拉长」两个教育目标：

| 档位 | 容器 | 适用视图 | 设计意图（教育向） |
|---|---|---|---|
| **L1 默认收敛 1400px** | `mx-auto w-full max-w-[1400px]` | 操作台/统计/独立交互页面（仪表盘、训练模块、设置、复盘等） | 扫读与操作的舒适带宽，随 main 居中收敛 |
| **L2 概览展宽 1680px** | `mx-auto w-full max-w-[1680px]` | 课程主线与两张地图（`/lesson`、`/theory`、`/academy`）及其概览类子视图（`/academy/tracks`、`/academy/concept-graph`） | 课程阶段路径 / 理论阶梯 / 学习轨道 / 知识图谱需横向展开以降低纵向滚动手数；展宽消除宽屏 felt 留白，内部须用自适应多栏承接。课时与章节阅读页（`/lesson/:id`、`/theory/chapter/:id`）仍走 L3 |
| **L3 阅读/作答收敛** | 模块内部 `max-w-prose`（65ch）或 `max-w-3xl` | 课程正文（CourseView）、快速训练、认证考试、基础入门等连续阅读/专注作答 | 保持可读行长，避免单行过长降低阅读效率 |

**切换规则**
- **阅读页学习导轨**：两院阅读页（`/theory/chapter/:id`、`/lesson/:id`）在 `xl` 起采用「主阅读列 768px 上限 + 右侧 264px 学习导轨」双栏（`AcademyReadingPlane`），导轨承载本级章节/课程目录与进度，承接宽屏留白；正文列宽不放大，`<xl` 回落居中单栏。
- 宽度档位统一由 AppLayout 依据路由判定（单一集中点），禁止各模块自造全宽容器或负 `margin` hack 突破限宽。
- 所有 L2 展宽视图内部必须**自适应分栏**承接多出的横向空间，不得让单个内容块或被 `1fr` 侧栏强制拉伸到超宽（反例：宽屏下 `lg:grid-cols-3` 的 `1fr` 侧栏被拉成 450px 空洞）。
- 断点统一复用 §10.3：`xl(1280)` 展宽分栏、`lg(1024)` 平板回落、`md(768)` 移动、`480px` 小屏。
- 规则作者：视觉所有者复核；宽度档位归属 AppLayout（`src/layouts/**`），分栏归属各模块（`src/features/<module>/**`）。

### 6.6 Hero 高度契约（v1.9.0）

Hero 是首屏叙事锚点，但不允许把首屏压成一张巨大的装饰画。压缩只动留白、装饰尺寸与次要信息布局；**不删 h2、不删文案、不做文案去重**。

| Hero | 桌面目标高度 | 移动目标高度 | 签名元素（必须保留） |
|---|---|---|---|
| Dashboard `FeltArena` | ≤ 300px（实测 297） | ≤ 245px（实测 240） | 椭圆绿呢桌、卡堆/筹码、stats 三格 |
| Puzzle `PuzzleHero` | ≤ 260px（实测 259） | ≤ 230px（实测 225） | 翻开的象牙谜题牌 |
| Help `HelpHero` | ≤ 235px（实测 232） | ≤ 250px（实测 245） | House Rules 立牌（移动端压缩为 01/02/03 横排） |
| Progress `RankPlaqueHero` | ≤ 185px（实测 184） | ≤ 130px（实测 121） | 象牙段位牌匾 + 四项指标（移动端左右分栏） |
| Academy Resume | ≤ 145px（实测 144） | ≤ 165px（实测 162） | 进度环 + 三项统计 |
| Theory Resume | ≤ 140px（实测 137） | ≤ 230px（实测 227） | 进度环 + 三项统计 |
| Settings `settings-hero` | ≤ 120px（实测 101） | ≤ 140px（实测 101） | 分区台卡标题 |

- 高度以 1440×900 / 1024×768 / 390×844 浏览器 `getBoundingClientRect()` 实测为准。
- 优先压缩顺序：外层 padding → 装饰尺寸 → 卡片内 padding → 次要信息并排；最后才考虑移出 hero。
- `DailyGoalCard` 默认放在 FeltArena 之后，不再占用椭圆桌内部高度。
- 移动端所有可点元素仍须 ≥ 44×44px；中英文均不得破版。

---

## 7. 图标与插画

- **图标库**：Lucide Icons（线性；全站描边由根部 `LucideProvider strokeWidth={1.5} color="currentColor"` 统一注入，组件自身不写 `strokeWidth`）
- **默认尺寸**：16×16（默认/列表）/ 20×20（面板标题）/ 24×24（顶栏）；尺寸档仅用 `12 / 14 / 16 / 20 / 24`（微图标 / 紧凑 / 默认 / 面板 / 顶栏），插画 / 空态 / 品牌图用偶数 `28–80`
- **尺寸写法**：Lucide 组件统一 `size={N}`；禁止在其 `className` 写 `w-*` / `h-*` / `size-*` 尺寸类（`className` 只留颜色、收缩、定位与动效），禁止在组件上写 `strokeWidth`
- **规范名与语义词表**：只从 `lucide-react` 导入规范名（不导入旧别名）；跨模块语义映射集中在 `src/shared/constants/icons.ts`（导航 / 模块 / 状态 / 动作 / 学习 / 数据 / 牌桌），专用出口 `GradeIcon` / `RankIcon` / `OpponentGlyph` / `VariantGlyph` 保留；由 `src/guards/iconUsage.guard.test.ts` 守护；首屏壳层直接导入规范名，不从词表整表取图标（保护 modulepreload 预算）
- **默认颜色**：`--poker-ivory-muted` → hover `--poker-ivory-dim` → active `--poker-brass`
- **彩色图标例外**：语义状态图标跟随语义色；三导师头像按 §5.13 低饱和；知识图谱节点按 §5.12 三色环
- **品牌 Logo**：♠（Lucide `spade`）32px 黄铜色+品牌名
- **Emoji 使用边界（交互与首屏一律 Lucide）**：所有交互控件、导航、按钮、徽章、空态、状态反馈与仪表盘/首页首屏的可视图标必须使用 Lucide（1.5px stroke，语义色跟随本节），禁止以 emoji 充当 UI 图标。共享出口：五级反馈用 `GRADE_DISPLAY_CONFIG[grade].iconId` + `GradeIcon`，对手画像用 `OpponentGlyph`，游戏变体用 `VariantGlyph`，ELO 段位用 `RankIcon`（段位徽章 UI 不再读 `Rank.icon`）
- **Emoji 白名单（仅保留牌室化插画与正文）**：成就体系（`progress/data/achievements.ts` / `AchievementWall` / `AchievementBadges`）、分享卡（`shareCard`）、庆祝插画（`RankUpCelebration` / `StreakCelebration` / onboarding `CelebrationStep`）、课程与理论正文数据（`strategy-academy/data/lessons/**`、`learningTracks.ts`、`localLessons/**`、`basicsContent.ts`、`theory-academy/data/levels/**`）及 `src/i18n/locales/**` 中既有文案。白名单之外新增 emoji 视为反模式，由设计复核拦截
  - **守卫扫描面（v1.9.0）**：组件层继续由 `emojiWhitelist.guard.test.ts` 的 7 文件插画 allowlist 守护；内容层新增 `features/**/data/**`、`shared/data/**`、`i18n/**` 扫描，只允许上述白名单路径。排版箭头 `↔` 属文本记号，单独豁免，不作为插画 emoji
  - **反模式**：在按钮、导航、榜单、同步状态、空态里用 emoji 充当图标；把 emoji 写进 `shared/types` / `shared/data` 作为领域数据

---

## 8. 动效

> **单一事实源（v1.5.0）**：动效 token 与组件状态矩阵的唯一实现权威为 `src/shared/utils/motion.ts`（React / framer-motion）与 `src/styles` 分片（CSS keyframes / CSS 变量，入口 `globals.css`）。本文档为设计定义权威，二者任一变更须同步其余两处；新增动效禁止绕过共享规范自造参数。

### 8.1 动效原则

**设计取向**：动效是"发牌员递牌"的触觉延伸——帮助用户理解**状态发生了什么变化**（入场/反馈/等待），而非装饰。遵循"克制奢华"：绝大多数时间静止，动效只出现在状态切换的瞬间。

#### 8.1.1 缓动（Easing）

| Token | 值 | 用途 |
|---|---|---|
| `--poker-ease-standard` | `cubic-bezier(0.4,0,0.2,1)` | 默认入场/状态过渡（最常见的缓动） |
| `--poker-ease-out` | `cubic-bezier(0,0,0.2,1)` | 元素出现（快起慢停，结果数字上跳） |
| `--poker-ease-in` | `cubic-bezier(0.4,0,1,1)` | 元素退场/移除（慢入快出） |
| `--poker-ease-spring` | `cubic-bezier(0.34,1.56,0.64,1)` | 弹性回弹（筹码落/卡牌翻/徽章 pop） |

> 对应实现：`motion.ts` 导出 `MOTION_EASE`，CSS 变量见 `src/styles/tokens.css` 的 `--poker-ease-*`。

#### 8.1.2 时长（Duration）

| Token | 值 | 用途 |
|---|---|---|
| `--poker-duration-fast` | 150–200ms | hover、press、选中态、tab 滑动 |
| `--poker-duration-standard` | 250–350ms | 面板展开、路由切换、反馈浮层 |
| `--poker-duration-slow` | 400–600ms | 大场景（牌桌入场/发牌/结果页数字） |
| `--poker-duration-loop` | 1.5–3s | 循环呼吸/等待（live-dot、卡背、面板光） |

> 对应实现：`motion.ts` 导出 `MOTION_DURATION`。

**时长层级规则**：同一动作的进入/退出时长必须对称或遵循"进快出慢"（`standard` 进 / `in` 退），禁止进出都抢速。

#### 8.1.3 触发方式（Triggers）

| 触发 | 时机 | 典型动效 |
|---|---|---|
| `hover` | 指针悬停 | 背景/边框过渡 + 位移或缩放（150–200ms） |
| `press` | 按下 | `scale(0.96)` 微缩，松手回弹（100–150ms） |
| `focus` | 键盘聚焦 | 黄铜 outline（§5.21），不带动效 |
| `state-change` | 状态翻转 | 颜色/边框/辉光过渡（150–250ms） |
| `mount` | 挂载/入场 | 淡入 + 位移/缩放（250–350ms） |
| `unmount` | 卸载/退场 | 淡出 + 位移（150–200ms） |
| `loop` | 持续状态 | 呼吸/脉冲无限循环（1.5–3s） |

**规则**：
- hover 触发不得使用位移导致布局抖动（用 `transform`，不用 `top/left`）
- 入场/退场必须成对出现（framer-motion `AnimatePresence` 或等价），禁止只进不出
- 循环动效必须尊重 `prefers-reduced-motion`（`src/styles/base.css` 已全局兜底）

### 8.2 常用动画类型定义

统一实现：`src/shared/utils/motion.ts` 导出预置 variants 常量（`FADE_IN` / `SLIDE_UP` / `SLIDE_DOWN` / `SLIDE_LEFT` / `SLIDE_RIGHT` / `SCALE_IN` / `ROTATE_*` / `POP` / `SHAKE`），组件直接引用，禁止内联 `initial/animate` 字面量。CSS 侧对应 keyframes 类（`animate-*`，见 `src/styles` 分片）。

| 类型 | 关键属性 | 时长 | 缓动 | 用途 |
|---|---|---|---|---|
| **淡入淡出** fade | `opacity 0→1 / 1→0` | 150–300ms | standard/in | 浮层、反馈、状态徽章 |
| **上滑** slide-up | `translateY(12–24px) → 0` + fade | 250–350ms | standard | 面板/卡片入场（最常见） |
| **下滑** slide-down | `translateY(-16px) → 0` + fade | 250–350ms | standard | 顶部提示、下拉内容 |
| **左滑** slide-left | `translateX(16–24px) → 0` + fade | 250–300ms | standard | 题目切换、列表推进 |
| **右滑** slide-right | `translateX(-16px) → 0` + fade | 250–300ms | standard | 返回上一步、列表回退 |
| **缩放** scale-in | `scale(0.9–0.96) → 1` + fade | 200–300ms | spring | 徽章、弹窗、庄码、反馈卡 |
| **旋转** rotate | `rotate(0→180°/±30°)` | 200–300ms | standard | 箭头/chevron 展开、冻结卡雪花 |
| **回弹** pop | `scale(0.8→1.15→1)` | 400–500ms | spring | 正确答案、成就解锁、连击 |
| **摇晃** shake | `translateX(-4px↔4px)` × 3 | 200–250ms | standard | 错误答案、危险操作 |

> **组合规则**：入场/退场动画默认叠加 `opacity` 淡入淡出（不透明度过渡可与 transform 并行，二者互不冲突）；位移与缩放可组合（如 slide-up + scale-in 同时作用），但**禁止**同时使用两个不同方向的位移。

### 8.3 组件状态动画行为矩阵

> 组件 → 状态 → 动效的权威映射。实现约定：交互动效统一 `MOTION_DURATION` + `MOTION_EASE`（`motion.ts`），循环/等待动效用 `src/styles` 分片的 keyframes 类；组件新增动效须按此矩阵登记，禁止模块自造参数。

| 组件 | hover | press | active/选中 | 入场（mount） | 退场（unmount） | 反馈/循环 |
|---|---|---|---|---|---|---|
| **按钮 `.btn-*`** | 背景/辉光 200ms standard | scale 0.96 | 黄铜辉光加深 | — | — | 禁用 opacity 40% |
| **pill 筛选** | 边框亮化 150ms standard | scale 0.97 | 黄铜渐变 150ms | — | — | — |
| **卡片 `.theme-card`/`.module-card`/`.puzzle-card`** | `translateY(-2px)` + 阴影 250ms standard | scale 0.98 | 边框点亮 | slide-up 250–300ms stagger | fade 150ms | — |
| **扑克牌 `PokerCard`** | scale 1.05 | scale 0.97 | 黄铜辉光 drop-shadow | -20px + 5° 旋转落下 400ms spring | fade 200ms | 翻面 rotateY 300ms |
| **反馈条 `feedback-grade`** | — | — | — | scale-in + fade 200ms | fade 150ms | 正确：pop 400ms spring / 错误：shake 200ms |
| **FAQ 折叠** | 左边框提亮 200ms standard | — | chevron rotate 180° + 高度展开 200ms | slide-down 250ms | height→0 200ms | — |
| **路由过渡** | — | — | — | slide-left 300ms standard | slide-right 200ms | — |
| **结果页数字** | — | — | — | fade + slide-up 600ms ease-out（延迟 400ms） | — | — |
| **live-dot / 面板光** | — | — | — | — | — | 循环呼吸 1.8–3s |
| **streak-dot 今日** | — | — | 辉光脉冲 2s loop | — | — | — |
| **进度条 fill** | — | — | — | width 0→目标 400ms standard | — | — |
| **概念节点** | scale 1.08 | scale 0.95 | 辉光 + 边框点亮 | scale-in 200ms | — | — |

### 8.4 实现约定

- **React 组件**：全部经 framer-motion `motion.*` 实现，参数引用 `src/shared/utils/motion.ts` 的 `MOTION_DURATION` / `MOTION_EASE` 与预置 variants；`AnimatePresence` 负责退场
- **CSS keyframes**：循环/等待类（live-pulse、panel-glow、card-wait、streak glow）与通用 `animate-*` 类定义于 `src/styles` 分片（入口 `globals.css` 按序引入），动画参数用 `var(--poker-ease-*)` / `var(--poker-duration-*)`，不写裸数字
- **路由过渡**：`AppLayout` 使用统一的 page-transition variants（slide-left 入 / slide-right 出）
- **键盘/无障碍**：hover 动效不得是唯一信息通道（focus-visible 必须等价可见）；`prefers-reduced-motion` 全局降级
- **性能**：只用 `transform` / `opacity` 动画，避免 layout/paint 抖动；列表 stagger 步进 50–80ms，整页最大延迟 ≤600ms

---

## 9. 页面模式

当前 7 个可复用布局：

1. **仪表盘 Dashboard**（v1.2 重构，v1.3 移动端响应式优化）：5 段叙事结构 — ①Felt Arena 椭圆 Hero（欢迎语+雕刻格言+2 象牙铭牌左右对称+中心卡堆/A♠/筹码柱）→ ②Streak Rail 周打卡条（骑 arena 下缘，v1.3 从底部上移至 hero 下方）→ ③Quick-drill 黄铜 CTA 横幅 → ④Row 1 训练中（今日训练题+场景卡+5 色行动按钮+5 级反馈 / SRS 间隔复习+live 呼吸点）→ ⑤Row 2 数据+计划（正确率趋势 / 今日推荐 3 条带优先级色条）→ ⑥训练场 6 模块入口网格
   - **叙事原则**：3 秒内让用户"落座→看本周打卡→开局→训练"，主 CTA（开始训练/复习）始终黄铜高亮
   - **等高规则**：同行面板必须等高（`grid-auto-rows:1fr` + `h-full flex flex-col` + `mt-auto` 把反馈/底栏压到底）；手机端单列取消等高，面板按内容自适应高度
   - **移动端例外**：arena 保持真椭圆并收窄为 `50% / 40%`，隐藏两侧 `.arena-side-plaque`（ELO / 连续训练铭牌），中央保留单一核心；训练场改为 2 列网格，streak-rail 文字标签隐藏；hero 内不再渲染 `daily-progress-chip` 与统计条（§6.3、`FeltArena.tsx:17-18`）
2. **范围训练 Range Trainer**：左侧控制面板（位置/动作/模式 pill）+ 13×13 范围网格（三档黄铜色阶）+ 右侧题目卡（卡牌+四色行动按钮）
3. **GTO 模拟**：场景条（公共牌+底池+手牌）+ 微型桌 + 右侧决策面板（Fold/Call/Raise/All-in + 最优决策卡）
4. **底池赔率**：左侧计算器（滑块+结果+EV）+ 右侧补牌表+二四法则
5. **牌局复盘**：左侧手牌列表 + 中央街 timeline + 微型桌 + 学习要点
6. **谜题训练**：三入口卡（Puzzle Rush/每日谜题/Theme Drill）+ 10 主题卡网格（顶边黄铜发线）+ 阶段 pill
7. **策略学院**：黄铜路径横幅 + 正在学习 + 推荐课程（左黄铜竖条分级）+ 知识图谱（三色环）+ 对手画像 + 每日 Drill。
   - **响应式布局（v1.6.0 · 自适应学习工作台）**：概览类视图（Home / Tracks / ConceptGraph）走 §6.5 **L2 概览展宽**档，内部用自适应分栏承接横向空间——
     - Home：`lg:grid-cols-[minmax(0,1fr)_340px]` — 主列=课程阶梯自适应扩充（chips `auto-fill` 自动换行填充新增宽度）；侧栏=Today Plan / Study Tools，固定 340px 带宽保叙事节奏，不再随 `1fr` 膨胀成巨宽空洞
     - Tracks：`xl:grid-cols-2` — 轨道卡在超宽时平铺两列，header 全宽居中
     - ConceptGraph：概念卡 `xl:grid-cols-4`（默认 3 列升至 4 列）
   - 阅读/作答视图（课程正文 / QuickDrill / 认证考试 / 基础入门）走 **L3 收敛**档，保持可读窄列，不随概览展宽

---

## 10. 扩展指南

### 10.1 新增页面时
1. 继承 `:root` 变量，不硬编码颜色
2. header 下方必须保留 `.table-rail`（桌沿铜钉）
3. 所有面板用 `.panel`，不新造容器
4. 进行中区域优先用 `.panel-live`（顶部发线）+ `.live-dot`
5. 牌/筹码/庄码必须复用现有组件
6. 场景区优先用 `.scenario-card`（绿呢微观）或 GTO 页场景条样式
7. 中文格言用 `.motto-engraved`，禁用 `em`/`i`/`font-style:italic`
8. 桌面端主导航固定为 `AppLayout.tsx:90-102` 的六项扁平 `navItems`（冻结；分组眉标单源 `src/layouts/navSections.ts`，全仓无 `.sidebar .nav-section` / `.nav-item[data-nav]`）；新页面挂到现有六项之一或二级路由，不得新增顶部 Tab 或与侧边栏重复的导航层，设置类入口走顶栏齿轮
9. 双列布局同行面板必须等高（参考 §9.1 仪表盘等高规则）
10. 页面标题由顶栏 H1 动态显示；内容区视觉标题保留 h2，允许与页名同义/同名，**不做文案去重**（v1.9.0 例外，见 §5.7 / §10.6）

### 10.2 新增组件时
- 前缀 `poker-` 或 BEM 变体（如 `.chip.chip-frost`）
- 颜色必须来自 §2 色板；新色先加 `:root` 再登记本文档
- 语义色必须从 §2.2 低饱和集合取，不引入高饱和霓虹
- 阴影来自 §4.2，不写新 rgba 黑阴影
- 圆角来自 `--poker-radius-*`（卡片默认 8px）
- 字号从 §3.3 选，不随意写 `font-size:17px`
- 装饰横线优先 `.hairline-brass`（黄铜发线），不用 `border-top:1px solid brass`

### 10.3 Token 预留

**主题扩展**：`[data-theme="vip"]` 覆盖变量；扩展色入口统一用实际 token `--clay` / `--sage`（`tokens.css:57-58`，无 `--poker-clay` / `--poker-sage`）；字体族入口为 `--font-display` / `--font-body` / `--font-mono`（`tokens.css:282-284`）。

**筹码面额**：`.chip-red #a83838` / `.chip-green #2d7a4a` / `.chip-black #1a1a1a`（非纯黑）/ `.chip-purple`（饱和度 <30%）/ `.chip-frost #a8c4cf`（冻结卡已用）。

**候选组件**：`.hand-history-card`（手牌历史，参考 plaque）/ `.avatar-frame`（对手头像黄铜环）/ `.chat-bubble`（绿呢/胡桃双色）/ `.tournament-banner`（缩小椭圆绿呢+奖池，质感参照 path-banner）/ `.medal`（黄铜/金/银/铜四档）/ `.coach-tip`（象牙底+深棕字+小三角）/ `.equity-bar`（brass vs terracotta 双色）/ `.stamp`（深胡桃半透+黄铜字+细边，替代绿色对勾）。

**动效扩展**：发牌贝塞尔飞行 / 筹码推底池残影 / 胜利金粉粒子 `<canvas>`。新增动效一律先按 §8 规范落地（token + variants 引用），扩展能力挂到现有 token 之上。

**响应式断点**：`@media (max-width:1280px)` 小桌面 / `1024px` 平板 / `768px` 移动 / `480px` 小屏。

### 10.5 CSS 特异性规则（v1.3）

在单文件 HTML 使用 Tailwind 断点类（`md:grid-cols-3`、`lg:grid-cols-2` 等）+ 自定义媒体查询覆盖时，Tailwind 生成的类选择器若已带 `!important`（或因加载顺序在后），自定义媒体查询内必须同步加 `!important` 才能生效。

- **规则**：在 `@media (max-width:767px)` 或 `@media (max-width:480px)` 内覆盖 Tailwind `md:`/`lg:` 断点类相关属性时，必须显式加 `!important`
- **典型场景**：
  - `.md\:grid-cols-3 { grid-template-columns:1fr !important }`（基础规则）需要被 `.grid.grid-cols-2.md\:grid-cols-3 { grid-template-columns:repeat(2,1fr) !important }`（手机二列）覆盖时，后者也必须带 `!important`
  - `.h-full` 等高类在手机端需覆盖为 `height:auto !important`
  - 元素隐藏如 `.elo-rank-badge { display:none !important }` 不能省略 `!important`，否则基础类的 `display:inline-flex` 会后加载覆盖
- **调试方法**：Playwright 执行 `getComputedStyle(el).propertyName` 验证最终值，不能仅看 CSS 源码顺序

### 10.6 反模式（v1.3 补充）
- ❌ 纯黑 `#000` 或纯白 `#fff`（唯一例外：`prefers-contrast: high` 下 `--ivory` 置 `#ffffff`，高对比可访问性专项，§1.2）
- ❌ 蓝/紫做主 CTA（只有黄铜是主色）
- ❌ 彩色阴影（阴影永远黑/棕调）
- ❌ 系统默认 sans-serif（必须 Inter Tight）
- ❌ 大段中文 serif（Fraunces 只用于标题/数字/格言）
- ❌ 中文斜体（必须 `.motto-engraved`）
- ❌ 扁平纯色按钮（必须渐变，哪怕极微；主 CTA 纯色平铺违反 §5.5 按钮金属族）
- ❌ 把纸张材质用于常驻导航或大面积页面底色（材质契约见 §1.5）
- ❌ 在 feature / layouts 层手写 `fixed inset-0` 遮罩充当模态（必须复用 shared `Dialog`：焦点陷阱 / Escape / 纸条材质由原语提供，守卫 `overlayLayer.guard.test.ts`）
- ❌ 在纸条上沿用暗色房间的亮阶语义色（对比度不足，见 §2.6）
- ❌ 重要操作做纯文字链接（必须按钮/pill）
- ❌ 椭圆牌桌用图片（必须 CSS `border-radius`：桌面 `50% / 50%`、移动 `50% / 40%`，§5.24）
- ❌ 高饱和霓虹色（`#4ade80`/`#f87171`/`#60a5fa`/`#fbbf24`/`#22d3ee`/`#a78bfa`）
- ❌ 绿色对勾+绿底做"已完成"（用 .stamp 黄铜戳记或 .success-bg 苔藓绿低透底）
- ❌ 删除 `.table-rail`（跨页锚点必须保留）
- ❌ 同区域重复展示同一数据（如牌桌上 brass plaque 与 rank-badge 同时显示 ELO）
- ❌ 多层重复导航（桌面端侧边栏+顶部 Tab/底栏并存）
- ❌ 内容区 H2 与顶栏 H1 重复显示同一页名
  - ✅ 例外（v1.9.0）：按产品决策保留内容区 h2 与同名/同义文案，**不做文案去重**；只要求全站唯一 h1
- ❌ 双列布局不等高（同行面板必须底部对齐，用 flex-col + mt-auto 处理底部内容）
- ❌ 非牌桌/非绿呢页面出现大面积 felt 绿（绿色专属牌桌/场景卡，普通面板用胡桃底）
- ❌ 手机端保留桌面等高布局（`grid-auto-rows:1fr` + `h-full`）导致面板被强行拉长产生中部空白，必须改为 `height:auto`
- ❌ 手机端训练场模块网格降为 1 列（必须保持 2 列减少纵向滑动）
- ❌ 手机端 streak-rail 放在页面底部必须滑到底才能看到本周打卡（必须上移至 arena 下方首屏可见）
- ❌ 手机端横向滚动条（streak-rail/卡片区必须内容自适应不溢出）
- ❌ 媒体查询内覆盖 Tailwind 断点类却忘记加 `!important`（特异性不足导致规则不生效）

---

## 11. 实现约定

### 11.1 CSS 变量集中管理
Token 集中在 `src/styles/tokens.css`（`:root`）与 `src/styles/light-theme.css`，由 `src/styles/globals.css` 按序引入；组件样式在 `src/styles/components-*.css`。改主题只需改变量。

### 11.2 Tailwind 集成
Tailwind v4 通过 `src/styles/globals.css` 的 `@theme inline` 映射 `--poker-*` 为 `bg-primary`/`text-foreground` 等语义类。新增 token 后更新 `@theme inline`。

### 11.3 字体加载
字体自托管于 `src/fonts/*.woff2`，由 `src/styles/fonts.css` 以 `@font-face` + `font-display: swap` 引入 3 族（Fraunces 可变、Inter Tight、JetBrains Mono）；中文回退系统宋/黑。

### 11.4 图片与图标
- 优先 Lucide（`lucide-react` 组件按需导入，1.5px stroke）
- 扑克牌、筹码、铭牌、桌沿全部 CSS 绘制
- 头像/成就徽章可用图片，圆角 50%，外套黄铜环

### 11.5 数据字体
所有数字（金额、百分比、BB、手数、时间、胜率）必须用 `.font-numeric`，启用 `font-variant-numeric: tabular-nums` 防止跳动。

---

## 12. 文件结构

```
DESIGN.md                      # 本文档（仓库根目录，与 poker-ui-demo/ 平级）

poker-ui-demo/
├── poker-ui-demo.design       # Design Canvas 项目
└── pages/
    └── index.html             # 单页演示（含全部 CSS/JS）
        ├── <style id="theme-vars">       # §2 色板/字体/半径/阴影变量
        ├── <style type="text/tailwindcss"> # Tailwind 主题映射
        ├── <style id="custom-styles">    # §5 组件样式
        ├── <body>
        │   ├── <aside class="sidebar">   # 侧边栏（桌面唯一导航）
        │   ├── <main>
        │   │   ├── <header>              # 顶栏胡桃梁（页名+状态）
        │   │   ├── .table-rail           # 桌沿铜钉（跨页签名）
        │   │   └── .tab-panel × 7        # 七个页面
        │   └── .mobile-nav               # 移动端底栏（<768px）
        └── <script>                      # 侧边栏切换、Range、Chart.js、计时器
```

未来多页扩展时，将 `<style id="theme-vars">` 与 `<style id="custom-styles">` 抽离为 `poker-theme.css` / `poker-components.css`，所有页面共用。

### 12.1 React 应用落地形态（v1.3.2）

正式产品为 React 应用（`src/`），与本 demo 单页并行存在，样式采用双轨制：

- **Token 层**：`src/styles/tokens.css` 的 `:root` 为色彩 token 唯一实现权威（附录 E 声明，经入口 `globals.css` 引入）；Tailwind v4 通过入口的 `@theme inline` 将 token 映射为 shadcn 语义类
- **组件类轨**：§5 组件样式（`.panel` / `.table-rail` / `.grade-*` / `.streak-rail` 等）位于 `src/styles/components-*.css` 分片（入口按序 import），React 组件直接引用类名
- **原子类轨**：布局与一次性样式用 Tailwind 任意值 token 类（如 `bg-[var(--poker-success-bg)]`、`text-[var(--brass-bright)]`），禁止绕开 token 写字面色值
- **签名元素组件化对应**：`.table-rail` → `src/layouts/TableRail.tsx`；`.motto-engraved` → `src/features/progress/components/training/MottoEngraved.tsx`；牌背（§5.1）→ `src/shared/components/poker/CardBack.tsx`（胡桃底+45°条纹+2px 黄铜边+内描金，SVG 描边直接引用 `var(--brass)`）
- **SVG 例外**：渐变 stop 无法引用 CSS 变量时允许字面值，但必须注释标注对应 token；独立 SVG 资产（`public/cards/back.svg`）同样以注释锚定 token
- **硬性要求（v1.8.0）**：字面渐变 stop 必须带 `<!-- 色值 = var(--token) -->` 形式的锚定注释；无锚定注释的字面渐变在评审与守卫中一律视为不合规

---

## 附录 A：Token 速查

```css
/* 文字 */
color: var(--poker-ivory);         /* 主文字 */
color: var(--poker-ivory-dim);     /* 次级 */
color: var(--poker-ivory-muted);   /* 说明/禁用 */
color: var(--brass-text);          /* 黄铜文字（链接/标签/eyebrow；§2.7） */
color: var(--brass-bright);        /* 高亮 / 激活文字 */
color: var(--poker-success);       /* 苔藓绿 */
color: var(--poker-danger);        /* 陶土红 */
color: var(--poker-info);          /* 鼠尾草灰绿 */
color: var(--poker-frost);         /* 霜钢蓝（冻结色唯一命名） */

/* 背景 */
background: var(--poker-felt-deep);     /* 页面底 */
background: var(--poker-walnut);        /* 侧栏/深面板 */
background: var(--poker-felt);          /* 卡片底 */
background: var(--poker-success-bg);    /* 苔藓绿 12% */
background: var(--poker-danger-bg);     /* 陶土红 12% */

/* 纸张（§2.6，仅在 .dealer-slip 作用域内重锚） */
background: var(--paper);
background: var(--paper-raised);
color: var(--paper-ink);
color: var(--paper-ink-dim);
border-color: var(--paper-edge);
background: linear-gradient(90deg, transparent, var(--paper-brass), transparent);

/* 边框 */
border-color: var(--poker-walnut-border);
border-color: var(--poker-brass);

/* 黄铜发线（.hairline-brass，禁止新增字面 rgba） */
background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--brass) 50%, transparent), transparent);

/* 一级金属 CTA / 黄铜横幅（tokens.css:274） */
background: var(--brass-fill-gradient);
color: var(--brass-fill-ink);

/* 阴影 */
box-shadow: var(--shadow);
box-shadow: var(--shadow-brass);

/* 圆角 */
border-radius: var(--poker-radius-md); /* 8px；Tailwind rounded-lg 同样渲染 8px，§4.1 */
```

> 本节只列高频 token；色彩 / 阴影 / 圆角的完整数值以 `src/styles/tokens.css` 与 `src/styles/light-theme.css` 为唯一单源，`--poker-*` 为 `--felt-* / --walnut-* / --ivory-* / --brass-*` 的兼容别名（`tokens.css:228-245`）。

> 历史版本摘要（原附录 B–K）已移出 Current，见 git 历史。

## 13. 教育学习设计规范（v1.7.0）

> 本章为教育学习场景的视觉语言规范，与牌室品牌主题（§1-§12）无缝衔接。所有新增组件沿用 §2 色彩 token、§3 字体系统、§4 间距阴影圆角、§8 动效规范，不引入新的基础设计 token。

### 13.1 教育设计原则

五大原则指导教育场景的视觉设计决策：

| 原则 | 核心含义 | 视觉设计启示 |
|---|---|---|
| **学习目标可见性** | 首屏即可感知"今天学什么" | 今日推荐学习路径置顶，进度数据前移 |
| **进步可量化** | 正确率/ELO/段位应视觉化呈现 | 进度环、折线微图、里程碑标记作为一等视觉元素 |
| **反馈即教学** | 错误反馈不仅是"错了"，更要解释"为什么" | 决策分析区、对比视图、相关课程链接组成反馈闭环 |
| **渐进式披露** | 新手用户信息密度逐步释放 | 模块入口按训练次数逐步解锁，新手仪表盘收敛 |
| **扫读友好** | 课程内容排版支持快速扫读与深度阅读双模式 | 要点总结卡、公式展示块、节号前缀、阅读进度条 |

### 13.2 学习进度可视化

#### 13.2.1 `progress-ring` 进度环

进度环用 SVG `<circle>` 实现，以 `stroke-dasharray` 控制完成比例，用于概念节点/课程章节的完成度指示。

```
规格：
- 默认尺寸：40px × 40px（小节点）/ 56px × 56px（课程章节）
- 圆环 stroke-width：3px（小）/ 4px（大）
- 底色（未完成轨迹）：var(--poker-walnut-border)
- 底色透明度：0.3
- 背景圆：无填充，stroke 仅作底轨

三色状态：
- 未开始：stroke = var(--poker-walnut-border)，opacity 0.3
- 进行中：stroke = var(--poker-brass)
- 已完成：stroke = var(--poker-success)

实现参考：
<svg viewBox="0 0 40 40">
  <circle cx="20" cy="20" r="17" fill="none"
          stroke="var(--poker-walnut-border)" stroke-width="3" opacity="0.3" />
  <circle cx="20" cy="20" r="17" fill="none"
          stroke="var(--poker-brass)" stroke-width="3"
          stroke-linecap="round"
          stroke-dasharray="106.8"
          stroke-dashoffset="26.7"
          transform="rotate(-90 20 20)" />
</svg>
```

#### 13.2.2 `sparkline` 微图

8px 高的迷你折线图，展示 7 日正确率趋势，用于 StreakRail 右侧。

```
规格：
- 尺寸：宽 56px × 高 8px（默认）/ 宽 72px × 高 8px（宽屏）
- 线条色：var(--poker-brass)
- 线条 stroke-width：1px
- 填充：var(--poker-brass) 的 8% 透明度渐变（线下方）
- 数据点：不显示圆点，仅连线
- 7 日数据点，x 轴均匀分布，y 轴为正确率 0-100%
- 无坐标轴、无网格线

实现：SVG <polyline> 或 <path>，points 根据 7 日正确率数组动态生成
```

#### 13.2.3 `milestone-marker` 里程碑标记

进度条上的小菱形标记点，标注"距离下一段位还需 X ELO"。

```
规格：
- 形状：菱形（正方形旋转 45°），6px × 6px
- 颜色：var(--poker-brass-bright)
- 位置：进度条上对应下一段位阈值的位置
- 标注文字：11px ivory-muted（功能性标注，微文字下限 11px），位于标记点上方 4px
- 标注内容："距下一段位还需 {X} ELO"

CSS 参考：
.milestone-marker {
  width: 6px; height: 6px;
  background: var(--poker-brass-bright);
  transform: rotate(45deg);
  position: absolute;
  top: -3px;
}
```

#### 13.2.4 `daily-goal-card` 今日学习目标卡

象牙铭牌样式，显示今日学习目标与完成进度。

```
规格：
- 底色：var(--poker-walnut-raised)
- 边框：1px solid var(--poker-walnut-border)
- 顶边黄铜发线：linear-gradient(90deg, transparent, var(--poker-brass), transparent) 1px
- 圆角：var(--poker-radius-md)（8px）
- 内边距：16px 20px
- 铭牌顶部：eyebrow 标签"今日目标"（10px uppercase tracking 0.2em ivory-muted，装饰性 eyebrow）

内容区域：
- 主文本："{已完成}/{总数} 项任务"（font-display 18px ivory）
- 副文本："今日已学习 {X} 分钟"（12px ivory-dim）
- 进度条：height 4px，底色 walnut-border，填充 brass，圆角 2px
- 进度条位于卡片底部，距上方内容 12px
```

### 13.3 课程内容排版增强

#### 13.3.1 `lesson-takeaway` 要点总结卡

用于章末要点回顾，视觉上突出但不过度抢眼。

```
规格：
- 底色：var(--poker-walnut-raised)
- 顶边：1px solid var(--poker-brass-deep)
- 左侧竖线：3px solid var(--poker-brass)，位于内容区左侧
- 内边距：16px 20px（含左侧竖线占位）
- 圆角：var(--poker-radius-md)（8px）
- 标题：「要点总结」（text-sm font-semibold ivory，带小图标）
- 列表项：text-sm ivory-dim，leading-[1.7]，每项前带 brass 小圆点（·）
- 适用场景：每个章末自动渲染，也可手动插入章节内

CSS 参考：
.lesson-takeaway {
  background: var(--poker-walnut-raised);
  border: 1px solid var(--poker-brass-deep);
  border-left: 3px solid var(--poker-brass);
  padding: 16px 20px;
  border-radius: var(--poker-radius-md);
}
```

#### 13.3.2 `formula-display` 公式展示块

用于 EV 计算、概率公式等数学内容展示。

```
规格：
- 底色：`color-mix(in srgb, var(--brass) 6%, transparent)`（brass 6% 透明底）
- 边框：`1px solid color-mix(in srgb, var(--brass) 20%, transparent)`（brass 20% 透明边）
- 字体：font-mono 14px
- 对齐：text-center
- 内边距：12px 16px
- 圆角：6px
- 公式变量：brass 高亮关键变量名（如 EV、P(win)），其余 ivory-dim
- 适用场景：正文中嵌入的数学公式，区别于代码块

CSS 参考（实际实现见 `src/styles/components-education.css:12-21`）：
.formula-display {
  background: color-mix(in srgb, var(--brass) 6%, transparent);
  border: 1px solid color-mix(in srgb, var(--brass) 20%, transparent);
  font-family: var(--font-mono);
  font-size: 14px;
  text-align: center;
  padding: 12px 16px;
  border-radius: 6px;
  color: var(--poker-ivory-dim);
}
```

#### 13.3.3 课程标题编号系统

采用 `§2.1 翻前开牌范围` 格式，eyebrow 样式标签作为节号前缀。

```
规格：
- 节号标签：10px uppercase tracking 0.2em，颜色 var(--poker-brass-muted)（装饰性 eyebrow；`text-3xs` = 10px）
- 节号标签与标题之间用空格分隔，无额外装饰
- 标题文字：font-display 20px ivory（继承 §3.3 Lesson Heading 规范）
- 编号层次：§{章}.{节}（如 §2.1、§3.4）
- 适用场景：所有课程内容标题自动生成编号

CSS 参考：
.section-number {
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.2em;
  color: var(--poker-brass-muted);
  display: block;
  margin-bottom: 4px;
}
```

**微文字下限契约（v1.10.1）**：节号 eyebrow 为装饰层，取 10px（`text-3xs` / `--text-3xs`），不再存在 9px 档；凡承载功能信息（导航标签、选项字母、图例释义、数值、徽章计数、术语别名）的微文字一律 ≥11px（`text-2xs` / `text-[11px]`）。范围矩阵单元格按数据本体对待：11px + 容器横向滚动（`overflow-x-auto`），sr-only 全量数据保无障碍。

#### 13.3.4 `reading-progress-bar` 阅读进度条

顶部固定细线，随滚动填充 brass 色，仅移动端（<768px）显示。

```
规格：
- 位置：fixed，top: 0（在 header 之上），z-50
- 高度：2px
- 宽度：0% → 100%（随滚动位置线性变化）
- 颜色：var(--poker-brass)
- 底色：transparent（未滚动部分不可见）
- 桌面端（≥768px）：display: none
- 实现：监听 scroll 事件，计算 `scrollTop / (scrollHeight - clientHeight)` 百分比

CSS 参考：
.reading-progress-bar {
  position: fixed;
  top: 0; left: 0;
  height: 2px;
  background: var(--poker-brass);
  z-index: 50;
  transition: width 100ms linear;
}
@media (min-width: 768px) {
  .reading-progress-bar { display: none; }
}
```

### 13.4 反馈教育脚手架

#### 13.4.1 决策分析区

在反馈卡片（§5.21 交互状态矩阵）中增加可折叠的"决策分析"区域。

```
规格：
- 触发：点击反馈卡片中的"查看分析"按钮（`.btn-quiet` 样式 + ChevronDown 图标）
- 折叠态：显示评级标签（§5.12 五级反馈色）+ 简短评语
- 展开态：显示以下三个区域——
  1. GTO 推荐动作 vs 你的动作（comparison-view，见 §13.4.2）
  2. 差异原因（text-sm ivory-dim，1-2 句解释）
  3. 相关课程链接（related-lesson-chip，见 §13.4.4）
- 折叠/展开动画：300ms ease-out（max-height 过渡），复用 §8.2 scale-in 变体
- 适用场景：wrong / blunder 级别默认展开，其余级别默认折叠
```

#### 13.4.2 `comparison-view` 对比视图

左右分栏对比"你的决策 vs GTO 最优"，高亮差异点。

```
规格：
- 布局：flex row（≥480px）/ flex col（<480px）
- 左栏（你的决策）：
  - 标签："你的决策"（11px uppercase ivory-muted）
  - 动作文字：16px ivory-dim
  - 背景：var(--poker-danger-bg)（如果错误），否则 var(--poker-walnut-raised)
- 右栏（GTO 最优）：
  - 标签："GTO 最优"（11px uppercase ivory-muted）
  - 动作文字：16px var(--brass-text)
  - 背景：var(--brass-glow)（`color-mix(in srgb, var(--brass-bright) 12%, transparent)`，`tokens.css:34`）
- 差异高亮：差异项（动作类型/下注尺寸）用 brass 色底部虚线边框标记
- 分隔线：中间 1px var(--poker-walnut-border)
- 内边距：12px 16px
- 圆角：6px
- 边框：1px solid var(--poker-walnut-border)
- 适用场景：仅 wrong / blunder 级别展示
```

#### 13.4.3 `try-again-btn` 再看一题按钮

`.btn-quiet` 样式 + RefreshCw 图标，出现在 wrong/blunder 反馈卡片底部。

```
规格：
- 样式：`.btn-quiet`（§5.5 三级），透明底、无边，hover 中性提亮（`var(--ivory)` 6%）
- 图标：RefreshCw（Lucide），16px，位于文字左侧，间距 6px
- 文字："再做一题"（text-sm ivory-dim）
- 位置：反馈卡片底部，距上方内容 12px，右对齐
- 交互：点击触发同类型新题（不清除当前反馈），按钮短暂 scale 动画（150ms）
- 适用场景：wrong / blunder 反馈卡片底部
```

#### 13.4.4 `related-lesson-chip` 相关课程标签

Pill 样式标签，指向相关课程，带 ExternalLink 图标。

```
规格：
- 样式：pill（§5.5 pill 变体），底色 `color-mix(in srgb, var(--brass) 8%, transparent)`
- 边框：`1px solid color-mix(in srgb, var(--brass) 15%, transparent)`
- 文字："{课程名称}"（11px ivory-dim）
- 图标：ExternalLink（Lucide），12px，brass-muted，位于文字右侧，间距 4px
- 最小宽度：fit-content
- 内边距：4px 10px
- 圆角：9999px（全圆角 pill）
- 交互：hover 时底色加深至 `color-mix(in srgb, var(--brass) 15%, transparent)`，cursor pointer
- 点击行为：跳转到对应课程页面（React Router navigate）
- 适用场景：反馈卡片底部的决策分析展开区，以及课程内容中跨章节引用

CSS 参考（实际实现见 `src/styles/components-education.css:55-69`）：
.related-lesson-chip {
  background: color-mix(in srgb, var(--brass) 8%, transparent);
  border: 1px solid color-mix(in srgb, var(--brass) 15%, transparent);
  color: var(--poker-ivory-dim);
  font-size: 11px;
  padding: 4px 10px;
  border-radius: 9999px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
}
.related-lesson-chip:hover {
  background: color-mix(in srgb, var(--brass) 15%, transparent);
}
```

### 13.5 模块教育目的视觉区分

#### 13.5.1 模块图标方块微纹理

在现有 6 大模块图标方块（§5.18 `.module-card`）基础上，增加微纹理以体现教育目的差异。

```
纹理实现：CSS repeating-linear-gradient，不透明度 5-8%，叠加在图标方块上。

各模块纹理（实现单源 `src/styles/components-education.css:84-109`，全部以 `color-mix(in srgb, var(--brass) N%, transparent)` 锚定黄铜，禁止字面 rgba）：
- 范围训练（range-trainer）：网格纹理——0deg / 90deg `repeating-linear-gradient`，3px 周期，黄铜 6%
- GTO 模拟器（gto-simulator）：节点连线纹理——45deg / -45deg，4px 周期，黄铜 5%
- 赔率计算器（pot-odds）：百分号纹理——0deg 2px 周期（黄铜 5%）+ `radial-gradient` 圆点（黄铜 6%），`background-size: 100% 6px, 8px 8px`
- 策略学院（strategy-academy）：书本纹理——90deg，6px 周期，黄铜 5%
- 谜题训练（puzzle-trainer）：拼图纹理——45deg / -45deg 5px 周期（黄铜 5%）+ 0deg 8px 周期（黄铜 4%）
- 牌局复盘（hand-history）：放大镜纹理——双 `radial-gradient` 圆点（黄铜 7% / 5%），10px 网格

规则：
- 纹理叠加在图标方块底色之上，不覆盖图标本身
- 纹理不透明度始终 ≤ 8%，避免喧宾夺主
- 纹理在 hover 时微调不透明度（+2%），与卡片 hover 抬升（§5.18）联动
- 移动端（<768px）纹理不透明度降低至 4-6%，保持简洁
```

#### 13.5.2 `last-training-badge` 最近训练标记

模块卡右下角显示"X天前"或"今日已练"。

```
规格：
- 字体：11px ivory-muted（`components-education.css:72-78`）
- 位置：模块卡右下角，距右/下边缘 8px
- 内容：
  - 今日已训练："今日已练"（颜色 var(--poker-success)）
  - 昨日训练："1天前"（颜色 ivory-muted）
  - 更早："{X}天前"（颜色 ivory-muted）
  - 从未训练：不显示
- 数据源：progress store 中各模块的 lastTrainingDate

CSS 参考：
.last-training-badge {
  font-size: 11px;
  color: var(--poker-ivory-muted);
  position: absolute;
  right: 8px;
  bottom: 8px;
}
.last-training-badge.today {
  color: var(--poker-success);
}
```

### 13.6 渐进式信息披露

#### 13.6.1 新手仪表盘收敛

当 `totalSessions < 5` 时，仪表盘隐藏训练场模块网格，仅展示"今日推荐学习路径"单一卡片。

```
规格：
- 触发条件：progress store 中 totalSessions < 5（新用户）
- 隐藏内容：训练场模块网格（§5.18 的 6 模块卡片区）
- 替代展示：单一"今日推荐学习路径"卡片——
  - 卡片样式：walnut-raised 底 + 1px walnut-border + 顶边黄铜发线
  - 内容：学习路径名称 + 简要描述 + "开始学习"按钮（黄铜渐变）
  - 位置：占据原模块网格位置（仪表盘中段）
- 过渡：当 totalSessions 达到 5 时，下次页面加载自动切换为完整模块网格
- 与训练场模块网格 session-count-filter（§13.6.3）协同：新手仪表盘收敛是 0-4 次阶段，session-count-filter 控制 1-5 次逐步解锁
```

#### 13.6.2 `learning-focus-mode` 学习焦点模式

用户可锁定模块，仪表盘自动聚焦该模块进度和推荐。

```
规格：
- 触发：模块卡右上角"聚焦"按钮（Pin 图标，初始 ivory-muted，锁定后 brass）
- 锁定态：仪表盘中段仅显示该模块的进度面板 + 今日推荐 + 快速入口
- 解锁：再次点击 Pin 图标或切换至其他模块
- 视觉反馈：锁定模块卡边框变为 brass（1.5px），其余模块卡 opacity 降至 0.4
- 存储：锁定状态保存在 progress store，跨会话持久化
- 适用场景：专注攻克某一模块（如考前冲刺 GTO）
```

#### 13.6.3 `session-count-filter` 入口逐步解锁

按训练次数逐步解锁模块入口。

```
解锁规则：
- 第 1 次（totalSessions = 0）：仅显示范围训练（range-trainer）
- 第 3 次（totalSessions = 2）：解锁赔率计算器（pot-odds）
- 第 5 次（totalSessions = 4）：解锁全部 6 模块

未解锁模块的视觉处理：
- 模块卡半透明（opacity 0.3）
- 显示锁定图标（Lock，Lucide，12px，ivory-muted）
- 显示灰色文字"完成 {X} 次训练后解锁"
- 不可点击（pointer-events: none）

已解锁模块：
- 正常显示（§5.18 规范）
- 首次解锁时播放 §13.8 知识节点解锁动画

与新手仪表盘收敛（§13.6.1）的协同：
- totalSessions 0-4：新手仪表盘收敛 + session-count-filter 逐步解锁联动
- totalSessions ≥ 5：完整模块网格 + 全部入口解锁
```

### 13.7 移动端教育体验

移动端（<768px）教育场景的额外视觉适配。

#### 13.7.1 阅读进度条

见 §13.3.4 `reading-progress-bar`，移动端专属组件。

#### 13.7.2 答题反馈底部 Sheet

移动端答题反馈使用底部 Sheet 替代 Modal。

```
规格：
- 表面：纸张材质（§5.23 .dealer-slip + §2.6 纸张色板），不再使用暗色 felt 底
- 尺寸：底部 Sheet（从屏幕底部滑入），max-height: 70vh
- 圆角：顶部 8px（Sheet 变体，区别于桌面 Dialog 的 4px 纸条圆角）
- 拖拽手柄：顶部中央 32px × 4px 横条，--paper-rule 或 --paper-ink-muted 40% 透明度
- 手势：下拉关闭（< 30% 高度自动关闭），支持 Rubber-band 回弹
- 内容区域：滚动（overflow-y: auto），与 §13.4 反馈教育脚手架一致
- 动画：上滑进场 300ms ease-out（§8.2）、下滑退场 200ms ease-in；prefers-reduced-motion 时退化为淡入淡出
- 无障碍：完整 dialog 语义——role="dialog" + aria-modal="true" + sr-only 标题（aria-labelledby）、打开时焦点陷阱与初始焦点、Escape 关闭、关闭后焦点归还触发元素、背景滚动锁
- 层级：z-index: 100（§6.4）
- 何时使用：移动端答题结果反馈（正确/错误/严重错误）
- 何时不用：桌面端仍使用 Modal / 内联反馈卡片
```

#### 13.7.3 概念图纵向列表

移动端概念图由横向节点图改为纵向列表。

```
规格：
- 桌面端（≥1024px）：横向节点图（ConceptGraph 现有布局）
- 移动端（<768px）：纵向列表，每个节点为独立卡片——
  - 卡片样式：walnut-raised 底 + 1px walnut-border
  - 节点标题：15px ivory，左侧带 progress-ring（§13.2.1）
  - 节点间连接：左侧 2px 竖线（walnut-border），连接相邻卡片
  - 连接线位置：卡片左侧，与 progress-ring 对齐
  - 内边距：12px 14px
  - 间距：8px（卡片间）
- 平板（768-1023px）：根据内容宽度自适应，优先横向节点图
```

#### 13.7.4 答题按钮触摸目标

移动端答题按钮 min-height 44px 触摸目标（重申 §6.3 已有规范，教育场景同样适用）。

```
规格：
- 所有答题按钮（fold/call/raise/all-in）min-height: 44px
- 按钮间距 ≥ 8px（防止误触）
- 按钮宽度 ≥ 44px（窄屏时最小宽度）
- 2×2 grid 布局（§6.3，gap 6px）
- 此规范与 §6.3 保持一致，教育场景无需额外调整
```

#### 13.7.5 课程区返回与地图导航可访问性（v1.14.0）

```
规格：
- 触摸目标：返回入口 / 地图目录入口 / 阶段 chip / 展开-收起按钮 min-h-11（44px）；完成页的文字型
  动作（返回目录 / 重学本课 / 重新实战）同样 ≥44px（只靠 py-2.5 撑到 ~40px 不合格）。
- 焦点环：返回与地图入口统一 FOCUS_RING（BackLink 内为 FOCUS_RING_VISIBLE）；卡片型入口
  （下一步次入口 / 理论→实战桥 / 先修卡）必须有焦点可见态，禁止复制 focus-visible:ring-2 字面量。
- 可访问名称：icon-only 返回必填 aria-label 且与目标一致；带可见文案时 aria-label 不得改写目的地
  （可见文案与可访问名称同义，满足 WCAG 2.5.3）。当前导航项用 aria-current=page（章节导轨）/
  step（下一步课时），返回入口不带 aria-current。
- 标题层级：壳层唯一 h1；地图头部 h2；阶段卡 h3、泳道 h4；完成面板 h2 不与 h1 同级。
- 微文字：阶段状态（已完成/当前/锁定）、Drill 徽章、章节序号等承载功能信息的文字 ≥11px；
  9–10px 仅限装饰性 eyebrow（§3.3 / §13.3.3）。
- 动效：锚点 smooth 仅在非 reduce 时启用；切换章节 / 课时后阅读进度条不得残留。
- 响应式：<768px 双泳道纵列、卡片纵排无横向溢出；返回与地图 pill 与标题同排时标题可换行，
  返回入口不被截断。
- 导航一致性：移动底栏「课程」与侧栏同口径覆盖 /lesson、/academy、/theory，禁止「眉标 01 已亮但
  导航无 active」的小屏错位。
```

### 13.8 教育场景动效扩展

本节扩展 §8 动效规范，新增教育场景专属动效。所有动效沿用 §8.1 缓动/时长 token。

#### 13.8.1 正确率数字递增动画

```
规格：
- 触发：答题结果面板展示时（正确率/ELO 数值变化）
- 动画：数字从 0 递增至目标值，600ms ease-out
- 实现：framer-motion 的 animate 从 0 到目标值，使用 useSpring 或自定义计数器
- Token：duration = var(--poker-duration-standard)（300ms），可覆盖为 600ms
- 复用：§8.2 RESULT_NUMBER variant（已定义，此处落地教育场景）
- 适用场景：答题反馈的正确率展示、Dashboard 的今日正确率、进度统计
```

#### 13.8.2 知识节点解锁动画

```
规格：
- 触发：课程节点从未解锁变为已解锁状态
- 动画：
  1. POP 动画（§8.2）：scale 0.8 → 1.05 → 1，300ms spring
  2. brass 辉光渐显：`box-shadow: 0 0 12px color-mix(in srgb, var(--brass-bright) 30%, transparent)` 在 300ms 内从 0 到 1 透明度
- 辉光消退：动画完成后辉光保留 500ms，然后 500ms 渐隐
- 总时长：约 1.1s
- 适用场景：课程节点解锁、模块入口解锁（session-count-filter）、段位晋升
```

#### 13.8.3 段位晋升动画

```
规格：
- 触发：ELO 超过段位阈值
- 动画：
  1. 庄码 D（§5.3）360° 旋转（rotate，600ms ease-out）
  2. 庄码放大 scale 1.2×（同步 600ms）
  3. 庄码 brass-glow 扩散：box-shadow 从 0 0 0 扩散至 `0 0 24px color-mix(in srgb, var(--brass-bright) 40%, transparent)`，500ms 后渐隐
  4. 新段位名称淡入（fade-in，300ms，延迟 600ms）
- 总时长：约 1.5s
- 适用场景：进度页面的 ELO 段位晋升弹窗/横幅
```

#### 13.8.4 课程完成动画

```
规格：
- 触发：课程/章节学习完成
- 动画：
  1. checkmark 描边动画：SVG checkmark 的 stroke-dasharray 从 0 到全长
  2. 动画时长：500ms ease-out
  3. 完成后 checkmark 短暂 brass 辉光（300ms），然后稳定为 success 色
- 实现：
  <svg> <path stroke="var(--poker-success)" stroke-dasharray="X" stroke-dashoffset="X" /> </svg>
  使用 CSS transition 或 framer-motion 驱动 stroke-dashoffset
- 适用场景：章末完成标记、课程完成弹窗、成就解锁标记
```

---
