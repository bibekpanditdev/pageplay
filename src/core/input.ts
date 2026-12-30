import type { PlayerInput } from './player';
import type { Action, Settings } from './settings';

export interface InputHandlers {
  onQuit(): void;
  onPause(): void;
  onMute(): void;
  /** Any key or click, for unlocking sound. */
  onGesture(): void;
  /** True while a level is being played. Outside of it only Escape does something. */
  playing(): boolean;
}

/** Keyboard and mouse. Keys reach the page untouched while the user is typing in it. */
export class Input {
  private readonly down = new Set<Action>();
  private readonly actions = new Map<string, Action[]>();
  private pointer: { x: number; y: number } | null = null;

  constructor(
    settings: Settings,
    surface: HTMLElement,
    host: HTMLElement,
    on: InputHandlers,
    signal: AbortSignal,
  ) {
    for (const [action, codes] of Object.entries(settings.keys) as [Action, string[]][]) {
      for (const code of codes) if (code) this.actions.set(code, [...(this.actions.get(code) ?? []), action]);
    }

    const onKey = (e: KeyboardEvent) => {
      const typing = isEditable(e.composedPath()[0]);
      if (e.key === 'Escape' && e.type === 'keydown') {
        if (!typing) swallow(e);
        on.onQuit();
        return;
      }
      if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
      on.onGesture();
      if (!on.playing()) {
        // A menu button has the focus. Its own keys still work, page shortcuts do not hear them.
        if (e.composedPath()[0] === host) e.stopImmediatePropagation();
        return;
      }
      const actions = this.actions.get(e.code);
      if (!actions) return;
      swallow(e);
      for (const a of actions) {
        if (e.type === 'keyup') this.down.delete(a);
        else this.down.add(a);
      }
      if (e.type === 'keydown' && !e.repeat) {
        if (actions.includes('pause')) on.onPause();
        if (actions.includes('mute')) on.onMute();
      }
    };
    addEventListener('keydown', onKey, { capture: true, signal });
    addEventListener('keyup', onKey, { capture: true, signal });
    addEventListener('blur', () => this.release(), { signal });

    surface.addEventListener('pointerdown', (e) => {
      on.onGesture();
      if (e.button !== 0) return;
      surface.setPointerCapture(e.pointerId);
      this.pointer = { x: e.clientX, y: e.clientY };
    });
    surface.addEventListener('pointermove', (e) => {
      if (this.pointer) this.pointer = { x: e.clientX, y: e.clientY };
    });
    for (const type of ['pointerup', 'pointercancel'] as const) {
      surface.addEventListener(type, () => (this.pointer = null));
    }
  }

  release(): void {
    this.down.clear();
    this.pointer = null;
  }

  /** `x` and `y` are the top left corner of the view, to turn the mouse position into a world position. */
  read(x: number, y: number): PlayerInput {
    const has = (a: Action) => this.down.has(a);
    return {
      left: has('left'),
      right: has('right'),
      up: has('up'),
      down: has('down'),
      jump: has('jump'),
      fire: has('fire'),
      aim: this.pointer && { x: this.pointer.x + x, y: this.pointer.y + y },
    };
  }
}

function swallow(e: Event): void {
  e.preventDefault();
  e.stopImmediatePropagation();
}

const TEXT_ROLES = /^(textbox|searchbox|combobox|spinbutton)$/;
const CLICK_INPUTS = /^(button|submit|reset|image|checkbox|radio|range|color|file)$/;

export function isEditable(target: EventTarget | undefined): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable || TEXT_ROLES.test(target.getAttribute('role') ?? '')) return true;
  if (target instanceof HTMLInputElement) return !CLICK_INPUTS.test(target.type);
  return target.tagName === 'TEXTAREA' || target.tagName === 'SELECT';
}
