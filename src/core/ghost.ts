/** A recorded run: x, y and facing for every sample. */
export interface GhostRun {
  time: number;
  samples: number[];
}

const RATE = 15;
const FIELDS = 3;
const MAX_SAMPLES = RATE * 60 * 5;

export class GhostRecorder {
  readonly samples: number[] = [];

  record(time: number, x: number, y: number, facing: number): void {
    const n = this.samples.length / FIELDS;
    if (n <= time * RATE && n < MAX_SAMPLES) this.samples.push(Math.round(x), Math.round(y), facing);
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
