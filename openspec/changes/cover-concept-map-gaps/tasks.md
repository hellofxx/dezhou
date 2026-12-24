# Tasks

## 1. 补齐映射与证据

- [x] 1.1 `conceptNodes.ts` 的 `concept-ev.relatedLessons` 补入 `l4-ev-thinking`；保留相关课时与标准关系相交的守卫，不硬改关系。
- [x] 1.2 `conceptChapterLinks.ts` 增补 `concept-ev → t2-ev`、`concept-cbet → t6-srp-postflop`、`concept-bluff → t6-bet-purpose`；删除「有意未覆盖」注释并说明证据。
- [x] 1.3 更新概念链接测试、概念图谱测试与真实仓库关系审计脚本测试（`concept-uncovered` 基线 0）。

## 2. 验证

- [x] 2.1 定向 3 文件 20 条通过；`pnpm typecheck` exit 0。
- [x] 2.2 运行 `pnpm verify`、`pnpm build`、真实浏览器确认概念图谱显示理论入口提示；更新 CHANGELOG / OpenSpec 验证记录并提交。

## 3. 验证记录

- **2026-12-24**：定向 3 文件 20 条通过；`pnpm verify` 594 文件 / 4600 测试全过，`pnpm build` exit 0。真实 Chrome：概念图谱 15 个「对应理论章」按钮，0 个「理论章未覆盖」；点击 t2-ev / t6-srp-postflop / t6-bet-purpose 均到达正确章节并保留 academy-map 来源；console / pageerror 0，无非取消失败请求。`relation:audit --json`：concept-uncovered 0，warning 209、info 6、error 0。