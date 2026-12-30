import { centerX, centerY } from './math';
import type { GameContext } from './types';

type Attack = (game: GameContext, x: number, y: number) => void;

/** Shot patterns that any boss can use. `x` and `y` are where the shots start. */
export const ATTACKS = {
  /** Three shots at the player. */
  aimed(game, x, y) {
    const p = game.player;
    const angle = Math.atan2(centerY(p) - y, centerX(p) - x);
    for (const spread of [-0.16, 0, 0.16]) fly(game, x, y, angle + spread, 270);
  },
  /** A ring of slow shots with one gap to slip through. */
  ring(game, x, y) {
    const count = 14;
    const gap = Math.floor(game.random() * count);
    for (let i = 0; i < count; i++) {
      if (i !== gap && i !== (gap + 1) % count) fly(game, x, y, (i / count) * Math.PI * 2, 175);
    }
  },
  /** Shots that fall from the top of the screen. */
  rain(game) {
    const { view } = game;
    const columns = Math.max(4, Math.round(view.w / 170));
    const safe = Math.floor(game.random() * columns);
    for (let i = 0; i < columns; i++) {
      if (i === safe) continue;
      const x = view.x + ((i + 0.5) / columns) * view.w + (game.random() - 0.5) * 50;
      game.shoot({ x, y: view.y + 2, vx: 0, vy: 230 * pace(game), color: '#ffd23f', r: 6 });
    }
  },
  /** Two waves along the ground. Jump over them. */
  wave(game, x) {
    const y = game.view.y + game.view.h - 10;
    for (const side of [-1, 1]) {
      game.shoot({ x, y, vx: side * 260 * pace(game), vy: 0, r: 9, color: '#ff9a3c' });
    }
  },
} satisfies Record<string, Attack>;

export type AttackName = keyof typeof ATTACKS;

/** Danger changes the speed only a little, because it already changes how often a boss attacks. */
const pace = (game: GameContext) => 0.75 + game.rules.danger * 0.25;

function fly(game: GameContext, x: number, y: number, angle: number, speed: number): void {
  const v = speed * pace(game);
  game.shoot({ x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v });
}
