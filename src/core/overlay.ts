import { APP_ID } from '../config';

export const HOST_ID = `${APP_ID}-root`;

export interface Overlay {
  host: HTMLElement;
  root: ShadowRoot;
  canvas: HTMLCanvasElement;
  g: CanvasRenderingContext2D;
  /** Matches the canvas to the window and the screen density. */
  fit(): void;
  remove(): void;
}

const HOST_STYLE: Record<string, string> = {
  all: 'initial',
  position: 'fixed',
  inset: '0',
  width: '100vw',
  height: '100vh',
  margin: '0',
  padding: '0',
  border: '0',
  background: 'transparent',
  overflow: 'hidden',
  display: 'block',
  'z-index': '2147483647',
};

/** Creates the full-screen canvas. Page CSS cannot reach inside the closed shadow root. */
export function createOverlay(css: string): Overlay {
  const host = document.createElement('div');
  host.id = HOST_ID;
  for (const [k, v] of Object.entries(HOST_STYLE)) host.style.setProperty(k, v, 'important');

  const root = host.attachShadow({ mode: 'closed' });
  addStyles(root, css);

  const canvas = document.createElement('canvas');
  canvas.tabIndex = -1;
  root.append(canvas);
  document.documentElement.append(host);

  // The top layer puts the game above dialogs and full-screen players, and ignores page transforms.
  if ('showPopover' in host) {
    host.popover = 'manual';
    host.showPopover();
  }

  const g = canvas.getContext('2d')!;
  const fit = () => {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(innerWidth * ratio);
    canvas.height = Math.round(innerHeight * ratio);
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.imageSmoothingEnabled = false;
  };
  fit();

  return { host, root, canvas, g, fit, remove: () => host.remove() };
}

function addStyles(root: ShadowRoot, css: string): void {
  try {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    root.adoptedStyleSheets = [sheet];
  } catch {
    // Firefox content scripts cannot share constructed sheets with the page's document.
    const style = document.createElement('style');
    style.textContent = css;
    root.append(style);
  }
}
