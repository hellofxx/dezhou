import { describe, expect, it } from 'vitest';
import type { PokerVariant } from '@/shared/types/elo';
import { getLevelSummariesByVariant } from './academyMeta';
import { buildLearningStages } from './learningStages';

/**
 * 阶段理论章集合迁移前后逐 stage 不变的 golden（unit / Node）。
 * buildLearningStages 仍由既有 lessonMeta.theoryAnchors 投影，不从新的规范关系表反推；
 * 任何有意调整必须先改课程元数据与理论锚点，再在评审中显式更新此快照。
 */

const GOLDEN: Record<PokerVariant, readonly { id: string; level: number; chapters: readonly string[] }[]> = {
  standard: [
    { id: 'l1', level: 1, chapters: ['t1-combinatorics', 't3-position-value', 't1-sixmax-table', 't3-starting-hands', 't8-bankroll-psych', 't1-variance', 't2-ev', 't8-mindset', 't1-outs', 't2-pot-odds'] },
    { id: 'l2', level: 2, chapters: ['t4-preflop-structure', 't2-pot-odds', 't4-combinatorics', 't4-range-thinking', 't4-sixmax-ranges', 't3-blind-battle', 't6-geometric', 't1-sixmax-table'] },
    { id: 'l3', level: 3, chapters: ['t5-gto-concept', 't6-bet-purpose', 't1-outs', 't2-implied-odds', 't6-geometric', 't6-turn-river', 't5-mdf-alpha', 't6-srp-postflop', 't6-sizing-theory', 't9-alpha', 't6-equity-realization', 't4-range-advantage', 't5-mixed-strategy', 't2-pot-odds', 't6-3bet-pot'] },
    { id: 'l4a', level: 4, chapters: ['t4-range-thinking', 't7-hand-reading', 't2-ev', 't9-mop', 't2-implied-odds', 't7-player-types', 't4-combinatorics', 't9-alpha'] },
    { id: 'l4b', level: 4, chapters: ['t5-game-theory', 't5-gto-concept', 't5-mixed-strategy', 't5-mdf-alpha', 't9-alpha', 't2-pot-odds', 't6-sizing-theory', 't4-range-advantage', 't4-range-thinking', 't7-hand-reading'] },
    { id: 'l5', level: 5, chapters: ['t8-bankroll-psych', 't1-variance', 't8-tilt', 't8-mindset', 't8-session', 't7-stats', 't7-exploit', 't9-mop', 't4-structure-economics'] },
    { id: 'l6', level: 6, chapters: ['t9-icm', 't9-cash-vs-mtt', 't4-preflop-structure', 't3-blind-battle', 't2-ev'] },
    { id: 'l7', level: 7, chapters: ['t6-geometric', 't2-implied-odds', 't9-multiway', 't5-multiway-frequency', 't4-structure-economics', 't3-position-value', 't9-alpha', 't8-session', 't8-mindset', 't7-exploit', 't4-preflop-structure', 't3-starting-hands', 't7-player-types', 't7-stats', 't5-gto-concept', 't9-unified', 't8-tilt', 't8-bankroll-psych'] },
    { id: 'l8', level: 8, chapters: ['t7-player-types', 't7-stats', 't7-exploit', 't9-unified'] },
  ],
  'short-deck': [
    { id: 'l3', level: 3, chapters: ['t3sd-rankings', 't3sd-position', 't6sd-sizing', 't6sd-barrel'] },
    { id: 'l4b', level: 4, chapters: ['t3sd-rankings', 't3sd-suitedness', 't4sd-range-construction', 't1sd-combinatorics', 't2sd-potodds', 't4sd-equity', 't6sd-equity-realization', 't4sd-blockers', 't5sd-bluff', 't5sd-gto-short', 't5sd-mixed-strategy', 't9sd-integration'] },
    { id: 'l5', level: 5, chapters: ['t1sd-variance', 't8sd-variance', 't8sd-bankroll', 't8sd-tilt'] },
    { id: 'l6', level: 6, chapters: ['t9sd-case-study', 't9sd-tournament-structure'] },
    { id: 'l7', level: 7, chapters: ['t2sd-implied', 't6sd-equity-realization', 't9sd-integration', 't2sd-reverse'] },
    { id: 'l8', level: 8, chapters: ['t7sd-mistakes', 't7sd-adjustment', 't7sd-hud', 't9sd-case-study'] },
  ],
  'heads-up': [
    { id: 'l3', level: 3, chapters: ['t3hu-sb-strategy', 't3hu-position-reversal', 't6hu-sizing-optimal', 't6hu-equity-realization', 't3hu-bb-defense', 't4hu-preflop-structure'] },
    { id: 'l4b', level: 4, chapters: ['t4hu-range-width', 't5hu-preflop-equilibrium', 't2hu-ev', 't2hu-risk', 't5hu-gto-he', 't5hu-frequency', 't5hu-node-locking', 't7hu-exploit'] },
    { id: 'l5', level: 5, chapters: ['t8hu-pressure', 't8hu-tilt-types', 't7hu-hand-reading', 't8hu-reads'] },
    { id: 'l6', level: 6, chapters: ['t9hu-icm', 't9hu-cash-vs-mtt'] },
    { id: 'l7', level: 7, chapters: ['t9hu-mastery', 't9hu-unified'] },
    { id: 'l8', level: 8, chapters: ['t7hu-exploit', 't7hu-stats'] },
  ],
};

const VARIANTS: readonly PokerVariant[] = ['standard', 'short-deck', 'heads-up'];

describe.each(VARIANTS)('%s 阶段理论章快照', (variant) => {
  it('逐阶段 id、level、theoryChapterIds 与迁移 golden 相等', () => {
    const stages = buildLearningStages(getLevelSummariesByVariant(variant)).stages;
    const actual = stages.map((stage) => ({
      id: stage.id,
      level: stage.level,
      chapters: stage.theoryChapterIds,
    }));
    expect(actual.length).toBeGreaterThan(0);
    expect(actual).toEqual(GOLDEN[variant]);
  });
});
