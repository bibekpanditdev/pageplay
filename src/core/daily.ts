import { hash, seededRandom } from './math';
import { rulesFor } from './settings';
import type { ModeDefinition, Rules } from './types';

interface Twist {
  name: string;
  change: Partial<Rules>;
}

const TWISTS: Twist[] = [
  { name: 'Moon gravity', change: { gravity: 0.5, jump: 1.15 } },
  { name: 'Heavy paws', change: { gravity: 1.5 } },
  { name: 'Turbo paws', change: { speed: 1.4 } },
  { name: 'Slow paws', change: { speed: 0.75 } },
  { name: 'One jump only', change: { jumps: 1 } },
  { name: 'Triple jump', change: { jumps: 3 } },
  { name: 'One heart', change: { hp: 1 } },
  { name: 'Angry page', change: { danger: 1.4 } },
];

export interface Daily {
  date: string;
  mode: ModeDefinition;
  twists: string[];
  rules: Rules;
  seed: number;
}

/** The player's own calendar day, such as 2026-05-01. */
export function today(now = new Date()): string {
  const two = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

/** The same date gives everyone the same mode and rules. The difficulty setting does not count. */
export function dailyFor(date: string, modes: ModeDefinition[]): Daily | null {
  const pool = modes.filter((m) => m.daily).sort((a, b) => (a.id < b.id ? -1 : 1));
  if (!pool.length) return null;
  const seed = hash(`daily ${date}`);
  const random = seededRandom(seed);
  const pick = <T>(list: T[]) => list[Math.floor(random() * list.length)];

  const mode = pick(pool);
  const first = pick(TWISTS);
  // Two twists that change different things, so that one never cancels the other.
  const second = pick(TWISTS.filter((t) => !Object.keys(t.change).some((k) => k in first.change)));
  return {
    date,
    mode,
    twists: [first.name, second.name],
    rules: { ...rulesFor('normal'), ...first.change, ...second.change },
    seed,
  };
}
