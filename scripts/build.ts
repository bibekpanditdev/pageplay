/** Builds dist/chrome (also for Edge) and dist/firefox. Usage: node scripts/build.ts */
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { build } from 'vite';
import { APP_DESCRIPTION, APP_ID, APP_NAME } from '../src/config.ts';
import pkg from '../package.json' with { type: 'json' };
import { icon } from './icons.ts';

const OUT = 'dist/chrome';
rmSync('dist', { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

// Injected scripts must be one plain file each, so every entry is its own build.
for (const name of ['content', 'background']) {
  await build({
    configFile: false,
    logLevel: 'warn',
    publicDir: false,
    build: {
      outDir: OUT,
      emptyOutDir: false,
      target: 'es2022',
      lib: { entry: `src/${name}.ts`, formats: ['iife'], name: `_${name}`, fileName: () => `${name}.js` },
    },
  });
}

await build({
  configFile: false,
  logLevel: 'warn',
  root: 'src/options',
  base: './',
  publicDir: false,
  build: {
    outDir: '../../' + OUT,
    emptyOutDir: false,
    target: 'es2022',
    modulePreload: false,
    rollupOptions: { input: 'src/options/options.html' },
  },
});

const icons: Record<string, string> = {};
for (const size of [16, 32, 48, 128]) {
  icons[size] = `icon-${size}.png`;
  writeFileSync(`${OUT}/${icons[size]}`, icon(size));
}

const manifest = {
  manifest_version: 3,
  name: APP_NAME,
  description: APP_DESCRIPTION,
  version: pkg.version,
  permissions: ['activeTab', 'scripting', 'storage'],
  icons,
  action: { default_title: `Play this page with ${APP_NAME}`, default_icon: icons },
  options_ui: { page: 'options.html', open_in_tab: true },
  commands: { _execute_action: { suggested_key: { default: 'Alt+Shift+P' } } },
};

const write = (dir: string, extra: object) =>
  writeFileSync(`${dir}/manifest.json`, JSON.stringify({ ...manifest, ...extra }, null, 2) + '\n');

cpSync(OUT, 'dist/firefox', { recursive: true });
write(OUT, { minimum_chrome_version: '116', background: { service_worker: 'background.js' } });
write('dist/firefox', {
  background: { scripts: ['background.js'] },
  browser_specific_settings: {
    gecko: {
      id: `${APP_ID}@addons.local`,
      strict_min_version: '140.0',
      data_collection_permissions: { required: ['none'] },
    },
  },
});

for (const file of ['manifest.json', 'content.js', 'background.js', 'options.html']) {
  if (!existsSync(`${OUT}/${file}`)) throw new Error(`Build did not produce ${file}`);
}
console.log('Built dist/chrome and dist/firefox');
