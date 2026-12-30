import { beforeEach, expect, test } from 'vitest';
import { NO_INPUT, Player, type PlayerInput, TUNING } from './player';
import type { Entity, EntityKind, Rules, Solid } from './types';

const DT = 1 / 120;
const rules: Rules = { gravity: 1, speed: 1, jump: 1, jumps: 2, danger: 1, hp: 3 };
const bounds = { view: { x: 0, y: 0, w: 1000, h: 1000 }, floor: true, ceiling: true };
const FLOOR = 1000 - 27;

const box = (x: number, y: number, w: number, h: number, solid: Solid, kind: EntityKind = 'platform') =>
  ({ x, y, w, h, solid, kind, gone: false }) as Entity;

let p: Player;
let entities: Entity[];
beforeEach(() => {
  p = new Player();
  p.x = 500;
  p.y = FLOOR;
  entities = [];
  run(0.05);
});

function run(seconds: number, input: Partial<PlayerInput> = {}) {
  let last = p.step(DT, { ...NO_INPUT, ...input }, entities, bounds, rules);
  for (let t = DT; t < seconds; t += DT) {
    last = p.step(DT, { ...NO_INPUT, ...input }, entities, bounds, rules);
  }
  return last;
}
/** Highest point reached while running the given inputs. */
function peak(seconds: number, input: Partial<PlayerInput>) {
  let top = p.y;
  for (let t = 0; t < seconds; t += DT) {
    p.step(DT, { ...NO_INPUT, ...input }, entities, bounds, rules);
    top = Math.min(top, p.y);
  }
  return FLOOR - top;
}

test('runs up to top speed and stops again', () => {
  run(0.5, { right: true });
  expect(p.vx).toBe(TUNING.runSpeed);
  run(0.3);
  expect(p.vx).toBe(0);
});

test('holding jump goes higher than tapping it', () => {
  const full = peak(0.8, { jump: true });
  run(0.5);
  run(DT, { jump: true });
  const tap = peak(0.8, {});
  expect(full).toBeGreaterThan(105);
  expect(tap).toBeLessThan(full * 0.6);
});

test('double jump works once, a third jump does not', () => {
  run(0.3, { jump: true });
  run(DT);
  expect(run(DT, { jump: true }).airJumped).toBe(true);
  run(0.1);
  expect(run(DT, { jump: true }).jumped).toBe(false);
});

test('coyote time: can still jump just after leaving an edge', () => {
  entities = [box(480, 500, 60, 20, 'top')];
  p.y = 500 - p.h;
  run(0.05);
  expect(p.grounded).toBe(true);
  entities[0].gone = true;
  run(0.05);
  expect(p.grounded).toBe(false);
  const e = run(DT, { jump: true });
  expect(e.jumped && !e.airJumped).toBe(true);
});

test('jump buffer: a jump pressed just before landing still happens', () => {
  run(0.2, { jump: true });
  run(DT);
  run(0.2, { jump: true }); // both jumps are used now
  while (p.vy < 0 || p.y < FLOOR - 25) run(DT);
  run(DT, { jump: true });
  expect(p.vy).toBeGreaterThan(0);
  run(0.1, { jump: true });
  expect(p.vy).toBeLessThan(0);
});

test('one-way platforms: up through them, stand on them, drop down with down and jump', () => {
  entities = [box(400, FLOOR - 60, 200, 100, 'top')];
  run(0.75, { jump: true });
  run(0.4);
  expect(p.y + p.h).toBe(FLOOR - 60);
  run(DT, { down: true, jump: true });
  run(0.5);
  expect(p.y).toBe(FLOOR);
});

test('slides slowly down walls and jumps away from them', () => {
  entities = [box(600, 0, 50, 900, 'full')];
  p.y = 300;
  run(0.8, { right: true });
  expect(p.wall).toBe(1);
  expect(p.vy).toBeCloseTo(TUNING.wallSlide, 0);
  run(DT, { right: true, jump: true });
  expect(p.vx).toBeLessThan(-200);
  expect(p.vy).toBeLessThan(0);
});

test('bounce pads throw the player higher than a jump, and head hits are reported', () => {
  entities = [box(480, FLOOR - 40, 60, 30, 'top', 'bounce')];
  p.y = FLOOR - 200;
  expect(peak(1.2, {})).toBeGreaterThan(200);

  entities = [box(400, FLOOR - 80, 200, 30, 'full', 'block')];
  p.y = FLOOR;
  p.vy = 0;
  run(0.1);
  let hit = false;
  for (let i = 0; i < 40; i++) hit ||= run(DT, { jump: true }).headHit === entities[0];
  expect(hit).toBe(true);
});

test('is carried by a moving platform', () => {
  entities = [box(480, 500, 100, 20, 'top')];
  p.y = 500 - p.h;
  run(0.05);
  const x = p.x;
  for (let i = 0; i < 60; i++) {
    entities[0].x += 1;
    entities[0].y -= 1;
    run(DT);
  }
  expect(p.x - x).toBeCloseTo(60, 0);
  expect(p.y + p.h).toBeCloseTo(entities[0].y, 0);
});

test('never falls through the floor or leaves the sides', () => {
  p.y = 0;
  run(3, { left: true });
  expect(p.x).toBe(0);
  expect(p.y).toBe(FLOOR);
});
