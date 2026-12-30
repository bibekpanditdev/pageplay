import type { SiteAdapter } from '../../src/api';

const ADS = [
  'ytd-ad-slot-renderer',
  'ytd-in-feed-ad-layout-renderer',
  'ytd-promoted-sparkles-web-renderer',
  'ytd-player-legacy-desktop-watch-ads-renderer',
  '#masthead-ad',
  '#player-ads',
  '.ytp-ad-module',
].join();
const PLAYER = '#movie_player, .html5-video-player';
const COMMENT = 'ytd-comment-view-model, ytd-comment-renderer, #comments [role="article"]';

const adapter: SiteAdapter = {
  id: 'youtube',
  suggests: 'youtube-boss',

  matches: (url) => /(^|\.)youtube\.com$/.test(url.hostname),

  classify(el, r) {
    if (el.matches(ADS)) return 'skip';

    if (el.tagName === 'VIDEO') {
      // Small ones are the previews that play when the mouse is over a thumbnail.
      return r.width > 300 ? { kind: 'boss', role: 'video' } : 'skip';
    }
    if (el.closest(PLAYER)) {
      if (r.width > 200 && r.height < 40 && el.matches('.ytp-progress-bar, [role="slider"]')) {
        return { kind: 'platform', role: 'progress' };
      }
      // Player buttons would only be in the way of the fight.
      if (el.matches('button, a, img, svg')) return 'skip';
      return undefined;
    }
    if (el.matches(COMMENT)) return { kind: 'platform', role: 'comment' };

    // A thumbnail is a link to a video with a wide picture in it. The tag names around it change often.
    const ratio = r.width / r.height;
    if (
      r.width > 90 &&
      ratio > 1.4 &&
      ratio < 2.1 &&
      el.matches('a[href*="/watch"], a[href*="/shorts/"]') &&
      el.querySelector('img')
    ) {
      return { kind: 'enemy', role: 'thumbnail' };
    }
    return undefined;
  },

  adPlaying: () => document.querySelector('.ad-showing, .ad-interrupting') !== null,
};

export default adapter;
