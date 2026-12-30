import { expect, test, vi } from 'vitest';
import { NO_INPUT } from './player';
import { hash, seededRandom } from './math';
import type { GameMode, ModeDefinition, ScannedEntity } from './types';
import { STEP, World } from './world';

const view = () => ({ x: 0, y: 0, w: 1000, h: 700 });
const page = { host: 'test', seed: 1, colors: ['red'], icon: null, adPlaying: () => false };
const rules = { gravity: 1, speed: 1, jump: 1, jumps: 2, danger: 1, hp: 3 };

function start(
  hooks: Partial<GameMode> = {},
  found: ScannedEntity[] = [],
  extra: Partial<ModeDefinition> = {},
) {
  const mode: ModeDefinition = {
    id: 'test',
    name: 'Test',
    description: '',
    record: 'time',
    create: () => ({ init() {}, update() {}, ...hooks }),
    ...extra,
  };
  const world = new World({ mode, view: view(), page, rules, seed: 7 });
  world.syncPage(found);
  world.start();
  return world;
}
const run = (w: World, seconds: number, input = {}) => {
  for (let t = 0; t < seconds; t += STEP) w.step(STEP, { ...NO_INPUT, ...input });
};
const el = () => ({}) as Element;
const coin = (x: number, y = 685): ScannedEntity => ({
  el: el(),
  kind: 'coin',
  role: 'link',
  x: x - 9,
  y: y - 9,
  w: 18,
  h: 18,
});

test('collecting every coin wins, with a growing combo', () => {
  const onCollect = vi.fn();
  const w = start({ onCollect }, [coin(150), coin(200), coin(250)]);
  run(w, 2, { right: true });
  expect(w.status).toBe('won');
  expect(onCollect).toHaveBeenCalledTimes(3);
  expect(w.score).toBe(100 + 200 + 300);
  expect(w.maxCombo).toBe(3);
});

test('a page without coins is not won by itself', () => {
  const w = start();
  run(w, 1);
  expect(w.status).toBe('playing');
});

test('modes can turn off winning by coins', () => {
  const w = start({}, [coin(150)], { winOnCoins: false });
  run(w, 2, { right: true });
  expect(w.coins).toBe(1);
  expect(w.status).toBe('playing');
});

test('a rescan keeps collected coins collected and adds new ones', () => {
  const a = coin(150);
  const w = start({}, [a, coin(900)]);
  run(w, 0.8, { right: true });
  expect(w.coins).toBe(1);
  w.syncPage([a, coin(950)]);
  expect(w.coinsLeft).toBe(1);
});

test('coins that scrolled away stay, hidden ones go', () => {
  const far = coin(500);
  const hidden = coin(600);
  const mode: ModeDefinition = {
    id: 't',
    name: '',
    description: '',
    record: 'time',
    create: () => ({ init() {}, update() {} }),
  };
  const locate = (e: Element) => (e === far.el ? { x: 500, y: 2000, w: 18, h: 18 } : null);
  const w = new World({ mode, view: view(), page, rules, seed: 1, host: { locate } });
  w.syncPage([far, hidden]);
  w.syncPage([]);
  expect(w.entities.map((e) => e.y)).toEqual([2000]);
});

test('blocks shatter after three shots and report each hit', () => {
  const onHit = vi.fn();
  const block: ScannedEntity = { el: el(), kind: 'block', role: 'image', x: 300, y: 600, w: 100, h: 100 };
  const w = start({ onHit }, [block]);
  run(w, 1, { fire: true });
  expect(onHit).toHaveBeenCalledTimes(3);
  expect(w.entities[0].gone).toBe(true);
  expect(w.debris.count).toBeGreaterThan(1);
  expect(w.debris.covers).toHaveLength(1);
  w.debris.restore();
  run(w, 1.5);
  expect(w.debris.count).toBe(0);
  expect(w.debris.covers).toHaveLength(0);
});

test('enemy shots hurt once, then the player is safe for a moment', () => {
  const w = start();
  const hit = () => w.shoot({ x: w.player.x + 10, y: w.player.y + 10, vx: 0, vy: 0 });
  hit();
  run(w, 0.1);
  hit();
  run(w, 0.1);
  expect(w.player.hp).toBe(2);
  w.player.invulnerable = 0;
  w.hurt(5);
  expect(w.status).toBe('lost');
});

test('mapEntity can change or reject page entities, and is asked once', () => {
  const mapEntity = vi.fn((_game, e) => {
    e.solid = 'none';
    return e.x < 500;
  });
  const found = [coin(100), coin(900)];
  const w = start({ mapEntity }, found);
  w.syncPage(found);
  expect(mapEntity).toHaveBeenCalledTimes(2);
  expect(w.entities).toHaveLength(1);
});

test('the same seed gives the same numbers', () => {
  const a = seededRandom(hash('x'));
  const b = seededRandom(hash('x'));
  expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  expect(hash('x')).not.toBe(hash('y'));
});
