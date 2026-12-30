import { expect, test } from 'vitest';
import { advance, startTestGame } from '../../src/testing';
import mode from '.';

const start = () => startTestGame(mode);
const tower = (game: ReturnType<typeof start>) => game.entities.filter((e) => e.role === 'tower' && !e.gone);

test('every post can be reached from the one below', () => {
  const game = start();
  for (let i = 0; i < 200; i++) {
    game.view.y -= 300;
    game.player.y = game.view.y + 200;
    game.player.vy = 0;
    advance(game, 1 / 120);
    const posts = tower(game).sort((a, b) => b.y - a.y);
    for (let j = 1; j < posts.length; j++) {
      expect(posts[j - 1].y - posts[j].y).toBeLessThan(175);
      const gap = Math.max(
        posts[j].x - (posts[j - 1].x + posts[j - 1].w),
        posts[j - 1].x - (posts[j].x + posts[j].w),
      );
      expect(gap).toBeLessThan(260);
    }
  }
  expect(game.entities.length).toBeLessThan(80);
});

test('falling behind ends the run with the height', () => {
  const game = start();
  advance(game, 90);
  expect(game.status).toBe('lost');
  expect(game.loseReason).toMatch(/^You climbed \d+ metres$/);
});

test('a story throws the player up and a like heals', () => {
  const game = start();
  game.player.hp = 1;
  const touch = (role: string) => {
    const e = game.entities.find((x) => x.role === role && !x.gone)!;
    Object.assign(game.player, { x: e.x + e.w / 2 - 10, y: e.y, vy: 0 });
    advance(game, 0.05);
  };
  touch('like');
  expect(game.player.hp).toBe(2);
  while (!game.entities.some((e) => e.role === 'story')) {
    game.view.y -= 100;
    game.player.y = game.view.y + 300;
    advance(game, 1 / 120);
  }
  touch('story');
  expect(game.player.vy).toBeLessThan(-1000);
});
