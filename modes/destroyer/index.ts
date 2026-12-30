import { type Entity, type ModeDefinition, centerX, centerY, contains } from '../../src/api';

const HP: Record<string, number> = { card: 4, image: 3, post: 5 };
const RESTORE_AFTER = 1.2;

const mode: ModeDefinition = {
  id: 'destroyer',
  name: 'Destroyer',
  description: 'Shoot the page to pieces. Then watch it put itself back together.',
  record: 'time',
  winOnCoins: false,
  daily: true,

  create() {
    let ending = -1;
    let broken = 0;

    const left = (list: readonly Entity[]) => list.filter((e) => e.kind === 'block' && !e.gone);

    return {
      // Everything on the page becomes something to break.
      mapEntity(_game, e) {
        if (e.kind === 'boss') return false;
        if (e.kind === 'coin') e.solid = 'none';
        else if (e.kind !== 'block') e.solid = 'top';
        e.kind = 'block';
        e.hp = e.maxHp = HP[e.role] ?? 2;
        return true;
      },

      init(game) {
        if (left(game.entities).length) game.banner('Break everything!');
        else game.lose('There is nothing to break here');
      },

      update(game, dt) {
        if (ending < 0) {
          if (broken && !left(game.entities).length) {
            ending = 0;
            game.banner('Page destroyed!');
            game.shake(12);
          }
          return;
        }
        const before = ending;
        ending += dt;
        if (before < RESTORE_AFTER && ending >= RESTORE_AFTER) {
          game.banner('...and back together');
          game.debris.restore();
        }
        if (ending > RESTORE_AFTER + 1.4) game.win();
      },

      onHit(game, { target }) {
        if (target === 'player' || target.hp > 0) return;
        broken++;
        // What was inside goes with it: links in a paragraph, a picture in a card.
        const inside = left(game.entities).filter(
          (e) => e !== target && contains(target, centerX(e), centerY(e)),
        );
        for (const e of inside) e.gone = true;
        broken += inside.length;
        if (inside.length) game.addScore(50 * inside.length);
      },

      render(game, g) {
        const total = broken + left(game.entities).length;
        const { view } = game;
        const w = Math.min(320, view.w * 0.4);
        const x = view.x + (view.w - w) / 2;
        g.fillStyle = '#17132b';
        g.fillRect(x, view.y + 14, w, 14);
        g.fillStyle = '#ff9a3c';
        g.fillRect(x + 3, view.y + 17, (w - 6) * (broken / Math.max(1, total)), 8);
      },
    };
  },
};

export default mode;
