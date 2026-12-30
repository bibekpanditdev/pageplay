import {
  type Entity,
  type GameContext,
  type ModeDefinition,
  centerX,
  centerY,
  drawEntity,
  ledge,
} from '../../src/api';

type Picture = HTMLImageElement | null;
type Kind = 'still' | 'sliding' | 'crumbling';

interface Post {
  kind: Kind;
  picture: Picture;
  likeId: number;
  startX: number;
  /** Seconds since the player landed on a crumbling post. */
  worn: number;
}

const CARD_HEIGHT = 54;
const METRE = 40;

const mode: ModeDefinition = {
  id: 'instagram-runner',
  name: 'Instagram Runner',
  description: 'Climb an endless tower of feed posts. Stories are portals and likes are hearts.',
  record: 'score',
  winOnCoins: false,
  daily: true,
  // Finds the posts further down the feed too, without scrolling it.
  scanMargin: 2600,

  create() {
    // What the page offers. The tower is built from these, again and again.
    const pictures: Picture[] = [];
    const stories: Picture[] = [];
    const spare: Picture[] = [];

    const posts = new Map<Entity, Post>();
    const hearts = new Map<Entity, number>();
    /** Posts whose heart was collected. Only drawn that way. The real post is never liked. */
    const liked = new Set<number>();
    let built = 0;
    let nextY = 0;
    let lastX = 0;
    let startY = 0;
    let best = 0;

    function buildPost(game: GameContext) {
      const { view } = game;
      const i = built++;
      const hard = Math.min(1, i / 60);
      const w = i === 0 ? Math.min(420, view.w * 0.7) : 230 - hard * 90 + game.random() * 50;
      // Always within one jump of the post below.
      const reach = 250;
      const minX = Math.max(view.x + 10, lastX - reach);
      const maxX = Math.min(view.x + view.w - w - 10, lastX + reach);
      const x = i === 0 ? view.x + (view.w - w) / 2 : minX + game.random() * Math.max(0, maxX - minX);
      const luck = game.random();
      const kind: Kind =
        i < 6 || luck > 0.2 + hard * 0.3 ? 'still' : luck > 0.1 + hard * 0.12 ? 'sliding' : 'crumbling';

      const post = game.spawn({
        kind: 'platform',
        role: 'tower',
        x,
        y: nextY,
        w,
        h: CARD_HEIGHT,
        draw: drawPost,
      });
      const source = pictures.length ? pictures : spare;
      posts.set(post, { kind, picture: source[i % source.length] ?? null, likeId: i, startX: x, worn: 0 });

      if (i > 0 && i % 9 === 0) {
        const story = game.spawn({
          kind: 'portal',
          role: 'story',
          x: x + w / 2 - 23,
          y: nextY - 53,
          w: 46,
          h: 46,
        });
        const picture = stories[(i / 9) % (stories.length || 1)] ?? null;
        story.draw = (g, e) => drawStory(g, e, picture, game);
      } else if (i % 4 === 2) {
        const heart = game.spawn({
          kind: 'powerup',
          role: 'like',
          x: x + w - 34,
          y: nextY - 36,
          w: 24,
          h: 24,
        });
        heart.draw = (g, e) => drawEntity(g, e, game.time);
        hearts.set(heart, i);
      }
      lastX = x;
      nextY -= 114 + hard * 32 + game.random() * 22;
    }
    function drawPost(g: CanvasRenderingContext2D, e: Entity, game: GameContext) {
      const post = posts.get(e);
      if (!post) return;
      const shake = post.worn > 0 && !game.reducedMotion ? Math.sin(game.time * 60) * 2 : 0;
      const x = e.x + shake;
      g.globalAlpha = post.kind === 'crumbling' ? 0.75 : 1;
      g.fillStyle = '#fff';
      g.fillRect(x, e.y, e.w, e.h);
      const frame = { x: x + 6, y: e.y + 8, w: e.w - 44, h: e.h - 14 };
      if (!drawPicture(g, post.picture, frame)) {
        g.fillStyle = `hsl(${(post.likeId * 47) % 360} 55% 70%)`;
        g.fillRect(frame.x, frame.y, frame.w, frame.h);
      }
      g.globalAlpha = 1;
      drawHeartShape(g, x + e.w - 20, e.y + 22, liked.has(post.likeId));
      g.fillStyle = '#c9c0e6';
      g.fillRect(x + e.w - 30, e.y + 36, 20, 4);
      g.fillRect(x + e.w - 30, e.y + 43, 14, 4);
      ledge(g, { ...e, x }, { still: '#5ad1ff', sliding: '#c89bff', crumbling: '#ff9a3c' }[post.kind]);
    }

    return {
      // The page is only the material. The tower stands in its own space.
      mapEntity(_game, e) {
        const image = e.el && biggestImage(e.el);
        if (e.role === 'post') pictures.push(image);
        else if (e.role === 'story') stories.push(image);
        else if (e.role === 'image' && image) spare.push(image);
        return false;
      },

      init(game) {
        const { view, player } = game;
        game.freeCamera = true;
        game.floor = false;
        game.ceiling = false;
        view.x = 0;
        view.y = 0;
        nextY = view.h - 90;
        while (nextY > -view.h) buildPost(game);
        player.x = view.w / 2 - player.w / 2;
        player.y = view.h - 90 - player.h;
        startY = player.y;
        game.banner('Climb the feed!');
      },

      update(game, dt) {
        const { view, player } = game;
        const speed = Math.min(130, 14 + game.time * 0.9) * game.rules.danger;
        if (game.time > 2) view.y -= speed * dt;
        // Follow the player up quickly, but smoothly.
        const wanted = player.y - view.h * 0.42;
        if (wanted < view.y) view.y += (wanted - view.y) * Math.min(1, dt * 7);

        while (nextY > view.y - view.h) buildPost(game);

        for (const [e, post] of posts) {
          if (post.kind === 'sliding') e.x = post.startX + Math.sin(game.time * 1.3 + post.likeId) * 55;
          if (post.kind === 'crumbling') {
            if (player.standingOn === e) post.worn += dt;
            if (post.worn > 0.5) e.y += 620 * dt;
          }
        }
        // Forget what is far below.
        for (const e of [...game.entities]) {
          if (e.y > view.y + view.h + 200 || (e.gone && !posts.has(e))) {
            posts.delete(e);
            hearts.delete(e);
            game.remove(e);
          }
        }

        const height = Math.floor((startY - player.y) / METRE);
        if (height > best) {
          game.addScore((height - best) * 10);
          best = height;
        }
        if (player.y > view.y + view.h + 30) game.lose(`You climbed ${best} metres`);
      },

      onCollect(game, e) {
        const { player } = game;
        if (e.role === 'story') {
          player.launch(1500, 2);
          player.invulnerable = 1;
          game.addScore(250, centerX(e), centerY(e));
          game.particles.burst(centerX(player), player.y + player.h, {
            count: 40,
            color: '#c89bff',
            speed: 380,
            life: 0.8,
          });
        } else if (e.role === 'like') {
          liked.add(hearts.get(e)!);
          game.heal();
          game.addScore(100, centerX(e), centerY(e));
        }
      },

      background({ view }, g) {
        const sky = g.createLinearGradient(0, view.y, 0, view.y + view.h);
        sky.addColorStop(0, '#2b1650');
        sky.addColorStop(0.6, '#7a2a6b');
        sky.addColorStop(1, '#d9603b');
        g.fillStyle = sky;
        g.fillRect(view.x - 20, view.y - 20, view.w + 40, view.h + 40);
        g.fillStyle = 'rgb(255 255 255 / 0.5)';
        for (let i = 0; i < 40; i++) {
          const y = ((((i * 137 - view.y * 0.25) % view.h) + view.h) % view.h) + view.y;
          g.fillRect(view.x + ((i * 311) % view.w), y, 3, 3);
        }
      },

      render(game, g) {
        const { view } = game;
        g.font = 'bold 16px ui-monospace, Menlo, Consolas, monospace';
        g.textAlign = 'center';
        g.fillStyle = '#fff';
        g.fillText(`${best} m`, view.x + view.w / 2, view.y + 34);
      },
    };
  },
};

