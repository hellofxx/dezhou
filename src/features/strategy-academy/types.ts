import type { EloDimension, PokerVariant } from '@/shared/types/elo';
import type { AcademyQuizQuestion } from '@/shared/types/academy';

// 题目难度级别
export type QuestionDifficulty = 'beginner' | 'intermediate' | 'advanced';

// 难度自适应配置
export interface AdaptiveConfig {
  enabled: boolean;
  upgradeThreshold: number;   // 升级正确率阈值，默认 85
  downgradeThreshold: number; // 降级正确率阈值，默认 60
  timeBonus: number;          // 快速答题额外加分，默认 10秒
  recentWindow: number;       // 评估窗口（最近N题），默认 10
}

// 课程级别
export type CourseLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

// 内容段落类型
export type LessonSectionType =
  | 'text'
  | 'heading'
  | 'highlight'
  | 'example'
  | 'diagram'
  | 'hand-example'
  | 'pro-tip'
  | 'key-point'
  | 'formula'          // 数学公式/推导块
  | 'theory-reference' // 理论学院章节引用
  | 'counter-intuitive' // 反直觉点标注
  | 'takeaway';        // 要点总结卡（§13.3.1）

// 内容段落
export interface LessonSection {
  type: LessonSectionType;
  content: string;
  data?: Record<string, unknown>;
}

// 课后测验题（与理论学院共用同一结构契约）
export type QuizQuestion = AcademyQuizQuestion;

// ===== 对手形象系统类型 =====
// 单一事实源在 shared/types/opponent.ts（gto-simulator 亦消费），此处 re-export 兼容旧路径
import type { OpponentStats, OpponentProfile } from '@/shared/types/opponent';
export type { OpponentStats, OpponentProfile };

// 游戏上下文（牌桌动态）
export interface GameContext {
  gameType: 'cash' | 'mtt' | 'sng';      // 游戏类型
  tableDescription?: string;              // 桌风描述如 "桌上连续3把无人加注"
  opponentHistory?: string;               // 对手近期数据如 "该对手过去20手3-bet了4次"
  icmPressure?: 'low' | 'medium' | 'high'; // ICM 压力级别（锦标赛）
  stackDistribution?: string;             // 筹码分布描述如 "桌上有2个短筹码"
  bubbleFactor?: boolean;                 // 是否在泡沫期
}

// ===== 示例演示阶段类型 =====

// 手牌场景示例（用于 Example/Walkthrough 阶段）
export interface HandExample {
  id: string;
  title: string;
  heroHand: [string, string];
  heroPosition: string;
  previousActions: ExampleAction[];
  board?: string[];
  street: 'preflop' | 'flop' | 'turn' | 'river';
  // 筹码上下文（数字字段，单位BB）
  effectiveStack: number;     // 有效筹码深度，如 100
  potSize: number;            // 当前底池大小，如 5.5
  betSize?: number;           // 建议/实际下注金额，如 2.5
  correctDecision: {
    action: string;
    amount?: string;
    reasoning: string[];
  };
  commonMistake: {
    action: string;
    reasoning: string;
    evLoss: string;
  };
  opponent?: OpponentProfile;      // 对手形象（可选）
  gameContext?: GameContext;       // 游戏上下文（可选）
}

export interface ExampleAction {
  player: string;
  action: string;
}

// ===== 实战练习阶段类型 =====

export interface PracticeDrill {
  id: string;
  questions: PracticeQuestion[];
}

export interface PracticeQuestion {
  id: string;
  scenario: {
    heroHand: [string, string];
    heroPosition: string;
    previousActions: ExampleAction[];
    board?: string[];
    street: 'preflop' | 'flop' | 'turn' | 'river';
    potSize: number;         // 底池大小（BB）
    effectiveStack: number;  // 有效筹码深度（BB）
    betSize?: number;        // 下注金额（BB）
    opponent?: OpponentProfile;   // 对手形象（可选）
    gameContext?: GameContext;    // 游戏上下文（可选）
  };
  options: PracticeOption[];
  timeLimit?: number;
  difficulty?: QuestionDifficulty;  // 题目难度标记
  relatedLessonId?: string;         // 关联课程ID，答错时显示"去复习"链接
  /** SRS 复习题原文；存在时使用复习专用场景卡，不渲染 scenario 中的牌桌占位字段 */
  review?: {
    front: string;
    scenario?: string;
  };
}

export interface PracticeOption {
  action: string;
  amount?: string;
  isCorrect: boolean;
  explanation: string;
  evImpact?: string;
  /**
   * P2-03：EV 损失（BB，相对最优动作），五级反馈分级的唯一输入。
   * 呈现为三态（见 utils/practiceFeedbackView.ts）：仅当本字段是有限数值时才渲染
   * 等级与 EV 徽章；缺省时如实显示「正确 / 错误 + 解析」，禁止再用 isCorrect 兜底
   * 造出一个假档位（依据 PRD §5.3.6「严禁伪造策略数据展示给用户」）。
   * evImpact 为展示用自由文本，着色判定见 utils/evImpactTone.ts。
   */
  evLoss?: number;
}

