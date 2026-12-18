export interface AppBuildInfo {
  version: string;
  builtAt: string;
  /** 触发构建的提交（GITHUB_SHA）；本地构建为空串。 */
  commitSha: string;
  /** 触发构建的 Actions run id（GITHUB_RUN_ID）；本地构建为空串。 */
  runId: string;
}

/** 构建环境变量白名单：只有部署 workflow 显式提供 APP_BUILD_NUMBER，CI 与本地不提供。 */
export interface BuildEnvironment {
  APP_BUILD_NUMBER?: string;
  GITHUB_SHA?: string;
  GITHUB_RUN_ID?: string;
}

const FALLBACK_BUILD_INFO: AppBuildInfo = {
  version: '0.0.0-dev',
  builtAt: '',
  commitSha: '',
  runId: '',
};

const SEMVER_RE = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(\+[0-9A-Za-z.-]+)?$/;

/**
 * 构建信息由 Vite `define` 注入（vite.config.ts）：
 * - version = package.json 语义版本 + 构建序号（仅部署 workflow 显式提供 APP_BUILD_NUMBER）；
 * - builtAt = 构建时刻（ISO 8601，展示时按用户语言 / 时区本地化；dev server 为空）；
 * - commitSha / runId = 触发构建的提交与 Actions run，供问题报告与备份诊断。
 * 测试等未注入环境回退为 dev 标记，构建时间整行不渲染。
 */
export const BUILD_INFO: AppBuildInfo =
  typeof __APP_BUILD_INFO__ === 'object' && __APP_BUILD_INFO__ !== null
    ? __APP_BUILD_INFO__
    : FALLBACK_BUILD_INFO;

export const APP_VERSION = BUILD_INFO.version;
export const APP_BUILD_TIME = BUILD_INFO.builtAt;

/**
 * 构建序号 > 0 时递增 patch（0.1.0 + 3 → 0.1.3）；
 * 预发布基础版本把序号追加为预发布分段（0.2.0-rc.1 + 42 → 0.2.0-rc.1.42）；
 * 非法序号 / 非法基础版本保持基础版本。
 */
export function resolveAppVersion(baseVersion: string, sequence: number): string {
  const match = SEMVER_RE.exec(baseVersion);
  if (!match) return baseVersion;
  if (!Number.isSafeInteger(sequence) || sequence <= 0) return baseVersion;
  const [, major = '0', minor = '0', patch = '0', prerelease, build = ''] = match;
  if (prerelease) return `${major}.${minor}.${patch}-${prerelease}.${sequence}${build}`;
  return `${major}.${minor}.${Number(patch) + sequence}${build}`;
}

/** 未部署构建的版本尾巴：稳定版 -dev，预发布版接在预发布段之后（.dev）。 */
function withDevSuffix(baseVersion: string): string {
  const plusIndex = baseVersion.indexOf('+');
  const core = plusIndex === -1 ? baseVersion : baseVersion.slice(0, plusIndex);
  const build = plusIndex === -1 ? '' : baseVersion.slice(plusIndex);
  return core.includes('-') ? `${core}.dev${build}` : `${core}-dev${build}`;
}

/**
 * 解析一次构建的完整版本元数据（vite.config.ts 调用）。
 * APP_BUILD_NUMBER 仅部署 workflow 显式提供：缺省 → -dev；非空则必须是正的安全整数，
 * 避免把其他 workflow 的 run number 或乱值当成部署序号。now 传 null 表示 dev server（不记录构建时刻）。
 */
export function resolveBuildInfo(
  baseVersion: string,
  env: BuildEnvironment,
  now: Date | null = new Date()
): AppBuildInfo {
  if (!SEMVER_RE.test(baseVersion)) {
    throw new Error(`package.json version 不是合法语义版本：${baseVersion}`);
  }
  const rawNumber = (env.APP_BUILD_NUMBER ?? '').trim();
  let version: string;
  if (rawNumber === '') {
    version = withDevSuffix(baseVersion);
  } else {
    if (!/^[1-9]\d*$/.test(rawNumber)) {
      throw new Error(`APP_BUILD_NUMBER 必须是正整数，收到：${rawNumber}`);
    }
    const sequence = Number(rawNumber);
    if (!Number.isSafeInteger(sequence)) {
      throw new Error(`APP_BUILD_NUMBER 超出安全整数范围：${rawNumber}`);
    }
    version = resolveAppVersion(baseVersion, sequence);
  }
  return {
    version,
    builtAt: now === null ? '' : now.toISOString(),
    commitSha: (env.GITHUB_SHA ?? '').trim(),
    runId: (env.GITHUB_RUN_ID ?? '').trim(),
  };
}

/** 供「复制诊断信息」使用的纯文本报告；空字段不输出整行。 */
export function formatBuildDiagnostics(info: AppBuildInfo = BUILD_INFO): string {
  const lines = [`App version: ${info.version}`];
  if (info.commitSha) lines.push(`Commit: ${info.commitSha}`);
  if (info.runId) lines.push(`Run ID: ${info.runId}`);
  if (info.builtAt) lines.push(`Built at: ${info.builtAt}`);
  return lines.join('\n');
}

/** 构建时间本地化展示；空值 / 非法时间返回空串（调用方据此不渲染）。 */
export function formatBuildTime(iso: string, language: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(language === 'en' ? 'en-US' : 'zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date);
}

/** BlankLayout 快捷键浮层开合事件：训练页据此暂停/恢复计时 */
export const TRAINING_OVERLAY_EVENT = 'poker:training-overlay';
export const QUIZ_TIME_OPTIONS = [10, 15, 30, 0] as const; // 0 = 无限时
export const DEFAULT_QUIZ_TIME = 15;
export const MAX_RECENT_SESSIONS = 50;
