import { expect, test } from 'vitest';
import { advance, startTestGame } from '../../src/testing';
import mode from '.';

const find = (game: ReturnType<typeof startTestGame>, role: string) =>
  game.entities.find((e) => e.role === role)!;

test('the boss attacks on a timer when the video cannot be heard', () => {
  const game = startTestGame(mode);
  advance(game, 2);
  expect(game.shots).toHaveLength(0);
  advance(game, 1);
  expect(game.shots.length).toBeGreaterThan(0);
});

test('emptying the health bar shatters the video, puts it back and wins', () => {
  const game = startTestGame(mode, { rules: { hp: 99 } });
  const boss = find(game, 'video');
  game.damage(boss, 79, 500, 200);
  expect(game.status).toBe('playing');
  game.damage(boss, 1, 500, 200);
  expect(game.debris.covers).toHaveLength(1);
  advance(game, 3);
  expect(game.debris.covers).toHaveLength(0);
  expect(game.status).toBe('won');
});

test('nothing happens to an advert: no attacks and no damage', () => {
  let ad = true;
  const game = startTestGame(mode, {
    info: { adPlaying: () => ad },
    page: [{ kind: 'boss', role: 'video', x: 200, y: 60, w: 600, h: 340 }],
  });
  Object.assign(game.player, { x: 490 });
  advance(game, 4, { fire: true, up: true });
  expect(find(game, 'video').hp).toBe(80);
  expect(game.shots.filter((s) => s.from === 'enemy')).toHaveLength(0);
  ad = false;
  advance(game, 1, { fire: true, up: true });
  expect(find(game, 'video').hp).toBeLessThan(80);
});

test('comments fall after being stood on and come back', () => {
  const game = startTestGame(mode, { rules: { hp: 99 } });
  const comment = find(game, 'comment');
  const home = comment.y;
  Object.assign(game.player, { x: comment.x + 50, y: comment.y - 30 });
  advance(game, 1.2);
  expect(comment.y).toBeGreaterThan(home + 50);
  advance(game, 3);
  expect(comment.y).toBe(home);
});

test('beating a thumbnail hurts the boss', () => {
  const game = startTestGame(mode);
  const enemy = find(game, 'thumbnail');
  game.damage(enemy, 3, enemy.x, enemy.y);
  expect(enemy.gone).toBe(true);
  expect(find(game, 'video').hp).toBe(75);
});

test('says so when the page has no video', () => {
  const game = startTestGame(mode, { page: [] });
  expect(game.status).toBe('lost');
  expect(game.loseReason).toMatch(/no video/);
});
