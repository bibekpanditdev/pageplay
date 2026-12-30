import { expect, test } from 'vitest';
import { BeatDetector } from './beat';

/** Loudness that jumps every `gap` seconds and fades out, on top of a constant hum. */
function beats(gap: number, hum: number, peak: number) {
  const d = new BeatDetector();
  const found: number[] = [];
  for (let i = 0; i < 60 * 6; i++) {
    const t = i / 60;
    if (d.push(hum + peak * Math.exp(-(t % gap) * 14), t)) found.push(t);
  }
  return found;
}

test('finds a steady beat', () => {
  const found = beats(0.5, 0.1, 0.7);
  expect(found.length).toBeGreaterThanOrEqual(11);
  expect(found.length).toBeLessThanOrEqual(13);
});

test('hears nothing in silence or in a constant hum', () => {
  expect(beats(0.5, 0, 0)).toEqual([]);
  expect(beats(0.5, 0.6, 0).length).toBeLessThanOrEqual(1);
});

test('never fires faster than four times per second', () => {
  expect(beats(0.05, 0, 0.9).length).toBeLessThanOrEqual(24);
});
