import { APP_NAME } from '../config';
import { drawSprite } from './sprites';

type Child = Node | string | null | undefined | false;

/** Builds an element. Text always goes in as text, never as HTML. */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<Omit<HTMLElementTagNameMap[K], 'style'>> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  Object.assign(el, props);
  el.append(...children.filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}

export const button = (label: string, onclick: () => void, className = '') =>
  h('button', { type: 'button', className, onclick }, label);

/** A menu window shaped like a browser tab. Focuses its first button. */
export function showPanel(root: ShadowRoot, label: string, ...content: Child[]): HTMLElement {
  closePanel(root);
  const cat = h('canvas', { width: 16, height: 16 });
  const g = cat.getContext('2d');
  if (g) drawSprite(g, 'catIdle', 8, 8, 1);
  const panel = h(
    'div',
    { className: 'panel', role: 'dialog', ariaLabel: label },
    h('div', { className: 'tab' }, cat, APP_NAME),
    h('div', { className: 'body' }, ...content),
  );
  root.append(panel);
  panel.querySelector<HTMLElement>('.main, button')?.focus();
  return panel;
}

export function closePanel(root: ShadowRoot): void {
  root.querySelector('.panel')?.remove();
}

const KEY_NAMES: Record<string, string> = {
  ArrowLeft: '←',
  ArrowRight: '→',
  ArrowUp: '↑',
  ArrowDown: '↓',
  '': 'none',
};

/** Turns `KeyboardEvent.code` into something readable: `KeyA` becomes `A`. */
export const keyName = (code: string) => KEY_NAMES[code] ?? code.replace(/^(Key|Digit)/, '');
