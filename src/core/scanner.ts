import type { Classification, Rect, ScannedEntity, SiteAdapter } from './types';

const MAX_NODES = 6000;
const MAX_ENTITIES = 400;

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'IFRAME', 'OBJECT', 'EMBED', 'HEAD']);
const FIELD_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);
const BUTTON_INPUTS = new Set(['submit', 'button', 'reset', 'image']);

/** Common advert containers. They are left out of the game so that no mode can cover one. */
const AD_SELECTOR =
  'ins.adsbygoogle, [id^="google_ads"], [id^="div-gpt-ad"], [data-ad-slot], [data-ad-client], [aria-label="Advertisement"]';

/** Finds the visible elements inside `area` (screen coordinates) and says what each one is in the game. */
export function scan(root: Element, area: Rect, adapter?: SiteAdapter, ignore?: Element): ScannedEntity[] {
  const found: ScannedEntity[] = [];
  const screen = innerWidth * innerHeight;
  let visited = 0;

  const add = (el: Element, r: Rect, c: Classification) => {
    if (found.length < MAX_ENTITIES) {
      found.push({ el, kind: c.kind, role: c.role, x: r.x + scrollX, y: r.y + scrollY, w: r.w, h: r.h });
    }
  };

  const walk = (el: Element, clip: Rect, inText: boolean) => {
    if (el === ignore || SKIP_TAGS.has(el.tagName) || ++visited > MAX_NODES) return;

    const style = getComputedStyle(el);
    if (style.display === 'none' || Number(style.opacity || 1) < 0.05) return;
    // Only inline parts belong to the text block around them. A nested block stands on its own.
    if (!style.display.startsWith('inline')) inText = false;

    const box = el.getBoundingClientRect();
    const hasBox = box.width > 0 && box.height > 0;
    // A fixed element escapes the clipping of its parents.
    const outer = style.position === 'fixed' ? area : clip;
    const r = intersect(box, outer);
    if (hasBox && !r) return;
    if (el.matches(AD_SELECTOR)) return;

    const shown = r !== null && style.visibility !== 'hidden';
    let leaf = false;

    if (shown) {
      const own = adapter?.classify(el, box);
      if (own === 'skip') return;
      const c = own ?? classify(el, r, style, inText, screen);
      if (c) {
        if (c.kind === 'coin') {
          // The first line of a wrapped link, because the middle of its full box can be empty space.
          const line = intersect(el.getClientRects?.()[0] ?? box, outer) ?? r;
          if (line.w >= 4 && line.h >= 4) add(el, line, c);
        } else if (c.kind !== 'platform' || box.y >= r.y - 4) {
          // A platform whose top edge is cut off has nothing to stand on.
          add(el, c.role === 'text' ? (intersect(wordsBox(el, box), outer) ?? r) : r, c);
        }
        inText ||= c.role === 'text';
        leaf = c.kind !== 'coin' && c.kind !== 'platform';
        leaf ||= FIELD_TAGS.has(el.tagName);
      }
    }
    if (leaf) return;

    const inner = hasBox && r && clips(style) ? r : outer;
    for (const child of (el.shadowRoot ?? el).children) walk(child, inner, inText);
    // Slotted children of a shadow host are still in the light DOM.
    if (el.shadowRoot) for (const child of el.children) walk(child, inner, inText);
  };

  walk(root, area, false);
  return mergePlatforms(found);
}

function classify(
  el: Element,
  r: Rect,
  style: CSSStyleDeclaration,
  inText: boolean,
  screen: number,
): Classification | undefined {
  const tag = el.tagName;
  const role = el.getAttribute('role');
  const size = r.w * r.h;

  if (tag === 'VIDEO') return size > 6000 ? { kind: 'boss', role: 'video' } : undefined;

  if (
    tag === 'BUTTON' ||
    tag === 'SUMMARY' ||
    role === 'button' ||
    (tag === 'INPUT' && BUTTON_INPUTS.has((el as HTMLInputElement).type))
  ) {
    return r.w >= 12 && r.h >= 12 && size < screen * 0.2 ? { kind: 'bounce', role: 'button' } : undefined;
  }
  if ((tag === 'A' && el.hasAttribute('href')) || role === 'link') return { kind: 'coin', role: 'link' };

  if (tag === 'IMG' || tag === 'PICTURE' || tag === 'CANVAS' || tag === 'svg' || role === 'img') {
    // Small ones are icons, very large ones are backgrounds. Both would only get in the way.
    return r.w >= 32 && r.h >= 32 && size < screen * 0.45 ? { kind: 'block', role: 'image' } : undefined;
  }
  if (FIELD_TAGS.has(tag)) return r.w >= 24 ? { kind: 'platform', role: 'field' } : undefined;

  if (!inText && r.w >= 24 && r.h >= 8 && hasOwnText(el)) return { kind: 'platform', role: 'text' };

  if (r.w >= 80 && r.h >= 40 && size < screen * 0.5 && looksLikeCard(el, style)) {
    return { kind: 'platform', role: 'card' };
  }
  return undefined;
}

function hasOwnText(el: Element): boolean {
  for (const node of el.childNodes) {
    if (node.nodeType === Node.TEXT_NODE && node.nodeValue && node.nodeValue.trim().length > 1) return true;
  }
  return false;
}

/** A heading box is as wide as its column. This is only as wide as the words. */
function wordsBox(el: Element, box: DOMRect): DOMRect {
  const range = document.createRange();
  range.selectNodeContents(el);
  const words = range.getBoundingClientRect?.();
  return words?.width ? words : box;
}

function looksLikeCard(el: Element, style: CSSStyleDeclaration): boolean {
  if (el.tagName === 'ARTICLE' || el.getAttribute('role') === 'article') return true;
  if (parseFloat(style.borderTopWidth) > 0 && style.borderTopStyle !== 'none') return true;
  if (/\d/.test(style.boxShadow)) return true;
  return (
    parseFloat(style.borderTopLeftRadius) >= 4 &&
    !/^(transparent|rgba\(.*, 0\)|)$/.test(style.backgroundColor)
  );
}

const clips = (style: CSSStyleDeclaration) =>
  /hidden|clip|auto|scroll/.test(style.overflowX + style.overflowY);

function intersect(b: DOMRect | Rect, clip: Rect): Rect | null {
  const x = Math.max(b.x, clip.x);
  const y = Math.max(b.y, clip.y);
  const w = Math.min(b.x + ('w' in b ? b.w : b.width), clip.x + clip.w) - x;
  const h = Math.min(b.y + ('h' in b ? b.h : b.height), clip.y + clip.h) - y;
  return w > 0 && h > 0 ? { x, y, w, h } : null;
}

/** Drops plain platforms that would sit almost exactly on another one, such as a card and its title. */
function mergePlatforms(list: ScannedEntity[]): ScannedEntity[] {
  const kept: ScannedEntity[] = [];
  for (const e of list) {
    const same = (k: ScannedEntity) =>
      k.kind === 'platform' && Math.abs(k.y - e.y) < 10 && e.x >= k.x - 2 && e.x + e.w <= k.x + k.w + 2;
    const plain = e.kind === 'platform' && (e.role === 'text' || e.role === 'card');
    if (!plain || !kept.some(same)) kept.push(e);
  }
  return kept;
}
