import type { SoundName } from './audio';
import { Debris } from './debris';
import { centerX, centerY, contains, overlaps, seededRandom } from './math';
import { Particles } from './particles';
import { type PlayerInput, Player } from './player';
import type {
  Entity,
  EntityInit,
  EntityKind,
  GameContext,
  GameMode,
  Hit,
  ModeDefinition,
  PageInfo,
  Rect,
  Rules,
  ScannedEntity,
  Shot,
  ShotInit,
  Solid,
} from './types';

export const STEP = 1 / 120;
const COMBO_TIME = 2.5;
const FIRE_GAP = 0.17;
const SHOT_SPEED = 720;

const DEFAULTS: Record<EntityKind, { solid: Solid; hp: number }> = {
  platform: { solid: 'top', hp: 0 },
  coin: { solid: 'none', hp: 0 },
  block: { solid: 'full', hp: 3 },
  bounce: { solid: 'top', hp: 0 },
  enemy: { solid: 'none', hp: 2 },
  boss: { solid: 'none', hp: 0 },
  powerup: { solid: 'none', hp: 0 },
  portal: { solid: 'none', hp: 0 },
};

/** What the world needs from the page. All optional, so tests can run without one. */
export interface WorldHost {
  sound?(name: SoundName, pitch: number): void;
  /** Draws a page element to a canvas, for breaking it into pieces. */
  snapshot?(el: Element): { image: HTMLCanvasElement | null; color: string; cover: string };
  /** Where an element is now in page coordinates, or null if it is no longer shown. */
  locate?(el: Element): Rect | null;
  scrollTo?(y: number): void;
}

export interface WorldOptions {
  mode: ModeDefinition;
  view: Rect;
  page: PageInfo;
  rules: Rules;
  seed: number;
  reducedMotion?: boolean;
  host?: WorldHost;
}

/** The running game: no DOM, no clock, no drawing of its own. `step` moves it forward. */
export class World implements GameContext {
  readonly player = new Player();
  readonly particles = new Particles();
  readonly debris = new Debris();
  readonly shots: Shot[] = [];
  readonly view: Rect;
  readonly page: PageInfo;
  readonly rules: Rules;
  readonly mode: ModeDefinition;
  readonly random: () => number;
  readonly reducedMotion: boolean;
  entities: Entity[] = [];
  freeCamera = false;
  floor = true;
  ceiling = true;
  time = 0;
  score = 0;
  combo = 0;
  maxCombo = 0;
  coins = 0;
  status: 'playing' | 'won' | 'lost' = 'playing';
  loseReason = '';
  bannerText = '';
  bannerTime = 0;
  shakeTime = 0;
  shakeStrength = 0;

  private readonly hooks: GameMode;
  private readonly host: WorldHost;
  private readonly byElement = new Map<Element, Entity>();
  /** Elements the mode left out, so it is not asked again on every rescan. */
  private readonly rejected = new WeakSet<Element>();
  private nextId = 1;
  private comboTime = 0;
  private fireWait = 0;
  private started = false;

  constructor(o: WorldOptions) {
    this.mode = o.mode;
    this.view = o.view;
    this.page = o.page;
    this.rules = o.rules;
    this.host = o.host ?? {};
    this.random = seededRandom(o.seed);
    this.reducedMotion = o.reducedMotion ?? false;
    if (this.reducedMotion) this.particles.amount = 0.3;
    this.player.hp = this.player.maxHp = o.rules.hp;
    this.hooks = o.mode.create();
  }

  /** Call once, after the first `syncPage`. */
  start(): void {
    this.placePlayer();
    this.started = true;
    this.hooks.init(this);
  }

  end(): void {
    this.hooks.destroy?.(this);
  }

  get coinsLeft(): number {
    let n = 0;
    for (const e of this.entities) if (e.kind === 'coin' && !e.gone) n++;
    return n;
  }

  /** Takes the result of a scan: adds new entities, moves known ones, drops those that left the page. */
  syncPage(scanned: readonly ScannedEntity[]): void {
    const seen = new Set<Element>();
    for (const s of scanned) {
      seen.add(s.el);
      const known = this.byElement.get(s.el);
      if (known) {
        if (!known.detached) moveTo(known, s);
      } else if (!this.rejected.has(s.el)) {
        const entity = this.create(s, s.el);
        if (this.hooks.mapEntity?.(this, entity) === false) this.rejected.add(s.el);
        else {
          this.entities.push(entity);
          this.byElement.set(s.el, entity);
        }
      }
    }
    for (const [el, e] of this.byElement) {
      if (seen.has(el) || e.detached) continue;
      // Coins and bosses still matter while they are scrolled away. The rest is found again when needed.
      const keep = e.gone || e.kind === 'coin' || e.kind === 'boss';
      const now = keep ? (this.host.locate?.(el) ?? null) : null;
      // On screen but not in the scan means it was hidden, for example in a closed menu.
      if (!now || (!e.gone && contains(this.view, centerX(now), centerY(now)))) this.remove(e);
      else moveTo(e, now);
    }
  }

