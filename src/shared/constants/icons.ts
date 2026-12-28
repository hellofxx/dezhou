/**
 * 图标语义常量（跨模块共享）
 *
 * @module shared/constants/icons
 * @description 交互图标的语义词表：消费者按语义取图标，不各自猜图标名。
 * 描边由应用根部的 LucideProvider 统一为 1.5px；这里只收语义映射，不改变组件视觉。
 */
import {
  Armchair, ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, Award,
  BookMarked, BookOpen, BookOpenCheck, Bookmark, BookmarkCheck, BookmarkX,
  Brain, Calculator, ChartColumn, ChessKnight, ChevronDown, ChevronUp, CircleAlert,
  CircleCheck, CircleDashed, CirclePlay, CircleQuestionMark, CircleX, ClipboardCheck,
  ClipboardList, Club, Coins, Compass, Database, Diamond, Dices, Download,
  ExternalLink, Flag, Flame, Gamepad2, Gauge, Gem, GraduationCap, HandCoins, Heart,
  History, House, Info, Landmark, Layers, Lightbulb, LoaderCircle, Lock, LockOpen,
  Map, MapPin, Medal, Microscope, Network, NotebookPen, Puzzle, RefreshCw,
  RotateCcw, Route, Scale, Search, Settings, Snowflake, Spade, Sprout, Swords,
  Table2, Target, Trash2, TrendingDown, TrendingUp, TriangleAlert, Trophy,
  Upload, UserRound, Wrench, X, Zap,
  type LucideIcon,
} from 'lucide-react';

/** 导航与壳层入口（侧栏 / 底栏 / 顶栏共用） */
export const NAV_ICONS = {
  path: House,
  course: BookOpen,
  drill: Target,
  quick: Zap,
  progress: ChartColumn,
  help: CircleQuestionMark,
  settings: Settings,
} as const satisfies Record<string, LucideIcon>;

/** 训练模块与课程入口（模块网格 / 帮助中心共用） */
export const MODULE_ICONS = {
  range: Target,
  odds: Calculator,
  gto: Gamepad2,
  academy: GraduationCap,
  puzzle: Puzzle,
  handHistory: ClipboardList,
} as const satisfies Record<string, LucideIcon>;

/** 状态与反馈 */
export const STATUS_ICONS = {
  success: CircleCheck,
  warning: TriangleAlert,
  error: CircleX,
  alert: CircleAlert,
  lock: Lock,
  unlocked: LockOpen,
  pending: CircleDashed,
  play: CirclePlay,
  info: Info,
  flame: Flame,
  freeze: Snowflake,
  flag: Flag,
  trophy: Trophy,
} as const satisfies Record<string, LucideIcon>;

/** 动作与操作 */
export const ACTION_ICONS = {
  back: ArrowLeft,
  next: ArrowRight,
  retry: RefreshCw,
  tryAgain: RotateCcw,
  close: X,
  expand: ChevronDown,
  collapse: ChevronUp,
  external: ExternalLink,
  delete: Trash2,
  upload: Upload,
  download: Download,
  bookmark: Bookmark,
  bookmarkChecked: BookmarkCheck,
  bookmarkRemove: BookmarkX,
  loading: LoaderCircle,
} as const satisfies Record<string, LucideIcon>;

/** 学习与课程 */
export const LEARNING_ICONS = {
  book: BookOpen,
  review: BookOpenCheck,
  bookmarked: BookMarked,
  notes: NotebookPen,
  checklist: ClipboardCheck,
  route: Route,
  compass: Compass,
  tip: Lightbulb,
  award: Award,
  medal: Medal,
} as const satisfies Record<string, LucideIcon>;

/** 数据与统计 */
export const DATA_ICONS = {
  up: TrendingUp,
  down: TrendingDown,
  arrowUp: ArrowUpRight,
  arrowDown: ArrowDownRight,
  history: History,
  gauge: Gauge,
  table: Table2,
  layers: Layers,
  network: Network,
  database: Database,
} as const satisfies Record<string, LucideIcon>;

/** 牌桌与位置 */
export const POKER_ICONS = {
  spade: Spade,
  heart: Heart,
  diamond: Diamond,
  club: Club,
  headsUp: Swords,
  chips: Coins,
  handCoins: HandCoins,
  position: Armchair,
} as const satisfies Record<string, LucideIcon>;

/** 课程级别与学习轨道（理论 / 实战两院共用语义键） */
export const COURSE_ICONS = {
  sprout: Sprout,
  coins: Coins,
  trophy: Trophy,
  brain: Brain,
  wrench: Wrench,
  book: BookOpen,
  mapPin: MapPin,
  trendingUp: TrendingUp,
  target: Target,
  dice: Dices,
  medal: Medal,
  microscope: Microscope,
  scale: Scale,
  compass: Compass,
  map: Map,
  chessKnight: ChessKnight,
  gem: Gem,
  search: Search,
  landmark: Landmark,
  userRound: UserRound,
  diamond: Diamond,
} as const satisfies Record<string, LucideIcon>;

/** 课程图标语义键（`COURSE_ICONS` 的键域） */
export type CourseIconName = keyof typeof COURSE_ICONS;
