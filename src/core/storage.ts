import { APP_ID } from '../config';

/** Saves on this device only. Uses extension storage, or localStorage in the playground. */
const area = globalThis.chrome?.storage?.local;

export async function load<T>(key: string): Promise<T | undefined> {
  if (area) return (await area.get(key))[key] as T | undefined;
  const text = localStorage.getItem(`${APP_ID}:${key}`);
  return text === null ? undefined : (JSON.parse(text) as T);
}

export async function save(key: string, value: unknown): Promise<void> {
  if (area) await area.set({ [key]: value });
  else localStorage.setItem(`${APP_ID}:${key}`, JSON.stringify(value));
}