// P1E-05（专批 B）：单题作答明细（QuickDrill review-* 复习题 SRS 回写等消费）
export interface PracticeAnswerDetail {
  questionId: string;   // PracticeQuestion.id（复习题带 review- 前缀）
  isCorrect: boolean;   // 判分口径：超时恒判错（gradePracticeSelection）
  timeTaken: number;    // 本题用时（秒）
}

// 实战练习结果
export interface PracticeResult {
  lessonId: string;
  totalQuestions: number;
  correctAnswers: number;
  accuracy: number;
  averageTime: number;
  weakPoints: string[];
  timestamp: number;
  /** P1E-05: 逐题作答明细（可选；仅供完成回调侧消费，不入 academy persist） */
  answers?: PracticeAnswerDetail[];
}

// Drill 组件名（用于 lesson.drillComponent 路由）
export type DrillComponentName =
  | 'HandRankingDrill'
  | 'PositionDrill'
  | 'OutsDrill'
  | 'PotOddsDrill'
  | 'ChoiceDrill'
  | 'OpponentDrill';

// Drill 选择题题目（用于 ChoiceDrill 类型课程）
export interface DrillQuestion {
  id: string;
  scenario: string;        // 场景描述
  hand?: string;           // 手牌（可选）
  position?: string;       // 位置（可选）
  question: string;        // 问题
  options: { id: string; text: string; isCorrect: boolean }[];
  explanation: string;     // 解析
  difficulty: number;      // 1-3
}

// Drill 课程数据
export interface DrillData {
  questions: DrillQuestion[];
}

// ===== 游戏变体上下文（P2 变体支持） =====

/** 变体上下文信息 */
export interface VariantContext {
  /** 按钮位/庄位归属（'HU_SB' | 'HU_BB' 等，单挑等特殊座位结构使用） */
  dealerButtonPosition?: string;
  /** Ante 结构：SB 独付 / 双方同付 / 无 Ante */
  anteStructure?: 'sb_ante' | 'both_ante' | 'no_ante';
  /** 典型筹码深度（BB），短牌通常更浅筹码 */
  stackDepth?: number;
  /** 变体特有的其他上下文（由消费方按需扩展） */
  [key: string]: unknown;
}

/**
 * 课程目录摘要（manifest 层）。
 * 首页、store、成就检查、轨道/图谱只依赖这一层；正文/小测/示例/练习留在 Lesson。
 * hasPractice / quizCount 是 manifest 派生字段，完整数据可省略。
 */
export interface LessonSummary {
  id: string;
  level: CourseLevel;
  order: number;
  title: string;
  subtitle: string;
  duration: string;
  type?: 'lesson' | 'drill';
  variant?: PokerVariant;
  prerequisites?: string[];
  /** 独立分支标记：'local' = 本土低级别盈利路径课时（不计入 L7 核心完成度与认证范围） */
  branch?: 'local';
  hasPractice?: boolean;
  quizCount?: number;
}

// 课程章节
export interface Lesson extends LessonSummary {
  content: LessonSection[];
  quiz: QuizQuestion[];
  examples?: HandExample[];
  practice?: PracticeDrill;
  // P0-3: Drill 类型课程标识。默认 'lesson'。
  type?: 'lesson' | 'drill';
  // 当 type === 'drill' 时指定渲染哪个 Drill 组件
  drillComponent?: DrillComponentName;
  // ChoiceDrill 类型课程的数据
  drillData?: DrillData;
  /**
   * 课程小节单元（微观闭环结构）。
   * 未声明时由 deriveLessonUnits 视图层派生，实现数据零迁移。
   */
  units?: LessonUnit[];
  /**
   * 学习目标（先行组织者，可选）。语义与理论学院 TheoryChapter.objectives 对齐。
   * 未声明时 LessonIntroCard 整块不渲染该区域（不渲染空列表）。
   * 文案规范见 PRD §6.7.1「学习目标对齐」：须用可观察行为动词，且正文确有对应教学内容。
   */
  objectives?: string[];
  /** P2 变体支持：变体特定上下文（如单挑按钮位、Ante 结构、浅筹码深度） */
  variantContext?: VariantContext;
}

/** Level 目录摘要（manifest 层，不含课程正文） */
export interface LevelSummary {
  /** 唯一标识（如 'l4a' / 'l4b'），用于 prerequisiteLevelIds 引用 */
  id?: string;
  level: CourseLevel;
  title: string;
  description: string;
  icon: string;
  lessons: LessonSummary[];
  unlockRequirement: string;
  /** 前置 Level ID 列表，需全部完成才能解锁本 Level */
  prerequisiteLevelIds?: string[];
}

