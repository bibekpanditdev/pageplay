import { expect, test } from 'vitest';
import { advance, startTestGame } from '../../src/testing';
import mode from '.';

test('breaking everything restores the page and wins', () => {
  const game = startTestGame(mode);
  for (const e of [...game.entities]) game.damage(e, 99, e.x, e.y);
  expect(game.debris.covers.length).toBeGreaterThan(5);
  advance(game, 3);
  expect(game.debris.covers).toHaveLength(0);
  expect(game.status).toBe('won');
});

test('links inside a paragraph break together with it', () => {
  const game = startTestGame(mode, {
    page: [
      { kind: 'platform', role: 'text', x: 100, y: 500, w: 400, h: 60 },
      { kind: 'coin', role: 'link', x: 200, y: 510, w: 60, h: 18 },
    ],
  });
  game.damage(game.entities[0], 2, 120, 520);
  expect(game.entities.every((e) => e.gone)).toBe(true);
  expect(game.debris.covers).toHaveLength(1);
});

test('videos are left out', () => {
  expect(startTestGame(mode).entities.some((e) => e.role === 'video')).toBe(false);
});
