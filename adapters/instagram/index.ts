import type { SiteAdapter } from '../../src/api';

/**
 * Instagram's class names are random and change with every release. This adapter only looks at
 * roles, sizes and positions.
 */
const BUTTON = 'button, [role="button"]';
const CONTROL = `${BUTTON}, a, [role="link"]`;
const POST = 'article, [role="article"]';

const isPost = (el: Element, r: DOMRect) =>
  r.width >= 280 && r.width <= 720 && r.height >= 320 && (el.matches(POST) || looksLikePost(el, r));

/** A tall column block with a large picture and at least one neighbour of the same width. */
function looksLikePost(el: Element, r: DOMRect): boolean {
  if (el.tagName !== 'DIV' || r.height > 1600 || el.closest(POST)) return false;
  const neighbour = el.nextElementSibling ?? el.previousElementSibling;
  if (!neighbour || Math.abs(neighbour.getBoundingClientRect().width - r.width) > 2) return false;
  return [...el.querySelectorAll('img, video')].some((m) => m.getBoundingClientRect().width > r.width * 0.8);
}

/** Stories: small pictures of the same size in a row near the top of the page. */
function isStory(el: Element, r: DOMRect): boolean {
  if (
    r.y + scrollY > 320 ||
    r.width < 44 ||
    r.width > 130 ||
    r.height < r.width * 0.8 ||
    r.height > r.width * 1.8
  ) {
    return false;
  }
  if (!el.matches(CONTROL) || !el.querySelector('img, canvas')) return false;
  const row = [...document.querySelectorAll(el.tagName)].filter((o) => {
    const b = o.getBoundingClientRect();
    return Math.abs(b.y - r.y) < 4 && Math.abs(b.width - r.width) < 4;
  });
  return row.length >= 3;
}

/** The like button is the first small icon button in the row under the picture of a post. */
function isLike(el: Element, r: DOMRect): boolean {
  if (!el.matches(BUTTON) || r.width < 14 || r.width > 56 || !el.querySelector('svg')) return false;
  const post = el.closest(POST) ?? el.parentElement?.closest('div:has(img)');
  const media = [...(post?.querySelectorAll('img, video') ?? [])].find(
    (m) => m.getBoundingClientRect().width > 200,
  );
  if (!post || !media || r.y < media.getBoundingClientRect().bottom - 8) return false;
  const first = [...post.querySelectorAll(BUTTON)].find((b) => {
    const box = b.getBoundingClientRect();
    return b.querySelector('svg') && box.width <= 56 && Math.abs(box.y - r.y) < 12;
  });
  return first === el;
}

const adapter: SiteAdapter = {
  id: 'instagram',
  suggests: 'instagram-runner',

  matches: (url) => /(^|\.)instagram\.com$/.test(url.hostname),

  classify(el, r) {
    if (isPost(el, r)) return { kind: 'platform', role: 'post' };
    if (isStory(el, r)) return { kind: 'portal', role: 'story' };
    if (isLike(el, r)) return { kind: 'powerup', role: 'like' };
    return undefined;
  },
};

export default adapter;
