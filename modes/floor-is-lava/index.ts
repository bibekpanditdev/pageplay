import { type ModeDefinition, clamp } from '../../src/api';

const SCREENS = 2;
/** Lava speed in pixels per second: at the start, and what every second adds. */
const START_SPEED = 26;
const SPEED_UP = 0.55;
const MAX_SPEED = 95;

const mode: ModeDefinition = {
  id: 'floor-is-lava',
  name: 'Floor is Lava',
  description: 'Lava rises from below. Climb the page to the flag before it catches you.',
  record: 'time',
  winOnCoins: false,
  daily: true,
  scanMargin: 900,

  create() {
    let lava = 0;
    let goal = 0;
    let climbed = 0;
    let startY = 0;

    return {
      init(game) {
        const { view, player } = game;
        // Go down first, so there is a page to climb. The browser stops at the end of the page.
        game.scrollTo(view.y + view.h * SCREENS);
        goal = Math.max(0, view.y - view.h * SCREENS) + 70;
        player.y = view.y + view.h - player.h;
        startY = player.y;
        lava = view.y + view.h + 110;
        game.ceiling = false;
        game.banner('Climb!');
      },

      update(game, dt) {
        const { view, player } = game;
        const speed = Math.min(MAX_SPEED, START_SPEED + game.time * SPEED_UP) * game.rules.danger;
        lava -= speed * dt;
        // Never let it fall so far behind that it stops being a threat.
        lava = Math.min(lava, player.y + view.h * 0.95);
        if (lava < view.y + view.h) game.floor = false;

        // The page follows the player up, never down.
        const top = Math.max(goal - 70, player.y - view.h * 0.5);
        if (top < view.y - 1) {
          game.scrollTo(top);
          game.floor = false;
        }

        const height = Math.floor((startY - player.y) / 50);
        if (height > climbed) {
          game.addScore((height - climbed) * 10);
          climbed = height;
        }

        if (player.y + player.h > lava) {
          game.hurt();
          player.launch(1000, 1);
          player.y = lava - player.h;
          game.particles.burst(player.x + 10, lava, { count: 24, color: '#ffd23f', speed: 320, life: 0.7 });
        }
        if (Math.random() < dt * 14) {
          const x = view.x + Math.random() * view.w;
          game.particles.burst(x, lava, { count: 1, color: '#ffb347', speed: 160, life: 1, gravity: -60 });
        }
        if (player.y + player.h < goal) {
          game.addScore(1000);
          game.win();
        }
      },

      render(game, g) {
        const { view } = game;
        const right = view.x + view.w;

        const size = 12;
        for (let x = view.x, i = 0; x < right; x += size, i++) {
          for (const row of [0, 1]) {
            g.fillStyle = (i + row) % 2 ? '#fff' : '#17132b';
            g.fillRect(x, goal - size * 2 + row * size, size, size);
          }
        }

        const bottom = view.y + view.h;
        if (lava > bottom + 20) return;
        const move = game.reducedMotion ? 0 : game.time;
        const wave = (x: number) =>
          Math.round((Math.sin(x / 46 + move * 2.2) * 6 + Math.sin(x / 19 - move * 3) * 3) / 3) * 3;
        for (const [depth, color] of [
          [0, '#fff6cf'],
          [5, '#ffb347'],
          [16, '#ff6a2b'],
          [44, '#c8281e'],
        ] as const) {
          g.globalAlpha = depth ? 0.9 : 1;
          g.fillStyle = color;
          for (let x = view.x; x < right; x += 8) {
            const y = lava + depth + wave(x + depth * 9) * clamp(1 + depth / 20, 1, 2);
            if (y < bottom) g.fillRect(x, y, 8, bottom - y);
          }
        }
        g.globalAlpha = 1;
      },
    };
  },
};

export default mode;
