import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import React from 'react';
import { motion } from 'framer-motion';
// UI-01: 动效单源 — 统一使用 motion.ts 预设，禁止内联 duration/ease 字面量
import { transitionStandard } from '@/shared/utils/motion';
import { useTranslation } from 'react-i18next'; import { Lock } from 'lucide-react';
import { useAcademyStore } from '../store';
import { LEVEL_SUMMARIES as LEVELS } from '../utils/academyMeta';
import { LOCAL_TRACK } from '../data/localTrack';
import { useDebugModeStore } from '@/shared/stores/debugMode';
import { useRovingGridNav } from '@/shared/hooks/useRovingGridNav';
import type { RovingGridItemProps } from '@/shared/hooks/useRovingGridNav';
import { ProgressRing } from '@/shared/components/data-display/ProgressRing';
import { resolveLevelTitle, resolveLessonTitle, lessonTitleKey, levelTitleKey } from '../utils/titleKeys';
interface GraphNode {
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

interface GraphEdge {
  from: string;
  to: string;
  crossLevel: boolean;
}

interface ConceptGraphProps {
  onNodeClick: (lessonId: string) => void;
}

const LAYOUT = {
  nodeWidth: 130,
  nodeHeight: 44,
  nodeGap: 16,
  levelGap: 70,
  paddingLeft: 70,
  paddingTop: 30,
  levelLabelWidth: 60,
};

function truncateLabel(text: string, max = 10): string {
  return text.length > max ? text.slice(0, max) + '…' : text;
}

/** 动态生成节点和边 */
function buildGraph() {
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];

