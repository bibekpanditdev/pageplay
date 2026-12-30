import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { afterAll, expect, test } from 'vitest';
import { createMode } from './new-mode.ts';

const dir = mkdtempSync(join(tmpdir(), 'new-mode-'));
afterAll(() => rmSync(dir, { recursive: true }));

test('creates a mode and its test with the new name', () => {
  const made = createMode('GemHunt 2', dir);
  expect(basename(made)).toBe('gem-hunt-2');
  expect(readdirSync(made).sort()).toEqual(['index.test.ts', 'index.ts']);
  const code = readFileSync(join(made, 'index.ts'), 'utf8');
  expect(code).toContain("id: 'gem-hunt-2'");
  expect(code).toContain("name: 'Gem Hunt 2'");
  expect(code).not.toMatch(/template/i);
});

test('refuses names that exist or are not usable', () => {
  createMode('twice', dir);
  expect(() => createMode('twice', dir)).toThrow('already exists');
  for (const bad of ['../evil', '', '9lives', 'a/b', 'ünïcode'])
    expect(() => createMode(bad, dir)).toThrow('usable');
});
