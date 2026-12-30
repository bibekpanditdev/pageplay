import type { ModeDefinition } from './types';

export interface Run {
  time: number;
  score: number;
  maxCombo: number;
  won: boolean;
}
export type Best = Pick<Run, 'time' | 'score'>;

/** Time records only count when the level was finished. */
export function isBetter(mode: Pick<ModeDefinition, 'record'>, run: Run, best: Best | undefined): boolean {
  if (mode.record === 'time') return run.won && (!best || run.time < best.time);
  return run.score > (best?.score ?? 0);
}

export const bestKey = (modeId: string, host: string) => `best:${modeId}:${host}`;
