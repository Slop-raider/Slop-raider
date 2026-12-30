// Procedural WebAudio soundscape for Wobbly Tower (zero external files).
// Includes cow moos, grand piano final chords, duck squeaks, creaks, gifts, and chimes.

export class SoundEngine {
  constructor(enabled = true) {
    this.enabled = enabled;
    this.ctx = null;
    this.out = null;
    this.noise = null;
    this.last = new Map();
  }

  wake() {
    if (!this.enabled) return;
    try {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!this.ctx && AC) {
        this.ctx = new AC();
        this.out = this.ctx.createGain();
        this.out.gain.value = 0.34;
        this.out.connect(this.ctx.destination);
        const len = this.ctx.sampleRate;
        const buf = this.ctx.createBuffer(1, len, len);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
        this.noise = buf;
      }
      if (this.ctx?.state === 'suspended') this.ctx.resume().catch(() => {});
    } catch {
      this.ctx = null;
    }
  }

  setEnabled(on) {
    this.enabled = Boolean(on);
    if (this.enabled) this.wake();
    else if (this.ctx) this.ctx.suspend().catch(() => {});
  }

  ready() {
    return Boolean(this.enabled && this.ctx && this.ctx.state === 'running');
  }

  throttle(key, ms) {
    const now = performance.now();
    const prev = this.last.get(key) || -1e9;
    if (now - prev < ms) return false;
    this.last.set(key, now);
    return true;
  }

  tone(f0, f1, dur, { type = 'triangle', gain = 0.4, wait = 0, attack = 0.01 } = {}) {
    if (!this.ready()) return;
    const t = this.ctx.currentTime + wait;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(25, f0), t);
    o.frequency.exponentialRampToValueAtTime(Math.max(25, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(this.out);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  noiseBurst(freq, dur, { gain = 0.3, q = 1.2, wait = 0, type = 'bandpass' } = {}) {
    if (!this.ready() || !this.noise) return;
    const t = this.ctx.currentTime + wait;
    const src = this.ctx.createBufferSource();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    src.buffer = this.noise;
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    f.Q.value = q;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.out);
    src.start(t, Math.random() * 0.4);
    src.stop(t + dur + 0.03);
  }

  // Synthesized resonant cow "MOOOOO!"
  moo(loud = 0.42, slow = false) {
    if (!this.ready() || !this.throttle('moo', 380)) return;
    const t = this.ctx.currentTime;
    const dur = slow ? 1.15 : 0.65;
    const osc = this.ctx.createOscillator();
    const f1 = this.ctx.createBiquadFilter();
    const f2 = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(slow ? 125 : 155, t);
    osc.frequency.linearRampToValueAtTime(slow ? 142 : 172, t + dur * 0.25);
    osc.frequency.exponentialRampToValueAtTime(slow ? 92 : 118, t + dur);

    f1.type = 'bandpass';
    f1.frequency.setValueAtTime(340, t);
    f1.frequency.linearRampToValueAtTime(520, t + dur * 0.4);
    f1.frequency.linearRampToValueAtTime(290, t + dur);
    f1.Q.value = 3.2;

    f2.type = 'lowpass';
    f2.frequency.value = 950;

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(loud, t + 0.08);
    g.gain.setValueAtTime(loud * 0.88, t + dur * 0.65);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(f1);
    f1.connect(f2);
    f2.connect(g);
    g.connect(this.out);
    osc.start(t);
    osc.stop(t + dur + 0.04);
  }

  // Grand piano dramatic final chord!
  pianoChord(dramatic = false) {
    if (!this.ready() || !this.throttle('piano', 240)) return;
    const notes = dramatic
      ? [130.8, 155.6, 196.0, 233.1, 277.2, 370.0, 493.9] // haunting minor-9 smash
      : [196.0, 246.9, 293.7, 392.0]; // heavy resonant thump chord
    const dur = dramatic ? 1.8 : 0.75;
    notes.forEach((f, i) => {
      this.tone(f, f * (dramatic ? 0.985 : 0.996), dur, {
        type: i % 2 === 0 ? 'triangle' : 'sawtooth',
        gain: (dramatic ? 0.16 : 0.12) * (1 - i * 0.07),
        wait: i * (dramatic ? 0.025 : 0.008),
        attack: 0.006,
      });
    });
    this.noiseBurst(280, 0.18, { gain: dramatic ? 0.34 : 0.2 });
  }

  playImpact(itemType, speed = 4, { collapse = false } = {}) {
    if (!this.ready()) return;
    const intensity = Math.min(1, Math.max(0.2, speed / 10));
    if (itemType === 'cow') {
      this.moo(0.28 + intensity * 0.25, collapse);
      this.tone(110, 55, 0.14, { gain: 0.22 * intensity });
      return;
    }
    if (itemType === 'piano') {
      this.pianoChord(collapse || speed > 5.5);
      return;
    }
    if (itemType === 'duck') {
      if (!this.throttle('duck', 150)) return;
      this.tone(720, 1420, 0.11, { type: 'sine', gain: 0.32 * intensity });
      this.tone(1320, 680, 0.12, { type: 'sine', gain: 0.24 * intensity, wait: 0.09 });
      return;
    }
    if (itemType === 'bathtub') {
      if (!this.throttle('tub', 140)) return;
      this.tone(440, 320, 0.22, { type: 'triangle', gain: 0.28 * intensity });
      this.tone(860, 620, 0.18, { type: 'sine', gain: 0.18 * intensity });
      this.noiseBurst(1100, 0.14, { gain: 0.16 * intensity });
      return;
    }
    if (itemType === 'anvil' || itemType === 'fridge') {
      if (!this.throttle('metal', 130)) return;
      this.tone(320, 190, 0.35, { type: 'square', gain: 0.18 * intensity });
      this.tone(780, 740, 0.42, { type: 'triangle', gain: 0.22 * intensity });
      this.noiseBurst(420, 0.12, { gain: 0.25 * intensity });
      return;
    }
    if (itemType === 'cake' || itemType === 'cheese' || itemType === 'sofa') {
      if (!this.throttle('soft', 120)) return;
      this.tone(180, 82, 0.14, { type: 'sine', gain: 0.26 * intensity });
      this.noiseBurst(580, 0.12, { gain: 0.22 * intensity, q: 0.8 });
      return;
    }
    if (itemType === 'stone') {
      if (!this.throttle('stone', 120)) return;
      this.tone(120, 42, 0.22, { type: 'triangle', gain: 0.42 * intensity });
      this.noiseBurst(220, 0.16, { gain: 0.28 * intensity });
      return;
    }
    // Wood clack (canoe, bookshelf, suitcase)
    if (!this.throttle('wood', 110)) return;
    this.tone(280, 140, 0.11, { type: 'triangle', gain: 0.3 * intensity });
    this.noiseBurst(900, 0.08, { gain: 0.18 * intensity });
  }

  play(what, arg = 0) {
    if (!this.ready()) return;
    switch (what) {
      case 'rotate':
        this.tone(480, 760, 0.065, { type: 'triangle', gain: 0.28 });
        break;
      case 'drop':
        this.tone(380, 210, 0.10, { type: 'triangle', gain: 0.28 });
        this.noiseBurst(1600, 0.05, { gain: 0.14 });
        break;
      case 'creak':
        if (!this.throttle('creak', 420)) return;
        this.tone(150 + arg * 60, 115 + arg * 40, 0.26, { type: 'sawtooth', gain: 0.07 + arg * 0.08 });
        break;
      case 'tick':
        this.tone(420 + arg * 90, 390 + arg * 80, 0.09, { type: 'sine', gain: 0.24 });
        break;
      case 'safe':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
          this.tone(f, f * 1.01, 0.24, { type: 'triangle', gain: 0.22, wait: i * 0.065 })
        );
        break;
      case 'record':
        [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568.0].forEach((f, i) =>
          this.tone(f, f, 0.34, { type: 'triangle', gain: 0.24, wait: i * 0.075 })
        );
        break;
      case 'miss':
        this.tone(210, 620, 0.22, { type: 'sine', gain: 0.3 });
        this.tone(620, 280, 0.18, { type: 'sine', gain: 0.22, wait: 0.18 });
        break;
      case 'glue':
        this.tone(240, 420, 0.14, { type: 'sine', gain: 0.26 });
        this.noiseBurst(1400, 0.12, { gain: 0.16, q: 2.2 });
        break;
      case 'plank':
        this.tone(220, 150, 0.12, { type: 'triangle', gain: 0.34 });
        this.tone(360, 240, 0.09, { type: 'triangle', gain: 0.22, wait: 0.06 });
        break;
      case 'gust':
        this.noiseBurst(680, 0.52, { gain: 0.24, q: 1.8 });
        this.tone(320, 520, 0.35, { type: 'sine', gain: 0.08 });
        break;
      case 'collapse':
        this.tone(190, 52, 0.75, { type: 'sawtooth', gain: 0.22 });
        this.noiseBurst(260, 0.65, { gain: 0.32 });
        break;
      case 'plaque':
        this.tone(880, 875, 0.55, { type: 'triangle', gain: 0.22 });
        this.tone(1320, 1315, 0.45, { type: 'sine', gain: 0.16, wait: 0.05 });
        break;
      case 'plane':
        if (!this.throttle('plane', 4000)) return;
        this.noiseBurst(420, 1.1, { gain: 0.14, q: 1.1 });
        this.tone(440, 390, 0.18, { type: 'sawtooth', gain: 0.12, wait: 0.18 });
        this.tone(440, 390, 0.18, { type: 'sawtooth', gain: 0.12, wait: 0.42 });
        break;
      case 'bird':
        if (!this.throttle('bird', 2200)) return;
        this.tone(1900, 2600, 0.08, { type: 'sine', gain: 0.11 });
        this.tone(2400, 1850, 0.08, { type: 'sine', gain: 0.09, wait: 0.09 });
        break;
      case 'reward':
        [659.25, 880, 1108.7, 1318.5].forEach((f, i) =>
          this.tone(f, f, 0.32, { type: 'triangle', gain: 0.24, wait: i * 0.08 })
        );
        break;
    }
  }
}
