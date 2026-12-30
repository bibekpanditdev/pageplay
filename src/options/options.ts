import { APP_NAME } from '../config';
import { type Action, DEFAULT_SETTINGS, loadSettings, saveSettings } from '../core/settings';
import { clearRecords } from '../core/storage';
import { h, keyName } from '../core/ui';

const LABELS: Record<Action, string> = {
  left: 'Move left',
  right: 'Move right',
  up: 'Aim up',
  down: 'Aim down, drop down',
  jump: 'Jump',
  fire: 'Shoot',
  pause: 'Pause',
  mute: 'Sound on or off',
};

let settings = await loadSettings();
const form = document.querySelector('form')!;
const status = document.querySelector('[role="status"]')!;
const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement;

document.title = `${APP_NAME} settings`;
document.querySelector('h1')!.textContent = document.title;

function show(): void {
  field('difficulty').value = settings.difficulty;
  field('motion').value = settings.motion;
  field('sound').checked = !settings.muted;
  field('volume').value = String(settings.volume);
  const actions = Object.keys(LABELS) as Action[];
  form
    .querySelector('tbody')!
    .replaceChildren(
      ...actions.map((action) =>
        h(
          'tr',
          {},
          h('th', { scope: 'row' }, LABELS[action]),
          h('td', {}, keyButton(action, 0)),
          h('td', {}, keyButton(action, 1)),
        ),
      ),
    );
}

function keyButton(action: Action, slot: 0 | 1): HTMLButtonElement {
  const name = keyName(settings.keys[action][slot]);
  const b = h('button', { type: 'button', ariaLabel: `${LABELS[action]}, key ${slot + 1}: ${name}` }, name);
  b.addEventListener('click', () => {
    b.textContent = 'Press a key';
    b.classList.add('waiting');
    b.addEventListener('blur', show, { once: true });
    b.addEventListener('keydown', (e) => {
      // Tab moves on and Escape cancels. Both work through the blur handler.
      if (e.key === 'Tab') return;
      e.preventDefault();
      if (e.key !== 'Escape') {
        const keys: [string, string] = [...settings.keys[action]];
        keys[slot] = e.code === 'Backspace' ? '' : e.code;
        settings.keys = { ...settings.keys, [action]: keys };
        store();
      }
      const place = [...form.querySelectorAll('td button')].indexOf(b);
      b.blur();
      form.querySelectorAll<HTMLElement>('td button')[place]?.focus();
    });
  });
  return b;
}

function store(): void {
  void saveSettings(settings).then(
    () => (status.textContent = 'Saved. It counts from the next start of the game.'),
  );
}

form.addEventListener('input', () => {
  settings = {
    ...settings,
    difficulty: field('difficulty').value as typeof settings.difficulty,
    motion: field('motion').value as typeof settings.motion,
    muted: !field('sound').checked,
    volume: Number(field('volume').value),
  };
  store();
});
form.addEventListener('submit', (e) => e.preventDefault());

document.querySelector('#reset')!.addEventListener('click', () => {
  settings = structuredClone(DEFAULT_SETTINGS);
  show();
  store();
});
document.querySelector('#clear')!.addEventListener('click', () => {
  if (!confirm('Delete all best times, scores and ghosts? This cannot be undone.')) return;
  void clearRecords().then(() => (status.textContent = 'Best times and ghosts deleted.'));
});

show();
