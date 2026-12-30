export interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

/** Reads the `rgb(...)` and `rgba(...)` forms that computed styles use. */
export function parseColor(text: string): Rgba | null {
  const n = /^rgba?\(/.test(text) ? text.match(/[\d.]+/g)?.map(Number) : undefined;
  return n && n.length >= 3 ? { r: n[0], g: n[1], b: n[2], a: n[3] ?? 1 } : null;
}

/** 0 for grey, 1 for a pure colour. */
export function saturation({ r, g, b }: Rgba): number {
  const max = Math.max(r, g, b);
  return max === 0 ? 0 : (max - Math.min(r, g, b)) / max;
}

/** The most used strong colours in a list, at most `count`. Similar ones are counted together. */
export function mainColors(colors: Rgba[], count = 3): string[] {
  const groups = new Map<string, { n: number; c: Rgba }>();
  for (const c of colors) {
    if (c.a < 0.5 || saturation(c) < 0.25 || Math.max(c.r, c.g, c.b) < 50) continue;
    const key = [c.r, c.g, c.b].map((v) => Math.round(v / 48)).join();
    const group = groups.get(key);
    if (group) group.n++;
    else groups.set(key, { n: 1, c });
  }
  return [...groups.values()]
    .sort((a, b) => b.n - a.n)
    .slice(0, count)
    .map(({ c }) => `rgb(${c.r} ${c.g} ${c.b})`);
}
