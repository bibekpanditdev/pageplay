# PagePlay

**Turn any web page into a playable game level.**

Click the icon and the page you are reading becomes a platformer. Text is ground, links are coins, images are blocks you can break, buttons throw you into the air, and the video is the boss. Press Escape and the page is exactly as it was.

![A cat collects coins on an article, shoots the page to pieces, and beats a video that has an angry face](docs/images/demo.gif)

|                                                                                     |                                                                                   |
| ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| ![A video with an angry face and cracks in the glass](docs/images/youtube-boss.png) | ![A page in pieces, with words flying through the air](docs/images/destroyer.png) |
| **YouTube Boss.** The video attacks on the beat. Every hit leaves a crack.          | **Destroyer.** The page breaks into its own words. Then it repairs itself.        |
| ![A cat collecting coins on an article](docs/images/coin-rush.png)                  | ![A cat climbing a tower of photo posts](docs/images/instagram-runner.png)        |
| **Coin Rush.** Every link is a coin. Race against your own ghost.                   | **Instagram Runner.** Climb an endless tower of posts. Stories are portals.       |

All pictures show the invented test pages from this repository. In the recording, a script is playing.

Also in the box: **Floor is Lava**, where you climb the page before the lava does, and **Site Boss**, a boss built from the site's own icon and colours. A **daily challenge** gives everyone the same rules for the day, without a server.

## Install

PagePlay is not in the Chrome Web Store yet, so installing it takes a few more clicks than usual.

**Chrome**

1. **[Download pageplay-chrome.zip](https://github.com/bibekpanditdev/pageplay/releases/latest/download/pageplay-chrome.zip)**. Do not unzip it.
2. Open `chrome://extensions` and turn on **Developer mode** in the top right corner.
3. Drag the zip file onto that page.
4. Click the puzzle piece next to the address bar and pin PagePlay.

Now open any normal page and click the cat, or press `Alt+Shift+P`.

<details>
<summary><b>Edge, Brave, or if dragging does not work</b></summary>

1. Download the same zip and unzip it into a folder that you will keep. The browser runs the extension from there.
2. Open `edge://extensions` or `brave://extensions` or `chrome://extensions`, and turn on **Developer mode**.
3. Choose **Load unpacked** and pick the folder that contains `manifest.json`.

</details>

<details>
<summary><b>Firefox 140 or newer</b></summary>

This version passes Mozilla's linter, but nobody has played it through yet. Firefox removes it again when you close the browser.

1. [Download pageplay-firefox.zip](https://github.com/bibekpanditdev/pageplay/releases/latest/download/pageplay-firefox.zip) and unzip it.
2. Open `about:debugging#/runtime/this-firefox`.
3. Choose **Load Temporary Add-on** and pick `manifest.json` in that folder.

</details>

**To update**, remove the old version and install the new one. This also removes your saved results.

Browsers do not let extensions run on their own pages (`chrome://...`) or in the extension stores. The icon shows a `!` there.

## Controls

| Action     | Keys                                             |
| ---------- | ------------------------------------------------ |
| Move       | `←` `→` or `A` `D`                               |
| Jump       | `Space` or `↑`. Press again in the air.          |
| Wall slide | Hold towards a wall. Jump to leave it.           |
| Drop down  | `↓` or `S`, together with jump                   |
| Shoot      | `X` or `J`, or click to aim. Hold `↑` to aim up. |
| Pause      | `P`                                              |
| Sound      | `M`                                              |
| Quit       | `Escape`                                         |

You can change every key except Escape in the settings, along with difficulty, sound and reduced motion.

## Make your first mode in 10 minutes

A game mode is one folder. You do not need to load the extension or register anything. You do need [Node.js](https://nodejs.org) 22.18 or newer and the code:

```
git clone https://github.com/bibekpanditdev/pageplay.git
cd pageplay
npm install
```

**1. Create it.** This makes a small working game and its test.

```
npm run new-mode star-catch
```

**2. Play it.** The playground opens in your browser. Pick a page, pick _Star Catch_ and press Start. It reloads when you save a file.

```
npm run dev
```

**3. Use the page.** Open `modes/star-catch/index.ts`. Hearts fall from random places. Let them fall from the links of the page instead. In `update`, replace the line that starts with `const x =`:

```ts
const links = game.entities.filter((e) => e.kind === 'coin');
const link = links[Math.floor(game.random() * links.length)];
const x = link ? centerX(link) : game.view.x + game.view.w / 2;
```

**4. Add danger.** Add `ATTACKS` to the import at the top, add `let nextRain = 4;` under `let nextHeart = 0;`, and put this at the start of `update`:

```ts
nextRain -= dt * game.rules.danger;
if (nextRain <= 0) {
  nextRain = 4;
  ATTACKS.rain(game);
}
```

**5. Check it.** The test that came with your mode still has to pass.

```
npm run check
```

**6. Share it.** Open a pull request. [CONTRIBUTING.md](CONTRIBUTING.md) has the details.

What else a mode can do is in [docs/game-modes.md](docs/game-modes.md). To teach the game about one website, see [docs/adapters.md](docs/adapters.md). For something small to start with, see [docs/good-first-issues.md](docs/good-first-issues.md).

## Privacy

- **It runs only when you start it.** Until you click the icon or press the shortcut, there is nothing in the page.
- **It never acts for you.** It does not click, like, follow, comment or submit. The overlay catches your clicks, so none can reach the page by accident.
- **It leaves your typing alone.** While the focus is in a text field, keys go to the page.
- **It sends nothing.** No server, no account, no tracking and no code from elsewhere. The only thing it may load is the icon of the site you are on.
- **It leaves adverts alone.** They are not part of the level, and the YouTube boss rests while one is playing.
- **It saves on your device only:** settings, your best result per site and mode, and your ghosts. You can delete the results in the settings. The share image does not contain the site's name or anything from the page.

| Permission  | Why                                                       |
| ----------- | --------------------------------------------------------- |
| `activeTab` | To reach the current tab, and only after you start a game |
| `scripting` | To put the game into that tab                             |
| `storage`   | To save settings and best results on your device          |

## Known limits

- The YouTube and Instagram adapters were built and tested on invented pages with the same structure. They have not been tested on the live sites yet, and those sites change often.
- Beats can only be heard when the browser lets the extension read the video's sound. Otherwise the boss uses a timed rhythm. In Firefox it always does.
- Content inside frames is not part of the level.
- Some sites scroll an inner panel instead of the page. The level is then one screen.

[PLAN.md](PLAN.md) explains the architecture and what a browser extension cannot do.

## Development

| Command                   | What it does                        |
| ------------------------- | ----------------------------------- |
| `npm run dev`             | Opens the playground                |
| `npm run check`           | Lint, types, unit tests and build   |
| `npm run e2e`             | Browser tests. Needs a build first. |
| `npm run new-mode <name>` | Creates a mode                      |
| `npm run format`          | Formats all files                   |

To try your own build in the browser, run `npm run build` and load the folder `dist/chrome` with **Load unpacked**. Before the first `npm run e2e`, run `npx playwright install chromium`.

To rename the project, change `APP_NAME` in `src/config.ts`. The name in the documents and in `package.json` is plain text.

## License

[MIT](LICENSE)
