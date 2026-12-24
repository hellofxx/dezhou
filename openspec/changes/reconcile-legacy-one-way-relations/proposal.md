# Proposal

## Why

`pnpm relation:audit` 仍有 206 条 `legacy-one-way-*` warning，全部是 `lessonMeta.theoryAnchors` 与 `chapterPracticeMap` 两个历史方向只在一侧登记同一条规范关系（standard 181、heads-up 25、short-deck 0）。规范关系表本已存在这些合法边；缺口在旧数据的来源同步。

## What Changes

- 按来源方向分批补齐：57 条 chapter-only 加入对应课时的 `theoryAnchors`，149 条 lesson-only 加入对应章节的 `practiceRecommendations.lessons`；标准 / 单挑的 206 条规范边 `source` 统一为 `both`。
- 不增删关系、不改 type/tier/rationale/访问性；只复用现有 canonical 有效边（0 dangling / duplicate / missing-primary）。
- 同步白名单与快照：theory 统一实践白名单 31→92、curriculum 跨模块登记扩容、heads-up anchor guard 24→44、learningStages theoryChapterIds golden 更新、theory manifest 重新生成。
- 同步 PRD 5.27.6、TDD 白名单 / 阶段 golden 说明与 CHANGELOG。

## Capabilities

### Modified Capabilities

- `course-learning-loop`：历史单向关系数据对齐；没有新增用户行为或权限。