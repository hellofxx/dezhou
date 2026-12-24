# Tasks

- [x] 1.1 按 baseline 的 206 条 warning，四批补齐缺失方向：lessonMeta（57 个 theoryAnchors）与 chapterPracticeMap（149 个 lesson）。
- [x] 1.2 将 206 条 canonical relation 的 source 置为 both（standard 181，heads-up 25）。
- [x] 1.3 适配白名单/快照/生成物：theory 统一白名单 31→92、curriculum 跨模块登记、heads-up anchors guard 24→44、learningStages golden 与 theory manifest。
- [x] 1.4 同步 PRD 5.27.6、TDD 白名单及历史复核说明、CHANGELOG、本 change。
- [x] 2.1 最终 `pnpm verify` 594 文件 / 4600 测试全过；`pnpm build` exit 0；`relation:audit --json` 0 legacy warning，仅余 warning3 / info6。

## 验证记录

- 2026-12-24：完成标准 37+144、单挑 20+5 四批来源对齐；audit warning 212→3、concept-uncovered 0；`pnpm verify` 594/4600、`pnpm build` exit0。白名单与 golden 快照守卫全过。