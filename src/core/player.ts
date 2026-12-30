import type { Entity, Rect, Rules } from './types';
import { clamp, overlaps } from './math';

/** All movement numbers in one place. Pixels and seconds. */
export const TUNING = {
  runSpeed: 300,
  groundAccel: 2600,
  airAccel: 1800,
  friction: 2800,
  gravity: 1750,
  maxFall: 820,
  jumpSpeed: 640,
  airJumpSpeed: 560,
  /** Letting go of jump early multiplies the upward speed by this. */
  jumpCut: 0.45,
  /** You can still jump this long after walking off an edge. */
  coyote: 0.1,
  /** A jump pressed this long before landing still counts. */
  buffer: 0.12,
  wallSlide: 95,
  wallJumpX: 330,
  /** Steering is weak for this long after a wall jump, so it leaves the wall. */
  wallLock: 0.14,
  dropTime: 0.18,
  bounceSpeed: 930,
};

export interface PlayerInput {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jump: boolean;
  fire: boolean;
  /** Where the mouse is aiming, in world coordinates, while its button is down. */
  aim: { x: number; y: number } | null;
}

export const NO_INPUT: PlayerInput = {
  left: false,
  right: false,
  up: false,
  down: false,
  jump: false,
  fire: false,
  aim: null,
};

export interface Bounds {
  view: Rect;
  floor: boolean;
  ceiling: boolean;
}

/** Things that happened in one step, for sounds and effects. */
export interface PlayerEvents {
  jumped: boolean;
  airJumped: boolean;
  landed: boolean;
  bounced: Entity | null;
  headHit: Entity | null;
}

export class Player implements Rect {
  x = 0;
  y = 0;
  readonly w = 20;
  readonly h = 27;
  vx = 0;
  vy = 0;
  facing: 1 | -1 = 1;
  grounded = false;
  /** Side of the wall being slid on: -1 left, 1 right, 0 none. */
  wall: -1 | 0 | 1 = 0;
  hp = 3;
  maxHp = 3;
  /** Seconds of protection left after being hurt. */
  invulnerable = 0;
  /** The entity under the player's feet. */
  standingOn: Entity | null = null;

  private jumpsLeft = 0;
  private coyote = 0;
  private buffer = 0;
  private dropping = 0;
  private wallLock = 0;
  private jumpWasDown = false;
  /** Going up from a jump, so letting go cuts it short. A bounce is never cut. */
  private rising = false;
  private rideX = 0;
  private rideY = 0;

  /** Throws the player up. Gives the air jumps back. */
  launch(speed: number, jumps = 1): void {
    this.vy = -speed;
    this.grounded = false;
    this.standingOn = null;
    this.coyote = 0;
    this.jumpsLeft = jumps;
    this.rising = false;
  }

  step(
    dt: number,
    input: PlayerInput,
    entities: readonly Entity[],
    bounds: Bounds,
    rules: Rules,
  ): PlayerEvents {
    const events: PlayerEvents = {
      jumped: false,
      airJumped: false,
      landed: false,
      bounced: null,
      headHit: null,
    };
    const t = TUNING;

    // Move along with whatever we stand on.
    const ride = this.standingOn;
    if (ride && !ride.gone && ride.solid !== 'none') {
      this.x += ride.x - this.rideX;
      this.y += ride.y - this.rideY;
    }

    this.coyote = this.grounded ? t.coyote : this.coyote - dt;
    this.dropping -= dt;
    this.wallLock -= dt;
    this.invulnerable -= dt;
    this.buffer = input.jump && !this.jumpWasDown ? t.buffer : this.buffer - dt;

    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const top = t.runSpeed * rules.speed;
    const accel = (this.grounded ? t.groundAccel : t.airAccel) * rules.speed * (this.wallLock > 0 ? 0.25 : 1);
    if (dir) {
      this.facing = dir > 0 ? 1 : -1;
      this.vx = clamp(this.vx + dir * accel * dt, -top, top);
    } else {
      const slow = (this.grounded ? t.friction : t.friction * 0.35) * dt;
      this.vx = Math.abs(this.vx) <= slow ? 0 : this.vx - Math.sign(this.vx) * slow;
    }

    if (this.buffer > 0) this.tryJump(input, rules, events);
    this.jumpWasDown = input.jump;
    if (this.rising && (!input.jump || this.vy >= 0)) {
      if (this.vy < 0) this.vy *= t.jumpCut;
      this.rising = false;
    }

    this.vy = Math.min(this.vy + t.gravity * rules.gravity * dt, t.maxFall);
    const pushing = this.wall !== 0 && dir === this.wall;
    if (pushing && this.vy > t.wallSlide) this.vy = t.wallSlide;

    this.moveX(dt, entities, bounds);
    this.moveY(dt, entities, bounds, events, rules);

    if (this.grounded) this.jumpsLeft = rules.jumps - 1;
    if (this.standingOn) {
      this.rideX = this.standingOn.x;
      this.rideY = this.standingOn.y;
    }
    return events;
  }

