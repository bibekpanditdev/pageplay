// @vitest-environment jsdom
import { beforeEach, expect, test } from 'vitest';
import { useFakeLayout } from '../testing';
import { scan } from './scanner';
import type { SiteAdapter } from './types';

useFakeLayout();
const screen = { x: 0, y: 0, w: 1000, h: 700 };
const run = (adapter?: SiteAdapter) =>
  scan(document.body, screen, adapter).map((e) => `${e.kind}:${e.role}@${e.x},${e.y},${e.w},${e.h}`);

const page = (html: string) => {
  document.body.replaceChildren(document.createRange().createContextualFragment(html));
};

beforeEach(() => {
  Object.assign(globalThis, { innerWidth: 1000, innerHeight: 700 });
});

test('turns page elements into typed entities', () => {
  page(`
    <p data-rect="10,100,400,60">Some text <a href="/x" data-rect="80,100,60,18">link</a></p>
    <img data-rect="500,100,200,150">
    <button data-rect="10,300,90,30">Go</button>
    <video data-rect="500,300,320,180"></video>
    <input data-rect="10,400,200,30">
  `);
  expect(run()).toEqual([
    'platform:text@10,100,400,60',
    'coin:link@80,100,60,18',
    'block:image@500,100,200,150',
    'bounce:button@10,300,90,30',
    'boss:video@500,300,320,180',
    'platform:field@10,400,200,30',
  ]);
});

test('ignores what the user cannot see', () => {
  page(`
    <a href="#" data-rect="10,900,60,18">below the screen</a>
    <a href="#" style="display:none" data-rect="10,10,60,18">none</a>
    <a href="#" style="visibility:hidden" data-rect="10,10,60,18">hidden</a>
    <a href="#" style="opacity:0" data-rect="10,10,60,18">clear</a>
    <div style="overflow:hidden" data-rect="0,0,100,100"><a href="#" data-rect="300,10,60,18">clipped</a></div>
  `);
  expect(run()).toEqual([]);
});

test('leaves icons, backgrounds, frames and adverts alone', () => {
  page(`
    <img data-rect="0,0,16,16">
    <img data-rect="0,0,1000,700">
    <iframe data-rect="0,0,300,250"></iframe>
    <ins class="adsbygoogle" data-rect="0,0,300,250"><a href="#" data-rect="0,0,300,250">buy</a></ins>
  `);
  expect(run()).toEqual([]);
});

test('makes one platform for a card and the title on its top edge', () => {
  page(`
    <article data-rect="10,100,400,200">
      <h2 data-rect="14,104,300,30">Title</h2>
      <p data-rect="14,180,300,30">Body <b data-rect="60,180,40,16">bold</b></p>
    </article>`);
  expect(run()).toEqual(['platform:card@10,100,400,200', 'platform:text@14,180,300,30']);
});

test('drops platforms whose top edge is above the screen', () => {
  page('<p data-rect="10,-50,400,200">Long text</p>');
  expect(run()).toEqual([]);
});

test('an adapter can rename or skip elements', () => {
  page('<img id="a" data-rect="0,0,100,100"><div id="b" data-rect="0,200,100,100">text</div>');
  const adapter: SiteAdapter = {
    id: 'demo',
    matches: () => true,
    classify: (el) =>
      el.id === 'a' ? { kind: 'enemy', role: 'thumbnail' } : el.id === 'b' ? 'skip' : undefined,
  };
  expect(run(adapter)).toEqual(['enemy:thumbnail@0,0,100,100']);
});