  spawn(init: EntityInit): Entity {
    const e = this.create({ role: '', ...init }, null);
    this.entities.push(e);
    return e;
  }

  remove(entity: Entity): void {
    entity.gone = true;
    this.entities = this.entities.filter((e) => e !== entity);
    if (entity.el) this.byElement.delete(entity.el);
    this.debris.uncover(entity);
  }

  private create(init: EntityInit & { role: string }, el: Element | null): Entity {
    const d = DEFAULTS[init.kind];
    const hp = init.hp ?? d.hp;
    return {
      id: this.nextId++,
      el,
      kind: init.kind,
      role: init.role,
      x: init.x,
      y: init.y,
      w: init.w,
      h: init.h,
      solid: init.solid ?? d.solid,
      hp,
      maxHp: hp,
      hitInset: init.hitInset ?? 0,
      gone: false,
      detached: false,
      draw: init.draw,
    };
  }

  step(dt: number, input: PlayerInput): void {
    this.particles.step(dt);
    this.debris.step(dt, this.view, this.player);
    this.bannerTime -= dt;
    this.shakeTime -= dt;
    if (this.status !== 'playing') return;

    this.time += dt;
    this.comboTime -= dt;
    if (this.comboTime <= 0) this.combo = 0;

    this.hooks.update(this, dt);
    if (this.status !== 'playing') return;

    this.stepPlayer(dt, input);
    this.stepShots(dt);
    this.collect();

    if (this.mode.winOnCoins !== false && this.coins > 0 && this.coinsLeft === 0) this.win();
  }

  private stepPlayer(dt: number, input: PlayerInput): void {
    const p = this.player;
    const ev = p.step(dt, input, this.entities, this, this.rules);
    const feet = p.y + p.h;
    if (ev.jumped) {
      this.sound(ev.airJumped ? 'airJump' : 'jump');
      this.particles.burst(centerX(p), feet, { count: 6, color: '#ffe8c7', speed: 90, life: 0.3, size: 3 });
    }
    if (ev.landed) {
      this.sound('land');
      this.particles.burst(centerX(p), feet, { count: 5, color: '#ffe8c7', speed: 80, life: 0.25, size: 3 });
    }
    if (ev.bounced) {
      this.sound('bounce');
      this.particles.burst(centerX(p), feet, { count: 12, color: '#7bed9f', speed: 200 });
    }
    if (ev.headHit && ev.headHit.hp > 0) this.damage(ev.headHit, 1, centerX(p), p.y);

    this.fireWait -= dt;
    if ((input.fire || input.aim) && this.fireWait <= 0) this.fire(input);
  }

  private fire(input: PlayerInput): void {
    const p = this.player;
    const x = centerX(p) + p.facing * 12;
    const y = p.y + 14;
    let dx: number = p.facing;
    let dy = 0;
    if (input.aim) {
      dx = input.aim.x - x;
      dy = input.aim.y - y;
      p.facing = dx < 0 ? -1 : 1;
    } else if (input.up) {
      dy = -1;
      dx = input.left || input.right ? p.facing : 0;
    } else if (input.down && !p.grounded) {
      dy = 1;
      dx = 0;
    }
    const len = Math.hypot(dx, dy) || 1;
    this.fireWait = FIRE_GAP;
    this.shoot({
      x,
      y,
      vx: (dx / len) * SHOT_SPEED,
      vy: (dy / len) * SHOT_SPEED,
      from: 'player',
      color: '#5ad1ff',
      life: 1.3,
    });
    this.sound('shoot', 0.95 + Math.random() * 0.1);
  }

