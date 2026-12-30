import { APP_ID } from '../config';

/** Saves on this device only. Uses extension storage, or localStorage in the playground. */
const area = globalThis.chrome?.storage?.local;
const PREFIX = `${APP_ID}:`;

export async function load<T>(key: string): Promise<T | undefined> {
  if (area) return (await area.get(key))[key] as T | undefined;
  const text = localStorage.getItem(PREFIX + key);
  return text === null ? undefined : (JSON.parse(text) as T);
}

export async function save(key: string, value: unknown): Promise<void> {
  if (area) await area.set({ [key]: value });
  else localStorage.setItem(PREFIX + key, JSON.stringify(value));
}

export async function remove(key: string): Promise<void> {
  if (area) await area.remove(key);
  else localStorage.removeItem(PREFIX + key);
}

/** Deletes every best result and ghost. Settings stay. */
export async function clearRecords(): Promise<void> {
  const keys = area
    ? Object.keys(await area.get(null))
    : Object.keys(localStorage)
        .filter((k) => k.startsWith(PREFIX))
        .map((k) => k.slice(PREFIX.length));
  for (const key of keys) if (key !== 'settings') await remove(key);
}
