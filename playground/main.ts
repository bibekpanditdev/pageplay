/**
 * Runs the game on the pages in /fixtures without the extension. The choice is kept in the address,
 * so a reload after an edit starts the same mode again: /playground/?page=article&mode=coin-rush
 */
import { APP_NAME } from '../src/config';
import { modes } from '../src/registry';

const pages = Object.keys(import.meta.glob('../fixtures/*.html')).map((p) => p.match(/([\w-]+)\.html$/)![1]);
const form = document.querySelector('form')!;
const frame = document.querySelector('iframe')!;
const wanted = new URLSearchParams(location.search);

document.title = `${APP_NAME} playground`;
const fill = (name: string, options: [value: string, label: string][]) => {
  const select = form.elements.namedItem(name) as HTMLSelectElement;
  select.append(...options.map(([value, label]) => new Option(label, value)));
  select.value = wanted.get(name) ?? options[0][0];
};
fill(
  'page',
  pages.map((p) => [p, p]),
);
fill('mode', [['', 'Show the menu'], ...modes.map((m): [string, string] => [m.id, m.name])]);

frame.addEventListener('load', () => {
  const doc = frame.contentDocument!;
  const script = doc.createElement('script');
  script.type = 'module';
  script.src = new URL('./boot.ts', import.meta.url).href;
  script.dataset.mode = wanted.get('mode') ?? '';
  doc.head.append(script);
  frame.focus();
});
if (wanted.has('page')) frame.src = `/fixtures/${wanted.get('page')}.html`;
else form.querySelector('output')!.textContent = 'Choose a page and a mode, then press Start.';
