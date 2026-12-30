/** Creates a working game mode with a test. Usage: npm run new-mode <name> */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(import.meta.url), '../..');

/** Returns the new folder. Throws with a message for the user when the name cannot be used. */
export function createMode(input: string, modesDir = join(ROOT, 'modes')): string {
  const id = input
    .trim()
    .replace(/([a-z\d])([A-Z])/g, '$1-$2')
    .toLowerCase()
    .replace(/[\s_]+/g, '-');
  if (!/^[a-z][a-z\d]*(-[a-z\d]+)*$/.test(id)) {
    throw new Error(
      `"${input}" is not a usable name. Use letters, numbers and dashes, for example: gem-hunt`,
    );
  }
  const dir = join(modesDir, id);
  if (existsSync(dir)) throw new Error(`modes/${id} already exists. Pick another name.`);

  const name = id.replace(/(^|-)([a-z\d])/g, (_, dash, c) => (dash ? ' ' : '') + c.toUpperCase());
  const template = join(ROOT, 'templates/mode');
  mkdirSync(dir, { recursive: true });
  for (const file of readdirSync(template)) {
    const text = readFileSync(join(template, file), 'utf8');
    writeFileSync(join(dir, file), text.replaceAll('template-mode', id).replaceAll('Template Mode', name));
  }
  return dir;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const name = process.argv.slice(2).join(' ');
  if (!name) {
    console.error('Usage: npm run new-mode <name>');
    process.exit(1);
  }
  try {
    const id = createMode(name).split(/[\\/]/).pop();
    console.log(`Created modes/${id}\n`);
    console.log('Try it:   npm run dev      then pick it in the Mode list');
    console.log(`Test it:  npx vitest modes/${id}`);
    console.log(`Edit it:  modes/${id}/index.ts   (API: docs/game-modes.md)`);
  } catch (error) {
    console.error((error as Error).message);
    process.exit(1);
  }
}
