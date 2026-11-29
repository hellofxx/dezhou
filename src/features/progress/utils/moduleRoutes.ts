import type { TrainingModuleId } from './moduleWeakness';

export type ModuleDrillMode = 'range' | 'odds' | 'gto' | 'puzzle';

export const MODULE_DRILL_MODES: Record<TrainingModuleId, ModuleDrillMode> = {
  'range-trainer': 'range',
  'pot-odds': 'odds',
  'gto-simulator': 'gto',
  'puzzle-trainer': 'puzzle',
};

export const DRILL_MODES: readonly ModuleDrillMode[] = Object.values(MODULE_DRILL_MODES);

export const MODULE_PRACTICE_ROUTES: Record<TrainingModuleId, string> = {
  'range-trainer': '/drill/range',
  'pot-odds': '/drill/odds',
  'gto-simulator': '/gto-simulator',
  'puzzle-trainer': '/drill/puzzle',
};

export function buildDrillHubPath(mode?: ModuleDrillMode | null): string {
  return mode ? `/drill?mode=${mode}` : '/drill';
}

export function buildModuleStatsPath(
  module: TrainingModuleId,
  fromMode?: ModuleDrillMode | null,
): string {
  const params = new URLSearchParams();
  params.set('tab', 'overview');
  params.set('focus', module);
  if (fromMode) params.set('fromMode', fromMode);
  return `/progress?${params.toString()}#module-stats`;
}
