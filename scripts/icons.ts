/** Draws the toolbar icons from the pixel art of the cat, so there are no image files to keep in sync. */
import { crc32, deflateSync } from 'node:zlib';
import { PALETTE, SPRITES } from '../src/core/sprite-data.ts';

/** A PNG file of the sprite. `size` must be a multiple of 16. */
export function icon(size: number): Buffer {
  const rows = SPRITES.catIdle;
  const scale = size / rows.length;
  const pixels = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const color = PALETTE[rows[Math.floor(y / scale)][Math.floor(x / scale)]];
      // Every row starts with one filter byte, which stays 0.
      if (color) pixels.writeUInt32BE(parseInt(color.slice(1) + 'ff', 16), y * (size * 4 + 1) + 1 + x * 4);
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 6], 8); // 8 bits per channel, with transparency
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([signature, chunk('IHDR', header), chunk('IDAT', deflateSync(pixels)), chunk('IEND')]);
}

function chunk(type: string, data = Buffer.alloc(0)): Buffer {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
}
