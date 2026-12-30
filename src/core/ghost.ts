import { type Best, type Run, isBetter } from './records';
import { load, remove, save } from './storage';
import type { ModeDefinition } from './types';

/** A recorded run: x, y and facing for every sample. */
export interface GhostRun extends Best {
  samples: number[];
}

const RATE = 15;
const FIELDS = 3;
const MAX_SAMPLES = RATE * 60 * 5;
/** Older ghosts are deleted, so storage never fills up. One minute takes about 10 kB. */
const MAX_GHOSTS = 40;

export class GhostRecorder {
  readonly samples: number[] = [];

  /** Call every frame. Stops after five minutes. */
  record(time: number, x: number, y: number, facing: number): void {
    const wanted = Math.min(MAX_SAMPLES, Math.floor(time * RATE) + 1);
    while (this.samples.length < wanted * FIELDS) this.samples.push(Math.round(x), Math.round(y), facing);
  }
}

/** Where the ghost is at `time`, or null once its run is over. */
export function ghostAt(run: GhostRun, time: number): { x: number; y: number; facing: number } | null {
  const { samples } = run;
  const at = time * RATE;
  const i = Math.floor(at) * FIELDS;
  if (i + FIELDS * 2 > samples.length) return null;
  const f = at - Math.floor(at);
  const mix = (k: number) => samples[i + k] + (samples[i + FIELDS + k] - samples[i + k]) * f;
  return { x: mix(0), y: mix(1), facing: samples[i + 2] };
}

/** Ghosts belong to one page, because another page of the site has another level. */
export const ghostKey = (slot: string, pageSeed: number) => `ghost:${slot}:${pageSeed.toString(36)}`;

export async function saveGhost(
  key: string,
  mode: ModeDefinition,
  run: Run,
  samples: number[],
): Promise<void> {
  if (!isBetter(mode, run, await load<GhostRun>(key))) return;
  await save(key, { time: run.time, score: run.score, samples } satisfies GhostRun);
  const keys = [...((await load<string[]>('ghosts')) ?? []).filter((k) => k !== key), key];
  for (const old of keys.splice(0, keys.length - MAX_GHOSTS)) await remove(old);
  await save('ghosts', keys);
}
