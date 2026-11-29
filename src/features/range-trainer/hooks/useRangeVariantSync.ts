import { useEffect } from 'react';
import { useProgressState } from '@/features/progress/api';
import { useRangeTrainerStore } from '../store';

/** progress.activeVariant 是活动变体事实源；本地题库只做跟随校正。 */
export function useRangeVariantSync(): boolean {
  const activeVariant = useProgressState((state) => state.activeVariant);
  const gameVariant = useRangeTrainerStore((state) => state.gameVariant);
  const setGameVariant = useRangeTrainerStore((state) => state.setGameVariant);

  useEffect(() => {
    if (gameVariant !== activeVariant) setGameVariant(activeVariant);
  }, [activeVariant, gameVariant, setGameVariant]);

  return gameVariant === activeVariant;
}
