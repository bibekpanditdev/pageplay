import { type ModeDefinition, centerX, centerY, contains } from '../../src/api';

const mode: ModeDefinition = {
  id: 'coin-rush',
  name: 'Coin Rush',
  description: 'Every link is a coin. Collect them all as fast as you can.',
  record: 'time',
  daily: true,

  create() {
    return {
      init(game) {
        const coins = game.entities.filter((e) => e.kind === 'coin').length;
        game.banner(coins ? `Collect ${coins} coins!` : 'No links here. Scroll to find some.', 2.5);
      },

      update() {
        // The core game collects coins and wins when none are left.
      },

      render(game, g) {
        // Scrolling can leave coins behind. Point to them when none are on screen.
        const left = game.entities.filter((e) => e.kind === 'coin' && !e.gone);
        const { view } = game;
        if (!left.length || left.some((e) => contains(view, centerX(e), centerY(e)))) return;
        const above = left[0].y < view.y;
        g.font = 'bold 18px ui-monospace, Menlo, Consolas, monospace';
        g.textAlign = 'center';
        g.lineWidth = 6;
        g.strokeStyle = '#17132b';
        g.fillStyle = '#ffd23f';
        const text = above ? '▲ Coins left above: scroll up' : '▼ Coins left below: scroll down';
        const y = above ? view.y + 130 : view.y + view.h - 60;
        g.strokeText(text, view.x + view.w / 2, y);
        g.fillText(text, view.x + view.w / 2, y);
      },
    };
  },
};

export default mode;
