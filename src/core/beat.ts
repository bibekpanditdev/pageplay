/** Finds beats in a stream of loudness values from 0 to 1. */
export class BeatDetector {
  private average = -1;
  private lastBeat = -1;

  /** Returns true when `level` jumps well above the recent average. */
  push(level: number, time: number): boolean {
    if (this.average < 0) this.average = level;
    const beat = level > 0.12 && level > this.average * 1.35 && time - this.lastBeat > 0.26;
    this.average += (level - this.average) * 0.06;
    if (beat) this.lastBeat = time;
    return beat;
  }
}

export interface BeatSource {
  /** Call often. True at the moment of a beat. */
  beat(): boolean;
  /** False while the video gives no sound, for example when it is paused or protected. */
  readonly live: boolean;
  stop(): void;
}

type Capturable = HTMLVideoElement & { captureStream?(): MediaStream };

const SILENCE_LIMIT = 2.5;

/**
 * Listens to a video without changing its playback. Returns null when the browser does not allow it.
 * Firefox only has `mozCaptureStream`, which can mute the video, so it is not used.
 */
export function listenToVideo(video: Element | null): BeatSource | null {
  const media = video as Capturable | null;
  if (typeof media?.captureStream !== 'function') return null;
  try {
    // Only copies are ever stopped. For a live stream these are the page's own tracks, and stopping
    // one of those would end the video for the user.
    const tracks = media
      .captureStream()
      .getAudioTracks()
      .map((t) => t.clone());
    if (!tracks.length) return null;

    const context = new AudioContext();
    const analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.2;
    context.createMediaStreamSource(new MediaStream(tracks)).connect(analyser);
    const bins = new Uint8Array(analyser.frequencyBinCount);
    // Kick drums and bass sit below about 200 Hz.
    const bass = Math.max(2, Math.ceil(200 / (context.sampleRate / analyser.fftSize)));
    const detector = new BeatDetector();
    let lastSound = -Infinity;
    let lastRead = 0;

    return {
      beat() {
        const now = context.currentTime;
        if (now - lastRead < 0.015) return false;
        lastRead = now;
        analyser.getByteFrequencyData(bins);
        let sum = 0;
        for (let i = 0; i < bass; i++) sum += bins[i];
        const level = sum / bass / 255;
        if (level > 0.05) lastSound = now;
        return detector.push(level, now);
      },
      get live() {
        return context.state === 'running' && context.currentTime - lastSound < SILENCE_LIMIT;
      },
      stop() {
        for (const track of tracks) track.stop();
        void context.close();
      },
    };
  } catch {
    // Protected and cross-origin videos refuse. The caller uses its timed pattern instead.
    return null;
  }
}