  private tryJump(input: PlayerInput, rules: Rules, events: PlayerEvents): void {
    const t = TUNING;
    const speed = Math.sqrt(rules.gravity) * rules.jump;
    if (this.coyote > 0) {
      if (input.down && this.standingOn?.solid === 'top') {
        this.dropping = t.dropTime;
        this.grounded = false;
        this.standingOn = null;
        this.coyote = 0;
        this.buffer = 0;
        return;
      }
      this.vy = -t.jumpSpeed * speed;
    } else if (this.wall !== 0) {
      this.vy = -t.jumpSpeed * speed;
      this.vx = -this.wall * t.wallJumpX * rules.speed;
      this.facing = this.wall === 1 ? -1 : 1;
      this.wallLock = t.wallLock;
      this.jumpsLeft = rules.jumps - 1;
    } else if (this.jumpsLeft > 0) {
      this.jumpsLeft--;
      this.vy = -t.airJumpSpeed * speed;
      events.airJumped = true;
    } else {
      return;
    }
    events.jumped = true;
    this.rising = true;
    this.grounded = false;
    this.standingOn = null;
    this.wall = 0;
    this.coyote = 0;
    this.buffer = 0;
  }

  private moveX(dt: number, entities: readonly Entity[], { view }: Bounds): void {
    this.x += this.vx * dt;
    this.wall = 0;
    for (const e of entities) {
      if (e.gone || e.solid !== 'full' || !overlaps(this, e)) continue;
      const fromLeft = this.x + this.w / 2 < e.x + e.w / 2;
      this.x = fromLeft ? e.x - this.w : e.x + e.w;
      if (fromLeft === this.vx > 0) this.vx = 0;
      this.wall = fromLeft ? 1 : -1;
    }
    const right = view.x + view.w - this.w;
    if (this.x <= view.x) this.wall = -1;
    if (this.x >= right) this.wall = 1;
    if (this.x < view.x || this.x > right) {
      this.x = clamp(this.x, view.x, right);
      this.vx = 0;
    }
    if (this.wall === 0) this.wall = this.touchingWall(entities);
  }

  /** After being pushed out of a wall we no longer overlap it, so look one pixel to each side. */
  private touchingWall(entities: readonly Entity[]): -1 | 0 | 1 {
    for (const side of [-1, 1] as const) {
      const probe = { x: this.x + side, y: this.y + 4, w: this.w, h: this.h - 8 };
      if (entities.some((e) => !e.gone && e.solid === 'full' && overlaps(probe, e))) return side;
    }
    return 0;
  }

  private moveY(
    dt: number,
    entities: readonly Entity[],
    { view, floor, ceiling }: Bounds,
    events: PlayerEvents,
    rules: Rules,
  ): void {
    const feetBefore = this.y + this.h;
    const fallSpeed = this.vy;
    const wasGrounded = this.grounded;
    this.y += this.vy * dt;
    this.grounded = false;
    this.standingOn = null;

    for (const e of entities) {
      if (e.gone || e.solid === 'none' || !overlaps(this, e)) continue;
      const fromAbove = this.vy >= 0 && feetBefore <= e.y + 2;
      if (e.solid === 'top' && (!fromAbove || this.dropping > 0)) continue;
      if (fromAbove || (e.solid === 'full' && this.y + this.h / 2 < e.y + e.h / 2)) {
        this.y = e.y - this.h;
        if (e.kind === 'bounce') {
          events.bounced = e;
          this.launch(TUNING.bounceSpeed * Math.sqrt(rules.gravity), rules.jumps - 1);
          return;
        }
        this.land(e);
      } else {
        this.y = e.y + e.h;
        if (this.vy < 0) events.headHit = e;
        this.vy = Math.max(this.vy, 0);
      }
    }

    const bottom = view.y + view.h - this.h;
    if (floor && this.y >= bottom) {
      this.y = bottom;
      this.land(null);
    }
    if (ceiling && this.y < view.y) {
      this.y = view.y;
      this.vy = Math.max(this.vy, 0);
    }
    events.landed = this.grounded && !wasGrounded && fallSpeed > 200;
  }

  private land(on: Entity | null): void {
    this.vy = 0;
    this.grounded = true;
    this.standingOn = on;
  }
}
