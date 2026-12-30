# Good first issues

Fifteen small tasks that are really open. Each one names the files to touch and says when it is done. Say in an issue that you are taking one, so that two people do not do the same.

Every task also needs `npm run check` to pass.

## Looks and sound

### 1. Give the cat an idle animation

After three seconds without moving, the cat should blink or flick its tail.

- **Files:** `src/core/sprite-data.ts`, `drawPlayer` in `src/core/render.ts`
- **Done when:** there is at least one new frame in `SPRITES`, it only shows while the cat stands still, and the sprite test passes.

### 2. Draw a pixel font for the score

The score box uses the system's monospace font. A small bitmap font would fit the art better.

- **Files:** `src/core/sprite-data.ts` or a new `src/core/pixel-font.ts`, `drawHud` in `src/core/render.ts`
- **Done when:** digits, `:`, `.`, `,`, `/` and `x` are drawn from pixel data, the text stays readable at 100% zoom, and a test checks that all glyphs have the same height.

### 3. A sound for the volume slider

You cannot hear how loud a setting is until you play.

- **Files:** `src/options/options.ts`, `AudioBox` in `src/core/audio.ts`
- **Done when:** letting go of the slider plays the coin sound at the new volume, and it stays silent when sounds are off.

### 4. A trail for the fast cat

With the daily twist "Turbo paws" the cat should leave a short trail.

- **Files:** `stepPlayer` in `src/core/world.ts`
- **Done when:** the trail uses `particles.burst`, appears only when `rules.speed` is above 1, and is weaker with reduced motion. Particles already handle the last part.

## Menus and controls

### 5. Arrow keys in the menu

The menu works with Tab and Enter. Players expect the arrow keys to work too.

- **Files:** `showPanel` in `src/core/ui.ts`
- **Done when:** the arrow keys move the focus between the buttons of every panel, the order is the same as with Tab, and Enter still starts the focused one.

### 6. Warn about keys that are used twice

The settings accept the same key for "Move left" and "Pause".

- **Files:** `src/options/options.ts`
- **Done when:** a message names both actions. Sharing a key between "Aim up" and "Jump" stays allowed, because that is the default.

### 7. Show how far ahead of the ghost you were

After a run with a ghost, the result should say "0.42 s faster than your ghost".

- **Files:** `finish` in `src/core/session.ts`, plus a small function with a test in `src/core/records.ts`
- **Done when:** the line appears for modes with `record: 'time'` after a win, for faster and for slower runs, and never without a ghost.

### 8. Copy the share image

Next to "Save image", add "Copy image".

- **Files:** `src/core/share-card.ts`, `finish` in `src/core/session.ts`
- **Done when:** the image is on the clipboard after a click, the button says "Copied", and it is left out in browsers without `ClipboardItem`. No new permission.

### 9. Gamepad support

- **Files:** `read` in `src/core/input.ts`
- **Done when:** the left stick or the d-pad moves, one button jumps, one shoots, the keyboard still works at the same time, and nothing is read while the game is paused.

## Scanner and adapters

### 10. Background images as blocks

Many sites show pictures as a CSS `background-image` on a `div`. The scanner does not see them.

- **Files:** `classify` in `src/core/scanner.ts`, `src/core/scanner.test.ts`
- **Done when:** such a `div` becomes a `block` with the role `image`, gradients are ignored, the size limits for images apply, and there is a test for each of these.

### 11. Lines and table rows as platforms

An `<hr>` and the rows of a table would be good ground.

- **Files:** `classify` in `src/core/scanner.ts`, `src/core/scanner.test.ts`
- **Done when:** both become a `platform`, very thin lines are at least 4 pixels high in the game, and there is a test with a table of three rows.

### 12. An adapter for a site you like

For example Wikipedia, where the info box could be a boss, or a news site where headlines are special coins.

- **Files:** `adapters/<site>/index.ts`, its test, and a fixture with invented content in `fixtures/`
- **Done when:** the adapter has at least two roles, works from roles and sizes where possible, and is listed in the table in `docs/adapters.md`.

### 13. A test page that reads from right to left

Nobody has checked the game on an Arabic or Hebrew layout.

- **Files:** `fixtures/rtl.html`, `e2e/modes.spec.ts`
- **Done when:** the page uses `dir="rtl"`, a browser test finishes Coin Rush on it, and problems that you find are fixed or written down in an issue.

## Rules and modes

### 14. A new daily twist: mirrored controls

- **Files:** `Rules` in `src/core/types.ts`, `rulesFor` in `src/core/settings.ts`, `TWISTS` in `src/core/daily.ts`, `step` in `src/core/world.ts`, `startTestGame` in `src/testing.ts`
- **Done when:** left and right are swapped on such a day, nothing changes on other days, and a test in `src/core/world.test.ts` proves both.

### 15. Medals for Coin Rush

A time alone does not tell you whether it was good.

- **Files:** `modes/coin-rush/index.ts`, and a new `modes/coin-rush/index.test.ts`
- **Done when:** bronze, silver and gold depend on the number of coins and the time, the medal shows as a banner when the last coin is collected, and the thresholds have a test.
