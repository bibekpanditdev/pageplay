import { PALETTE, SPRITES, type SpriteName } from './sprite-data';

const cache = new Map<SpriteName, HTMLCanvasElement>();

function bake(name: SpriteName): HTMLCanvasElement {
  const rows: string[] = SPRITES[name];
  const canvas = document.createElement('canvas');
  canvas.width = rows[0].length;
  canvas.height = rows.length;
  const g = canvas.getContext('2d')!;
  rows.forEach((row, y) => {
    [...row].forEach((c, x) => {
      if (c === '.') return;
      g.fillStyle = PALETTE[c];
      g.fillRect(x, y, 1, 1);
    });
  });
  return canvas;
}

/** Draws a sprite with its centre at (`cx`, `cy`). A negative `scaleX` mirrors it. */
export function drawSprite(
  g: CanvasRenderingContext2D,
  name: SpriteName,
  cx: number,
  cy: number,
  scale: number,
  scaleX = 1,
): void {
  let image = cache.get(name);
  if (!image) cache.set(name, (image = bake(name)));
  const w = image.width * scale;
  const h = image.height * scale;
  g.save();
  g.translate(Math.round(cx), Math.round(cy));
  g.scale(scaleX, 1);
  g.drawImage(image, -w / 2, -h / 2, w, h);
  g.restore();
}