  LEVELS.forEach((levelInfo, levelIdx) => {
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
      const prevLevel = LEVELS[levelIdx - 1];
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
  LEVELS.forEach((levelInfo) => {
    if (!levelInfo.prerequisiteLevelIds || levelInfo.prerequisiteLevelIds.length === 0) return;
    const curLessons = [...levelInfo.lessons].toSorted((a, b) => a.order - b.order);
    const curFirst = curLessons[0];
    if (!curFirst) return;

    levelInfo.prerequisiteLevelIds.forEach((prereqId) => {
      const prereqLevel = LEVELS.find((l) => l.id === prereqId);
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

interface GraphNodeItemProps {
  node: GraphNode;
  status: 'completed' | 'current' | 'locked' | 'available';
  isHovered: boolean;
  levelInfo: { level: number; title: string } | undefined;
  onSelect: (lessonId: string) => void;
  onHover: (id: string | null) => void;
  /** S-S1: roving tabindex 键盘属性（整张图谱共用一个 Tab 停靠点） */
  getItemProps: (value: string) => RovingGridItemProps;
}

/** S-S1: SVG 节点子组件——在组件顶层调 hook，补键盘/读屏可达 + 焦点 tooltip */
const GraphNodeItem = React.memo(function GraphNodeItem({
  node,
  status,
  isHovered,
  levelInfo,
  onSelect,
  onHover,
  getItemProps,
}: GraphNodeItemProps) {
  const { t } = useTranslation();

  // 样式
  let fill: string;
  let stroke: string;
  let textColor: string;
  let dashArray: string | undefined;

  switch (status) {
    case 'completed':
      // §12.1 SVG 例外：success 绿 15% 完成态节点底（--success 方向）
      fill = 'rgba(127, 184, 131, 0.15)';
      stroke = 'var(--success)';
      textColor = 'var(--poker-success)';
      dashArray = undefined;
      break;
    case 'current':
      fill = 'var(--surface-raised)';
      stroke = 'var(--brass)';
      textColor = 'var(--ivory)';
      dashArray = undefined;
      break;
    case 'locked':
      // §12.1 SVG 例外：深墨/黑罩 rgba(0,0,0,0.2)（--felt-deep 方向）
      fill = 'rgba(0,0,0,0.2)';
      stroke = 'var(--ivory-dim)';
      textColor = 'var(--ivory-dim)';
      dashArray = '4 3';
      break;
    default:
      fill = 'var(--surface-raised)';
      // 未开始节点描边走 token：原 rgba(255,255,255,0.25) 在浅色 --felt-raised 上不可见
      stroke = 'var(--ivory-muted)';
      textColor = 'var(--ivory)';
      dashArray = undefined;
  }

  return (
    <motion.g
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ ...transitionStandard, delay: (node.level - 1) * 0.06 + node.order * 0.03 }}
      style={{ cursor: 'pointer' }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(node.id);
      }}
      onMouseEnter={() => onHover(node.id)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover(node.id)}
      onBlur={() => onHover(null)}
      {...getItemProps(node.id)}
    >
      {/* 节点背景 */}
      <rect
        x={node.x}
        y={node.y}
        width={LAYOUT.nodeWidth}
        height={LAYOUT.nodeHeight}
        rx={8}
        fill={fill}
        stroke={isHovered ? 'var(--brass-bright)' : stroke}
        strokeWidth={isHovered ? 2.5 : 1.5}
        strokeDasharray={dashArray}
      />

      {/* 完成度进度环（左上角，§13.2.1）：completed=满环 / current=半环 / 未开始=空环 */}
      <g transform={`translate(${node.x + 5}, ${node.y + 5})`}>
        <ProgressRing
          value={status === 'completed' ? 1 : status === 'current' ? 0.5 : 0}
          size={22}
        />
      </g>

      {/* 当前进行中脉冲动画 */}
      {status === 'current' && (
        <rect
          x={node.x - 2}
          y={node.y - 2}
          width={LAYOUT.nodeWidth + 4}
          height={LAYOUT.nodeHeight + 4}
          rx={10}
          fill="none"
          stroke="var(--brass)"
          strokeWidth={1}
          opacity={0.5}
        >
          <animate attributeName="opacity" values="0.5;0.1;0.5" dur="2s" repeatCount="indefinite" />
        </rect>
      )}

      {/* 节点文字 */}
      <text
        x={node.x + LAYOUT.nodeWidth / 2}
        y={node.y + LAYOUT.nodeHeight / 2 + (status === 'completed' ? 0 : 1)}
        textAnchor="middle"
        dominantBaseline="middle"
        fill={textColor}
        fontSize={11}
        fontWeight={status === 'completed' ? 600 : 400}
      >
        {truncateLabel(t(lessonTitleKey(node.id), { defaultValue: node.fullTitle }))}
      </text>

      {/* 已完成 ✓ */}
      {status === 'completed' && (
        <g transform={`translate(${node.x + LAYOUT.nodeWidth - 18}, ${node.y + 4})`}>
          <circle cx={7} cy={7} r={7} fill="var(--success)" opacity={0.9} />
          <path d="M4 7 L6.5 9.5 L10 4.5" stroke="white" strokeWidth={1.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}

      {/* 未解锁：SVG 内以 foreignObject 承载 Lucide 锁标，避免 emoji 字体渲染差异 */}
      {status === 'locked' && (
        <foreignObject x={node.x + LAYOUT.nodeWidth - 22} y={node.y + 3} width={16} height={16} pointerEvents="none">
          <Lock className="h-3.5 w-3.5 text-[var(--ivory-dim)]" aria-hidden="true" />
        </foreignObject>
      )}

      {/* Tooltip */}
      {isHovered && (
        <g>
          <rect
            x={node.x - 10}
            y={node.y - 40}
            width={LAYOUT.nodeWidth + 20}
            height={32}
            rx={6}
            // §12.1 SVG 例外：深墨标签底 rgba(0,0,0,0.92)（--felt-deep 方向）
            fill="rgba(0,0,0,0.92)"
            // §12.1 SVG 例外：ivory 白 20% 描边（--ivory 方向）
            stroke="rgba(255,255,255,0.2)"
          />
          <text x={node.x + LAYOUT.nodeWidth / 2} y={node.y - 27} textAnchor="middle" fill="white" fontSize={10} fontWeight={500}>
            {t(lessonTitleKey(node.id), { defaultValue: node.fullTitle })}
          </text>
          {/* §12.1 SVG 例外：ivory 白 60%（--ivory 方向） */}
          <text x={node.x + LAYOUT.nodeWidth / 2} y={node.y - 14} textAnchor="middle" fill="rgba(255,255,255,0.6)" fontSize={9}>
            {levelInfo
              ? `L${levelInfo.level} · ${t(levelTitleKey(`l${levelInfo.level}`), { defaultValue: levelInfo.title })}`
              : ''} ·{' '}
            {status === 'completed'
              ? t('academy.conceptGraph.statusCompleted')
              : status === 'current'
                ? t('academy.conceptGraph.statusInProgress')
                : status === 'locked'
                  ? t('academy.conceptGraph.statusLocked')
                  : t('academy.conceptGraph.statusNotStarted')}
          </text>
        </g>
      )}
    </motion.g>
  );
});

export function ConceptGraph({ onNodeClick }: ConceptGraphProps) {
  const { t } = useTranslation();
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [viewBox, setViewBox] = useState({ x: 0, y: 0, w: 1200, h: 800 });
  const [isPanning, setIsPanning] = useState(false);
  const panStart = useRef({ x: 0, y: 0 });
  const svgRef = useRef<SVGSVGElement>(null);

  const { progress, isLevelEntryUnlocked } = useAcademyStore();
  const completedLessons = progress.completedLessons;
  // 调试解锁：解除本土课节点门禁（响应式订阅，激活/关闭即时生效；
  // 旧实现用非响应式 isDebugUnlockActive，已挂载图谱不随开关刷新）
  const debugUnlock = useDebugModeStore((s) => s.unlockAll);

  const { nodes, edges } = useMemo(() => buildGraph(), []);

  // 整张图谱只保留一个 Tab 停靠点（roving tabindex）：节点 id 顺序即移动顺序；
  // 图谱非矩形（各行节点数不等）故不传 columns，Up/Down 按 ±1 移动
  const nodeIds = useMemo(() => nodes.map((n) => n.id), [nodes]);
  const { getItemProps } = useRovingGridNav({
    values: nodeIds,
    onSelect: onNodeClick,
  });

  const nodeMap = useMemo(() => {
    const map = new Map<string, GraphNode>();
    nodes.forEach((n) => map.set(n.id, n));
    return map;
  }, [nodes]);

  // 计算 SVG 尺寸
  const svgDimensions = useMemo(() => {
    let maxX = 0;
    let maxY = 0;
    nodes.forEach((n) => {
      maxX = Math.max(maxX, n.x + LAYOUT.nodeWidth + 40);
      maxY = Math.max(maxY, n.y + LAYOUT.nodeHeight + 40);
    });
    return { width: Math.max(maxX, 800), height: Math.max(maxY, 600) };
  }, [nodes]);

  // 响应式检测
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // 初始化 viewBox
  useEffect(() => {
    setViewBox({ x: 0, y: 0, w: svgDimensions.width, h: svgDimensions.height });
  }, [svgDimensions]);

  // Hover 相关边
  const relatedEdges = useMemo(() => {
    if (!hoveredNode) return new Set<number>();
    const related = new Set<number>();
    edges.forEach((edge, idx) => {
      if (edge.from === hoveredNode || edge.to === hoveredNode) {
        related.add(idx);
      }
    });
    return related;
  }, [hoveredNode, edges]);

  // 判断节点状态（审计 1.1：按所属 LevelInfo 条目判定，区分 l4a/l4b）
  // P1E-12: 本土课节点（LOCAL_TRACK.lessonIds，挂在 l7 条目下）不再用
  // isLevelEntryUnlocked('l7')（L3+L5 口径），而是按 LOCAL_TRACK.prerequisiteLevelIds
  // （l1-l3 课程完成口径）判定，与 CourseView 本土课门禁统一；
  // local-mental-tilt-recognition 无前置依赖可随时访问；调试解锁时放行
  const localLessonIds = useMemo(() => new Set(LOCAL_TRACK.lessonIds), []);

  const isEntryCompleted = useCallback(
    (levelId: string): boolean => {
      const entry = LEVELS.find((l) => l.id === levelId);
      if (!entry || entry.lessons.length === 0) return false;
      return entry.lessons.every((l) => completedLessons.includes(l.id));
    },
    [completedLessons]
  );

  const isLocalLessonUnlocked = useCallback(
    (lessonId: string): boolean => {
      if (lessonId === 'local-mental-tilt-recognition') return true;
      if (debugUnlock) return true;
      return (LOCAL_TRACK.prerequisiteLevelIds ?? []).every(isEntryCompleted);
    },
    [isEntryCompleted, debugUnlock]
  );

  const getNodeStatus = useCallback(
    (node: GraphNode): 'completed' | 'current' | 'locked' | 'available' => {
      if (completedLessons.includes(node.id)) return 'completed';
      if (localLessonIds.has(node.id)) {
        if (!isLocalLessonUnlocked(node.id)) return 'locked';
      } else if (!isLevelEntryUnlocked(node.levelId, 'standard')) {
        return 'locked';
      }
      // 当前进行中：该条目已解锁，该课程未完成，且前一课已完成（或为第一课）
      const levelInfo = LEVELS.find((l) => l.id === node.levelId);
      if (levelInfo) {
        const lessons = [...levelInfo.lessons].toSorted((a, b) => a.order - b.order);
        const idx = lessons.findIndex((l) => l.id === node.id);
        if (idx === 0) return 'current';
        const prevLesson = lessons[idx - 1];
        if (prevLesson && completedLessons.includes(prevLesson.id)) return 'current';
      }
      return 'available';
    },
    [completedLessons, isLevelEntryUnlocked, localLessonIds, isLocalLessonUnlocked]
  );

  // 缩放
  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      e.preventDefault();
      const scaleFactor = e.deltaY > 0 ? 1.1 : 0.9;
      setViewBox((vb) => {
        const newW = Math.min(Math.max(vb.w * scaleFactor, 400), svgDimensions.width * 2);
        const newH = Math.min(Math.max(vb.h * scaleFactor, 300), svgDimensions.height * 2);
        const dx = (vb.w - newW) / 2;
        const dy = (vb.h - newH) / 2;
        return { x: vb.x + dx, y: vb.y + dy, w: newW, h: newH };
      });
    },
    [svgDimensions]
  );

  // 平移
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button === 0) {
      setIsPanning(true);
      panStart.current = { x: e.clientX, y: e.clientY };
    }
  }, []);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!isPanning || !svgRef.current) return;
      const rect = svgRef.current.getBoundingClientRect();
      const scaleX = viewBox.w / rect.width;
      const scaleY = viewBox.h / rect.height;
      const dx = (e.clientX - panStart.current.x) * scaleX;
      const dy = (e.clientY - panStart.current.y) * scaleY;
      setViewBox((vb) => ({ ...vb, x: vb.x - dx, y: vb.y - dy }));
      panStart.current = { x: e.clientX, y: e.clientY };
    },
    [isPanning, viewBox.w, viewBox.h]
  );

  const handleMouseUp = useCallback(() => setIsPanning(false), []);

  const resetView = useCallback(() => {
    setViewBox({ x: 0, y: 0, w: svgDimensions.width, h: svgDimensions.height });
  }, [svgDimensions]);

  // 移动端：卡片列表视图
  if (isMobile) {
    return (
      <div className="space-y-4">
        {LEVELS.map((levelInfo) => {
          const lessons = [...levelInfo.lessons].toSorted((a, b) => a.order - b.order);
          const unlocked = isLevelEntryUnlocked(levelInfo.id ?? String(levelInfo.level), 'standard');
          return (
            <div key={levelInfo.id ?? levelInfo.level} className="rounded-lg border border-[var(--walnut-border)] bg-[var(--walnut-raised)] p-3">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-sm">{levelInfo.icon}</span>
                <span className="text-xs font-semibold text-[var(--ivory)]">
                  L{levelInfo.level} · {resolveLevelTitle(t, levelInfo)}
                </span>
                {!unlocked && <Lock className="w-3 h-3 text-[var(--ivory-dim)]" aria-hidden="true" />}
              </div>
              <div className="space-y-1.5">
                {lessons.map((lesson) => {
                  const isCompleted = completedLessons.includes(lesson.id);
                  // P1E-12: 本土课按 LOCAL_TRACK 前置口径单独判定（与桌面端 getNodeStatus 同步）
                  const lessonUnlocked = localLessonIds.has(lesson.id)
                    ? isLocalLessonUnlocked(lesson.id)
                    : unlocked;
                  return (
                    <button
                      key={lesson.id}
                      onClick={() => onNodeClick(lesson.id)}
                      className={`w-full text-left px-3 py-2 rounded-md text-xs transition-colors ${isCompleted
                        ? 'bg-[var(--poker-success-bg)] text-[var(--poker-success)] border border-[var(--poker-success)]/30'
                        : lessonUnlocked
                          ? 'bg-[var(--surface-raised)] text-[var(--ivory)] border border-[var(--walnut-border)] hover:border-[var(--brass)]'
                          : 'bg-transparent text-[var(--ivory-dim)] border border-dashed border-[var(--walnut-border)] opacity-60'
                        }`}
                    >
                      <span className="mr-1.5">{isCompleted ? '✓' : '○'}</span>
                      {resolveLessonTitle(t, lesson)}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // 桌面/平板：SVG 图谱
  return (
    <div className="relative w-full">
      {/* 控制按钮 */}
      <div className="absolute top-2 right-2 z-10 flex gap-1.5">
        <button
          onClick={resetView}
          className="px-2 py-1 text-[11px] rounded bg-[var(--walnut-raised)] border border-[var(--walnut-border)] text-[var(--ivory-muted)] hover:text-[var(--brass-bright)] hover:border-[var(--brass)] transition-colors"
        >
          {t('academy.conceptGraph.fitScreen')}
        </button>
      </div>

      <div className="overflow-hidden rounded-lg border border-[var(--walnut-border)] bg-[var(--felt)]/30">
        <svg
          ref={svgRef}
          viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`}
          className="w-full h-auto select-none"
          style={{ maxHeight: '560px', cursor: isPanning ? 'grabbing' : 'grab' }}
          onWheel={handleWheel}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          <defs>
            <marker id="arrowhead" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
              <polygon points="0 0, 8 3, 0 6" fill="var(--walnut-light)" />
            </marker>
            <marker id="arrowhead-success" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
              <polygon points="0 0, 8 3, 0 6" fill="var(--success)" />
            </marker>
            <marker id="arrowhead-active" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
              <polygon points="0 0, 8 3, 0 6" fill="var(--brass-bright)" />
            </marker>
          </defs>

          {/* Level 标签和背景行 */}
          {LEVELS.map((levelInfo, levelIdx) => {
            const levelY = LAYOUT.paddingTop + levelIdx * (LAYOUT.nodeHeight + LAYOUT.levelGap);
            return (
              <g key={`level-${levelInfo.id ?? levelInfo.level}`}>
                {/* 行背景 */}
                <rect
                  x={0}
                  y={levelY - 8}
                  width={svgDimensions.width}
                  height={LAYOUT.nodeHeight + 16}
                  // §12.1 SVG 例外：ivory 白 2% 斑马行底（--ivory 方向）
                  fill={levelIdx % 2 === 0 ? 'rgba(255,255,255,0.02)' : 'transparent'}
                  rx={4}
                />
                {/* Level 标签 */}
                <text x={12} y={levelY + 16} fill="var(--ivory-muted)" fontSize={12} fontWeight={600}>
                  L{levelInfo.level}
                </text>
                <text x={12} y={levelY + 32} fill="var(--ivory-dim)" fontSize={9}>
                  {resolveLevelTitle(t, levelInfo)}
                </text>
              </g>
            );
          })}

          {/* 边 */}
          {edges.map((edge, idx) => {
            const fromNode = nodeMap.get(edge.from);
            const toNode = nodeMap.get(edge.to);
            if (!fromNode || !toNode) return null;

            const isRelated = relatedEdges.has(idx);
            const fromCompleted = completedLessons.includes(edge.from);
            const toCompleted = completedLessons.includes(edge.to);
            const bothCompleted = fromCompleted && toCompleted;

            let path: string;
            if (!edge.crossLevel) {
              // 同层：水平贝塞尔
              const x1 = fromNode.x + LAYOUT.nodeWidth;
              const y1 = fromNode.y + LAYOUT.nodeHeight / 2;
              const x2 = toNode.x;
              const y2 = toNode.y + LAYOUT.nodeHeight / 2;
              const cpOffset = Math.min(30, (x2 - x1) / 3);
              path = `M ${x1} ${y1} C ${x1 + cpOffset} ${y1}, ${x2 - cpOffset} ${y2}, ${x2} ${y2}`;
            } else {
              // 跨层：垂直贝塞尔
              const x1 = fromNode.x + LAYOUT.nodeWidth / 2;
              const y1 = fromNode.y + LAYOUT.nodeHeight;
              const x2 = toNode.x + LAYOUT.nodeWidth / 2;
              const y2 = toNode.y;
              const midY = (y1 + y2) / 2;
              path = `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;
            }

            const strokeColor = isRelated
              ? 'var(--brass-bright)'
              : bothCompleted
                ? 'var(--success)'
                : 'var(--walnut-light)';

            return (
              <path
                key={`edge-${idx}`}
                d={path}
                fill="none"
                stroke={strokeColor}
                strokeWidth={isRelated ? 2.5 : 1.5}
                strokeDasharray={bothCompleted ? undefined : '5 3'}
                markerEnd={
                  isRelated ? 'url(#arrowhead-active)' : bothCompleted ? 'url(#arrowhead-success)' : 'url(#arrowhead)'
                }
                opacity={hoveredNode && !isRelated ? 0.25 : 1}
                className="transition-opacity duration-200"
              />
            );
          })}

          {/* 节点 */}
          {nodes.map((node) => (
            <GraphNodeItem
              key={node.id}
              node={node}
              status={getNodeStatus(node)}
              isHovered={hoveredNode === node.id}
              levelInfo={LEVELS.find((l) => l.id === node.levelId)}
              onSelect={onNodeClick}
              onHover={setHoveredNode}
              getItemProps={getItemProps}
            />
          ))}
        </svg>
      </div>

      {/* 图例 */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-3 justify-center">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-[var(--poker-success)]/20 border border-[var(--poker-success)]" />
          <span className="text-[11px] text-[var(--ivory-muted)]">{t('academy.conceptGraph.legendCompleted')}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-[var(--surface-raised)] border border-[var(--brass)]" />
          <span className="text-[11px] text-[var(--ivory-muted)]">{t('academy.conceptGraph.legendInProgress')}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-[var(--surface-raised)] border border-white/25" />
          <span className="text-[11px] text-[var(--ivory-muted)]">{t('academy.conceptGraph.legendNotStarted')}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm border border-dashed border-[var(--ivory-dim)]" />
          <span className="text-[11px] text-[var(--ivory-muted)]">{t('academy.conceptGraph.legendLocked')}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <svg width="20" height="8"><line x1="0" y1="4" x2="20" y2="4" stroke="var(--success)" strokeWidth="1.5" /></svg>
          <span className="text-[11px] text-[var(--ivory-muted)]">{t('academy.conceptGraph.legendCompletedPath')}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <svg width="20" height="8"><line x1="0" y1="4" x2="20" y2="4" stroke="var(--walnut-light)" strokeWidth="1.5" strokeDasharray="4 2" /></svg>
          <span className="text-[11px] text-[var(--ivory-muted)]">{t('academy.conceptGraph.legendPrerequisite')}</span>
        </div>
      </div>
    </div>
  );
}
