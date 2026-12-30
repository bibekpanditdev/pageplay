/** Runs for every mode and adapter, including new ones. A contributor gets these checks for free. */
import { describe, expect, test } from 'vitest';
import { adapters, modes } from './registry';
import { advance, fakeCanvas, startTestGame } from './testing';

const folders = (files: Record<string, unknown>) => Object.keys(files).map((p) => p.split('/')[2]);

test('ids match the folder names', () => {
  expect(modes.map((m) => m.id)).toEqual(folders(import.meta.glob('../modes/*/index.ts')));
  expect(adapters.map((a) => a.id)).toEqual(folders(import.meta.glob('../adapters/*/index.ts')));
});

test('adapters suggest modes that exist', () => {
  for (const a of adapters) if (a.suggests) expect(modes.map((m) => m.id)).toContain(a.suggests);
});

describe.each(modes.map((m) => [m.id, m] as const))('%s', (_id, mode) => {
  test('has the texts for the menu', () => {
    expect(mode.name).toBeTruthy();
    expect(mode.description).toMatch(/\.$/);
    expect(mode.description.length).toBeLessThanOrEqual(110);
  });

  test.each([
    ['a normal page', undefined],
    ['an empty page', []],
  ])('runs and draws on %s', (_name, page) => {
    const world = startTestGame(mode, { page });
    const g = fakeCanvas();
    for (let second = 0; second < 6; second++) {
      advance(world, 0.5, { right: true, jump: second % 2 === 0, fire: true });
      advance(world, 0.5, { left: true, up: true, fire: true });
      world.renderBackground(g);
      world.renderMode(g);
      for (const e of world.entities) e.draw?.(g, e, world);
    }
    world.end();
    for (const v of [world.player.x, world.player.y, world.score, world.view.x, world.view.y]) {
      expect(Number.isFinite(v)).toBe(true);
    }
  });
});
