import { EQ_FREQUENCIES } from "@/lib/utils";

/**
 * Shared singleton Web Audio API graph attached lazily on user gesture.
 * Provides real FFT frequency/waveform analysis for the Visualizer and
 * a real 7-band BiquadFilterNode Equalizer.
 */
class SonicWaveAudioEngine {
  private ctx: AudioContext | null = null;
  private source: MediaElementAudioSourceNode | null = null;
  private analyser: AnalyserNode | null = null;
  private filters: BiquadFilterNode[] = [];
  private attachedEl: HTMLAudioElement | null = null;
  public isReady = false;
  public eqSupported = true;

  attach(audioEl: HTMLAudioElement, initialBands: number[] = [0, 0, 0, 0, 0, 0, 0]) {
    if (typeof window === "undefined") return;
    if (this.attachedEl === audioEl && this.ctx) {
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        this.eqSupported = false;
        return;
      }
      const ctx = this.ctx ?? new AudioCtx();
      this.ctx = ctx;

      if (!this.source) {
        this.source = ctx.createMediaElementSource(audioEl);
        this.filters = EQ_FREQUENCIES.map((freq, idx) => {
          const filter = ctx.createBiquadFilter();
          filter.type = idx === 0 ? "lowshelf" : idx === EQ_FREQUENCIES.length - 1 ? "highshelf" : "peaking";
          filter.frequency.value = freq;
          filter.Q.value = 1.1;
          filter.gain.value = initialBands[idx] ?? 0;
          return filter;
        });

        this.analyser = ctx.createAnalyser();
        this.analyser.fftSize = 256;
        this.analyser.smoothingTimeConstant = 0.82;

        let node: AudioNode = this.source;
        for (const f of this.filters) {
          node.connect(f);
          node = f;
        }
        node.connect(this.analyser);
        this.analyser.connect(ctx.destination);
      }

      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      this.attachedEl = audioEl;
      this.isReady = true;
      this.eqSupported = true;
    } catch {
      this.eqSupported = false;
    }
  }

  setEqBands(bands: number[]) {
    this.filters.forEach((filter, idx) => {
      filter.gain.value = bands[idx] ?? 0;
    });
  }

  getFrequencyData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser) return false;
    this.analyser.getByteFrequencyData(target);
    return true;
  }

  getTimeDomainData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser) return false;
    this.analyser.getByteTimeDomainData(target);
    return true;
  }

  get fftBinCount(): number {
    return this.analyser ? this.analyser.frequencyBinCount : 128;
  }
}

export const audioEngine = new SonicWaveAudioEngine();