function biggestImage(el: Element): Picture {
  const all = el.tagName === 'IMG' ? [el as HTMLImageElement] : [...(el.querySelectorAll?.('img') ?? [])];
  return all.sort((a, b) => b.width * b.height - a.width * a.height)[0] ?? null;
}

/** Draws the middle of the picture. False when it has not loaded. */
function drawPicture(
  g: CanvasRenderingContext2D,
  img: Picture,
  r: { x: number; y: number; w: number; h: number },
) {
  if (!img?.complete || !img.naturalWidth) return false;
  const scale = Math.max(r.w / img.naturalWidth, r.h / img.naturalHeight);
  const sw = r.w / scale;
  const sh = r.h / scale;
  g.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, r.x, r.y, r.w, r.h);
  return true;
}

function drawStory(g: CanvasRenderingContext2D, e: Entity, picture: Picture, game: GameContext): void {
  g.save();
  g.beginPath();
  g.arc(centerX(e), centerY(e), e.w / 2 - 5, 0, Math.PI * 2);
  g.clip();
  g.fillStyle = '#2b1650';
  g.fillRect(e.x, e.y, e.w, e.h);
  drawPicture(g, picture, e);
  g.restore();
  drawEntity(g, e, game.time);
}

function drawHeartShape(g: CanvasRenderingContext2D, x: number, y: number, full: boolean): void {
  g.beginPath();
  g.moveTo(x, y + 8);
  g.bezierCurveTo(x - 14, y - 2, x - 7, y - 12, x, y - 4);
  g.bezierCurveTo(x + 7, y - 12, x + 14, y - 2, x, y + 8);
  g.lineWidth = 2;
  g.strokeStyle = full ? '#ff4d6d' : '#17132b';
  g.stroke();
  if (full) {
    g.fillStyle = '#ff4d6d';
    g.fill();
  }
}

export default mode;
