/** 课程阶段可访问性的共享类型：pure utils 与类型层共用，避免 types ↔ utils 循环。 */
import type { CourseAccessBranch } from '@/shared/types/academyDataSource';

export interface CourseAccessStage {
  id: string;
  level: number;
  prerequisiteStageIds?: readonly string[];
  /** 课时级前置（lessonId → 需先完成的 lessonId 列表）；缺省视为无课时先修 */
  lessonPrerequisites?: Readonly<Record<string, readonly string[]>>;
  lessonIds: readonly string[];
}

export interface CourseAccessProgress {
  basicsCompleted: boolean;
  completedLessons: readonly string[];
  creditLevels?: readonly string[];
}

export interface CourseAccessOptions {
  debugUnlocked?: boolean;
  /** 当前变体快照携带的独立分支；由数据源投影，不在 shared 读取学院目录 */
  branches?: readonly CourseAccessBranch[];
}
