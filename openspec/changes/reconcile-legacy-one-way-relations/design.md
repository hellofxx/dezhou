# Design

## Context

audit 报告 206 条 legacy one-way：57 条 source=chapter-map、149 条 source=lesson-meta（其中 standard 37+144、heads-up 20+5）。旧注释/防漂移测试把章节实践推荐限定在 Level 课时白名单，但重核对后这些 canonical 边均已存在于规范关系表并被 UI 使用。

## Decisions

1. 以规范表为单一事实：不增删关系、不改 type/tier/rationale/访问性；只把边在旧两个来源上一致登记。
2. 分四批：standard lesson-only144、standard chapter-only37、heads-up lesson-only5、heads-up chapter-only20；均已按 id 对应补齐，最后把 206 条 source 置 both。
3. 节标题/课时标题来自既有 zh academy.lessonTitle，不硬编码新名；每个补齐 id 已通过 theoryReferenceIntegrity / curriculumIntegrity 存在性守卫。
4. 由于 theoryAnchors 是 `buildLearningStages` 的输入，补锚点后阶段理论章集合从 91→105；按该文件注释的「显式更新 golden」流程重掷 learningStages.theoryChapterIds golden，并重生成 theory manifest 产物。
5. 白名单：theoryIntegrity 的 EXPECTED_PRACTICE_LESSON_IDS 不再只等于 Level 短名单，而等于 Level + 章节实践引用的并集（92 标准课时）；同步 curriculumIntegrity CROSS_MODULE_LESSON_IDS；heads-up anchors guard 24→44 是本次数据增量的精确新基线。
6. 无双边删减；3 个 no-practice-exit（真实内容缺口）和单锚点 info 不属本 change。

## Risks

- 大量数据同步易漏改：以 audit 的 206 条精确 id baseline + 全量 verify 发现余留（manifest/golden/守卫）并修。
- 人工可见差异：stage theoryChapterIds golden 与 theory manifest 已更新；其他章节正文/题库/解锁/持久化未改。