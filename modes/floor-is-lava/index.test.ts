import { expect, test } from 'vitest';
import { advance, startTestGame } from '../../src/testing';
import mode from '.';

test('standing still costs hearts and then the run', () => {
  const game = startTestGame(mode, { page: [] });
  advance(game, 4);
  expect(game.player.hp).toBe(3);
  advance(game, 60);
  expect(game.status).toBe('lost');
});

test('reaching the flag wins and climbing scores', () => {
  const game = startTestGame(mode, { page: [] });
  expect(game.view.y).toBe(1400);
  while (game.player.y > 80 && game.status === 'playing') {
    game.player.launch(700);
    advance(game, 0.2);
  }
  advance(game, 0.2);
  expect(game.status).toBe('won');
  expect(game.score).toBeGreaterThan(1300);
  expect(game.view.y).toBeLessThan(100);
});

test('the lava is slower on easy', () => {
  const lifetime = (danger: number) => {
    const game = startTestGame(mode, { page: [], rules: { danger } });
    while (game.status === 'playing') advance(game, 0.5);
    return game.time;
  };
  expect(lifetime(0.65)).toBeGreaterThan(lifetime(1.4));
});
