# Spec Delta

## ADDED Requirements

### Requirement: 历史单向学习关系完成双向复核对齐

规范学习关系表与两个历史来源（课时 `theoryAnchors`、章节 `chapterPracticeRecommendations`）对同一章-课关系 MUST 都给出一致登记；不得因只在一侧出现而留下 `legacy-one-way-*` warning。对齐 MUST 只复用规范表中已存在且无 dangling / duplicate / missing-primary 的边，不得新增、删除或改变 type/tier/rationale，也不得改变访问 / 解锁 / 持久化。

#### Scenario: 历史来源 warning 清零

- **WHEN** 运行 `relation:audit --json`
- **THEN** `legacy-one-way-chapter-only` 与 `legacy-one-way-lesson-only` 均为 0；3 个 no-practice-exit 仍诚实保留，不被硬配掩盖

#### Scenario: 既有关系语义不变

- **WHEN** 对比复核前后的 canonical 关系表
- **THEN** 301 条规范关系 keep 原 chapterId/lessonId/type/tier/rationale，只有来源 `source` 对齐为 both；未改课程正文 / 题库 / 解锁或 store

#### Scenario: 课程投影显式快照

- **WHEN** 新增的 `theoryAnchors` 改变 `buildLearningStages` 输出
- **THEN** `learningStages.theoryChapterIds` golden 和 theory manifest 显式更新并在同次验证中通过，不静默漂移