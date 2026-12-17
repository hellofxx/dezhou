import { describe, expect, it } from 'vitest';
import { buildGraph, LAYOUT, truncateLabel, type GraphLevel } from './conceptGraphModel';

/**
 * 概念图谱纯模型契约：
 * - 同层按 order 排序后串联；跨层由上一 Level 最后一课指向下一 Level 第一课
 * - prerequisiteLevelIds 追加额外跨层边（不可重复，缺失前置被忽略）
 * - 节点坐标按 LAYOUT 排布，title 截断为 label
 */

function lesson(id: string, order: number, title = id) {
  return { id, order, title };
}

const levels: GraphLevel[] = [
  {
    id: 'l1',
    level: 1,
    // 故意乱序：buildGraph 必须按 order 排序
    lessons: [lesson('b', 2, '第二课标题很长很长很长'), lesson('a', 1, '第一课')],
  },
  {
    id: 'l2',
    level: 2,
    lessons: [lesson('c', 1), lesson('d', 2)],
    // 同为紧邻跨层边（已由自动跨层生成）→ 不得重复追加
    prerequisiteLevelIds: ['l1', 'l1'],
  },
  {
    // 省略 id：levelId 回退为 String(level)
    level: 3,
    lessons: [lesson('f', 2), lesson('e', 1)],
    // l1 非相邻前置 → 追加 b→e；重复项与缺失 id 忽略
    prerequisiteLevelIds: ['l1', 'l1', 'missing'],
  },
];

describe('conceptGraphModel.buildGraph', () => {
  it('按 order 排序节点并依 LAYOUT 定位（含同层坐标与逐层 y 偏移）', () => {
    const { nodes } = buildGraph(levels);

    expect(nodes.map((n) => n.id)).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
    expect(nodes.map((n) => n.level)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(nodes.map((n) => n.levelId)).toEqual(['l1', 'l1', 'l2', 'l2', '3', '3']);
    expect(nodes.map((n) => n.order)).toEqual([1, 2, 1, 2, 1, 2]);

    expect(nodes[0]!.x).toBe(LAYOUT.paddingLeft + LAYOUT.levelLabelWidth);
    expect(nodes[1]!.x - nodes[0]!.x).toBe(LAYOUT.nodeWidth + LAYOUT.nodeGap);
    expect(nodes[0]!.y).toBe(LAYOUT.paddingTop);
    expect(nodes[2]!.y).toBe(LAYOUT.paddingTop + LAYOUT.nodeHeight + LAYOUT.levelGap);
    expect(nodes[4]!.y).toBe(LAYOUT.paddingTop + 2 * (LAYOUT.nodeHeight + LAYOUT.levelGap));
  });

  it('同层串联、跨层首尾相接，并追加 prerequisiteLevelIds 边', () => {
    const { edges } = buildGraph(levels);

    const sameLevel = edges.filter((e) => !e.crossLevel).map((e) => `${e.from}->${e.to}`);
    expect(sameLevel).toEqual(['a->b', 'c->d', 'e->f']);

    const crossLevel = edges.filter((e) => e.crossLevel).map((e) => `${e.from}->${e.to}`);
    expect(crossLevel).toEqual(['b->c', 'd->e', 'b->e']);
  });

  it('相同 from/to 的边只保留一条（自动跨层与 prerequisiteLevelIds 重叠、重复前置均去重）', () => {
    const { edges } = buildGraph(levels);
    const keys = edges.map((e) => `${e.from}->${e.to}`);

    expect(new Set(keys).size).toBe(keys.length);
    expect(edges.filter((e) => e.from === 'b' && e.to === 'c')).toHaveLength(1);
    expect(edges.filter((e) => e.from === 'b' && e.to === 'e')).toHaveLength(1);
    expect(edges.some((e) => e.from === 'missing' || e.to === 'missing')).toBe(false);
  });

  it('节点 label 为截断标题，fullTitle 保留完整标题', () => {
    const { nodes } = buildGraph(levels);
    const second = nodes.find((n) => n.id === 'b')!;

    expect(second.fullTitle).toBe('第二课标题很长很长很长');
    expect(second.label).toBe(truncateLabel('第二课标题很长很长很长'));
    expect(second.label).toBe('第二课标题很长很长很…');
    expect(truncateLabel('abcdefghijk', 5)).toBe('abcde…');
    expect(truncateLabel('short')).toBe('short');
  });

  it('默认复用标准 Level 序列（无入参时仍生成完整图谱）', () => {
    const { nodes, edges } = buildGraph();
    const keys = edges.map((e) => `${e.from}->${e.to}`);

    expect(nodes.length).toBeGreaterThan(0);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
