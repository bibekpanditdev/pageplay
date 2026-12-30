import { APP_ID } from '../config';
import { AudioBox } from './audio';
import { type Daily, dailyFor, today } from './daily';
import { GhostRecorder, type GhostRun, ghostKey, saveGhost } from './ghost';
import { Input } from './input';
import { hash } from './math';
import { HOST_ID, createOverlay } from './overlay';
import { describePage, locate, snapshot } from './page';
import { type Best, type Run, bestKey, isBetter } from './records';
import { drawWorld, formatTime } from './render';
import { scan } from './scanner';
import { type Settings, loadSettings, rulesFor, saveSettings, wantsReducedMotion } from './settings';
import { saveCard } from './share-card';
import { load, save } from './storage';
import { CSS } from './style';
import type { ModeDefinition, PageInfo, SiteAdapter } from './types';
import { button, closePanel, h, keyName, showPanel } from './ui';
import { watchPage } from './watch';
import { STEP, World } from './world';

export interface SessionOptions {
  modes: ModeDefinition[];
  adapters: SiteAdapter[];
  url: URL;
  /** Starts this mode at once instead of showing the menu. */
  startMode?: string;
  openSettings(): void;
  /** Called after everything has been put back. */
  onStop(): void;
}

type State = 'menu' | 'playing' | 'paused' | 'result';

/** One run of the extension on one page. `stop` undoes everything it did. */
export class Session {
  world: World | null = null;
  state: State = 'menu';

  private readonly o: SessionOptions;
  private readonly settings: Settings;
  private readonly adapter: SiteAdapter | undefined;
  private readonly page: PageInfo;
  private readonly overlay = createOverlay(CSS);
  private readonly audio = new AudioBox();
  private readonly life = new AbortController();
  private readonly input: Input;
  private readonly muteButton = button('', () => this.toggleMute());
  private readonly before = { left: scrollX, top: scrollY, focus: document.activeElement };
  private frameId = 0;
  private lastFrame = 0;
  private owed = 0;
  private endWait = 0;
  private daily: Daily | null = null;
  private ghost: GhostRun | null = null;
  private recorder = new GhostRecorder();

  static async start(o: SessionOptions): Promise<Session> {
    const settings = await loadSettings();
    try {
      return new Session(o, settings);
    } catch (error) {
      document.getElementById(HOST_ID)?.remove();
      o.onStop();
      throw error;
    }
  }

  private constructor(o: SessionOptions, settings: Settings) {
    this.o = o;
    this.settings = settings;
    this.adapter = o.adapters.find((a) => a.matches(o.url));
    this.page = describePage(o.url, this.adapter);
    this.audio.muted = settings.muted;
    this.audio.volume = settings.volume;

    const { overlay, life } = this;
    this.updateMuteButton();
    // The canvas is on top so that nothing in the level hides behind the buttons. Clicks fall through it.
    const surface = h('div', { className: 'surface' });
    const quit = button('Quit (Esc)', () => this.stop());
    overlay.canvas.before(surface, h('div', { className: 'bar' }, this.muteButton, quit));
    // Page scripts must not react to clicks in the game.
    for (const type of [
      'click',
      'mousedown',
      'mouseup',
      'pointerdown',
      'pointerup',
      'dblclick',
      'contextmenu',
    ]) {
      overlay.host.addEventListener(type, (e) => e.stopPropagation());
    }

    this.input = new Input(
      settings,
      surface,
      overlay.host,
      {
        onQuit: () => this.stop(),
        onPause: () => this.togglePause(),
        onMute: () => this.toggleMute(),
        onGesture: () => this.audio.unlock(),
        playing: () => this.state === 'playing' || this.state === 'paused',
      },
      life.signal,
    );
    watchPage(overlay.host, () => this.guard(() => this.rescan()), life.signal);
    addEventListener('resize', () => overlay.fit(), { signal: life.signal });
    addEventListener('pagehide', () => this.stop(), { signal: life.signal });
    const first = o.modes.find((m) => m.id === o.startMode);
    if (first) this.play(first);
    else void this.showMenu();
  }

