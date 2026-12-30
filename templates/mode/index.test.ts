import { expect, test } from 'vitest';
import { advance, startTestGame } from '../../src/testing';
import mode from '.';

test('catching five hearts wins', () => {
  const game = startTestGame(mode, { page: [] });
  for (let i = 0; i < 5; i++) {
    advance(game, 1.6);
    const heart = game.entities.find((e) => e.role === 'heart' && !e.gone)!;
    Object.assign(game.player, { x: heart.x, y: heart.y });
    advance(game, 0.05);
  }
  expect(game.status).toBe('won');
});

test('the time limit ends the run', () => {
  const game = startTestGame(mode, { page: [] });
  advance(game, 46);
  expect(game.status).toBe('lost');
});
