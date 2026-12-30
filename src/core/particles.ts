const MAX = 260;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  total: number;
  size: number;
  color: string;
  gravity: number;
}
interface Popup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

export interface BurstOptions {
  count?: number;
  color?: string;
  speed?: number;
  life?: number;
  size?: number;
  gravity?: number;
}

/** Small square particles and rising score texts. Looks only, never affects the game. */
export class Particles {
  /** 0 to 1. Reduced motion lowers it. */
  amount = 1;
  private list: Particle[] = [];
  private popups: Popup[] = [];

  burst(x: number, y: number, o: BurstOptions = {}): void {
    const { color = '#fff', speed = 180, life = 0.5, size = 4, gravity = 500 } = o;
    const count = Math.ceil((o.count ?? 10) * this.amount);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random() * 0.7);
      const total = life * (0.5 + Math.random() * 0.5);
      this.list.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: total,
        total,
        size,
        color,
        gravity,
      });
    }
    if (this.list.length > MAX) this.list.splice(0, this.list.length - MAX);
  }

  popup(text: string, x: number, y: number, color = '#fff'): void {
    this.popups.push({ x, y, text, color, life: 0.8 });
    if (this.popups.length > 30) this.popups.shift();
  }

  step(dt: number): void {
    for (const p of this.list) {
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    }
    for (const p of this.popups) {
      p.y -= 45 * dt;
      p.life -= dt;
    }
    this.list = this.list.filter((p) => p.life > 0);
    this.popups = this.popups.filter((p) => p.life > 0);
  }

  draw(g: CanvasRenderingContext2D): void {
    for (const p of this.list) {
      g.globalAlpha = Math.min(1, (p.life / p.total) * 1.6);
      g.fillStyle = p.color;
      g.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    g.font = 'bold 14px ui-monospace, Menlo, Consolas, monospace';
    g.textAlign = 'center';
    g.lineWidth = 4;
    g.strokeStyle = '#17132b';
    for (const p of this.popups) {
      g.globalAlpha = Math.min(1, p.life * 3);
      g.strokeText(p.text, p.x, p.y);
      g.fillStyle = p.color;
      g.fillText(p.text, p.x, p.y);
    }
    g.globalAlpha = 1;
  }
}
