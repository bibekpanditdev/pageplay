// @vitest-environment jsdom
import { afterEach, expect, test } from 'vitest';
import { scan, useFakeLayout } from '../../src/testing';
import adapter from '.';

useFakeLayout();
Object.assign(globalThis, { innerWidth: 1280, innerHeight: 900 });
const roles = (html: string) => {
  document.body.append(document.createRange().createContextualFragment(html));
  return scan(document.body, { x: 0, y: 0, w: 1280, h: 900 }, adapter).map((e) => e.role);
};
afterEach(() => document.body.replaceChildren());

const icon = (x: number, y: number) => `<div role="button" data-rect="${x},${y},40,40"><svg></svg></div>`;
const post = (tag: string, y: number) => `
  <${tag} data-rect="400,${y},470,640">
    <img data-rect="400,${y + 60},470,470">
    <section data-rect="400,${y + 540},470,40">${icon(400, y + 540)}${icon(440, y + 540)}${icon(830, y + 540)}</section>
  </${tag}>`;

test('finds posts by role and only the first icon as the like button', () => {
  expect(roles(post('article', 100))).toEqual(['post', 'image', 'like', 'button', 'button']);
});

test('finds posts by size when the role is gone', () => {
  const found = roles(`<div data-rect="400,0,470,1300">${post('div', 0)}${post('div', 650)}</div>`);
  expect(found.filter((r) => r === 'post')).toHaveLength(2);
});

test('finds a row of stories, but not a single avatar', () => {
  const story = (x: number) => `<button data-rect="${x},20,66,90"><img data-rect="${x},20,66,66"></button>`;
  expect(roles(story(400) + story(480) + story(560))).toEqual(['story', 'story', 'story']);
  document.body.replaceChildren();
  expect(roles(story(400))).toEqual(['button']);
});
