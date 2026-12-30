// @vitest-environment jsdom
import { afterEach, expect, test } from 'vitest';
import { scan, useFakeLayout } from '../../src/testing';
import adapter from '.';

useFakeLayout();
Object.assign(globalThis, { innerWidth: 1280, innerHeight: 720 });
const roles = (html: string) => {
  document.body.append(document.createRange().createContextualFragment(html));
  return scan(document.body, { x: 0, y: 0, w: 1280, h: 720 }, adapter).map((e) => `${e.kind}:${e.role}`);
};
afterEach(() => document.body.replaceChildren());

test('matches YouTube and nothing that only looks like it', () => {
  expect(adapter.matches(new URL('https://www.youtube.com/watch?v=1'))).toBe(true);
  expect(adapter.matches(new URL('https://m.youtube.com/'))).toBe(true);
  expect(adapter.matches(new URL('https://notyoutube.com/'))).toBe(false);
});

test('finds the boss, the progress bar, thumbnails and comments', () => {
  expect(
    roles(`
      <div id="movie_player" data-rect="20,70,800,450">
        <video data-rect="20,70,800,450"></video>
        <div class="ytp-progress-bar" role="slider" data-rect="30,480,780,6"></div>
        <button data-rect="30,490,40,30">Play</button>
      </div>
      <a href="/watch?v=2" data-rect="860,70,168,94"><img data-rect="860,70,168,94"></a>
      <ytd-comment-view-model data-rect="20,600,600,60"></ytd-comment-view-model>
    `),
  ).toEqual(['boss:video', 'platform:progress', 'enemy:thumbnail', 'platform:comment']);
});

test('never touches adverts and knows when one is playing', () => {
  expect(
    roles(
      '<ytd-ad-slot-renderer data-rect="860,70,300,250"><a href="/watch" data-rect="860,70,300,170"><img></a></ytd-ad-slot-renderer>',
    ),
  ).toEqual([]);
  expect(adapter.adPlaying!()).toBe(false);
  roles('<div class="html5-video-player ad-showing"></div>');
  expect(adapter.adPlaying!()).toBe(true);
});
