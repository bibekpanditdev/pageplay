# Site adapters

The normal scanner works on every page. An adapter teaches it what the parts of one site mean, such as "this link is a video thumbnail". A mode can then react to the `role`.

An adapter is one folder in `adapters/` with an `index.ts`. It is found at build time, like a mode.

```ts
import type { SiteAdapter } from '../../src/api';

const adapter: SiteAdapter = {
  id: 'example', // must match the folder name
  matches: (url) => /(^|\.)example\.com$/.test(url.hostname),
  suggests: 'coin-rush', // optional: the mode shown first in the menu

  classify(el, rect) {
    if (el.matches('[role="article"]')) return { kind: 'platform', role: 'post' };
    if (el.matches('.sponsored')) return 'skip';
    return undefined;
  },
};

export default adapter;
```

`classify` is called for each visible element, from the outside in. `rect` is its box on the screen.

| Return value     | Effect                                                    |
| ---------------- | --------------------------------------------------------- |
| `{ kind, role }` | This is what the element is                               |
| `'skip'`         | Ignore it and everything inside it. Use this for adverts. |
| `undefined`      | Let the normal scanner decide                             |

After a `platform` or a `coin`, the scanner continues with the elements inside. After any other kind it does not.

`adPlaying()` is optional. Return true while the site plays an advert, so that modes can wait.

## Roles in use

| Role        | Adapter   | Used by          |
| ----------- | --------- | ---------------- |
| `video`     | all sites | YouTube Boss     |
| `thumbnail` | YouTube   | YouTube Boss     |
| `comment`   | YouTube   | YouTube Boss     |
| `progress`  | YouTube   | YouTube Boss     |
| `post`      | Instagram | Instagram Runner |
| `story`     | Instagram | Instagram Runner |
| `like`      | Instagram | Instagram Runner |

## Tips

- **Prefer roles, sizes and positions to class names.** Class names change with the next release of the site.
- **Keep it cheap.** `classify` runs for up to 6000 elements on a rescan. Test the size first and use `querySelector` last.
- **Only read.** No clicks, no changes, no page text.
- **Do not test on your own account.** Build a small page in `fixtures/` with the same structure and invented content. Add `<meta name="fixture-url" content="https://www.example.com/">` so that the playground pretends to be the site.
- For unit tests, `useFakeLayout()` from `src/testing.ts` reads boxes from `data-rect="x,y,w,h"` attributes. See `adapters/youtube/index.test.ts`.
