/** Every sound is made here with Web Audio. There are no audio files. */
interface Sound {
  wave: OscillatorType | 'noise';
  /** Start and end pitch in Hz. For noise, the filter frequency. */
  from: number;
  to: number;
  seconds: number;
  volume: number;
  /** Extra notes as multiples of the pitch, played one after the other. */
  notes?: number[];
}

const SOUNDS = {
  jump: { wave: 'square', from: 260, to: 520, seconds: 0.12, volume: 0.12 },
  airJump: { wave: 'square', from: 380, to: 760, seconds: 0.12, volume: 0.12 },
  land: { wave: 'noise', from: 500, to: 120, seconds: 0.07, volume: 0.15 },
  coin: { wave: 'square', from: 880, to: 880, seconds: 0.07, volume: 0.1, notes: [1, 1.5] },
  shoot: { wave: 'sawtooth', from: 900, to: 220, seconds: 0.09, volume: 0.08 },
  hit: { wave: 'noise', from: 1800, to: 500, seconds: 0.08, volume: 0.2 },
  break: { wave: 'noise', from: 1100, to: 80, seconds: 0.3, volume: 0.35 },
  bounce: { wave: 'sine', from: 200, to: 800, seconds: 0.2, volume: 0.25 },
  hurt: { wave: 'sawtooth', from: 320, to: 70, seconds: 0.28, volume: 0.2 },
  power: { wave: 'triangle', from: 520, to: 520, seconds: 0.08, volume: 0.25, notes: [1, 1.25, 1.5, 2] },
  warn: { wave: 'triangle', from: 300, to: 300, seconds: 0.09, volume: 0.2, notes: [1, 1] },
  win: { wave: 'square', from: 523, to: 523, seconds: 0.13, volume: 0.12, notes: [1, 1.25, 1.5, 2, 1.5, 2] },
  lose: { wave: 'triangle', from: 330, to: 310, seconds: 0.2, volume: 0.25, notes: [1, 0.84, 0.7, 0.5] },
} satisfies Record<string, Sound>;

export type SoundName = keyof typeof SOUNDS;

export class AudioBox {
  muted = false;
  volume = 0.7;
  private context: AudioContext | null = null;
  private noise: AudioBuffer | null = null;

  /** Browsers only allow sound after a key press or click, so call this from one. */
  unlock(): void {
    this.context ??= new AudioContext();
    if (this.context.state === 'suspended') void this.context.resume();
  }

  play(name: SoundName, pitch = 1): void {
    const ctx = this.context;
    if (this.muted || ctx?.state !== 'running') return;
    const s: Sound = SOUNDS[name];
    (s.notes ?? [1]).forEach((note, i) => {
      const start = ctx.currentTime + i * s.seconds;
      const end = start + s.seconds;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(s.volume * this.volume, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);
      gain.connect(ctx.destination);

      let pitchParam: AudioParam;
      let source: AudioScheduledSourceNode;
      if (s.wave === 'noise') {
        const buffer = ctx.createBufferSource();
        buffer.buffer = this.noise ??= whiteNoise(ctx);
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        buffer.connect(filter).connect(gain);
        pitchParam = filter.frequency;
        source = buffer;
      } else {
        const osc = ctx.createOscillator();
        osc.type = s.wave;
        osc.connect(gain);
        pitchParam = osc.frequency;
        source = osc;
      }
      pitchParam.setValueAtTime(s.from * note * pitch, start);
      pitchParam.exponentialRampToValueAtTime(s.to * note * pitch, end);
      source.start(start);
      source.stop(end);
    });
  }

  close(): void {
    void this.context?.close();
    this.context = null;
  }
}

function whiteNoise(ctx: AudioContext): AudioBuffer {
  const buffer = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}
