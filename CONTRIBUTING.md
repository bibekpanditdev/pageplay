# Contributing

Thank you for helping. New game modes are the most welcome kind of contribution, and they are also the easiest one: each mode is its own folder and cannot break the others.

## Set up

You need Node.js 22.18 or newer.

```
npm install
npm run dev
```

`npm run dev` opens the playground. It runs the game on the pages in `fixtures/`, so you do not have to load the extension while you work.

## What to work on

| You want to                    | Start here                                                               |
| ------------------------------ | ------------------------------------------------------------------------ |
| Make a game mode               | `npm run new-mode <name>`, then [docs/game-modes.md](docs/game-modes.md) |
| Support a website              | [docs/adapters.md](docs/adapters.md)                                     |
| Do something small             | [docs/good-first-issues.md](docs/good-first-issues.md)                   |
| Change how the core game works | Open an issue first, so that nobody works for nothing                    |

## Before you open a pull request

```
npm run check
```

This runs the linter, the type check, the unit tests and the build. If you changed the overlay, the scanner, the input or the session, also run the browser tests:

```
npx playwright install chromium
npm run build
npm run e2e
```

Then load `dist/chrome` as an unpacked extension and play once on a real page.

Keep a pull request to one thing. A mode, a fix and a clean-up are three pull requests.

## Rules that are not negotiable

People run this on pages where they are signed in. That only works if they can trust it.

1. The page is never changed, clicked, focused or submitted.
2. Keys are not captured while someone is typing.
3. No network requests, no tracking, no remote code.
4. No new permissions without an issue that explains why.
5. Adverts are not skipped, covered or changed.
6. Page text never goes into storage or onto the share image.
7. Escape always quits, and everything is put back.

## Style

- TypeScript in strict mode. Prettier decides the formatting: `npm run format`.
- Modes and adapters import from `src/api` only.
- New logic comes with a test. Drawing code does not need one.
- Comments explain why, not what.
- Art and sound are made in code, by you. Do not add files or characters that belong to someone else.
- No new runtime dependencies. The extension has none.

## Tests

| Kind       | Where                        | Runs in                                 |
| ---------- | ---------------------------- | --------------------------------------- |
| Unit       | `*.test.ts` next to the code | Node, without a browser                 |
| Every mode | `src/registry.test.ts`       | Node. Picks up your mode by itself.     |
| Browser    | `e2e/`                       | Chromium, with the real extension build |

## Releasing

For maintainers. This raises the version, and the pushed tag builds the downloads and publishes them as a GitHub release:

```
npm version minor
git push --follow-tags
```

By taking part you agree to the [code of conduct](CODE_OF_CONDUCT.md). Your contribution is published under the [MIT license](LICENSE).
