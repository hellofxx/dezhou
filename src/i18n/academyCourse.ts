import i18n from './config';
import { normalizeLanguage, type I18nLanguage } from './moduleRegistry';
import {
  ACADEMY_BASICS_CONTENT_BUNDLES,
  ACADEMY_CONTENT_BUNDLE_IDS,
  ACADEMY_CONTENT_BUNDLE_LOADERS,
  ACADEMY_LESSON_CONTENT_BUNDLES,
  ACADEMY_LEVEL_CONTENT_BUNDLES,
  ACADEMY_QUICK_DRILL_CONTENT_BUNDLES,
} from './academyContentBundles.generated';

/**
 * 策略学院课程文案（academy-course/<file>.json）按生成 registry 懒加载。
 *
 * 文件已按 Level / 变体 / 专题拆分；课程页只加载 registry 指定的当前文件集。
 * 缓存语义与 preload.loadOne 一致：成功才入缓存、失败可重试、并发共享 in-flight；
 * 语言切换只补已访问文件。运行时不再用 glob 或课程 id 正则推断文案包。
 */

type CourseBundle = Record<string, unknown> & { default?: Record<string, unknown> };
type CourseLoader = () => Promise<CourseBundle>;

const fileLoaders: Record<I18nLanguage, Record<string, CourseLoader>> =
  ACADEMY_CONTENT_BUNDLE_LOADERS;

export const ALL_ACADEMY_COURSE_FILES: string[] = [...ACADEMY_CONTENT_BUNDLE_IDS];

const loadedFiles = new Set<string>();
const filePromises = new Map<string, Promise<void>>();
/** 已访问过的文件（任一语言）——语言切换时按目标语言补加载 */
const touchedFiles = new Set<string>();

/** 课程 id → registry 文案包；未知 id 回退全量，保证不漏 key */
export function deriveAcademyCourseFilesForLesson(lessonId: string): string[] {
  return [...(ACADEMY_LESSON_CONTENT_BUNDLES[lessonId] ?? ALL_ACADEMY_COURSE_FILES)];
}

/** Level 认证所需文件（标准 Level N + 通用附加；L7 含本土课） */
export function deriveAcademyCourseFilesForLevel(level: number): string[] {
  return [...(ACADEMY_LEVEL_CONTENT_BUNDLES[level] ?? ALL_ACADEMY_COURSE_FILES)];
}

/** 速训题库覆盖标准全部 Level 与本土课 */
export function deriveAcademyCourseFilesForQuickDrill(): string[] {
  return [...ACADEMY_QUICK_DRILL_CONTENT_BUNDLES];
}

function loadFile(lng: I18nLanguage, file: string): Promise<void> {
  const id = `${lng}:${file}`;
  touchedFiles.add(file);
  if (loadedFiles.has(id)) return Promise.resolve();
  const inflight = filePromises.get(id);
  if (inflight) return inflight;
  const loader = fileLoaders[lng]?.[file];
  if (!loader) {
    console.warn(`[i18n] 未找到课程文案文件 ${lng}/${file}`);
    return Promise.resolve();
  }
  const task = (async () => {
    const mod = await loader();
    const content = mod.default ?? mod;
    i18n.addResourceBundle(lng, 'translation', { academy: content }, true, true);
    loadedFiles.add(id);
  })()
    .catch((err: unknown) => {
      console.warn(`[i18n] 加载课程文案失败 ${lng}/${file}`, err);
    })
    .finally(() => filePromises.delete(id));
  filePromises.set(id, task);
  return task;
}

/** 按文件加载课程文案（幂等，并发共享 in-flight） */
export function loadAcademyCourseFiles(
  files: readonly string[],
  lng?: I18nLanguage,
): Promise<void> {
  const lang = lng ?? normalizeLanguage(i18n.language);
  return Promise.all([...new Set(files)].map((file) => loadFile(lang, file))).then(
    () => undefined,
  );
}

export function loadAcademyCoursesForLesson(lessonId: string, lng?: I18nLanguage): Promise<void> {
  return loadAcademyCourseFiles(deriveAcademyCourseFilesForLesson(lessonId), lng);
}

export function loadAcademyCoursesForLevel(level: number, lng?: I18nLanguage): Promise<void> {
  return loadAcademyCourseFiles(deriveAcademyCourseFilesForLevel(level), lng);
}

export function loadAcademyCoursesForQuickDrill(lng?: I18nLanguage): Promise<void> {
  return loadAcademyCourseFiles(deriveAcademyCourseFilesForQuickDrill(), lng);
}

export function loadAcademyBasicsCourse(lng?: I18nLanguage): Promise<void> {
  return loadAcademyCourseFiles(ACADEMY_BASICS_CONTENT_BUNDLES, lng);
}

/** 加载全部课程文案（测试环境全量就绪 / 未知课程兜底） */
export function loadAcademyCourses(lng?: I18nLanguage): Promise<void> {
  return loadAcademyCourseFiles(ALL_ACADEMY_COURSE_FILES, lng);
}

/** 同步查询文件是否已就绪（渲染期判断，避免已缓存时闪骨架） */
export function isAcademyCourseFilesLoaded(
  files: readonly string[],
  lng?: I18nLanguage,
): boolean {
  const lang = lng ?? normalizeLanguage(i18n.language);
  return files.every((file) => loadedFiles.has(`${lang}:${file}`));
}

/** 已访问文件列表（preload.preloadTouched 语言切换补加载用） */
export function getTouchedAcademyCourseFiles(): string[] {
  return [...touchedFiles].toSorted();
}