  private stepShots(dt: number): void {
    const { player: p, view } = this;
    for (const s of this.shots) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      if (!contains(view, s.x, s.y, -80)) s.life = 0;
      if (s.life <= 0) continue;
      if (s.from === 'enemy') {
        if (contains(p, s.x, s.y, -s.r * 0.6)) {
          s.life = 0;
          this.hurt();
        }
        continue;
      }
      const target = this.entities.find((e) => !e.gone && e.hp > 0 && contains(e, s.x, s.y, e.hitInset));
      const wall =
        target ?? this.entities.find((e) => !e.gone && e.solid === 'full' && contains(e, s.x, s.y));
      if (!wall) continue;
      s.life = 0;
      this.particles.burst(s.x, s.y, { count: 5, color: s.color, speed: 140, life: 0.25, size: 3 });
      if (target) this.damage(target, 1, s.x, s.y);
    }
    if (this.shots.some((s) => s.life <= 0)) {
      const alive = this.shots.filter((s) => s.life > 0);
      this.shots.splice(0, this.shots.length, ...alive);
    }
  }

  private collect(): void {
    const p = this.player;
    // A little larger than the cat, so close enough feels like enough.
    const reach = { x: p.x - 6, y: p.y - 6, w: p.w + 12, h: p.h + 12 };
    for (const e of this.entities) {
      if (e.gone || (e.kind !== 'coin' && e.kind !== 'powerup' && e.kind !== 'portal')) continue;
      if (!overlaps(reach, pickupBox(e))) continue;
      e.gone = true;
      const x = centerX(e);
      const y = centerY(e);
      if (e.kind === 'coin') {
        this.coins++;
        this.combo++;
        this.maxCombo = Math.max(this.maxCombo, this.combo);
        this.comboTime = COMBO_TIME;
        this.addScore(100 * Math.min(this.combo, 10), x, y - 10);
        this.sound('coin', 1 + Math.min(this.combo, 12) * 0.05);
        this.particles.burst(x, y, { count: 10, color: '#ffd23f', speed: 170, life: 0.4 });
      } else {
        this.sound('power');
        this.particles.burst(x, y, { count: 16, color: '#ff7a90', speed: 200 });
      }
      this.hooks.onCollect?.(this, e);
    }
  }

  addScore(points: number, x?: number, y?: number): void {
    this.score += Math.round(points);
    if (x !== undefined && y !== undefined) this.particles.popup(`+${Math.round(points)}`, x, y, '#ffd23f');
  }

  shoot(s: ShotInit): void {
    this.shots.push({ r: 5, from: 'enemy', color: '#ff4d6d', life: 5, ...s });
  }

  damage(entity: Entity, amount: number, x: number, y: number): void {
    if (entity.gone || entity.hp <= 0) return;
    entity.hp = Math.max(0, entity.hp - amount);
    this.sound('hit');
    this.shake(2);
    const hit: Hit = { target: entity, x, y, damage: amount };
    this.hooks.onHit?.(this, hit);
    if (entity.hp > 0 || entity.gone) return;
    if (entity.kind === 'block') {
      this.shatter(entity, x, y);
      this.addScore(50, centerX(entity), centerY(entity));
    } else if (entity.kind === 'enemy') {
      entity.gone = true;
      this.sound('break');
      this.particles.burst(centerX(entity), centerY(entity), { count: 24, color: '#ff9a3c', speed: 260 });
      this.addScore(200, centerX(entity), centerY(entity));
    }
  }

  hurt(amount = 1): void {
    const p = this.player;
    if (p.invulnerable > 0 || this.status !== 'playing') return;
    p.hp = Math.max(0, p.hp - amount);
    p.invulnerable = 1.2;
    p.vy = Math.min(p.vy, -260);
    this.combo = 0;
    this.sound('hurt');
    this.shake(8);
    this.particles.burst(centerX(p), centerY(p), { count: 14, color: '#ff4d6d', speed: 220 });
    this.hooks.onHit?.(this, { target: 'player', x: centerX(p), y: centerY(p), damage: amount });
    if (p.hp === 0) this.lose('Out of hearts');
  }

  heal(amount = 1): void {
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + amount);
  }

  shatter(entity: Entity, x = centerX(entity), y = centerY(entity)): void {
    entity.gone = true;
    const look = entity.el ? this.host.snapshot?.(entity.el) : undefined;
    const { image, color, cover } = look ?? { image: null, color: '#8b84b0', cover: '#17132b' };
    this.debris.shatter(entity, x, y, image, color, cover);
    this.sound('break');
    this.shake(5);
  }

  shake(strength: number): void {
    if (this.reducedMotion) return;
    if (this.shakeTime > 0 && strength < this.shakeStrength) return;
    this.shakeStrength = strength;
    this.shakeTime = 0.22;
  }

  sound(name: SoundName, pitch = 1): void {
    this.host.sound?.(name, pitch);
  }

  banner(text: string, seconds = 2): void {
    this.bannerText = text;
    this.bannerTime = seconds;
  }

  scrollTo(y: number): void {
    if (this.host.scrollTo) this.host.scrollTo(y);
    else this.view.y = y;
  }

  win(): void {
    if (this.status !== 'playing') return;
    this.status = 'won';
    this.sound('win');
    this.particles.burst(centerX(this.player), centerY(this.player), {
      count: 60,
      color: '#ffd23f',
      speed: 420,
      life: 1,
    });
  }

  lose(reason: string): void {
    if (this.status !== 'playing') return;
    this.status = 'lost';
    this.loseReason = reason;
    this.sound('lose');
  }

  renderBackground(g: CanvasRenderingContext2D): void {
    if (this.started) this.hooks.background?.(this, g);
  }

  renderMode(g: CanvasRenderingContext2D): void {
    if (this.started) this.hooks.render?.(this, g);
  }

  /** Starts at the bottom left, moved right until nothing solid is in the way. */
  private placePlayer(): void {
    const { player: p, view } = this;
    p.y = view.y + view.h - p.h;
    for (p.x = view.x + 40; p.x < view.x + view.w - 60; p.x += 20) {
      if (!this.entities.some((e) => e.solid === 'full' && overlaps(p, e))) return;
    }
    p.x = view.x + 40;
  }
}

/** Coins are drawn at the middle of their link, so that is where they are picked up. */
export function pickupBox(e: Entity): Rect {
  const size = e.kind === 'coin' ? 18 : Math.min(48, Math.max(e.w, e.h));
  return { x: centerX(e) - size / 2, y: centerY(e) - size / 2, w: size, h: size };
}

function moveTo(e: Entity, r: Rect): void {
  e.x = r.x;
  e.y = r.y;
  e.w = r.w;
  e.h = r.h;
}
