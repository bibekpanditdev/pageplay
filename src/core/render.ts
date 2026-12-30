import { ghostAt, type GhostRun } from './ghost';
import { centerX, centerY, clamp, overlaps } from './math';
import { drawSprite } from './sprites';
import type { SpriteName } from './sprite-data';
import type { Entity } from './types';
import type { World } from './world';

const INK = '#17132b';
const FONT = 'ui-monospace, Menlo, Consolas, monospace';

export function drawWorld(g: CanvasRenderingContext2D, world: World, ghost: GhostRun | null): void {
  const { view } = world;
  let dx = -Math.round(view.x);
  let dy = -Math.round(view.y);
  if (world.shakeTime > 0) {
    const s = world.shakeStrength * (world.shakeTime / 0.22);
    dx += (Math.random() - 0.5) * 2 * s;
    dy += (Math.random() - 0.5) * 2 * s;
  }

  g.clearRect(0, 0, view.w, view.h);
  g.save();
  g.translate(dx, dy);
  world.debris.drawCovers(g);
  world.renderBackground(g);
  g.restore();

  const hudBelow = hidesSomething(world);
  if (hudBelow) drawHud(g, world);

  g.save();
  g.translate(dx, dy);
  for (const e of world.entities) {
    if (e.gone || !overlaps(e, view)) continue;
    if (e.draw) e.draw(g, e, world);
    else drawEntity(g, e, world.time);
  }
  world.debris.drawPieces(g);
  world.renderMode(g);
  drawShots(g, world);
  if (ghost) drawGhost(g, ghost, world.time);
  drawPlayer(g, world);
  world.particles.draw(g);
  g.restore();
  if (!hudBelow) drawHud(g, world);
  drawBanner(g, world);
}

const HUD = { x: 12, y: 12, w: 236, h: 78 };

/** The score box goes behind the level while it would cover the player or a coin. */
function hidesSomething({ view, player, entities }: World): boolean {
  const box = { ...HUD, x: HUD.x + view.x, y: HUD.y + view.y };
  return overlaps(box, player) || entities.some((e) => e.kind === 'coin' && !e.gone && overlaps(box, e));
}

export function drawEntity(g: CanvasRenderingContext2D, e: Entity, time: number): void {
  const cx = centerX(e);
  const cy = centerY(e);
  switch (e.kind) {
    case 'platform':
      ledge(g, e, '#5ad1ff');
      break;
    case 'bounce': {
      ledge(g, e, '#7bed9f');
      const lift = Math.sin(time * 6 + e.id) * 2;
      g.fillStyle = '#7bed9f';
      g.strokeStyle = INK;
      g.lineWidth = 2;
      for (const y of [e.y - 9, e.y - 15]) {
        g.beginPath();
        g.moveTo(cx - 7, y + lift);
        g.lineTo(cx, y - 6 + lift);
        g.lineTo(cx + 7, y + lift);
        g.closePath();
        g.stroke();
        g.fill();
      }
      break;
    }
    case 'coin':
      drawSprite(g, 'coin', cx, cy + Math.sin(time * 4 + e.id) * 2, 2.25, Math.cos(time * 5 + e.id * 0.7));
      break;
    case 'block':
      corners(g, e, '#ff9a3c');
      if (e.hp < e.maxHp) cracks(g, e, 1 - e.hp / e.maxHp);
      break;
    case 'enemy':
      corners(g, e, '#ff4d6d');
      face(g, cx, cy, Math.min(e.w, e.h) * 0.4, time + e.id);
      break;
    case 'boss':
      corners(g, e, '#ff4d6d');
      break;
    case 'powerup':
      drawSprite(g, 'heart', cx, cy + Math.sin(time * 4 + e.id) * 3, 3);
      break;
    case 'portal':
      g.lineWidth = 5;
      for (const [i, color] of ['#ff7a90', '#ffd23f', '#5ad1ff'].entries()) {
        g.strokeStyle = color;
        g.beginPath();
        const a = time * 3 + (i * Math.PI * 2) / 3;
        g.arc(cx, cy, Math.min(e.w, e.h) / 2, a, a + 1.7);
        g.stroke();
      }
      break;
  }
}

