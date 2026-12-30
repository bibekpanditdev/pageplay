import { APP_ID, APP_NAME } from '../config';
import type { Run } from './records';
import { formatTime } from './render';
import { drawSprite } from './sprites';
import type { ModeDefinition } from './types';

const W = 1200;
const H = 630;
const FONT = 'ui-monospace, Menlo, Consolas, monospace';

function duration(seconds: number): string {
  const s = Math.max(1, Math.round(seconds));
  if (s < 60) return s === 1 ? '1 second' : `${s} seconds`;
  return `${Math.floor(s / 60)} min ${s % 60} s`;
}

/** The sentence on the card. It never names the site. */
export function headline(mode: Pick<ModeDefinition, 'record'>, run: Run): string {
  if (mode.record === 'score') return `I scored ${run.score.toLocaleString('en')} points on this site`;
  return run.won
    ? `I finished this site in ${duration(run.time)}`
    : `This site beat me after ${duration(run.time)}`;
}

/** Only takes the numbers of the run, so nothing from the page can end up on the image. */
export function drawCard(g: CanvasRenderingContext2D, mode: ModeDefinition, run: Run): void {
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#ff9a3c';
  g.fillRect(0, 0, W, H);

  // A browser tab, like the menu.
  g.fillStyle = '#17132b';
  g.beginPath();
  g.roundRect(56, 48, 470, 120, [26, 26, 0, 0]);
  g.roundRect(56, 140, W - 112, H - 196, [0, 26, 26, 26]);
  g.fill();
  drawSprite(g, 'coin', 112, 104, 6);
  g.fillStyle = '#f4efff';
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  g.font = `bold 42px ${FONT}`;
  g.fillText(APP_NAME, 156, 106, 340);

  drawSprite(g, 'catJump', 940, 330, 17);
  for (const [x, y] of [
    [760, 250],
    [1080, 210],
    [1100, 480],
  ]) {
    drawSprite(g, 'coin', x, y, 5);
  }

  g.fillStyle = '#fff';
  g.font = `bold 54px ${FONT}`;
  let line = '';
  let y = 224;
  for (const word of headline(mode, run).split(' ')) {
    if (line && g.measureText(`${line} ${word}`).width > 610) {
      g.fillText(line, 100, y);
      line = word;
      y += 66;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  g.fillText(line, 100, y);

  const stats = [
    ['Mode', mode.name],
    ['Time', formatTime(run.time)],
    ['Score', run.score.toLocaleString('en')],
    ['Best combo', `x${run.maxCombo}`],
  ];
  let x = 100;
  for (const [name, value] of stats) {
    g.fillStyle = '#c9c0e6';
    g.font = `22px ${FONT}`;
    g.fillText(name, x, 480);
    g.fillStyle = '#ffd23f';
    g.font = `bold 30px ${FONT}`;
    g.fillText(value, x, 518);
    x += Math.max(g.measureText(value).width, 130) + 44;
  }
}

/** Saves the image through the browser's normal download. It is not sent anywhere. */
export async function saveCard(mode: ModeDefinition, run: Run): Promise<void> {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  drawCard(canvas.getContext('2d')!, mode, run);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'));
  if (!blob) return;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${APP_ID}-${mode.id}.png`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}
