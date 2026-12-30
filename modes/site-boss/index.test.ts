import { expect, test } from 'vitest';
import { advance, startTestGame } from '../../src/testing';
import mode from '.';

test('flies in, attacks, and is beaten by emptying its health', () => {
  const game = startTestGame(mode, { rules: { hp: 99 } });
  const boss = game.entities.find((e) => e.role === 'site-boss')!;
  expect(boss.y).toBeLessThan(0);
  advance(game, 4);
  expect(boss.y).toBeGreaterThan(0);
  expect(game.shots.length).toBeGreaterThan(0);
  game.damage(boss, 60, boss.x + 50, boss.y + 50);
  expect(boss.gone).toBe(true);
  advance(game, 1.1);
  expect(game.status).toBe('won');
});

test('stays on the screen', () => {
  const game = startTestGame(mode, { rules: { hp: 9999 } });
  const boss = game.entities.find((e) => e.role === 'site-boss')!;
  advance(game, 3);
  for (let i = 0; i < 60; i++) {
    advance(game, 0.5);
    expect(boss.x).toBeGreaterThan(-20);
    expect(boss.x + boss.w).toBeLessThan(1020);
  }
});
