import { APP_ID } from './config';
import { createOverlay } from './core/overlay';
import { scan } from './core/scanner';
import { watchPage } from './core/watch';

const COLORS = { platform: '#5ad1ff', coin: '#ffd23f', block: '#ff9a3c', bounce: '#7bed9f', boss: '#ff4d6d' };

const running = globalThis as unknown as Record<string, (() => void) | undefined>;

const active = running[APP_ID];
if (active) active();
else {
  const life = new AbortController();
  const overlay = createOverlay('canvas { width: 100%; height: 100%; display: block; }');
  const stop = () => {
    life.abort();
    overlay.remove();
    running[APP_ID] = undefined;
  };
  running[APP_ID] = stop;

  const draw = () => {
    overlay.fit();
    const area = { x: 0, y: 0, w: innerWidth, h: innerHeight };
    const found = scan(document.documentElement, area, undefined, overlay.host);
    overlay.host.dataset.entities = String(found.length);
    for (const e of found) {
      overlay.g.strokeStyle = (COLORS as Record<string, string>)[e.kind] ?? '#fff';
      overlay.g.strokeRect(e.x - scrollX, e.y - scrollY, e.w, e.h);
    }
  };
  draw();
  watchPage(overlay.host, draw, life.signal);
  addEventListener('keydown', (e) => e.key === 'Escape' && stop(), { signal: life.signal, capture: true });
}
