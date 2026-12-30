import { type Rgba, mainColors, parseColor } from './color';
import { hash } from './math';
import type { PageInfo, SiteAdapter } from './types';

const MAX_WORDS = 220;

/** Collects the facts about the page that modes may use. Contains no page text. */
export function describePage(url: URL, adapter?: SiteAdapter): PageInfo {
  const info: PageInfo = {
    host: url.host || 'local file',
    seed: hash(url.host + url.pathname + url.search),
    colors: [],
    icon: null,
    adPlaying: () => adapter?.adPlaying?.() ?? false,
  };
  const styles = pageStyles();
  info.colors = mainColors(styles);
  if (!info.colors.length) info.colors = [`hsl(${hash(info.host) % 360} 70% 55%)`];

  const href = document.querySelector<HTMLLinkElement>('link[rel~="icon"]')?.href;
  if (href || url.protocol.startsWith('http')) {
    const image = new Image();
    image.onload = () => {
      info.icon = image;
      const fromIcon = mainColors(iconPixels(image), 2);
      if (fromIcon.length) info.colors = [...new Set([...fromIcon, ...info.colors])].slice(0, 3);
    };
    image.src = href ?? new URL('/favicon.ico', url).href;
  }
  return info;
}

function pageStyles(): Rgba[] {
  const colors: (Rgba | null)[] = [];
  const probe = document.querySelectorAll('header, nav, button, [role="button"], h1, h2, a[href]');
  for (const el of [...probe].slice(0, 80)) {
    const s = getComputedStyle(el);
    colors.push(parseColor(s.backgroundColor), parseColor(s.color));
  }
  return colors.filter((c) => c !== null);
}

/** Empty when the icon is on another domain, because its pixels cannot be read then. */
function iconPixels(image: HTMLImageElement): Rgba[] {
  const size = 16;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  if (!g) return [];
  try {
    g.drawImage(image, 0, 0, size, size);
    const { data } = g.getImageData(0, 0, size, size);
    const out: Rgba[] = [];
    for (let i = 0; i < data.length; i += 4) {
      out.push({ r: data[i], g: data[i + 1], b: data[i + 2], a: data[i + 3] / 255 });
    }
    return out;
  } catch {
    return [];
  }
}

/**
 * Redraws an element from its colours, images and words. It is close, not exact: an extension
 * cannot copy the real pixels without a screenshot permission. The result stays on our canvas.
 */
export function snapshot(el: Element): { image: HTMLCanvasElement | null; color: string; cover: string } {
  const box = el.getBoundingClientRect();
  const cover = colorBehind(el.parentElement);
  const color = colorBehind(el);
  const scale = Math.min(1.5, 1000 / box.width, 800 / box.height);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(box.width * scale));
  canvas.height = Math.max(1, Math.round(box.height * scale));
  const g = canvas.getContext('2d');
  if (!g) return { image: null, color, cover };
  g.scale(scale, scale);
  g.translate(-box.x, -box.y);
  g.fillStyle = color;
  g.fillRect(box.x, box.y, box.width, box.height);

  for (const part of [el, ...[...el.querySelectorAll('*')].slice(0, 150)]) {
    const style = getComputedStyle(part);
    const r = part.getBoundingClientRect();
    if (!r.width || style.visibility === 'hidden') continue;
    if ((parseColor(style.backgroundColor)?.a ?? 0) > 0) {
      g.fillStyle = style.backgroundColor;
      g.fillRect(r.x, r.y, r.width, r.height);
    }
    if (part instanceof HTMLImageElement) drawImage(g, part, r, style.objectFit === 'cover');
    else if (part instanceof HTMLCanvasElement && part.width && part.height) {
      g.drawImage(part, r.x, r.y, r.width, r.height);
    } else if (part instanceof HTMLVideoElement && part.readyState >= 2) {
      g.drawImage(part, r.x, r.y, r.width, r.height);
    }
  }
  drawWords(g, el);
  return { image: canvas, color, cover };
}

function drawImage(g: CanvasRenderingContext2D, img: HTMLImageElement, r: DOMRect, crop: boolean): void {
  const { naturalWidth: iw, naturalHeight: ih } = img;
  if (!img.complete || !iw || !ih) return;
  const fit = crop ? Math.max(r.width / iw, r.height / ih) : 0;
  const sw = crop ? r.width / fit : iw;
  const sh = crop ? r.height / fit : ih;
  g.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, r.x, r.y, r.width, r.height);
}

function drawWords(g: CanvasRenderingContext2D, el: Element): void {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  let left = MAX_WORDS;
  g.textBaseline = 'middle';
  while (walker.nextNode() && left > 0) {
    const node = walker.currentNode as Text;
    const parent = node.parentElement;
    if (!parent) continue;
    const s = getComputedStyle(parent);
    g.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    g.fillStyle = s.color;
    for (const word of node.data.matchAll(/\S+/g)) {
      if (left-- <= 0) break;
      range.setStart(node, word.index);
      range.setEnd(node, word.index + word[0].length);
      const r = range.getBoundingClientRect();
      if (r.width) g.fillText(word[0], r.x, r.y + r.height / 2, r.width);
    }
  }
}

/** The first solid background colour at or above an element. */
function colorBehind(el: Element | null): string {
  for (let e = el; e; e = e.parentElement) {
    const color = getComputedStyle(e).backgroundColor;
    if ((parseColor(color)?.a ?? 0) > 0.9) return color;
  }
  return '#fff';
}

/** Where an element is now, in page coordinates, or null if it is not shown. */
export function locate(el: Element) {
  if (!el.isConnected || !(el.checkVisibility?.() ?? true)) return null;
  const r = el.getClientRects()[0];
  return r?.width ? { x: r.x + scrollX, y: r.y + scrollY, w: r.width, h: r.height } : null;
}
