import { expect, test } from 'vitest';
import { PALETTE, SPRITES } from './sprite-data';

test.each(Object.entries(SPRITES))('%s has even rows and known colours', (_name, rows) => {
  expect(new Set(rows.map((r) => r.length)).size).toBe(1);
  for (const c of rows.join('').replaceAll('.', '')) expect(PALETTE).toHaveProperty(c);
});
