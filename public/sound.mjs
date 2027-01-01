// Procedural Web Audio sound engine for Going Up!
// Includes dynamic elevator muzak that slows & warps under strain, brass ding,
// interaction SFX, screaming drop, and all 10 custom floor door-open sounds.

const MELODY = [
  523.25, 659.25, 783.99, 659.25, 698.46, 587.33, 659.25, 523.25,
  440.00, 523.25, 659.25, 587.33, 523.25, 493.88, 523.25, 0,
];
const BASS = [130.81, 196.00, 146.83, 196.00, 174.61, 130.81, 146.83, 196.00];

export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.muzakOn = false;
    this.strain = 0; // 0..1 slows & detunes elevator music
    this.step = 0;
    this.timer = null;
  }

  ensure() {
    if (this.muted) return null;
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return null;
    if (!this.ctx) this.ctx = new AC();
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.stopMuzak();
    return this.muted;
  }

  tone(freq, dur = 0.14, { type = 'sine', gain = 0.12, at = 0, slideTo = null } = {}) {
    const c = this.ensure();
    if (!c || !freq) return;
    const now = c.currentTime + at;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, now);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gain, now + Math.min(0.02, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start(now);
    o.stop(now + dur + 0.02);
  }

  noise(dur = 0.2, { gain = 0.08, at = 0, freq = 800, q = 1.2 } = {}) {
    const c = this.ensure();
    if (!c) return;
    const now = c.currentTime + at;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const filt = c.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(freq, now);
    filt.Q.setValueAtTime(q, now);
    const g = c.createGain();
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(c.destination);
    src.start(now);
  }

  setStrain(s) {
    this.strain = Math.max(0, Math.min(1, s));
  }

  startMuzak() {
    if (this.muzakOn || this.muted || !(globalThis.AudioContext || globalThis.webkitAudioContext)) return;
    this.muzakOn = true;
    const loop = () => {
      if (!this.muzakOn || this.muted) return;
      const slow = 1 + this.strain * 0.95; // up to 2x slower when strained!
      const detune = 1 - this.strain * 0.14 + Math.sin(this.step * 0.9) * this.strain * 0.03;
      const note = MELODY[this.step % MELODY.length];
      const bass = BASS[Math.floor(this.step / 2) % BASS.length];
      if (note) this.tone(note * detune, 0.24 * slow, { type: 'triangle', gain: 0.045 });
      if (this.step % 2 === 0 && bass) this.tone(bass * detune, 0.32 * slow, { type: 'sine', gain: 0.05 });
      if (this.strain > 0.65 && this.step % 4 === 0) {
        // Cable creak!
        this.tone(180 + Math.random() * 40, 0.25, { type: 'sawtooth', gain: 0.035, slideTo: 115 });
      }
      this.step++;
      this.timer = setTimeout(loop, Math.round(290 * slow));
    };
    loop();
  }

  stopMuzak() {
    this.muzakOn = false;
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
  }

  ding() {
    this.tone(1318.5, 0.55, { type: 'sine', gain: 0.14 });
    this.tone(2637.0, 0.35, { type: 'sine', gain: 0.06, at: 0.01 });
  }

  click(high = true) {
    this.tone(high ? 640 : 420, 0.05, { type: 'square', gain: 0.05, slideTo: high ? 500 : 280 });
  }

  slam() {
    this.tone(130, 0.18, { type: 'triangle', gain: 0.16, slideTo: 48 });
    this.noise(0.14, { gain: 0.12, freq: 320, q: 0.8 });
  }

  swap() {
    this.tone(420, 0.09, { type: 'triangle', gain: 0.09, slideTo: 620 });
  }

  board() {
    this.tone(440, 0.09, { type: 'triangle', gain: 0.1 });
    this.tone(554.4, 0.12, { type: 'triangle', gain: 0.1, at: 0.07 });
  }

  deliver() {
    this.tone(587.3, 0.1, { type: 'triangle', gain: 0.11, at: 0 });
    this.tone(783.9, 0.1, { type: 'triangle', gain: 0.11, at: 0.08 });
    this.tone(1046.5, 0.22, { type: 'sine', gain: 0.12, at: 0.16 });
  }

  drop() {
    this.stopMuzak();
    // Cable snap + descending scream sweep!
    this.noise(0.16, { gain: 0.2, freq: 1400, q: 0.6 });
    this.tone(880, 1.9, { type: 'sawtooth', gain: 0.09, at: 0.1, slideTo: 120 });
    this.tone(660, 1.9, { type: 'triangle', gain: 0.09, at: 0.15, slideTo: 95 });
    // Boing crash at bottom
    this.tone(95, 0.45, { type: 'triangle', gain: 0.18, at: 2.3, slideTo: 185 });
  }

  sfx(kind) {
    if (kind === 'chomp') {
      this.noise(0.08, { gain: 0.13, freq: 700 });
      this.noise(0.08, { gain: 0.13, freq: 950, at: 0.11 });
    } else if (kind === 'tuba') {
      this.tone(92, 0.36, { type: 'sawtooth', gain: 0.13, slideTo: 82 });
      this.tone(138, 0.26, { type: 'sawtooth', gain: 0.09, at: 0.22, slideTo: 110 });
    } else if (kind === 'cry') {
      this.tone(740, 0.18, { type: 'triangle', gain: 0.09, slideTo: 520 });
      this.tone(700, 0.22, { type: 'triangle', gain: 0.09, at: 0.22, slideTo: 460 });
    } else if (kind === 'sizzle') {
      this.noise(0.45, { gain: 0.12, freq: 2800, q: 1.5 });
    } else if (kind === 'honk') {
      this.tone(360, 0.16, { type: 'sawtooth', gain: 0.11, slideTo: 480 });
      this.tone(310, 0.18, { type: 'sawtooth', gain: 0.11, at: 0.18, slideTo: 240 });
    } else if (kind === 'awkward') {
      this.tone(320, 0.18, { type: 'sine', gain: 0.08, slideTo: 295 });
      this.tone(285, 0.25, { type: 'sine', gain: 0.08, at: 0.22, slideTo: 250 });
    } else if (kind === 'sparkle') {
      this.tone(784, 0.1, { type: 'sine', gain: 0.09 });
      this.tone(988, 0.1, { type: 'sine', gain: 0.09, at: 0.07 });
      this.tone(1175, 0.18, { type: 'sine', gain: 0.1, at: 0.14 });
    }
  }

  // The 10 custom door-open room soundscapes!
  floorSound(id) {
    if (id === 'frogs') {
      this.tone(150, 0.12, { type: 'sawtooth', gain: 0.07, at: 0.12, slideTo: 210 });
      this.tone(135, 0.14, { type: 'sawtooth', gain: 0.07, at: 0.34, slideTo: 195 });
    } else if (id === 'copier') {
      this.tone(220, 0.42, { type: 'sawtooth', gain: 0.05, at: 0.1, slideTo: 320 });
      this.noise(0.35, { gain: 0.06, at: 0.15, freq: 1600 });
    } else if (id === 'disco_bass') {
      this.tone(98, 0.14, { type: 'square', gain: 0.07, at: 0.12 });
      this.tone(110, 0.14, { type: 'square', gain: 0.07, at: 0.28 });
      this.tone(130.8, 0.16, { type: 'square', gain: 0.07, at: 0.44 });
    } else if (id === 'breathing') {
      this.noise(0.45, { gain: 0.09, at: 0.14, freq: 420, q: 2.2 });
      this.noise(0.45, { gain: 0.07, at: 0.72, freq: 340, q: 2.2 });
    } else if (id === 'waves') {
      this.noise(0.75, { gain: 0.08, at: 0.1, freq: 520, q: 0.9 });
    } else if (id === 'phone') {
      this.tone(880, 0.12, { type: 'square', gain: 0.05, at: 0.12 });
      this.tone(960, 0.12, { type: 'square', gain: 0.05, at: 0.26 });
      this.tone(880, 0.12, { type: 'square', gain: 0.05, at: 0.4 });
    } else if (id === 'organ') {
      this.tone(220, 0.55, { type: 'sawtooth', gain: 0.05, at: 0.1 });
      this.tone(261.6, 0.55, { type: 'sawtooth', gain: 0.05, at: 0.1 });
      this.tone(329.6, 0.55, { type: 'sawtooth', gain: 0.05, at: 0.1 });
    } else if (id === 'jazz') {
      this.tone(392, 0.16, { type: 'triangle', gain: 0.08, at: 0.12 });
      this.tone(466.16, 0.16, { type: 'triangle', gain: 0.08, at: 0.26 });
      this.tone(587.33, 0.24, { type: 'triangle', gain: 0.08, at: 0.4 });
    } else if (id === 'ducks') {
      this.tone(520, 0.11, { type: 'sawtooth', gain: 0.08, at: 0.14, slideTo: 340 });
      this.tone(500, 0.12, { type: 'sawtooth', gain: 0.08, at: 0.32, slideTo: 320 });
    } else if (id === 'crickets') {
      for (let i = 0; i < 4; i++) this.tone(3200, 0.04, { type: 'sine', gain: 0.035, at: 0.12 + i * 0.08 });
    }
  }
}
