# Game modes

A game mode is one folder in `modes/` with an `index.ts` that exports a `ModeDefinition`. There is nothing to register. The build, the menu, the playground and the shared tests find the folder by themselves.

```
npm run new-mode gem-hunt
npm run dev
```

The first command creates `modes/gem-hunt/` with a small working game and its test. The second opens the playground, where you can pick it.

## The definition

```ts
import type { ModeDefinition } from '../../src/api';

const mode: ModeDefinition = {
  id: 'gem-hunt', // must match the folder name
  name: 'Gem Hunt',
  description: 'One sentence for the menu, with a full stop.',
  record: 'time', // 'time': faster is better, only when won. 'score': higher is better.
  create() {
    let found = 0; // state of one run lives here
    return {
      init(game) {},
      update(game, dt) {},
    };
  },
};

export default mode;
```

| Optional field | Meaning                                                                                |
| -------------- | -------------------------------------------------------------------------------------- |
| `winOnCoins`   | Win when every coin seen so far is collected. Default `true`.                          |
| `daily`        | The daily challenge may pick this mode. Only set it if the mode is fun on every page.  |
| `scanMargin`   | Also scan this many pixels above and below the screen. For modes that scroll the page. |

## The hooks

| Hook                      | When                                          | Use it for                                                   |
| ------------------------- | --------------------------------------------- | ------------------------------------------------------------ |
| `init(game)`              | Once, after the first scan                    | Spawning things, a start banner                              |
| `update(game, dt)`        | 120 times per second, before the player moves | Movement, timers, attacks, winning and losing                |
| `render(game, g)`         | Every frame, above the entities               | Extra drawing. Do not change the game here.                  |
| `onCollect(game, entity)` | The player touched a coin, power-up or portal | Points, effects                                              |
| `onHit(game, hit)`        | A shot hit an entity, or the player was hurt  | Reactions. `hit.target` is an entity or `'player'`.          |
| `destroy(game)`           | Once, however the run ends                    | Stopping timers or audio that you started yourself           |
| `background(game, g)`     | Every frame, below the entities               | A backdrop                                                   |
| `mapEntity(game, entity)` | Once for each new page entity                 | Changing what it is in your mode. Return `false` to drop it. |

`init` and `update` are required. The rest is optional.

## Entities

The scanner turns the page into entities. All positions are page pixels, and `y` grows downwards.

| On the page         | `kind`     | `role`                | What the core game does with it        |
| ------------------- | ---------- | --------------------- | -------------------------------------- |
| Text                | `platform` | `text`                | Stand on it, jump up through it        |
| Card, article       | `platform` | `card`                | The same                               |
| Form field          | `platform` | `field`               | The same. Its value is never read.     |
| Link                | `coin`     | `link`                | Collect it: 100 points times the combo |
| Image               | `block`    | `image`               | Solid, breaks after 3 hits             |
| Button              | `bounce`   | `button`              | Throws the player up                   |
| Video               | `boss`     | `video`               | Nothing until a mode gives it `hp`     |
| From a site adapter | any        | `thumbnail`, `post` … | See [adapters.md](adapters.md)         |

Useful fields:

- `solid`: `'none'`, `'top'` or `'full'`.
- `hp`: 0 means shots pass through. `hitInset` makes the target smaller for shots.
- `gone`: collected, broken or defeated. Skip these when you loop over `game.entities`.
- `detached`: set it to `true` before you move a page entity. Otherwise the next rescan moves it back.
- `draw`: your own look for this entity.
- `el`: the page element. Look, but never change it.

## The `game` object

| Group    | Members                                                                                                           |
| -------- | ----------------------------------------------------------------------------------------------------------------- |
| World    | `player`, `entities`, `shots`, `view`, `time`, `page`, `rules`                                                    |
| Score    | `score`, `combo`, `addScore(points, x?, y?)`, `win()`, `lose(reason)`                                             |
| Entities | `spawn({ kind, x, y, w, h, ... })`, `remove(entity)`, `damage(entity, amount, x, y)`, `shatter(entity)`           |
| Fighting | `shoot({ x, y, vx, vy })`, `hurt()`, `heal()`                                                                     |
| Effects  | `particles.burst(x, y, options)`, `particles.popup(text, x, y)`, `shake(strength)`, `sound(name)`, `banner(text)` |
| Camera   | `scrollTo(y)`, `freeCamera`, `floor`, `ceiling`                                                                   |
| Random   | `random()`                                                                                                        |

Every field is explained in [`src/core/types.ts`](../src/core/types.ts), and your editor shows it as you type. Import only from `src/api`. It also has small helpers: `centerX`, `centerY`, `clamp`, `overlaps`, `contains`, `drawSprite`, `drawEntity`, `ledge`, `face` and `healthBar`.

## Rules every mode follows

1. **Never touch the page.** Do not change, click, focus or submit anything. To break an element, call `game.shatter(entity)`. It paints over the original on our canvas.
2. **Leave adverts alone.** The scanner skips them. While `game.page.adPlaying()` is true, do not attack or cover the player.
3. **No network, no page text on screen or in storage.**
4. **Use `game.random()`**, not `Math.random()`, for anything that changes the level. Ghosts and the daily challenge depend on it. Particles are fine either way.
5. **Multiply by `game.rules.danger`** where your mode decides how fast or how often something attacks. That makes the difficulty setting work.
6. **Respect `game.reducedMotion`** if you draw flashes or large movement. `shake` and `particles` already do.

## Testing

`src/testing.ts` runs a mode without a browser:

```ts
import { expect, test } from 'vitest';
import { advance, startTestGame } from '../../src/testing';
import mode from '.';

test('running right collects the coin', () => {
  const game = startTestGame(mode);
  advance(game, 2, { right: true });
  expect(game.coins).toBe(1);
});
```

`npm test` also plays every mode for a few seconds on a normal and on an empty page, and fails if something throws.
