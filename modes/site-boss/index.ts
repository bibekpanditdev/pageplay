import {
  ATTACKS,
  type AttackName,
  type Entity,
  type GameContext,
  type ModeDefinition,
  centerX,
  centerY,
  face,
  healthBar,
} from '../../src/api';

const CELL = 9;
const COLUMNS = 16;
const ROWS = 13;

interface Cell {
  x: number;
  y: number;
  shade: number;
}

const mode: ModeDefinition = {
  id: 'site-boss',
  name: 'Site Boss',
  description: "A boss made from this site's icon and colours. Every site has its own.",
  record: 'time',
  winOnCoins: false,
  daily: true,

  create() {
    let boss: Entity | null = null;
    let body: Cell[] = [];
    let attacks: AttackName[] = [];
    let wait = 2.2;
    let next = 0;
    let hurtFlash = 0;
    let ending = -1;
    // Its path, different for every site.
    let paceX = 1;
    let paceY = 1;

    function draw(g: CanvasRenderingContext2D, e: Entity, game: GameContext) {
      const { colors, icon } = game.page;
      const wobble = game.reducedMotion ? 0 : Math.sin(game.time * 5) * 2;
      g.save();
      g.translate(e.x, e.y + wobble);
      g.fillStyle = '#17132b';
      for (const c of body) g.fillRect(c.x * CELL - 3, c.y * CELL - 3, CELL + 6, CELL + 6);
      for (const c of body) {
        g.fillStyle = hurtFlash > 0 ? '#fff' : colors[c.shade % colors.length];
        g.fillRect(c.x * CELL, c.y * CELL, CELL, CELL);
        g.fillStyle = 'rgb(255 255 255 / 0.18)';
        g.fillRect(c.x * CELL, c.y * CELL, CELL, 3);
      }
      const middle = (COLUMNS * CELL) / 2;
      if (icon) {
        // The icon sits on its chest like a badge.
        g.fillStyle = '#17132b';
        g.fillRect(middle - 20, ROWS * CELL - 46, 40, 40);
        g.fillStyle = '#fff';
        g.fillRect(middle - 17, ROWS * CELL - 43, 34, 34);
        g.drawImage(icon, middle - 16, ROWS * CELL - 42, 32, 32);
      }
      face(g, middle, 36, 58, game.time);
      g.restore();
    }

    return {
      init(game) {
        body = makeBody(game);
        const names = Object.keys(ATTACKS) as AttackName[];
        attacks = Array.from({ length: 5 }, () => names[Math.floor(game.random() * names.length)]);
        paceX = 0.5 + game.random() * 0.4;
        paceY = 0.9 + game.random() * 0.7;

        const { view } = game;
        const w = COLUMNS * CELL;
        boss = game.spawn({
          kind: 'boss',
          role: 'site-boss',
          x: view.x + (view.w - w) / 2,
          y: view.y - 140,
          w,
          h: ROWS * CELL,
          hp: 60,
          hitInset: 8,
          draw,
        });
        game.banner('The site fights back!');
      },

      update(game, dt) {
        if (!boss) return;
        const { view } = game;
        hurtFlash -= dt;
        if (ending >= 0) {
          ending += dt;
          if (ending > 1) game.win();
          return;
        }
        const t = game.time;
        const x = view.x + view.w / 2 + Math.sin(t * paceX) * (view.w / 2 - 100) - boss.w / 2;
        const y = view.y + view.h * 0.26 + Math.sin(t * paceY) * view.h * 0.12 - boss.h / 2;
        // Glides in from above, then follows its path.
        boss.x += (x - boss.x) * Math.min(1, dt * 3);
        boss.y += (y - boss.y) * Math.min(1, dt * 3);

        wait -= dt * game.rules.danger * (boss.hp < boss.maxHp / 2 ? 1.4 : 1);
        if (wait <= 0) {
          ATTACKS[attacks[next++ % attacks.length]](game, centerX(boss), centerY(boss));
          wait = 1.7;
        }
      },

      // The boss is hidden from the shots once it is beaten, so this runs once at 0 hp.
      onHit(game, { target }) {
        if (target === 'player' || target !== boss) return;
        hurtFlash = 0.07;
        game.addScore(15);
        if (boss.hp > 0) return;
        ending = 0;
        boss.gone = true;
        for (const s of game.shots) s.life = 0;
        game.addScore(1500, centerX(boss), centerY(boss));
        game.sound('break');
        game.shake(14);
        for (const c of body) {
          const color = game.page.colors[c.shade % game.page.colors.length];
          game.particles.burst(boss.x + c.x * CELL, boss.y + c.y * CELL, {
            count: 1,
            color,
            speed: 380,
            life: 1.1,
            size: CELL,
          });
        }
      },

      render(game, g) {
        if (!boss || boss.gone) return;
        const w = Math.min(360, game.view.w * 0.4);
        healthBar(g, game.view.x + (game.view.w - w) / 2, game.view.y + 14, w, boss);
      },
    };
  },
};

/** A mirrored body, built from the page's random numbers. The middle is always filled. */
function makeBody(game: GameContext): Cell[] {
  const cells: Cell[] = [];
  const half = COLUMNS / 2;
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < half; x++) {
      const dx = (half - 0.5 - x) / half;
      const dy = Math.abs(y - (ROWS - 1) / 2) / (ROWS / 2);
      const fill = dx * dx + dy * dy < 0.45 || game.random() > dx * 0.75 + dy * 0.35;
      const shade = game.random() < 0.68 ? 0 : 1 + Math.floor(game.random() * 2);
      if (fill) cells.push({ x, y, shade }, { x: COLUMNS - 1 - x, y, shade });
    }
  }
  return cells;
}

export default mode;
