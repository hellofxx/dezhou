# Design

## Context

`CONCEPT_CHAPTER_LINKS` 的准入证据是：概念 `relatedLessons` 与 `getChapterRelations(standard, chapterId)` 的 lessonId 有交集。3 个未覆盖概念不是自动不给入口，而是旧注释判断没有「同主题章」。复查课程内容后：

- `t6-srp-postflop` 的目标与正文直接讲「持续下注 / C-Bet」；标准关系已有 `t6-srp-postflop → l3-cbet`（extension），概念 cbet 的 relatedLessons 正是 l3-cbet。
- `t6-bet-purpose` 的副标题为「价值、诈唬、保护」，正文讲诈唬、半诈唬与下注可信度；标准关系已有到 `l3-bluffing` / `l3-checkraise` 的边；概念 bluff 的 relatedLessons 正是这两课。
- `t2-ev` 是 EV 主题章，标准关系包括 `l4-ev-thinking`；概念 ev 的 relatedLessons 缺该课，因此补入。

## Decisions

1. 复用现有理论章，新增显式映射：cbet→t6-srp-postflop、bluff→t6-bet-purpose、ev→t2-ev；不为凑数量新增空章或改课程正文。
2. 只改证据确实缺的 `concept-ev.relatedLessons`，加入真实 EV 课 `l4-ev-thinking`；不减弱相交证据测试。
3. 所有概念映射仍由 `conceptChapterLinks.test.ts` 遍历验证：概念存在、章节存在、相关课时与章标准关系相交。
4. 保留 `uncovered` 状态与「理论章未覆盖」渲染分支，作为未来新增概念无证据时的诚实降级；无测试伪造概念绕过真实数据。
5. 审计基线从 3 个 concept-uncovered 降为 0；其余告警不变。

## Risks

- 若章节之后改题/改关系不再相交，守卫会直接失败；需补证据或撤销映射。
- 映射章节级别较高（T2/T6），概念图谱只提供入口，访问仍由既有理论门禁负责，不放宽解锁。