/** The bright edge that shows where you can stand. */
export function ledge(g: CanvasRenderingContext2D, e: Entity, color: string): void {
  g.fillStyle = INK;
  g.fillRect(e.x - 1, e.y - 2, e.w + 2, 6);
  g.fillStyle = color;
  g.fillRect(e.x, e.y - 1, e.w, 3);
}

function corners(g: CanvasRenderingContext2D, e: Entity, color: string): void {
  const n = Math.min(16, e.w / 3, e.h / 3);
  const path = new Path2D();
  for (const [x, y, sx, sy] of [
    [e.x, e.y, 1, 1],
    [e.x + e.w, e.y, -1, 1],
    [e.x, e.y + e.h, 1, -1],
    [e.x + e.w, e.y + e.h, -1, -1],
  ]) {
    path.moveTo(x + n * sx, y);
    path.lineTo(x, y);
    path.lineTo(x, y + n * sy);
  }
  g.strokeStyle = INK;
  g.lineWidth = 6;
  g.stroke(path);
  g.strokeStyle = color;
  g.lineWidth = 3;
  g.stroke(path);
}

function cracks(g: CanvasRenderingContext2D, e: Entity, amount: number): void {
  const lines = Math.ceil(amount * 6);
  const reach = Math.min(e.w, e.h) * 0.55;
  g.lineWidth = 2;
  for (const [offset, color] of [
    [1, 'rgb(255 255 255 / 0.7)'],
    [0, INK],
  ] as const) {
    g.strokeStyle = color;
    g.beginPath();
    for (let i = 0; i < lines; i++) {
      const a = e.id + i * 1.05;
      const x = centerX(e) + offset;
      const y = centerY(e) + offset;
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * reach * 0.5, y + Math.sin(a) * reach * 0.5);
      g.lineTo(x + Math.cos(a + 0.35) * reach, y + Math.sin(a + 0.35) * reach);
    }
    g.stroke();
  }
}

/** Two angry eyes and a mouth. */
export function face(g: CanvasRenderingContext2D, x: number, y: number, size: number, time: number): void {
  const blink = Math.sin(time * 1.7) > 0.96 ? 0.15 : 1;
  const u = size / 8;
  for (const side of [-1, 1]) {
    g.fillStyle = INK;
    g.fillRect(x + side * u * 3 - u * 2, y - u * 2.5 * blink, u * 4, u * 4.5 * blink);
    g.fillStyle = '#fff';
    g.fillRect(x + side * u * 3 - u * 1.4, y - u * 2 * blink, u * 2.8, u * 3.4 * blink);
    g.fillStyle = '#ff4d6d';
    g.fillRect(x + side * u * 2.6 - u * 0.6, y - u * 0.8 * blink, u * 1.4, u * 1.8 * blink);
    g.fillStyle = INK;
    g.beginPath();
    g.moveTo(x + side * u * 5.4, y - u * 4.2);
    g.lineTo(x + side * u * 0.8, y - u * 2.2);
    g.lineTo(x + side * u * 0.8, y - u * 3.4);
    g.lineTo(x + side * u * 5.4, y - u * 5.4);
    g.fill();
  }
  g.fillStyle = INK;
  g.fillRect(x - u * 3, y + u * 4, u * 6, u * 2);
  g.fillStyle = '#fff';
  for (let i = 0; i < 3; i++) g.fillRect(x - u * 2.4 + i * u * 1.8, y + u * 4, u * 1.1, u);
}

function drawShots(g: CanvasRenderingContext2D, world: World): void {
  for (const s of world.shots) {
    g.fillStyle = INK;
    g.fillRect(s.x - s.r - 1.5, s.y - s.r - 1.5, s.r * 2 + 3, s.r * 2 + 3);
    g.fillStyle = s.color;
    g.fillRect(s.x - s.r, s.y - s.r, s.r * 2, s.r * 2);
    g.fillStyle = '#fff';
    g.fillRect(s.x - s.r / 2, s.y - s.r / 2, s.r, s.r);
  }
}