  stop(): void {
    if (this.life.signal.aborted) return;
    this.life.abort();
    cancelAnimationFrame(this.frameId);
    try {
      this.world?.end();
    } catch (error) {
      console.error(`[${APP_ID}] the mode failed while closing`, error);
    }
    this.audio.close();
    this.overlay.remove();
    this.resetScroll();
    if (this.before.focus instanceof HTMLElement) this.before.focus.focus({ preventScroll: true });
    this.o.onStop();
  }

  play(mode: ModeDefinition, daily: Daily | null = null): void {
    const { overlay, page } = this;
    this.daily = daily;
    this.world?.end();
    this.resetScroll();
    closePanel(overlay.root);
    overlay.canvas.focus({ preventScroll: true });

    const world = new World({
      mode,
      page,
      view: { x: scrollX, y: scrollY, w: innerWidth, h: innerHeight },
      rules: daily ? { ...daily.rules } : rulesFor(this.settings.difficulty),
      seed: page.seed ^ hash(mode.id) ^ (daily?.seed ?? 0),
      reducedMotion: wantsReducedMotion(this.settings),
      host: {
        sound: (name, pitch) => this.audio.play(name, pitch),
        snapshot,
        locate,
        scrollTo: (top) => scrollTo({ top, behavior: 'instant' }),
      },
    });
    this.world = world;
    this.endWait = 1.1;
    this.recorder = new GhostRecorder();
    this.ghost = null;
    void load<GhostRun>(this.ghostKey(mode)).then((ghost) => {
      if (this.world === world) this.ghost = ghost ?? null;
    });
    this.guard(() => {
      this.rescan();
      world.start();
      this.rescan();
    });
    this.run();
  }

  private run(): void {
    this.setState('playing');
    this.owed = 0;
    this.lastFrame = performance.now();
    cancelAnimationFrame(this.frameId);
    this.frameId = requestAnimationFrame(this.frame);
  }

