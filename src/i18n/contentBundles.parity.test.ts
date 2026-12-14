import { describe, expect, it } from 'vitest';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// 测试需直接读取两院 manifest，验证生成 bundle registry 与权威课程清单一致。
/* eslint-disable no-restricted-imports -- i18n 守卫需直读两院 manifest，校验生成 bundle registry 与权威课程清单一致 */
import { ALL_VARIANT_LESSON_SUMMARIES, STANDARD_LEVEL_SUMMARIES } from '@/features/strategy-academy/data/lessons/manifest';
import { ALL_VARIANT_LEVEL_SUMMARIES } from '@/features/theory-academy/data/levels/manifest';
/* eslint-enable no-restricted-imports */
import {
  ACADEMY_CONTENT_BUNDLE_IDS,
  ACADEMY_CONTENT_BUNDLE_LOADERS,
  ACADEMY_BASICS_CONTENT_BUNDLES,
  ACADEMY_LESSON_CONTENT_BUNDLES,
  ACADEMY_LEVEL_CONTENT_BUNDLES,
  ACADEMY_QUICK_DRILL_CONTENT_BUNDLES,
} from './academyContentBundles.generated';
import {
  THEORY_CHAPTER_CONTENT_BUNDLES,
  THEORY_CONTENT_BUNDLE_IDS,
  THEORY_CONTENT_BUNDLE_LOADERS,
} from './theoryContentBundles.generated';

const ROOT = fileURLToPath(new URL('../', import.meta.url));

function bundleFiles(language: 'zh' | 'en', namespace: string): string[] {
  return readdirSync(path.join(ROOT, 'i18n/locales', language, namespace))
    .filter((name) => name.endsWith('.json'))
    .map((name) => name.slice(0, -'.json'.length))
    .toSorted();
}

describe('academy content bundle registry parity', () => {
  it('bundle id 与 zh/en 实际文件集合一致，loader registry 同步覆盖', () => {
    expect(ACADEMY_CONTENT_BUNDLE_IDS).toEqual(bundleFiles('zh', 'academy-course'));
    expect(ACADEMY_CONTENT_BUNDLE_IDS).toEqual(bundleFiles('en', 'academy-course'));
    for (const language of ['zh', 'en'] as const) {
      expect(Object.keys(ACADEMY_CONTENT_BUNDLE_LOADERS[language]).toSorted()).toEqual(
        ACADEMY_CONTENT_BUNDLE_IDS,
      );
    }
  });

  it('lesson/Level/速训映射覆盖全部清单且只引用已生成 bundle', () => {
    expect(Object.keys(ACADEMY_LESSON_CONTENT_BUNDLES).toSorted()).toEqual(
      ALL_VARIANT_LESSON_SUMMARIES.map((lesson) => lesson.id).toSorted(),
    );
    const levels = [...new Set(STANDARD_LEVEL_SUMMARIES.map((level) => level.level))].toSorted(
      (left, right) => left - right,
    );
    expect(Object.keys(ACADEMY_LEVEL_CONTENT_BUNDLES).map(Number)).toEqual(levels);
    const registryBundles = [
      ...ACADEMY_CONTENT_BUNDLE_IDS,
      ...Object.values(ACADEMY_LESSON_CONTENT_BUNDLES).flat(),
      ...Object.values(ACADEMY_LEVEL_CONTENT_BUNDLES).flat(),
      ...ACADEMY_QUICK_DRILL_CONTENT_BUNDLES,
      ...ACADEMY_BASICS_CONTENT_BUNDLES,
    ];
    for (const language of ['zh', 'en'] as const) {
      const localeBundles = new Set(bundleFiles(language, 'academy-course'));
      expect([...new Set(registryBundles)].filter((bundle) => !localeBundles.has(bundle))).toEqual([]);
    }
    expect(ACADEMY_LEVEL_CONTENT_BUNDLES[7]).toContain('local-lessons');
    expect(ACADEMY_BASICS_CONTENT_BUNDLES).toEqual(['basics']);
    expect(ACADEMY_QUICK_DRILL_CONTENT_BUNDLES).toEqual(
      expect.arrayContaining([...levels.map((level) => `level${level}`), 'local-lessons']),
    );
  });
});

describe('theory content bundle registry parity', () => {
  it('bundle id 与 zh/en 实际文件集合一致，loader registry 同步覆盖', () => {
    expect(THEORY_CONTENT_BUNDLE_IDS).toEqual(bundleFiles('zh', 'theory-content'));
    expect(THEORY_CONTENT_BUNDLE_IDS).toEqual(bundleFiles('en', 'theory-content'));
    for (const language of ['zh', 'en'] as const) {
      expect(Object.keys(THEORY_CONTENT_BUNDLE_LOADERS[language]).toSorted()).toEqual(
        THEORY_CONTENT_BUNDLE_IDS,
      );
    }
  });

  it('chapter→level bundle 覆盖全部章节且目标 bundle 存在', () => {
    const expected = ALL_VARIANT_LEVEL_SUMMARIES.flatMap((level) =>
      level.chapters.map((chapter) => [chapter.id, level.id] as const),
    );
    expect(Object.entries(THEORY_CHAPTER_CONTENT_BUNDLES)).toEqual(expected);
    const known = new Set(THEORY_CONTENT_BUNDLE_IDS);
    expect(Object.values(THEORY_CHAPTER_CONTENT_BUNDLES).filter((id) => !known.has(id))).toEqual([]);
  });
});
