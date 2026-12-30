import { expect, test } from 'vitest';
import { modes } from '../registry';
import { dailyFor, today } from './daily';

const days = Array.from({ length: 60 }, (_, i) => `2026-03-${i}`);

test('the same date always gives the same challenge', () => {
  for (const d of days) expect(dailyFor(d, modes)).toEqual(dailyFor(d, [...modes].reverse()));
});

test('days differ, and the two twists never touch the same rule', () => {
  const all = days.map((d) => dailyFor(d, modes)!);
  expect(new Set(all.map((d) => d.mode.id)).size).toBeGreaterThan(2);
  expect(new Set(all.map((d) => d.twists.join())).size).toBeGreaterThan(10);
  for (const d of all) expect(new Set(d.twists).size).toBe(2);
});

test('uses the local calendar day', () => {
  expect(today(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
});

test('is off when no mode offers itself', () => {
  expect(dailyFor('2026-01-01', [])).toBeNull();
});
