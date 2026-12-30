import type { Rect } from './types';

const MAX_PIECES = 420;

interface Piece {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  resting: boolean;
  /** Where the piece belongs. */
  homeX: number;
  homeY: number;
  image: HTMLCanvasElement | null;
  /** Which part of the image it shows, as fractions. */
  u: number;
  v: number;
  du: number;
  dv: number;
  color: string;
}
interface Cover {
  /** The entity itself, so the cover follows when the page layout moves it. */
  box: Rect;
  color: string;
}

/** Flying pieces of broken page elements, and the painted covers that hide the originals. */
export class Debris {
  readonly covers: Cover[] = [];
  private pieces: Piece[] = [];
  /** Counts from 1 to 0 while the pieces fly home. Negative when not restoring. */
  private restoring = -1;

  get count(): number {
    return this.pieces.length;
  }

  /** Cuts `box` into pieces that fly away from (`x`, `y`). */
  shatter(
    box: Rect,
    x: number,
    y: number,
    image: HTMLCanvasElement | null,
    color: string,
    cover: string,
  ): void {
    this.covers.push({ box, color: cover });
    const cols = Math.min(8, Math.max(1, Math.round(box.w / 45)));
    const rows = Math.min(6, Math.max(1, Math.round(box.h / 35)));
    const w = box.w / cols;
    const h = box.h / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const px = box.x + (c + 0.5) * w;
        const py = box.y + (r + 0.5) * h;
        const away = Math.atan2(py - y, px - x);
        const v = 120 + Math.random() * 260;
        this.pieces.push({
          x: px,
          y: py,
          w,
          h,
          vx: Math.cos(away) * v,
          vy: Math.sin(away) * v - 160,
          angle: 0,
          spin: (Math.random() - 0.5) * 9,
          resting: false,
          homeX: px,
          homeY: py,
          image,
          u: c / cols,
          v: r / rows,
          du: 1 / cols,
          dv: 1 / rows,
          color,
        });
      }
    }
    if (this.pieces.length > MAX_PIECES) this.pieces.splice(0, this.pieces.length - MAX_PIECES);
  }

  /** Removes the cover of an element that has left the page. */
  uncover(box: Rect): void {
    const i = this.covers.findIndex((c) => c.box === box);
    if (i >= 0) this.covers.splice(i, 1);
  }

  /** Sends every piece back to where it came from, then removes the covers. */
  restore(): void {
    if (this.pieces.length || this.covers.length) this.restoring = 1;
  }

  step(dt: number, view: Rect, pusher: Rect): void {
    if (this.restoring >= 0) {
      this.restoring -= dt / 1.2;
      const pull = 1 - Math.pow(0.002, dt / 0.6);
      for (const p of this.pieces) {
        p.x += (p.homeX - p.x) * pull;
        p.y += (p.homeY - p.y) * pull;
        p.angle -= p.angle * pull;
      }
      if (this.restoring < 0) {
        this.pieces = [];
        this.covers.length = 0;
      }
      return;
    }
    const floor = view.y + view.h;
    for (const p of this.pieces) {
      const near =
        Math.abs(p.x - pusher.x - pusher.w / 2) < (p.w + pusher.w) / 2 &&
        Math.abs(p.y - pusher.y - pusher.h / 2) < (p.h + pusher.h) / 2;
      if (near && p.y > p.homeY + 4) {
        p.vx += Math.sign(p.x - pusher.x - pusher.w / 2) * 900 * dt;
        p.vy -= 300 * dt;
        p.resting = false;
      }
      const half = Math.min(p.w, p.h) / 2;
      if (p.resting && p.y >= floor - half - 1) continue;
      p.vy += 1400 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;
      if (p.y > floor - half) {
        p.y = floor - half;
        p.vy *= -0.35;
        p.vx *= 0.7;
        p.spin *= 0.6;
        if (Math.abs(p.vy) < 60) {
          p.resting = true;
          p.vy = p.vx = 0;
          p.angle = Math.round(p.angle / (Math.PI / 2)) * (Math.PI / 2);
        }
      }
      if (p.x < view.x + half || p.x > view.x + view.w - half) p.vx = -p.vx * 0.5;
      p.x = Math.max(view.x + half, Math.min(view.x + view.w - half, p.x));
    }
  }

  drawCovers(g: CanvasRenderingContext2D): void {
    for (const { box, color } of this.covers) {
      g.fillStyle = color;
      g.fillRect(box.x - 1, box.y - 1, box.w + 2, box.h + 2);
    }
  }

  drawPieces(g: CanvasRenderingContext2D): void {
    for (const p of this.pieces) {
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.angle);
      if (p.image) {
        const { width, height } = p.image;
        g.drawImage(
          p.image,
          p.u * width,
          p.v * height,
          p.du * width,
          p.dv * height,
          -p.w / 2,
          -p.h / 2,
          p.w,
          p.h,
        );
      } else {
        g.fillStyle = p.color;
        g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      }
      g.strokeStyle = 'rgb(0 0 0 / 0.25)';
      g.lineWidth = 1;
      g.strokeRect(-p.w / 2, -p.h / 2, p.w, p.h);
      g.restore();
    }
  }
}
