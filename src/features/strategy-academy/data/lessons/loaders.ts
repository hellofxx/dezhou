import type { PokerVariant } from '@/shared/types/elo';
import type { Lesson, QuizQuestion } from '../../types';
import { applyQuizBank } from '../../utils/applyQuizBank';
import {
  ACADEMY_LESSON_REQUESTS,
  ACADEMY_LOCAL_CONTENT,
  ACADEMY_STANDARD_LEVEL_CONTENT,
  ACADEMY_STANDARD_LEVEL_NUMBERS,
  ACADEMY_VARIANT_CONTENT,
  type AcademyContentRefs,
  type AcademyLessonRequest,
} from './contentLoaders.generated';

/**
 * 策略学院完整课程数据按 Level / 变体懒加载。
 * 首页/store 只读 manifest；课程页只需要当前课程所属 Level 的文件，
 * 认证只需要目标 Level；速训才加载标准全级别。
 * 请求归属与文件清单均由生成 registry 提供，运行时不做前缀/正则推断。
 */

type QuizBank = Record<string, QuizQuestion[]>;

const levelCache = new Map<number, Lesson[]>();
const variantCache = new Map<PokerVariant, Lesson[]>();
let localCache: Lesson[] | null = null;
const levelPromises = new Map<number, Promise<Lesson[]>>();
const variantPromises = new Map<PokerVariant, Promise<Lesson[]>>();
let localPromise: Promise<Lesson[]> | null = null;

function loadContent(refs: AcademyContentRefs): Promise<Lesson[]> {
  return Promise.all([
    Promise.all(refs.lessons.map((load) => load())),
    Promise.all(refs.quizBanks.map((load) => load())),
  ]).then(([lessonGroups, banks]) =>
    applyQuizBank(lessonGroups.flat(), Object.assign({}, ...banks) as QuizBank),
  );
}

function loadLevel(level: number): Promise<Lesson[]> {
  const cached = levelCache.get(level);
  if (cached) return Promise.resolve(cached);
  const inflight = levelPromises.get(level);
  if (inflight) return inflight;
  const refs = ACADEMY_STANDARD_LEVEL_CONTENT[level];
  if (!refs) return Promise.reject(new Error(`未知 Level: ${level}`));
  const task = loadContent(refs)
    .then((lessons) => {
      levelCache.set(level, lessons);
      return lessons;
    })
    .finally(() => levelPromises.delete(level));
  levelPromises.set(level, task);
  return task;
}

function loadVariant(variant: PokerVariant): Promise<Lesson[]> {
  const cached = variantCache.get(variant);
  if (cached) return Promise.resolve(cached);
  const inflight = variantPromises.get(variant);
  if (inflight) return inflight;
  const refs = variant === 'standard' ? undefined : ACADEMY_VARIANT_CONTENT[variant];
  if (!refs) return Promise.reject(new Error(`未知变体: ${variant}`));
  const task = loadContent(refs)
    .then((lessons) => {
      variantCache.set(variant, lessons);
      return lessons;
    })
    .finally(() => variantPromises.delete(variant));
  variantPromises.set(variant, task);
  return task;
}

function loadLocal(): Promise<Lesson[]> {
  if (localCache) return Promise.resolve(localCache);
  if (localPromise) return localPromise;
  localPromise = loadContent(ACADEMY_LOCAL_CONTENT)
    .then((lessons) => {
      localCache = lessons;
      return lessons;
    })
    .finally(() => {
      localPromise = null;
    });
  return localPromise;
}

function resolveRequest(lessonId: string): AcademyLessonRequest | null {
  return ACADEMY_LESSON_REQUESTS[lessonId] ?? null;
}

/** 课程页：按当前课程所属 Level/变体加载 */
export function loadAcademyLessonsForLesson(lessonId: string): Promise<Lesson[]> {
  const request = resolveRequest(lessonId);
  if (!request) return Promise.reject(new Error(`未知课程: ${lessonId}`));
  if (request.kind === 'local') return loadLocal();
  if (request.kind === 'variant') return loadVariant(request.variant);
  return loadLevel(request.level);
}

/** 同步读取课程所属 Level/变体数据；未加载返回 null（避免已缓存时闪骨架） */
export function getLoadedAcademyLessonsForLesson(lessonId: string): Lesson[] | null {
  const request = resolveRequest(lessonId);
  if (!request) return null;
  if (request.kind === 'local') return localCache;
  if (request.kind === 'variant') return variantCache.get(request.variant) ?? null;
  return levelCache.get(request.level) ?? null;
}

/** 级别认证：只需要目标 Level（标准 L4 为 standardLevel4.ts；L7 含本土课） */
export function loadAcademyLessonsForLevel(level: number): Promise<Lesson[]> {
  return loadLevel(level);
}

export function getLoadedAcademyLessonsForLevel(level: number): Lesson[] | null {
  return levelCache.get(level) ?? null;
}

/**
 * 全文搜索：标准走速训全量（含本土课），变体走该变体专属课时。
 * 变体 L1/L2 是共享基础层，但搜索入口与首页变体阶梯一致，只索引变体专属课。
 */
export function loadAcademyLessonsForSearch(variant: PokerVariant): Promise<Lesson[]> {
  if (variant === 'standard') return loadAcademyLessonsForQuickDrill();
  return loadVariant(variant);
}

/** 速训：标准全级别题池 */
export function loadAcademyLessonsForQuickDrill(): Promise<Lesson[]> {
  return Promise.all(ACADEMY_STANDARD_LEVEL_NUMBERS.map(loadLevel)).then((results) => results.flat());
}

export function getLoadedAcademyLessonsForQuickDrill(): Lesson[] | null {
  if (ACADEMY_STANDARD_LEVEL_NUMBERS.some((level) => !levelCache.has(level))) return null;
  return ACADEMY_STANDARD_LEVEL_NUMBERS.flatMap((level) => levelCache.get(level) ?? []);
}
