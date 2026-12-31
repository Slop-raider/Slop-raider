// Procedural WebAudio soundscape for the Museum of Lost Things.
// Floorboard creaks, slow clock tick, runaway noises, grumpy sulks, and the museum bell.

export class Sound {
  constructor() {
    this.ctx = null;
    this.noiseBuf = null;
    this.muted = false;
    this.tock = false;
  }

  unlock() {
    if (this.muted) return;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
        const len = Math.max(1024, Math.floor(this.ctx.sampleRate * 0.6));
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
        this.noiseBuf = buf;
      } catch {
        this.ctx = null;
        return;
      }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  setMuted(m) {
    this.muted = Boolean(m);
    if (this.ctx) {
      if (this.muted && this.ctx.state === 'running') this.ctx.suspend().catch(() => {});
      else if (!this.muted && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    }
  }

  ready() {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return false;
    return true;
  }

  tone({ type = 'sine', freq = 440, endFreq = null, dur = 0.2, gain = 0.08, delay = 0 }) {
    if (!this.ready()) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (endFreq != null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(Math.max(0.001, gain), t0 + Math.min(0.02, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise({ freq = 900, q = 2, dur = 0.14, gain = 0.06, delay = 0, filterType = 'bandpass' }) {
    if (!this.ready() || !this.noiseBuf) return;
    const t0 = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = filterType;
    f.frequency.setValueAtTime(Math.max(60, freq), t0);
    f.Q.setValueAtTime(Math.max(0.3, q), t0);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(Math.max(0.001, gain), t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.ctx.destination);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  step() {
    this.noise({ freq: 240, q: 1.2, dur: 0.06, gain: 0.03, filterType: 'lowpass' });
  }

  creak(loud = 1) {
    const base = 175 + Math.random() * 55;
    this.tone({ type: 'sawtooth', freq: base, endFreq: base * (0.72 + Math.random() * 0.55), dur: 0.22, gain: 0.022 * loud });
    this.noise({ freq: 520, q: 4, dur: 0.18, gain: 0.018 * loud });
  }

  clockTick() {
    this.tock = !this.tock;
    const freq = this.tock ? 740 : 620;
    this.tone({ type: 'triangle', freq, endFreq: freq * 0.65, dur: 0.04, gain: 0.024 });
  }

  runawayNoise(kind = 'clink') {
    if (kind === 'clink') {
      this.tone({ type: 'sine', freq: 1480, endFreq: 1320, dur: 0.14, gain: 0.05 });
      this.tone({ type: 'sine', freq: 2150, endFreq: 1960, dur: 0.12, gain: 0.03, delay: 0.06 });
    } else if (kind === 'flutter') {
      this.noise({ freq: 1100, q: 1.8, dur: 0.11, gain: 0.045 });
      this.noise({ freq: 850, q: 1.5, dur: 0.13, gain: 0.04, delay: 0.09 });
    } else if (kind === 'squeak') {
      this.tone({ type: 'sine', freq: 720, endFreq: 1240, dur: 0.11, gain: 0.045 });
      this.tone({ type: 'sine', freq: 1120, endFreq: 860, dur: 0.09, gain: 0.035, delay: 0.11 });
    } else if (kind === 'thump') {
      this.tone({ type: 'sine', freq: 155, endFreq: 68, dur: 0.14, gain: 0.07 });
      this.tone({ type: 'sine', freq: 135, endFreq: 62, dur: 0.11, gain: 0.05, delay: 0.12 });
    } else {
      // rattle
      this.noise({ freq: 1450, q: 3.5, dur: 0.07, gain: 0.045 });
      this.noise({ freq: 1650, q: 3.5, dur: 0.07, gain: 0.04, delay: 0.08 });
      this.noise({ freq: 1300, q: 3.0, dur: 0.08, gain: 0.035, delay: 0.16 });
    }
  }

  freeze() {
    this.tone({ type: 'triangle', freq: 620, endFreq: 880, dur: 0.09, gain: 0.045 });
  }

  pickup() {
    // Tiny ring of keys + warm chime
    this.tone({ type: 'sine', freq: 1760, endFreq: 1640, dur: 0.09, gain: 0.035 });
    this.tone({ type: 'sine', freq: 2210, endFreq: 2040, dur: 0.11, gain: 0.03, delay: 0.05 });
    this.tone({ type: 'triangle', freq: 440, endFreq: 554, dur: 0.16, gain: 0.05, delay: 0.04 });
  }

  settle() {
    // Brass latch click + music box triad
    this.noise({ freq: 1800, q: 3, dur: 0.045, gain: 0.045 });
    this.tone({ type: 'triangle', freq: 523.25, dur: 0.32, gain: 0.06, delay: 0.05 });
    this.tone({ type: 'triangle', freq: 659.25, dur: 0.36, gain: 0.06, delay: 0.15 });
    this.tone({ type: 'triangle', freq: 783.99, dur: 0.48, gain: 0.065, delay: 0.25 });
  }

  sulk() {
    // Loud grumpy muffled horn + rattle
    this.tone({ type: 'sawtooth', freq: 195, endFreq: 122, dur: 0.34, gain: 0.065 });
    this.tone({ type: 'sawtooth', freq: 148, endFreq: 96, dur: 0.36, gain: 0.06, delay: 0.16 });
    this.noise({ freq: 720, q: 2.5, dur: 0.12, gain: 0.04, delay: 0.05 });
  }

  offer(item) {
    if (item === 'candle') {
      this.noise({ freq: 1600, q: 1.5, dur: 0.12, gain: 0.04 });
      this.tone({ type: 'sine', freq: 587, endFreq: 659, dur: 0.26, gain: 0.045, delay: 0.06 });
    } else if (item === 'flower') {
      this.tone({ type: 'sine', freq: 698, dur: 0.24, gain: 0.045 });
      this.tone({ type: 'sine', freq: 880, dur: 0.3, gain: 0.045, delay: 0.1 });
    } else {
      this.noise({ freq: 1200, q: 2, dur: 0.07, gain: 0.045 });
      this.tone({ type: 'triangle', freq: 440, endFreq: 523, dur: 0.16, gain: 0.045, delay: 0.05 });
    }
  }

  slide() {
    // Wooden case sliding across oak floorboards + warm brass chord
    this.noise({ freq: 290, q: 1.6, dur: 0.35, gain: 0.055, filterType: 'lowpass' });
    this.tone({ type: 'triangle', freq: 392, dur: 0.28, gain: 0.05, delay: 0.18 });
    this.tone({ type: 'triangle', freq: 587, dur: 0.38, gain: 0.05, delay: 0.28 });
  }

  bell() {
    // Deep, resonant bronze museum bell toll!
    const partials = [
      [293.66, 1.9, 0.11],
      [587.33, 1.5, 0.07],
      [880.0, 1.1, 0.045],
      [1174.66, 0.8, 0.03],
      [1520.0, 0.55, 0.02],
    ];
    for (const [freq, dur, gain] of partials) {
      this.tone({ type: 'sine', freq, endFreq: freq * 0.996, dur, gain });
    }
    this.tone({ type: 'sine', freq: 293.66, endFreq: 292.5, dur: 1.8, gain: 0.08, delay: 0.95 });
    this.tone({ type: 'sine', freq: 587.33, endFreq: 585.5, dur: 1.3, gain: 0.05, delay: 0.95 });
  }

  dawn() {
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((freq, i) => {
      this.tone({ type: 'triangle', freq, dur: 0.65, gain: 0.055, delay: i * 0.14 });
    });
  }
}