  private readonly frame = (now: number): void => {
    const world = this.world;
    if (!world || this.state !== 'playing') return;
    this.frameId = requestAnimationFrame(this.frame);
    // After a long pause, such as another tab, continue instead of catching up.
    const elapsed = Math.min(0.1, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    this.guard(() => {
      this.owed += elapsed;
      for (; this.owed >= STEP; this.owed -= STEP) {
        this.followPage(world);
        world.step(STEP, this.input.read(world.view.x, world.view.y));
      }
      this.followPage(world);
      const p = world.player;
      this.recorder.record(world.time, p.x, p.y, p.facing);
      drawWorld(this.overlay.g, world, this.ghost);
      if (world.status === 'playing') return;
      this.endWait -= elapsed;
      if (this.endWait <= 0) void this.finish(world);
    });
  };

  private followPage({ view, freeCamera }: World): void {
    view.w = innerWidth;
    view.h = innerHeight;
    if (freeCamera) return;
    view.x = scrollX;
    view.y = scrollY;
  }

  private ghostKey(mode: ModeDefinition): string {
    return ghostKey(this.daily ? `daily-${this.daily.date}` : mode.id, this.page.seed);
  }

  private bestKey(mode: ModeDefinition): string {
    return this.daily ? `daily:${this.daily.date}` : bestKey(mode.id, this.page.host);
  }

  private rescan(): void {
    const world = this.world;
    if (!world || world.status !== 'playing') return;
    const margin = world.mode.scanMargin ?? 0;
    const area = { x: 0, y: -margin, w: innerWidth, h: innerHeight + margin * 2 };
    world.syncPage(scan(document.documentElement, area, this.adapter, this.overlay.host));
    this.overlay.host.dataset.coins = `${world.coins}/${world.coins + world.coinsLeft}`;
  }

  /** A broken mode must not leave the overlay on the page. */
  private guard(work: () => void): void {
    try {
      work();
    } catch (error) {
      console.error(`[${APP_ID}] stopped because of an error`, error);
      this.stop();
    }
  }

  private setState(state: State): void {
    this.state = state;
    this.overlay.host.dataset.state = state;
    if (state !== 'playing') this.input.release();
  }

  private resetScroll(): void {
    scrollTo({ left: this.before.left, top: this.before.top, behavior: 'instant' });
  }

  private togglePause(): void {
    if (this.state === 'paused') {
      closePanel(this.overlay.root);
      this.overlay.canvas.focus({ preventScroll: true });
      this.run();
    } else if (this.state === 'playing' && this.world?.status === 'playing') {
      this.setState('paused');
      showPanel(
        this.overlay.root,
        'Paused',
        h('h2', {}, 'Paused'),
        h(
          'div',
          { className: 'row' },
          button('Continue', () => this.togglePause(), 'main'),
          button('Choose another mode', () => void this.showMenu()),
        ),
      );
    }
  }

  private toggleMute(): void {
    this.audio.muted = this.settings.muted = !this.settings.muted;
    this.updateMuteButton();
    void saveSettings(this.settings);
  }

  private updateMuteButton(): void {
    this.muteButton.textContent = this.settings.muted ? 'Sound: off' : 'Sound: on';
  }

  private async showMenu(): Promise<void> {
    const { modes } = this.o;
    const daily = dailyFor(today(), modes);
    const best = await Promise.all(modes.map((m) => load<Best>(bestKey(m.id, this.page.host))));
    const dailyBest = daily && (await load<Best>(`daily:${daily.date}`));
    if (this.life.signal.aborted) return;
    this.setState('menu');
    const bestText = (m: ModeDefinition, b: Best) =>
      m.record === 'time' ? formatTime(b.time) : b.score.toLocaleString('en');

    const entry = (mode: ModeDefinition, i: number) => {
      const suggested = mode.id === this.adapter?.suggests;
      const b = best[i];
      return h(
        'button',
        { type: 'button', className: suggested ? 'mode main' : 'mode', onclick: () => this.play(mode) },
        h('b', {}, mode.name),
        h('span', {}, mode.description),
        b && h('em', {}, `Best here: ${bestText(mode, b)}`),
      );
    };
    const items = modes.map(entry);
    items.sort((a, b) => Number(b.classList.contains('main')) - Number(a.classList.contains('main')));
    const dailyItem =
      daily &&
      h(
        'button',
        { type: 'button', className: 'mode wide', onclick: () => this.play(daily.mode, daily) },
        h('b', {}, `Daily challenge: ${daily.mode.name}`),
        h('span', {}, `${daily.twists.join(' + ')}. Everyone gets these rules today.`),
        dailyBest && h('em', {}, `Your best today: ${bestText(daily.mode, dailyBest)}`),
      );

    const k = this.settings.keys;
    const key = (code: string) => h('kbd', {}, keyName(code));
    showPanel(
      this.overlay.root,
      'Choose a mode',
      h('div', { className: 'list' }, ...items, dailyItem),
      h(
        'p',
        { className: 'keys' },
        ...['Move ', key(k.left[0]), ' ', key(k.right[0]), '  Jump ', key(k.jump[0])],
        ...['  Shoot ', key(k.fire[0]), ' or click', '  Drop down ', key(k.down[0]), '+', key(k.jump[0])],
        ...['  Pause ', key(k.pause[0])],
      ),
      h(
        'div',
        { className: 'row' },
        button('Settings', () => this.o.openSettings()),
      ),
    );
  }

  private async finish(world: World): Promise<void> {
    this.setState('result');
    const { mode } = world;
    const run: Run = {
      time: world.time,
      score: world.score,
      maxCombo: world.maxCombo,
      won: world.status === 'won',
    };
    const { daily } = this;
    const key = this.bestKey(mode);
    const best = await load<Best>(key);
    const record = isBetter(mode, run, best);
    if (record) await save(key, { time: run.time, score: run.score } satisfies Best);
    await saveGhost(this.ghostKey(mode), mode, run, this.recorder.samples);
    if (this.life.signal.aborted) return;

    const where = daily ? 'today' : 'on this site';
    const stat = (name: string, value: string) => h('div', {}, h('dt', {}, name), h('dd', {}, value));
    showPanel(
      this.overlay.root,
      'Result',
      h('h2', {}, run.won ? 'Level complete' : world.loseReason),
      record && h('p', {}, best ? `New best ${where}!` : `First record ${where}.`),
      h(
        'dl',
        {},
        stat('Time', formatTime(run.time)),
        stat('Score', run.score.toLocaleString('en')),
        stat('Best combo', `x${run.maxCombo}`),
      ),
      h(
        'div',
        { className: 'row' },
        button('Play again', () => this.play(mode, daily), 'main'),
        button('Save image', () => void saveCard(mode, run)),
        button('Choose another mode', () => void this.showMenu()),
      ),
    );
  }
}
