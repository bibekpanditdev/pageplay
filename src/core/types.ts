/** Everything a game mode or a site adapter can see. Import it from `src/api`. */
import type { Debris } from './debris';
import type { Particles } from './particles';
import type { Player } from './player';
import type { SoundName } from './audio';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * What an entity does in the game:
 * - `platform`: something to stand on
 * - `coin`: collected on touch, worth points, builds the combo
 * - `block`: solid until its hp runs out, then it shatters
 * - `bounce`: throws the player up
 * - `enemy`, `boss`: can be shot; the mode decides how they fight
 * - `powerup`, `portal`: collected on touch; the mode decides what happens
 */
export type EntityKind = 'platform' | 'coin' | 'block' | 'bounce' | 'enemy' | 'boss' | 'powerup' | 'portal';

/** `top`: can be jumped through from below. `full`: blocks from every side. */
export type Solid = 'none' | 'top' | 'full';

/** What the scanner and the adapters return for one page element. */
export interface Classification {
  kind: EntityKind;
  /** Free-form hint for modes, such as `text`, `image`, `video`, `thumbnail` or `comment`. */
  role: string;
}

export interface ScannedEntity extends Rect, Classification {
  el: Element;
}

/** One thing in the world. Coordinates are page pixels, `y` grows downwards. */
export interface Entity extends Rect {
  readonly id: number;
  kind: EntityKind;
  role: string;
  solid: Solid;
  /** 0 means it cannot be damaged. */
  hp: number;
  maxHp: number;
  /** Shots must be this deep inside before they count. Useful for very large targets. */
  hitInset: number;
  /** The page element behind it. `null` for entities a mode spawned. Read it, never change it. */
  readonly el: Element | null;
  /** Collected, broken or defeated. It stays in the list but nothing touches it any more. */
  gone: boolean;
  /** Set to true to move a page entity yourself. Rescans then leave its position alone. */
  detached: boolean;
  /** Replaces the default look. Draw in world coordinates. */
  draw?: (g: CanvasRenderingContext2D, entity: Entity, game: GameContext) => void;
}

export type EntityInit = Rect & { kind: EntityKind } & Partial<
    Pick<Entity, 'role' | 'solid' | 'hp' | 'hitInset' | 'draw'>
  >;

export interface Shot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  from: 'player' | 'enemy';
  color: string;
  /** Seconds left before it disappears. */
  life: number;
}

export type ShotInit = Pick<Shot, 'x' | 'y' | 'vx' | 'vy'> & Partial<Shot>;

export interface Hit {
  /** What was hit. For `'player'`, the player has already lost the health. */
  target: Entity | 'player';
  x: number;
  y: number;
  damage: number;
}

/** Multipliers that difficulty and the daily challenge change. 1 is normal. */
export interface Rules {
  gravity: number;
  speed: number;
  jump: number;
  /** Jumps before landing: 2 means double jump. */
  jumps: number;
  /** Scale enemy fire rate, lava speed and similar with this. */
  danger: number;
  hp: number;
}

/** Facts about the page. Nothing here contains page text. */
export interface PageInfo {
  host: string;
  /** The same page always gives the same number. */
  seed: number;
  /** One to three CSS colours taken from the page's own styles. */
  colors: string[];
  /** The site icon once it has loaded. */
  icon: CanvasImageSource | null;
  /** True while the site shows an advert in its player. Leave adverts alone. */
  adPlaying(): boolean;
}

export interface GameContext {
  readonly player: Player;
  /** Page entities and the ones you spawned. Skip those that are `gone`. */
  readonly entities: readonly Entity[];
  readonly shots: Shot[];
  readonly particles: Particles;
  readonly debris: Debris;
  readonly page: PageInfo;
  readonly rules: Readonly<Rules>;
  /** Seconds since the start. Stops while paused. */
  readonly time: number;
  /** True when the player asked for less motion. Shake and particles already respect it. */
  readonly reducedMotion: boolean;
  /**
   * The visible part of the world. It follows the page scroll.
   * With `freeCamera` on, move it yourself.
   */
  readonly view: Rect;
  freeCamera: boolean;
  /** Invisible floor and ceiling at the edges of `view`. Both are on by default. */
  floor: boolean;
  ceiling: boolean;
  score: number;
  readonly combo: number;

  /** Seeded random number from 0 to 1. Use it instead of Math.random so ghosts and daily runs match. */
  random(): number;
  /** Adds points and shows them at a position if you give one. */
  addScore(points: number, x?: number, y?: number): void;
  spawn(init: EntityInit): Entity;
  remove(entity: Entity): void;
  shoot(shot: ShotInit): void;
  /** Takes hp from an entity and calls `onHit`. At 0 hp a block shatters and an enemy is defeated. */
  damage(entity: Entity, amount: number, x: number, y: number): void;
  /** Hurts the player, unless they were hurt a moment ago. */
  hurt(amount?: number): void;
  heal(amount?: number): void;
  /** Breaks an entity into flying pieces and paints over the original. The page is not changed. */
  shatter(entity: Entity, x?: number, y?: number): void;
  shake(strength: number): void;
  sound(name: SoundName, pitch?: number): void;
  /** Big text in the middle of the screen. */
  banner(text: string, seconds?: number): void;
  /** Scrolls the page. It is scrolled back when the game ends. */
  scrollTo(y: number): void;
  win(): void;
  lose(reason: string): void;
}

/** The hooks of a running mode. `init` and `update` are required. */
export interface GameMode {
  /** Called once, after the first scan and before the first update. */
  init(game: GameContext): void;
  /** Called 120 times per second, before the player moves. `dt` is in seconds. */
  update(game: GameContext, dt: number): void;
  /** Called every frame after the entities are drawn. World coordinates. */
  render?(game: GameContext, g: CanvasRenderingContext2D): void;
  /** Like `render`, but behind the entities. */
  background?(game: GameContext, g: CanvasRenderingContext2D): void;
  /** The player touched a coin, power-up or portal. */
  onCollect?(game: GameContext, entity: Entity): void;
  /** A shot hit an entity, or the player was hurt. */
  onHit?(game: GameContext, hit: Hit): void;
  /** Called once when the run ends, however it ends. */
  destroy?(game: GameContext): void;
  /** Called for each new page entity. Change it to fit your mode, or return false to leave it out. */
  mapEntity?(game: GameContext, entity: Entity): boolean | undefined;
}

export interface ModeDefinition {
  /** Must match the folder name. */
  id: string;
  name: string;
  /** One sentence for the menu. */
  description: string;
  /** What counts as a better run: a shorter time (only when won) or a higher score. */
  record: 'time' | 'score';
  /** Win when every coin seen so far is collected. Default true. */
  winOnCoins?: boolean;
  /** Let the daily challenge pick this mode. Only for modes that work on every page. */
  daily?: boolean;
  /** Also scan this many pixels above and below the screen. Default 0. */
  scanMargin?: number;
  /** Returns a fresh set of hooks. Keep the state of a run in local variables here. */
  create(): GameMode;
}

export interface SiteAdapter {
  /** Must match the folder name. */
  id: string;
  matches(url: URL): boolean;
  /** Mode shown first in the menu on this site. */
  suggests?: string;
  /**
   * Says what an element is. Return `'skip'` to ignore it and everything inside it,
   * or `undefined` to let the normal scanner decide.
   */
  classify(el: Element, rect: DOMRect): Classification | 'skip' | undefined;
  adPlaying?(): boolean;
}
