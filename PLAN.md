# Plan

PagePlay turns the page you are looking at into a platform game level. This file records how it is built, what a browser extension cannot do, and the order of work.

## Architecture

```
toolbar click / shortcut
        │
        ▼
src/background.ts ── chrome.scripting.executeScript ──► src/content.ts   (nothing runs in the page before this)
                                                            │
                                                            ▼
                                                    src/core/session.ts   DOM side: overlay, input, scan, loop, menus
                                                       │          │
                                 adapters/* ◄── scanner.ts      world.ts   simulation: no DOM, runs in unit tests
                                                                  │
                                                               modes/*     plugins
```

| Part                     | Job                                                                                    |
| ------------------------ | -------------------------------------------------------------------------------------- |
| `src/config.ts`          | The app name. Everything else derives from it.                                         |
| `src/core/session.ts`    | One run of the extension on one page. Owns every listener and removes all of them.     |
| `src/core/overlay.ts`    | Full-screen canvas in a closed Shadow DOM, in the browser's top layer.                 |
| `src/core/scanner.ts`    | Walks visible elements and returns typed entities.                                     |
| `src/core/world.ts`      | Player, entities, shots, score, combo, win and lose. This is the object modes talk to. |
| `src/core/player.ts`     | Movement: run, jump, double jump, wall slide, coyote time, jump buffer.                |
| `modes/<id>/index.ts`    | One game mode. Found at build time with `import.meta.glob`.                            |
| `adapters/<id>/index.ts` | One site adapter. Found the same way.                                                  |
| `playground/`            | Runs the same session on the local pages in `fixtures/`, without the extension.        |

### Decisions

- **World coordinates are page coordinates.** The camera is the scroll position, so what is drawn lines up with the page. A mode can switch to its own camera.
- **Platforms are solid only from above.** Links usually sit inside text, so a fully solid paragraph would lock its coins away.
- **The page is never edited.** A broken element is hidden by painting its background colour over it on our canvas. Removing the canvas restores the page. The one thing that is changed is the scroll position, and it is put back on exit.
- **"All visible coins" means every link that has been on screen in this run.** Otherwise scrolling to an empty area would win the level.
- **Fixed 120 Hz simulation step.** Physics is the same on every display and in tests.
- **The overlay takes mouse clicks.** A stray click while playing can never reach a link, a like button or a form.

## What an extension cannot do, and what is built instead

| Wanted                             | Limit                                                                                                                    | Closest working version                                                                                                                     |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Break the real page into pieces    | An extension cannot copy rendered page pixels to a canvas without a screenshot permission.                               | On a hit, the element's colours, images and words are redrawn on a small canvas, and that is cut into pieces.                               |
| Follow the audio beat of any video | Protected (DRM) and cross-origin videos give no samples. `createMediaElementSource` would reroute the sound permanently. | `captureStream()` is used, and only a copy of its sound is read, so playback goes on. If it fails or stays silent, a timed pattern is used. |
| Boss from the favicon's colours    | A favicon on another domain can be shown but its pixels cannot be read.                                                  | The icon is still drawn on the boss. Colours come from the page's own styles.                                                               |
| Endless climb on the real feed     | A feed only grows downwards, and loading more means scrolling the user's account for them.                               | Posts that are on screen become the platforms of an endless tower. The feed is not scrolled.                                                |
| Run on every page                  | Browsers block extensions on `chrome://` pages, the extension stores and the PDF viewer.                                 | The toolbar icon shows `!` and a tooltip that explains it.                                                                                  |
| See inside frames                  | `activeTab` covers the top page. Cross-origin frames are closed to it.                                                   | Frames are ignored. This also keeps most ads out of the game.                                                                               |
| Autoplay sound                     | Browsers need a key press or click in the page first.                                                                    | Sound starts with the first key or click in the menu.                                                                                       |

## Risks

| Risk                                 | Answer                                                                                                                   |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| Sites change their markup            | Adapters use roles, sizes and positions before class names. If an adapter finds nothing, the normal scanner still works. |
| Scanning a huge page is slow         | Off-screen branches are skipped, visited nodes and entities are capped, rescans are throttled.                           |
| Page shortcuts fire while playing    | Game keys are stopped in the capture phase, and only when the user is not typing.                                        |
| Page is not restored after an error  | An error in a mode ends the session through the same `stop()` as Escape.                                                 |
| A contributed mode breaks the others | One shared test runs every registered mode for several simulated seconds.                                                |

## Milestones

All of them are done.

1. Overlay and scanner
2. Player physics, art, sound
3. Coin Rush
4. Plugin system, adapters, playground, `npm run new-mode`
5. YouTube Boss
6. Destroyer, Instagram Runner, Floor is Lava
7. Ghost, share card, daily challenge, favicon boss, settings
8. Documentation, templates, CI

Each milestone ends with lint, type check, tests, build and a commit.

## Not tested yet

- The live YouTube and Instagram sites. The adapters were built on invented pages with the same structure.
- Playing in Firefox and Edge. The Firefox build passes Mozilla's linter.
- The keyboard shortcut. The toolbar icon was tried with an unmodified build and its real permission. The automated browser tests use a local host permission instead.
