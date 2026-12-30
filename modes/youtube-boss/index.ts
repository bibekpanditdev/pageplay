import {
  ATTACKS,
  type AttackName,
  type BeatSource,
  type Entity,
  type GameContext,
  type ModeDefinition,
  centerX,
  centerY,
  clamp,
  contains,
  face,
  healthBar,
  ledge,
  listenToVideo,
} from '../../src/api';

const PATTERN: AttackName[] = ['aimed', 'aimed', 'ring', 'wave', 'aimed', 'rain'];
/** Seconds between attacks when the sound of the video cannot be used. */
const TIMED_RHYTHM = [1.6, 1.6, 0.8, 1.6, 0.8];
const MAX_CRACKS = 50;
const CART = { w: 130, h: 12, speed: 130 };

/** Positions are fractions of the video, so cracks stay in place when the player is resized. */
interface Crack {
  x: number;
  y: number;
  /** Each branch is a list of x, y offsets in pixels. */
  branches: number[][];
}
interface Fall {
  since: number;
  homeY: number;
}

const mode: ModeDefinition = {
  id: 'youtube-boss',
  name: 'YouTube Boss',
  description: 'The video is the boss and attacks on the beat. Crack it before it gets you.',
  record: 'time',
  winOnCoins: false,

  create() {
    let boss: Entity | null = null;
    let track: Entity | null = null;
    let cart: Entity | null = null;
    let cartDir = 1;
    let ears: BeatSource | null = null;
    let attackCount = 0;
    let wait = 2.5;
    let beatsSinceAttack = 0;
    let flash = 0;
    let resting = false;
    let ending = -1;
    const cracks: Crack[] = [];
    const falls = new Map<Entity, Fall>();
    const enemyWait = new Map<Entity, number>();

    function attack(game: GameContext, b: Entity) {
      const name = PATTERN[attackCount++ % PATTERN.length];
      ATTACKS[name](
        game,
        centerX(b),
        clamp(b.y + b.h * 0.42, game.view.y + 20, game.view.y + game.view.h - 40),
      );
      flash = 0.2;
    }

    /** On the beat if the video can be heard, otherwise on a fixed rhythm. */
    function decideAttack(game: GameContext, b: Entity, dt: number) {
      const rage = b.hp < b.maxHp * 0.4 ? 1.35 : 1;
      const hurry = game.rules.danger * rage;
      wait -= dt * hurry;
      const beat = ears?.beat() ?? false;
      if (ears?.live) {
        if (beat) beatsSinceAttack++;
        if (beat && beatsSinceAttack >= 2 && wait <= 0) {
          attack(game, b);
          beatsSinceAttack = 0;
          wait = 0.8;
        }
      } else if (wait <= 0) {
        attack(game, b);
        wait = TIMED_RHYTHM[attackCount % TIMED_RHYTHM.length];
      }
    }

    function moveCart(b: Entity, dt: number) {
      if (!cart) return;
      const line = track && !track.gone ? track : { x: b.x + 12, y: b.y + b.h - 30, w: b.w - 24 };
      cart.w = Math.min(CART.w, line.w / 3);
      cart.x += cartDir * CART.speed * dt;
      if (cart.x <= line.x) cartDir = 1;
      if (cart.x + cart.w >= line.x + line.w) cartDir = -1;
      cart.x = clamp(cart.x, line.x, line.x + line.w - cart.w);
      cart.y = line.y - 4;
    }

    /** Comments shake when stood on, fall, and come back a little later. */
    function dropComments(game: GameContext, dt: number) {
      const on = game.player.standingOn;
      if (on?.role === 'comment' && !falls.has(on)) falls.set(on, { since: 0, homeY: on.y });
      for (const [e, fall] of falls) {
        fall.since += dt;
        if (fall.since > 0.55) {
          e.detached = true;
          e.y += (fall.since - 0.55) * 900 * dt;
        }
        if (fall.since > 3.5) {
          e.y = fall.homeY;
          e.detached = false;
          falls.delete(e);
        }
      }
    }

    function thumbnailsShoot(game: GameContext, dt: number) {
      for (const e of game.entities) {
        if (e.role !== 'thumbnail' || e.gone || !contains(game.view, centerX(e), centerY(e))) continue;
        const left = (enemyWait.get(e) ?? 2 + game.random() * 5) - dt * game.rules.danger;
        enemyWait.set(e, left > 0 ? left : 4 + game.random() * 4);
        if (left > 0) continue;
        const p = game.player;
        const angle = Math.atan2(centerY(p) - centerY(e), centerX(p) - centerX(e));
        game.shoot({ x: centerX(e), y: centerY(e), vx: Math.cos(angle) * 210, vy: Math.sin(angle) * 210 });
      }
    }

    return {
      mapEntity(_game, e) {
        if (e.role === 'video') {
          if (boss && !boss.gone) return false;
          boss = e;
          e.hp = e.maxHp = 80;
          e.hitInset = 30;
          e.draw = () => {};
        } else if (e.role === 'progress') {
          track = e;
          e.solid = 'none';
          e.draw = () => {};
        } else if (e.role === 'thumbnail') {
          e.solid = 'top';
          e.hp = e.maxHp = 3;
        } else if (e.role === 'comment') {
          e.draw = drawComment;
        }
        return true;
      },

      init(game) {
        if (!boss) {
          game.lose('There is no video on this page');
          return;
        }
        cart = game.spawn({
          kind: 'platform',
          role: 'cart',
          x: boss.x,
          y: boss.y + boss.h,
          w: CART.w,
          h: CART.h,
        });
        cart.draw = (g, e) => {
          g.fillStyle = '#17132b';
          g.fillRect(e.x - 2, e.y - 2, e.w + 4, e.h + 4);
          g.fillStyle = '#ff0033';
          g.fillRect(e.x, e.y, e.w, e.h);
          g.fillStyle = '#fff';
          g.fillRect(e.x, e.y, e.w, 3);
        };
        ears = listenToVideo(boss.el);
        game.banner('Break the video!');
      },

      update(game, dt) {
        flash -= dt;
        const b = boss;
        if (!b) return;
        if (ending >= 0) {
          // The video has shattered. Put it back together, then finish.
          const before = ending;
          ending += dt;
          if (before < 1.3 && ending >= 1.3) game.debris.restore();
          if (ending > 2.6) game.win();
          return;
        }
        if (b.gone) {
          game.lose('The video left the page');
          return;
        }

        const ad = game.page.adPlaying();
        if (ad !== resting) {
          resting = ad;
          if (ad) game.banner('Ad break: the boss is resting', 3);
        }
        // An advert is never a target: shots pass through and nothing is drawn over it.
        b.hitInset = ad ? Infinity : 30;
        if (!ad) decideAttack(game, b, dt);

        moveCart(b, dt);
        dropComments(game, dt);
        thumbnailsShoot(game, dt);
      },

      onHit(game, { target, x, y }) {
        const b = boss;
        if (!b || target === 'player') return;
        if (target === b) {
          game.addScore(10);
          // One crack per spot. Many shots at the same place would only make a tangle.
          const near = cracks.some((c) => Math.hypot(b.x + c.x * b.w - x, b.y + c.y * b.h - y) < 45);
          if (!near && cracks.length < MAX_CRACKS) cracks.push(makeCrack(game, b, x, y));
          if (b.hp <= 0) {
            for (const s of game.shots) s.life = 0;
            game.addScore(2000, centerX(b), centerY(b));
            game.shake(14);
            game.shatter(b, x, y);
            game.banner('Boss defeated!');
            ending = 0;
          }
        } else if (target.role === 'thumbnail' && target.hp <= 0) {
          // A beaten thumbnail takes some of the boss with it, but never the last bit.
          b.hp = Math.max(1, b.hp - 5);
          game.particles.popup('Boss -5', centerX(target), target.y, '#ff4d6d');
        }
      },

      render(game, g) {
        const b = boss;
        if (!b || b.gone || resting) return;
        g.save();
        g.beginPath();
        g.rect(b.x, b.y, b.w, b.h);
        g.clip();
        for (const c of cracks) drawCrack(g, b, c);
        if (flash > 0 && !game.reducedMotion) {
          g.fillStyle = `rgb(255 77 109 / ${flash})`;
          g.fillRect(b.x, b.y, b.w, b.h);
        }
        g.restore();

        const top = Math.max(b.y, game.view.y);
        const pulse = flash > 0 ? 1.15 : 1;
        face(g, centerX(b), top + b.h * 0.42, Math.min(b.h * 0.34, 150) * pulse, game.time);
        const w = Math.min(420, b.w * 0.7);
        healthBar(g, centerX(b) - w / 2, top + 14, w, b);
      },

      destroy() {
        ears?.stop();
      },
    };

    function drawComment(g: CanvasRenderingContext2D, e: Entity, game: GameContext) {
      const fall = falls.get(e);
      const x = fall && fall.since < 0.55 && !game.reducedMotion ? e.x + Math.sin(game.time * 70) * 2 : e.x;
      if (fall) {
        g.fillStyle = 'rgb(90 209 255 / 0.25)';
        g.fillRect(x, e.y, e.w, e.h);
      }
      ledge(g, { ...e, x }, fall ? '#ff9a3c' : '#c89bff');
    }
  },
};

