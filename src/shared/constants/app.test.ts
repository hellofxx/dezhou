/**
 * 构建版本契约（unit）：
 * - 只有部署 workflow 显式提供 APP_BUILD_NUMBER 才递增版本；预发布版本追加预发布分段
 * - 本地 / CI 构建保持 -dev，dev server 不记录构建时间；非法序号或基础版本在构建解析阶段抛错
 * - 构建时间按语言本地化；空值 / 非法时间返回空串（UI 不渲染构建时间）
 * - 测试环境未注入 Vite define → 回退 dev 版本且无构建时间与提交信息
 */
import { describe, expect, it } from 'vitest';
import {
  APP_BUILD_TIME,
  APP_VERSION,
  BUILD_INFO,
  formatBuildDiagnostics,
  formatBuildTime,
  resolveAppVersion,
  resolveBuildInfo,
} from './app';

const NOW = new Date('2026-12-18T10:00:00.000Z');

describe('resolveAppVersion', () => {
  it('构建序号递增 patch', () => {
    expect(resolveAppVersion('0.1.0', 1)).toBe('0.1.1');
    expect(resolveAppVersion('0.1.0', 42)).toBe('0.1.42');
    expect(resolveAppVersion('1.2.9', 3)).toBe('1.2.12');
  });

  it('预发布基础版本把序号追加到预发布分段', () => {
    expect(resolveAppVersion('0.2.0-rc.1', 42)).toBe('0.2.0-rc.1.42');
    expect(resolveAppVersion('1.0.0-beta', 3)).toBe('1.0.0-beta.3');
    expect(resolveAppVersion('1.0.0-rc.1+build.7', 5)).toBe('1.0.0-rc.1.5+build.7');
  });

  it('本地构建 / 非法序号保持基础版本', () => {
    expect(resolveAppVersion('0.1.0', 0)).toBe('0.1.0');
    expect(resolveAppVersion('0.1.0', -1)).toBe('0.1.0');
    expect(resolveAppVersion('0.1.0', Number.NaN)).toBe('0.1.0');
    expect(resolveAppVersion('0.1.0', 1.5)).toBe('0.1.0');
    expect(resolveAppVersion('0.1.0', Number.MAX_SAFE_INTEGER + 1)).toBe('0.1.0');
    expect(resolveAppVersion('bad', 3)).toBe('bad');
  });
});

describe('resolveBuildInfo', () => {
  it('显式构建序号生成部署版本与诊断元数据', () => {
    expect(
      resolveBuildInfo(
        '0.1.0',
        { APP_BUILD_NUMBER: '42', GITHUB_SHA: 'abc123', GITHUB_RUN_ID: '999' },
        NOW
      )
    ).toEqual({
      version: '0.1.42',
      builtAt: NOW.toISOString(),
      commitSha: 'abc123',
      runId: '999',
    });
    expect(resolveBuildInfo('0.2.0-rc.1', { APP_BUILD_NUMBER: '42' }, NOW).version).toBe(
      '0.2.0-rc.1.42'
    );
  });

  it('未提供 APP_BUILD_NUMBER → -dev 版本；dev server（now=null）不记录构建时间', () => {
    const info = resolveBuildInfo('0.1.0', {}, null);
    expect(info).toEqual({ version: '0.1.0-dev', builtAt: '', commitSha: '', runId: '' });
    expect(resolveBuildInfo('0.2.0-rc.1', {}, null).version).toBe('0.2.0-rc.1.dev');
    expect(resolveBuildInfo('0.1.0', { APP_BUILD_NUMBER: '   ' }, NOW).version).toBe('0.1.0-dev');
  });

  it('存在提交与 run 元数据时保留（即使未部署）', () => {
    const info = resolveBuildInfo('0.1.0', { GITHUB_SHA: ' abc ', GITHUB_RUN_ID: ' 7 ' }, null);
    expect(info.version).toBe('0.1.0-dev');
    expect(info.commitSha).toBe('abc');
    expect(info.runId).toBe('7');
  });

  it('非正整数的 APP_BUILD_NUMBER 直接抛错，避免误把其他 workflow 的序号当部署号', () => {
    for (const invalid of ['0', '-1', 'abc', '1.5', '01']) {
      expect(() => resolveBuildInfo('0.1.0', { APP_BUILD_NUMBER: invalid }, NOW)).toThrow(
        /APP_BUILD_NUMBER 必须是正整数/
      );
    }
    expect(() =>
      resolveBuildInfo('0.1.0', { APP_BUILD_NUMBER: '9007199254740993' }, NOW)
    ).toThrow(/APP_BUILD_NUMBER 超出安全整数范围/);
  });

  it('非法 package.json 基础版本抛错', () => {
    expect(() => resolveBuildInfo('v1.0.0', {}, NOW)).toThrow(/package.json version 不是合法语义版本/);
  });
});

describe('formatBuildDiagnostics', () => {
  it('输出完整诊断信息，空字段不输出整行', () => {
    expect(
      formatBuildDiagnostics({
        version: '0.1.42',
        builtAt: NOW.toISOString(),
        commitSha: 'abc123',
        runId: '999',
      })
    ).toBe(
      [
        'App version: 0.1.42',
        'Commit: abc123',
        'Run ID: 999',
        'Built at: 2026-12-18T10:00:00.000Z',
      ].join('\n')
    );
    expect(formatBuildDiagnostics({ version: '0.1.0-dev', builtAt: '', commitSha: '', runId: '' })).toBe(
      'App version: 0.1.0-dev'
    );
  });
});

describe('formatBuildTime', () => {
  it('空值 / 非法时间返回空串', () => {
    expect(formatBuildTime('', 'zh')).toBe('');
    expect(formatBuildTime('not-a-date', 'zh')).toBe('');
  });

  it('按语言本地化并包含日期与时分', () => {
    const zh = formatBuildTime('2026-11-20T07:00:00.000Z', 'zh');
    expect(zh).toContain('2026');
    expect(zh).toMatch(/\d{2}:\d{2}/);

    const en = formatBuildTime('2026-11-20T07:00:00.000Z', 'en');
    expect(en).toContain('2026');
    expect(en).toMatch(/\d{2}:\d{2}\s?(AM|PM)?/);
  });
});

describe('构建信息回退', () => {
  it('测试环境未注入 define → dev 版本、无构建时间与提交信息', () => {
    expect(APP_VERSION).toBe('0.0.0-dev');
    expect(APP_BUILD_TIME).toBe('');
    expect(BUILD_INFO.commitSha).toBe('');
    expect(BUILD_INFO.runId).toBe('');
  });
});
