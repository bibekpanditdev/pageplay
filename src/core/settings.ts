import type { Rules } from './types';
import { load, save } from './storage';

export type Action = 'left' | 'right' | 'up' | 'down' | 'jump' | 'fire' | 'pause' | 'mute';
export type Difficulty = 'easy' | 'normal' | 'hard';

export interface Settings {
  /** Two keys per action, as `KeyboardEvent.code`. An empty string is an unused slot. */
  keys: Record<Action, [string, string]>;
  difficulty: Difficulty;
  motion: 'system' | 'reduced' | 'full';
  muted: boolean;
  volume: number;
}

export const DEFAULT_SETTINGS: Settings = {
  keys: {
    left: ['ArrowLeft', 'KeyA'],
    right: ['ArrowRight', 'KeyD'],
    up: ['ArrowUp', 'KeyW'],
    down: ['ArrowDown', 'KeyS'],
    jump: ['Space', 'ArrowUp'],
    fire: ['KeyX', 'KeyJ'],
    pause: ['KeyP', ''],
    mute: ['KeyM', ''],
  },
  difficulty: 'normal',
  motion: 'system',
  muted: false,
  volume: 0.7,
};

export async function loadSettings(): Promise<Settings> {
  const saved = await load<Partial<Settings>>('settings');
  return { ...DEFAULT_SETTINGS, ...saved, keys: { ...DEFAULT_SETTINGS.keys, ...saved?.keys } };
}

export const saveSettings = (s: Settings) => save('settings', s);

export function rulesFor(difficulty: Difficulty): Rules {
  const base = { gravity: 1, speed: 1, jump: 1, jumps: 2 };
  if (difficulty === 'easy') return { ...base, danger: 0.65, hp: 5 };
  if (difficulty === 'hard') return { ...base, danger: 1.4, hp: 2 };
  return { ...base, danger: 1, hp: 3 };
}

export function wantsReducedMotion(s: Settings): boolean {
  return (
    s.motion === 'reduced' ||
    (s.motion === 'system' && matchMedia('(prefers-reduced-motion: reduce)').matches)
  );
}
