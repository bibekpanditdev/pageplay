/** Added to a fixture page by the playground. Does the job of src/content.ts without extension APIs. */
import { Session } from '../src/core/session';
import { adapters, modes } from '../src/registry';

const script = document.querySelector<HTMLScriptElement>('script[data-mode]');

/** Fixtures can pretend to be a site, so that adapters match: <meta name="fixture-url" content="..."> */
const pretend = document.querySelector<HTMLMetaElement>('meta[name="fixture-url"]')?.content;

const session = await Session.start({
  modes,
  adapters,
  url: new URL(pretend ?? location.href),
  startMode: script?.dataset.mode,
  openSettings: () => void open('/src/options/options.html'),
  onStop: () => document.documentElement.setAttribute('data-stopped', ''),
});
// For the browser console and the end-to-end tests.
Object.assign(window, { session });
