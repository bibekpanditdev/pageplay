import { beforeEach, expect, test } from 'vitest';
import { GhostRecorder, type GhostRun, ghostAt, ghostKey, saveGhost } from './ghost';
import { isBetter } from './records';
import { headline } from './share-card';
import { clearRecords, load, save } from './storage';
import type { ModeDefinition } from './types';

const time = { record: 'time' } as ModeDefinition;
const score = { record: 'score' } as ModeDefinition;
const run = (o = {}) => ({ time: 40, score: 100, maxCombo: 1, won: true, ...o });

beforeEach(() => {
  const data = new Map<string, string>();
  Object.assign(globalThis, {
    localStorage: new Proxy({} as Record<string, unknown>, {
      get: (_t, k) =>
        ({
          getItem: (key: string) => data.get(key) ?? null,
          setItem: (key: string, v: string) => data.set(key, v),
          removeItem: (key: string) => data.delete(key),
        })[k as string],
      ownKeys: () => [...data.keys()],
      getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }),
    }),
  });
});

test('time records need a win, score records do not', () => {
  expect(isBetter(time, run(), undefined)).toBe(true);
  expect(isBetter(time, run({ won: false }), undefined)).toBe(false);
  expect(isBetter(time, run({ time: 41 }), run())).toBe(false);
  expect(isBetter(score, run({ won: false, score: 101 }), run())).toBe(true);
  expect(isBetter(score, run({ score: 0 }), undefined)).toBe(false);
});

test('a ghost moves smoothly along the recorded run and then disappears', () => {
  const r = new GhostRecorder();
  for (let t = 0; t <= 2; t += 1 / 60) r.record(t, t * 300, 50, 1);
  const ghost = { time: 2, score: 0, samples: r.samples };
  expect(ghostAt(ghost, 1)!.x).toBeCloseTo(300, -1);
  expect(ghostAt(ghost, 1.03)!.x).toBeGreaterThan(ghostAt(ghost, 1)!.x);
  expect(ghostAt(ghost, 3)).toBeNull();
});

test('a slow frame does not put the ghost out of step', () => {
  const r = new GhostRecorder();
  r.record(0, 0, 0, 1);
  r.record(1, 300, 0, 1);
  expect(r.samples).toHaveLength(16 * 3);
});

test('only a better run replaces the ghost, and old ghosts are deleted', async () => {
  const key = ghostKey('coin-rush', 1);
  await saveGhost(key, time, run({ time: 30 }), [1]);
  await saveGhost(key, time, run({ time: 35 }), [2]);
  expect((await load<GhostRun>(key))!.samples).toEqual([1]);
  for (let i = 2; i < 45; i++) await saveGhost(ghostKey('coin-rush', i), time, run(), [i]);
  expect(await load(key)).toBeUndefined();
  expect(await load(ghostKey('coin-rush', 44))).toBeDefined();
});

test('clearing records keeps the settings', async () => {
  await save('settings', { muted: true });
  await save('best:coin-rush:example.test', { time: 1, score: 1 });
  await clearRecords();
  expect(await load('settings')).toEqual({ muted: true });
  expect(await load('best:coin-rush:example.test')).toBeUndefined();
});

test('the share text says what happened and never names the site', () => {
  expect(headline(time, run())).toBe('I finished this site in 40 seconds');
  expect(headline(time, run({ time: 1.2 }))).toBe('I finished this site in 1 second');
  expect(headline(time, run({ time: 95 }))).toBe('I finished this site in 1 min 35 s');
  expect(headline(time, run({ won: false }))).toBe('This site beat me after 40 seconds');
  expect(headline(score, run({ score: 1250 }))).toBe('I scored 1,250 points on this site');
});
