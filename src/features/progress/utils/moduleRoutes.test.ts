import { describe, expect, it } from 'vitest';
import { TRAINING_MODULE_IDS } from './moduleWeakness';
import {
  buildDrillHubPath,
  buildModuleStatsPath,
  DRILL_MODES,
  MODULE_DRILL_MODES,
  MODULE_PRACTICE_ROUTES,
} from './moduleRoutes';

describe('moduleRoutes', () => {
  it('四个训练模块都有 drill mode 与训练路由', () => {
    expect(Object.keys(MODULE_DRILL_MODES).toSorted()).toEqual([...TRAINING_MODULE_IDS].toSorted());
    expect(Object.keys(MODULE_PRACTICE_ROUTES).toSorted()).toEqual([...TRAINING_MODULE_IDS].toSorted());
    expect(DRILL_MODES).toHaveLength(TRAINING_MODULE_IDS.length);
  });

  it('训练场返回路径保留有效 mode，无 mode 时回根路径', () => {
    expect(buildDrillHubPath()).toBe('/drill');
    expect(buildDrillHubPath(null)).toBe('/drill');
    expect(buildDrillHubPath('odds')).toBe('/drill?mode=odds');
  });

  it('模块统计深链按 tab、focus、fromMode 顺序生成并带锚点', () => {
    expect(buildModuleStatsPath('range-trainer')).toBe(
      '/progress?tab=overview&focus=range-trainer#module-stats',
    );
    expect(buildModuleStatsPath('pot-odds', 'gto')).toBe(
      '/progress?tab=overview&focus=pot-odds&fromMode=gto#module-stats',
    );
  });
});