function drawPlayer(g: CanvasRenderingContext2D, { player: p, time, status }: World): void {
  if (status === 'playing' && p.invulnerable > 0 && Math.floor(time * 14) % 2) return;
  let name: SpriteName = 'catIdle';
  if (p.wall && !p.grounded && p.vy > 0) name = 'catWall';
  else if (!p.grounded) name = 'catJump';
  else if (Math.abs(p.vx) > 20) name = Math.floor(time * 11) % 2 ? 'catRunA' : 'catRunB';
  drawSprite(g, name, centerX(p), p.y + p.h - 16, 2, p.facing);
}

function drawGhost(g: CanvasRenderingContext2D, run: GhostRun, time: number): void {
  const at = ghostAt(run, time);
  if (!at) return;
  g.globalAlpha = 0.4;
  drawSprite(g, 'catRunA', at.x + 10, at.y + 11, 2, at.facing);
  g.globalAlpha = 1;
}

/** A health bar in world coordinates, for bosses. */
export function healthBar(g: CanvasRenderingContext2D, x: number, y: number, w: number, e: Entity): void {
  g.fillStyle = INK;
  g.fillRect(x, y, w, 14);
  g.fillStyle = '#4a3f6b';
  g.fillRect(x + 3, y + 3, w - 6, 8);
  g.fillStyle = e.hp / e.maxHp > 0.35 ? '#ff4d6d' : '#ffd23f';
  g.fillRect(x + 3, y + 3, (w - 6) * clamp(e.hp / e.maxHp, 0, 1), 8);
}

export const formatTime = (s: number) =>
  s < 60 ? s.toFixed(2) : `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, '0')}`;

function drawHud(g: CanvasRenderingContext2D, world: World): void {
  const { player: p } = world;
  const coinsLeft = world.coinsLeft;
  const total = world.coins + coinsLeft;

  g.fillStyle = 'rgb(23 19 43 / 0.88)';
  g.beginPath();
  g.roundRect(HUD.x, HUD.y, HUD.w, total ? HUD.h : 56, 8);
  g.fill();

  for (let i = 0; i < p.maxHp; i++) {
    g.globalAlpha = i < p.hp ? 1 : 0.25;
    drawSprite(g, 'heart', 30 + i * 20, 30, 2);
  }
  g.globalAlpha = 1;

  g.textBaseline = 'alphabetic';
  g.textAlign = 'right';
  g.fillStyle = '#fff';
  g.font = `bold 17px ${FONT}`;
  g.fillText(formatTime(world.time), 236, 35);
  g.textAlign = 'left';
  g.fillStyle = '#ffd23f';
  g.fillText(world.score.toLocaleString('en'), 22, 58);
  if (total) {
    drawSprite(g, 'coin', 30, 74, 1.5);
    g.fillStyle = '#fff';
    g.font = `bold 14px ${FONT}`;
    g.fillText(`${world.coins}/${total}`, 44, 79);
  }
  if (world.combo > 1) {
    g.textAlign = 'right';
    g.fillStyle = '#7bed9f';
    g.font = `bold 17px ${FONT}`;
    g.fillText(`x${world.combo}`, 236, 58);
  }
}

function drawBanner(g: CanvasRenderingContext2D, world: World): void {
  const { view } = world;
  if (world.bannerTime > 0) {
    g.globalAlpha = clamp(world.bannerTime * 3, 0, 1);
    g.textAlign = 'center';
    g.font = `bold ${Math.min(34, view.w / 18)}px ${FONT}`;
    g.lineWidth = 8;
    g.lineJoin = 'round';
    g.strokeStyle = INK;
    g.strokeText(world.bannerText, view.w / 2, view.h * 0.3);
    g.fillStyle = '#fff';
    g.fillText(world.bannerText, view.w / 2, view.h * 0.3);
    g.globalAlpha = 1;
  }
}
