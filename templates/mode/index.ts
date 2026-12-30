import { type ModeDefinition, centerX } from '../../src/api';

const GOAL = 5;

const mode: ModeDefinition = {
  id: 'template-mode',
  name: 'Template Mode',
  description: 'Catch five falling hearts before time runs out.',
  record: 'time',
  winOnCoins: false,

  create() {
    // State of one run. `create` is called again for every run, so it always starts fresh.
    let caught = 0;
    let nextHeart = 0;

    return {
      init(game) {
        game.banner(`Catch ${GOAL} hearts!`);
      },

      // 120 times per second. Move things and decide who wins.
      update(game, dt) {
        nextHeart -= dt;
        if (nextHeart <= 0) {
          nextHeart = 1.5;
          const x = game.view.x + 40 + game.random() * (game.view.w - 80);
          game.spawn({ kind: 'powerup', role: 'heart', x, y: game.view.y, w: 24, h: 24 });
        }
        for (const e of [...game.entities]) {
          if (e.role !== 'heart' || e.gone) continue;
          e.y += 160 * game.rules.danger * dt;
          if (e.y > game.view.y + game.view.h) game.remove(e);
        }
        if (game.time > 45) game.lose('Time is up');
      },

      // Every frame. Draw extras here, in page coordinates.
      render(game, g) {
        const p = game.player;
        g.fillStyle = '#ff7a90';
        g.fillRect(centerX(p) - 20, p.y - 14, 40 * (caught / GOAL), 4);
      },

      // The player touched a coin, power-up or portal.
      onCollect(game, entity) {
        if (entity.role !== 'heart') return;
        caught++;
        game.addScore(100, centerX(entity), entity.y);
        if (caught === GOAL) game.win();
      },

      // A shot hit something, or the player was hurt.
      onHit(game, hit) {
        if (hit.target !== 'player') game.addScore(10, hit.x, hit.y);
      },

      // The run is over. Undo anything you started outside the game, such as timers.
      destroy() {},
    };
  },
};

export default mode;
