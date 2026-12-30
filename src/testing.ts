/** Helpers for unit tests of modes and adapters. Not part of the extension bundle. */
import { NO_INPUT, type PlayerInput } from './core/player';
import type { ModeDefinition, PageInfo, Rules, ScannedEntity } from './core/types';
import { STEP, World } from './core/world';

export { scan } from './core/scanner';

/**
 * jsdom has no layout. This gives elements the box from their `data-rect="x,y,w,h"` attribute.
 * Elements without one have no box, and the scanner looks through them.
 */
export function useFakeLayout(): void {
  Element.prototype.getBoundingClientRect = function () {
    const [x, y, w, h] = (this.getAttribute('data-rect') ?? '0,0,0,0').split(',').map(Number);
    return new DOMRect(x, y, w, h);
  };
}

type FakeEntity = Omit<ScannedEntity, 'el'>;

/** A small page with one of everything, on a 1000 x 700 screen. The player starts at the bottom left. */
export const SAMPLE_PAGE: FakeEntity[] = [
  { kind: 'platform', role: 'text', x: 40, y: 560, w: 300, h: 40 },
  { kind: 'platform', role: 'card', x: 380, y: 430, w: 260, h: 120 },
  { kind: 'platform', role: 'text', x: 60, y: 320, w: 260, h: 40 },
  { kind: 'coin', role: 'link', x: 150, y: 676, w: 40, h: 18 },
  { kind: 'coin', role: 'link', x: 420, y: 400, w: 60, h: 18 },
  { kind: 'block', role: 'image', x: 700, y: 500, w: 160, h: 120 },
  { kind: 'bounce', role: 'button', x: 880, y: 640, w: 90, h: 30 },
  { kind: 'boss', role: 'video', x: 340, y: 60, w: 480, h: 270 },
  { kind: 'enemy', role: 'thumbnail', x: 850, y: 100, w: 140, h: 80 },
  { kind: 'platform', role: 'comment', x: 380, y: 600, w: 260, h: 50 },
  { kind: 'platform', role: 'post', x: 40, y: 200, w: 260, h: 100 },
  { kind: 'portal', role: 'story', x: 60, y: 40, w: 60, h: 60 },
  { kind: 'powerup', role: 'like', x: 140, y: 160, w: 24, h: 24 },
];

export interface TestGameOptions {
  page?: FakeEntity[];
  rules?: Partial<Rules>;
  info?: Partial<PageInfo>;
}

/** Starts a mode on a made-up page, without a browser. */
export function startTestGame(mode: ModeDefinition, o: TestGameOptions = {}): World {
  const world = new World({
    mode,
    view: { x: 0, y: 0, w: 1000, h: 700 },
    page: {
      host: 'example.test',
      seed: 1,
      colors: ['#1f7a5c'],
      icon: null,
      adPlaying: () => false,
      ...o.info,
    },
    rules: { gravity: 1, speed: 1, jump: 1, jumps: 2, danger: 1, hp: 3, ...o.rules },
    seed: 1,
  });
  world.syncPage((o.page ?? SAMPLE_PAGE).map((e) => ({ ...e, el: {} as Element })));
  world.start();
  return world;
}

/** Lets time pass while holding the given inputs, such as `{ right: true }`. */
export function advance(world: World, seconds: number, input: Partial<PlayerInput> = {}): void {
  for (let t = 0; t < seconds; t += STEP) world.step(STEP, { ...NO_INPUT, ...input });
}

/** Accepts every canvas call and does nothing, for checking that `render` does not throw. */
export function fakeCanvas(): CanvasRenderingContext2D {
  const nothing: unknown = new Proxy(() => nothing, {
    get: (_target, key) => (key === Symbol.toPrimitive ? () => 0 : nothing),
    set: () => true,
  });
  // Sprites and outlines are prepared with these, and Node has neither.
  const globals = globalThis as Record<string, unknown>;
  globals.document ??= { createElement: () => ({ getContext: () => nothing }) };
  globals.Path2D ??= class {
    moveTo() {}
    lineTo() {}
  };
  return nothing as CanvasRenderingContext2D;
}