// 级别信息（完整数据）
export interface LevelInfo extends LevelSummary {
  lessons: Lesson[];
}

// 学习进度
export interface AcademyProgress {
  completedLessons: string[];
  quizScores: Record<string, number>;
  currentLesson: string | null;
  startedAt: number;
  /**
   * 已完成小节记录：lessonId → 已完成 unit id 列表（P4 持久化）。
   * 仅用于进度显示与回访恢复，不参与门禁（软引导不硬锁）。
   */
  completedUnits: Record<string, string[]>;
}

// 职业素质维度
export type ProSkill = 'bankroll' | 'emotion' | 'position' | 'reading' | 'discipline';

// 术语条目
export interface Term {
  id: string;
  english: string;
  chinese: string;
  explanation: string;
  category: 'basic' | 'hand' | 'action' | 'strategy';
}

// 基础入门进度
export interface BasicsProgress {
  currentStep: number;
  completed: boolean;
  completedAt?: number;
}

// 基础入门步骤
/** 步骤图标语义名（渲染层映射为 Lucide 图标；数据层禁止 emoji） */
export type BasicsStepIcon =
  | 'target'
  | 'handRanking'
  | 'betAction'
  | 'position'
  | 'pot'
  | 'glossary';

export interface BasicsStep {
  id: string;
  title: string;
  icon: BasicsStepIcon;
  content: LessonSection[];
}

// ===== 每日训练计划 =====

export interface DailyPlan {
  reviewLessons: string[];        // 需要复习的课程ID（基于 spaced repetition）
  newLesson: string | null;       // 建议学习的新课程
  practiceSpots: string[];        // 基于弱点的定向练习课程ID
  estimatedTime: string;          // 预计用时
  focusArea: EloDimension | null; // 今日重点维度（ELO 五维之一；P0 起不再用 abilityAssessment）
  generatedAt: number;            // 生成时间戳
}

// ===== 学习轨道 =====

export interface LearningTrack {
  id: string;
  name: string;
  description: string;
  icon: string;
  targetAudience: string;
  estimatedDuration: string;
  lessonIds: string[];            // 按顺序引用现有课程ID
  color: string;                  // 主题色
  prerequisiteLevelIds?: string[]; // 前置 Level ID 列表（如 ['l1','l2','l3']），未完成时显示提示
  relatedTrackIds?: string[];      // 横向推荐关联路径 ID
  /** P2 变体支持：所属游戏变体标识，缺省视为 'standard' */
  variant?: PokerVariant;
}

// ===== 概念节点（跨模块关联）=====

export interface ConceptNode {
  id: string;
  name: string;
  description: string;
  relatedLessons: string[];       // 关联策略学院课程ID
  relatedModules: ('pot-odds' | 'range-trainer' | 'gto-simulator' | 'hand-history')[];
  prerequisites: string[];        // 前置概念ID
  category: 'fundamental' | 'mathematical' | 'strategic' | 'psychological';
}

// ===== 级别认证 =====

export interface LevelCertification {
  level: number;
  requiredAccuracy: number;       // 通过所需正确率（单一事实源：store.ts REQUIRED_ACCURACY）
  cooldownPeriod: number;         // 重试冷却（小时），默认 24h
  validUntil?: number;            // 有效期（毫秒时间戳）
  lastAttemptAt?: number;         // 上次尝试时间
  questionCount: number;          // 综合测验题数（实际抽到的题量）
  timeLimit: number;              // 限时（秒），0 为不限时
  certifiedAt?: number;           // 通过时间戳
  attempts: number;               // 尝试次数
  bestScore?: number;             // 最高得分
  /** P0 认证整改：标准变体标识；变体认证本批 de-scope。 */
  variant?: PokerVariant;
  /** 实际抽题量（与 questionCount 同口径，冗余名保留给旧数据迁移）。 */
  totalQuestions?: number;
  /** 本次抽题池大小。 */
  poolSize?: number;
  /** 本次抽中题 id（审计/复盘用）。 */
  questionIds?: string[];
}

export type {
  LessonAttemptRecord,
  LessonMeta,
  CertificationAttemptPayload,
  CertificationAttemptResult,
  CertificationStatus,
  CertificationState,
  PlacementState,
  CheckpointRecord,
  LessonNote,
} from './types-assessment';

// 课程小节单元（微观闭环：概念 + 内嵌示例 + 可选预测暂停）
export interface LessonUnit {
  id: string;                  // 'u1'…'uN'（DOM 锚点 id）
  title: string;               // 小节标题（导航 + 路线图显示）
  sections: LessonSection[];   // 概念块（现有 LessonSection 类型）
  exampleId?: string;          // 关联 lesson.examples[] 中的牌例 id
  checkpoint?: boolean;        // 是否在示例前插入预测暂停（P2 使用）
  durationMin?: number;        // 可选，路线图时间估算
}

