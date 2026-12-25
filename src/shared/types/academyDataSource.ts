import type { PokerVariant } from './elo';

/**
 * 学院课程数据源接口（progress store 依赖倒置）。
 * strategy-academy 在自身 store.bootstrap.ts 调用 registerAcademyDataSource 注册实现，
 * progress 模块经 useAcademyDataSource hook / getAcademyDataSource() 消费，
 * 消除 progress → strategy-academy 的跨模块直接引用（与 achievementRegistry 同模式）。
 */

/** 课程元数据最小结构（供 progress 渲染标题与级别；数据层中文标题作 i18n defaultValue 兜底） */
export interface AcademyLessonMeta {
  id: string;
  /** 数据层标题（中文），渲染端作 t(key, { defaultValue: title }) 兜底 */
  title: string;
  level: number;
}

/** 课程数据源下一课查询选项（缺省时由实现方读取自身 store 状态） */
export interface AcademyNextLessonOptions {
  /** 定位测评免修 Level（只放宽访问，不计完成态） */
  creditLevels?: readonly string[];
  /** 基础入门是否完成（未完成时 L1 门禁未满足） */
  basicsCompleted?: boolean;
}

/** 学院进度快照（响应式订阅的最小形状；含免修与入门门禁以驱动下一步） */
export interface AcademyProgressSnapshot {
  completedLessons: readonly string[];
  /** 定位测评免修 Level（只放宽访问，不计完成态；缺省视为无免修） */
  creditLevels?: readonly string[];
  /** 基础入门是否完成（缺省由消费方按已完成处理以兼容旧 mock） */
  basicsCompleted?: boolean;
}

/** 课程首次/最近成绩与尝试次数（进步回放只需这三项） */
export interface AcademyLessonAttemptSnapshot {
  firstScore: number;
  lastScore: number;
  attempts: number;
}

/**
 * 学院学习段（Level）只读快照条目。
 * 由学院目录层（LevelSummary）投影而来，供 progress 展示学习段结构：
 * id 兜底 `l<level>`，prerequisiteStageIds / lessonIds 展平为只读字符串数组。
 */
export interface AcademyLearningStage {
  id: string;
  level: number;
  title: string;
  description: string;
  icon: string;
  unlockRequirement: string;
  prerequisiteStageIds: readonly string[];
  lessonIds: readonly string[];
  /** 课时级前置（lessonId → 需先完成的 lessonId 列表）；缺省视为无课时先修 */
  lessonPrerequisites?: Readonly<Record<string, readonly string[]>>;
  /** 该段课时理论锚点的去重并集（保序）；短牌等无映射时为 [] */
  theoryChapterIds: readonly string[];
}

/** 独立于核心 Level 序列的课程分支（如本土课），与核心阶段共用同一完成进度。 */
export interface CourseAccessBranch {
  id: string;
  lessonIds: readonly string[];
  /** 分支解锁需全部完成的课程；缺失的前置阶段会写入不可满足的占位 id */
  prerequisiteLessonIds?: readonly string[];
  /** 无条件可进入的课程（例如情绪管理入门），debug 模式也会放行全分支 */
  alwaysAccessibleLessonIds?: readonly string[];
}

/** 当前变体的学习段快照（含顺序：按目录层 Level 序列排列） */
export interface AcademyLearningStagesSnapshot {
  stages: readonly AcademyLearningStage[];
  /** 与核心 Level 序列平行、拥有独立先修的课程分支；缺省表示当前变体没有分支 */
  accessBranches?: readonly CourseAccessBranch[];
}

export interface AcademyDataSource {
  /** 找下一可进入且未完成的课程（跳过已免修 / 未解锁条目，遵守基础入门门禁） */
  findNextLesson(
    completedLessons: readonly string[],
    options?: AcademyNextLessonOptions,
  ): AcademyLessonMeta | null;
  /** 按 lessonId 查元数据（标准课程优先，回退变体课程） */
  getLessonMeta(lessonId: string): AcademyLessonMeta | undefined;
  /**
   * 响应式快照：必须返回 store state 的稳定字段引用，禁止合成新对象
   * （否则 useSyncExternalStore 触发无限重渲染）。
   */
  getAcademyProgressSnapshot(): AcademyProgressSnapshot;
  /**
   * 课后尝试快照（lessonId → 首次/最近分数与次数）。
   * 同样必须返回稳定引用：实现方需按源对象引用缓存派生结果。
   */
  getLessonAttemptsSnapshot(): Record<string, AcademyLessonAttemptSnapshot>;
  /**
   * 当前变体的学习段（Level）快照。
   * 同样必须返回稳定引用：实现方需按变体缓存派生结果，
   * 同一变体内多次调用须返回同一对象（否则 useSyncExternalStore 无限重渲染）。
   */
  getLearningStagesSnapshot(): AcademyLearningStagesSnapshot;
  /**
   * 当前 canonical 变体（主线切换命令的读侧；可选，未实现时消费方降级为未知）。
   * 供跟随方（理论）在冷启动 / 深链进入时对齐，不构成第二处切换入口。
   */
  getActiveVariant?(): PokerVariant;
  /** 订阅状态变化，返回取消订阅函数 */
  subscribe(listener: () => void): () => void;
}