function makeCrack(game: GameContext, b: Entity, x: number, y: number): Crack {
  const branches: number[][] = [];
  const count = 5 + Math.floor(game.random() * 4);
  const reach = b.h * (0.1 + game.random() * 0.16);
  for (let i = 0; i < count; i++) {
    let angle = (i / count) * Math.PI * 2 + game.random() * 0.8;
    let px = 0;
    let py = 0;
    const branch = [0, 0];
    for (let j = 0; j < 4; j++) {
      angle += (game.random() - 0.5) * 0.9;
      px += (Math.cos(angle) * reach) / 4;
      py += (Math.sin(angle) * reach) / 4;
      branch.push(px, py);
    }
    branches.push(branch);
  }
  return { x: (x - b.x) / b.w, y: (y - b.y) / b.h, branches };
}

function drawCrack(g: CanvasRenderingContext2D, b: Entity, c: Crack): void {
  const x = b.x + c.x * b.w;
  const y = b.y + c.y * b.h;
  for (const [shift, color, width] of [
    [1.5, 'rgb(0 0 0 / 0.55)', 3],
    [0, 'rgb(255 255 255 / 0.9)', 1.5],
  ] as const) {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.beginPath();
    for (const line of c.branches) {
      g.moveTo(x + shift, y + shift);
      for (let i = 2; i < line.length; i += 2) g.lineTo(x + line[i] + shift, y + line[i + 1] + shift);
    }
    // A ring that ties the branches together, like real glass.
    for (const [i, line] of c.branches.entries()) {
      if (i === 0) g.moveTo(x + line[4] + shift, y + line[5] + shift);
      else g.lineTo(x + line[4] + shift, y + line[5] + shift);
    }
    g.stroke();
  }
}

export default mode;
