import { LEVEL_SUMMARIES as LEVELS } from './academyMeta';

export interface GraphNode {
  id: string;
  label: string;
  fullTitle: string;
  level: number;
  /** 所属 LevelInfo 条目 id（如 'l4a'/'l4b'），区分同 level 数字的多条目 */
  levelId: string;
  order: number;
  x: number;
  y: number;
}

export interface GraphEdge {
  from: string;
  to: string;
  crossLevel: boolean;
}

export const LAYOUT = {
  nodeWidth: 130,
  nodeHeight: 44,
  nodeGap: 16,
  levelGap: 70,
  paddingLeft: 70,
  paddingTop: 30,
  levelLabelWidth: 60,
};

export function truncateLabel(text: string, max = 10): string {
  return text.length > max ? text.slice(0, max) + '…' : text;
}

/** buildGraph 只依赖 LevelSummary 的目录字段；测试可注入夹具，默认使用标准 Level 序列 */
export interface GraphLevel {
  id?: string;
  level: number;
  prerequisiteLevelIds?: readonly string[];
  lessons: ReadonlyArray<{ id: string; title: string; order: number }>;
}

/** 动态生成节点和边 */
export function buildGraph(levels: readonly GraphLevel[] = LEVELS): { nodes: GraphNode[]; edges: GraphEdge[] } {
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];

  levels.forEach((levelInfo, levelIdx) => {
    const levelY = LAYOUT.paddingTop + levelIdx * (LAYOUT.nodeHeight + LAYOUT.levelGap);
    const lessons = [...levelInfo.lessons].toSorted((a, b) => a.order - b.order);

    lessons.forEach((lesson, lessonIdx) => {
      const x = LAYOUT.paddingLeft + LAYOUT.levelLabelWidth + lessonIdx * (LAYOUT.nodeWidth + LAYOUT.nodeGap);
      nodes.push({
        id: lesson.id,
        label: truncateLabel(lesson.title),
        fullTitle: lesson.title,
        level: levelInfo.level,
        levelId: levelInfo.id ?? String(levelInfo.level),
        order: lesson.order,
        x,
        y: levelY,
      });

      // 同层依赖：order N 依赖 order N-1
      if (lessonIdx > 0) {
        const prevLesson = lessons[lessonIdx - 1];
        if (prevLesson) {
          edges.push({ from: prevLesson.id, to: lesson.id, crossLevel: false });
        }
      }
    });

    // 跨层依赖：Level N 的第一课依赖 Level N-1 的最后一课
    if (levelIdx > 0) {
      const prevLevel = levels[levelIdx - 1];
      if (prevLevel) {
        const prevLessons = [...prevLevel.lessons].toSorted((a, b) => a.order - b.order);
        const prevLast = prevLessons[prevLessons.length - 1];
        const curFirst = lessons[0];
        if (prevLast && curFirst) {
          edges.push({ from: prevLast.id, to: curFirst.id, crossLevel: true });
        }
      }
    }
  });

  // 特殊依赖：根据 prerequisiteLevelIds 添加跨层边
  levels.forEach((levelInfo) => {
    if (!levelInfo.prerequisiteLevelIds || levelInfo.prerequisiteLevelIds.length === 0) return;
    const curLessons = [...levelInfo.lessons].toSorted((a, b) => a.order - b.order);
    const curFirst = curLessons[0];
    if (!curFirst) return;

    levelInfo.prerequisiteLevelIds.forEach((prereqId) => {
      const prereqLevel = levels.find((l) => l.id === prereqId);
      if (!prereqLevel) return;
      const prereqLessons = [...prereqLevel.lessons].toSorted((a, b) => a.order - b.order);
      const prereqLast = prereqLessons[prereqLessons.length - 1];
      if (prereqLast) {
        const exists = edges.some((e) => e.from === prereqLast.id && e.to === curFirst.id);
        if (!exists) {
          edges.push({ from: prereqLast.id, to: curFirst.id, crossLevel: true });
        }
      }
    });
  });

  return { nodes, edges };
}
