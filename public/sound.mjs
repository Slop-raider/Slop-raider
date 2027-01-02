// Procedural Web Audio sound engine for Don't You Dare.
// Zero external audio assets; warm woody checkers, hums, sighs, biscuits, tea, and graphite pencil.

export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.noiseBuf = null;
  }

  unlock() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = globalThis.AudioContext || window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      const len = Math.floor(this.ctx.sampleRate * 0.6);
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') {
      try { this.ctx.resume(); } catch {}
    }
    return this.ctx;
  }

  toggle() {
    this.muted = !this.muted;
    return !this.muted;
  }

  tone(freq, dur, { type = 'triangle', vol = 0.14, delay = 0, endFreq = null, attack = 0.01 } = {}) {
    const c = this.unlock();
    if (!c) return;
    const t = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(40, freq), t);
    if (endFreq && endFreq > 0) {
      o.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t + dur);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  noise(dur, { freq = 1000, q = 1.5, vol = 0.12, delay = 0, type = 'bandpass' } = {}) {
    const c = this.unlock();
    if (!c || !this.noiseBuf) return;
    const t = c.currentTime + delay;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(Math.max(80, freq), t);
    f.Q.setValueAtTime(q, t);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(c.destination);
    s.start(t);
    s.stop(t + dur + 0.02);
  }

  pickup() {
    this.noise(0.045, { freq: 920, q: 2.2, vol: 0.1 });
    this.tone(240, 0.05, { type: 'sine', vol: 0.08, endFreq: 310, attack: 0.004 });
  }

  clack() {
    this.noise(0.06, { freq: 720, q: 1.8, vol: 0.16 });
    this.tone(185, 0.075, { type: 'triangle', vol: 0.16, endFreq: 115, attack: 0.003 });
    this.tone(520, 0.035, { type: 'sine', vol: 0.07, endFreq: 340, attack: 0.002 });
  }

  capture(hers = false) {
    this.clack();
    this.tone(hers ? 523 : 392, 0.14, { type: 'triangle', vol: 0.11, delay: 0.05 });
    this.tone(hers ? 659 : 494, 0.18, { type: 'triangle', vol: 0.1, delay: 0.12 });
  }

  crown() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.tone(f, 0.28, { type: 'triangle', vol: 0.09, delay: i * 0.06 });
    });
  }

  // Grandparent's thoughtful "Hmm..." (low warm) or Adult Granddaughter's echo (tender higher)
  hum(higher = false) {
    const base = higher ? 330 : 175;
    this.tone(base, 0.55, { type: 'triangle', vol: 0.11, endFreq: base * 1.08, attack: 0.08 });
    this.tone(base * 2, 0.48, { type: 'sine', vol: 0.04, endFreq: base * 2.1, attack: 0.1 });
    this.tone(base * 1.06, 0.35, { type: 'triangle', vol: 0.09, delay: 0.42, endFreq: base * 0.94, attack: 0.05 });
  }

  sigh() {
    this.noise(0.55, { freq: 620, q: 1.1, vol: 0.09, type: 'lowpass' });
    this.tone(260, 0.42, { type: 'sine', vol: 0.06, endFreq: 165, attack: 0.06 });
  }

  biscuits() {
    for (let i = 0; i < 6; i++) {
      const d = i * 0.055;
      this.noise(0.05, { freq: 1400 + i * 180, q: 2.5, vol: 0.13 - i * 0.014, delay: d });
      this.tone(420 + (i % 3) * 140, 0.04, { type: 'triangle', vol: 0.08, delay: d, endFreq: 260 });
    }
  }

  squirrel() {
    [1380, 1760, 1520].forEach((f, i) => {
      this.tone(f, 0.08, { type: 'sine', vol: 0.09, delay: i * 0.08, endFreq: f * 1.18, attack: 0.008 });
    });
  }

  teaPour() {
    this.noise(0.45, { freq: 1350, q: 2.0, vol: 0.06 });
    this.tone(1180, 0.12, { type: 'sine', vol: 0.05, delay: 0.32, endFreq: 1120 });
  }

  milkSpoon() {
    this.tone(1520, 0.16, { type: 'sine', vol: 0.07, endFreq: 1490, attack: 0.004 });
    this.tone(1980, 0.14, { type: 'sine', vol: 0.05, delay: 0.18, endFreq: 1940, attack: 0.004 });
  }

  // Comic low woodblock when she looks up and says "Grandpa."
  glare() {
    this.tone(165, 0.16, { type: 'triangle', vol: 0.16, endFreq: 110, attack: 0.005 });
    this.tone(130, 0.24, { type: 'sine', vol: 0.12, delay: 0.12, endFreq: 98, attack: 0.01 });
  }

  // Caught: a kettle that isn't there starts to whistle
  fluster() {
    this.tone(760, 0.5, { type: 'sine', vol: 0.07, endFreq: 1240, attack: 0.05 });
    this.tone(1240, 0.3, { type: 'sine', vol: 0.05, delay: 0.46, endFreq: 1190, attack: 0.02 });
    this.tone(196, 0.12, { type: 'triangle', vol: 0.12, endFreq: 150 });
  }

  // Doubted for nothing
  hurt() {
    this.tone(330, 0.3, { type: 'sine', vol: 0.09, endFreq: 294, attack: 0.03 });
    this.tone(262, 0.55, { type: 'sine', vol: 0.08, delay: 0.26, endFreq: 233, attack: 0.04 });
  }

  // Walking round the table
  swing() {
    this.noise(0.5, { freq: 420, q: 0.8, vol: 0.07 });
    this.noise(0.09, { freq: 300, q: 2, vol: 0.14, delay: 0.75 });
  }

  paper() {
    this.noise(0.12, { freq: 3200, q: 1, vol: 0.06 });
    this.noise(0.1, { freq: 2500, q: 1.2, vol: 0.05, delay: 0.13 });
  }

  // Quiet chuckle when you skip a jump unobserved
  safeSkip() {
    this.tone(330, 0.09, { type: 'sine', vol: 0.05, endFreq: 370 });
    this.tone(415, 0.11, { type: 'sine', vol: 0.045, delay: 0.08, endFreq: 440 });
  }

  // The worst sound in the world: tiny fragile "good game"
  sadGoodGame() {
    this.tone(523.25, 0.45, { type: 'sine', vol: 0.08, delay: 0.05, endFreq: 510, attack: 0.03 });
    this.tone(440, 0.65, { type: 'sine', vol: 0.07, delay: 0.42, endFreq: 428, attack: 0.04 });
  }

  // Warm joyful celebration when she wins!
  herWin() {
    [392, 493.88, 587.33, 783.99].forEach((f, i) => {
      this.tone(f, 0.34, { type: 'triangle', vol: 0.1, delay: i * 0.08 });
    });
  }

  // Graphite pencil mark drawn onto the wooden kitchen door frame
  pencil() {
    this.noise(0.28, { freq: 2100, q: 1.8, vol: 0.09, type: 'bandpass' });
    this.noise(0.16, { freq: 2600, q: 2.2, vol: 0.06, delay: 0.22, type: 'bandpass' });
  }

  // Tender warm final chord for Age 22 endings
  warmEnding() {
    [261.63, 329.63, 392, 493.88, 523.25].forEach((f, i) => {
      this.tone(f, 1.1, { type: 'triangle', vol: 0.075, delay: i * 0.11, attack: 0.04 });
    });
  }

  // Gentle inquisitive two-note wooden chime when she looks up to ask a question
  talkAsk() {
    this.tone(440, 0.12, { type: 'sine', vol: 0.065, endFreq: 485, attack: 0.015 });
    this.tone(587.33, 0.18, { type: 'triangle', vol: 0.06, delay: 0.09, endFreq: 615, attack: 0.015 });
  }

  // Playful little snort / giggle at a silly answer
  snort() {
    this.noise(0.06, { freq: 1850, q: 3.2, vol: 0.075 });
    this.tone(520, 0.09, { type: 'triangle', vol: 0.075, delay: 0.05, endFreq: 690, attack: 0.008 });
    this.tone(660, 0.11, { type: 'sine', vol: 0.065, delay: 0.12, endFreq: 780, attack: 0.008 });
  }

  // Warm reassuring nod / honest answer chime
  nod() {
    this.tone(349.23, 0.16, { type: 'sine', vol: 0.07, endFreq: 392, attack: 0.02 });
    this.tone(440, 0.24, { type: 'triangle', vol: 0.065, delay: 0.1, endFreq: 440, attack: 0.02 });
  }

  // Quiet descending breath when you move past her question ("...never mind.")
  neverMind() {
    this.noise(0.18, { freq: 720, q: 1.2, vol: 0.05, type: 'lowpass' });
    this.tone(392, 0.22, { type: 'sine', vol: 0.055, endFreq: 311, attack: 0.02 });
  }

  // Crisp paper-and-magnet snap when a new drawing goes up on the fridge
  fridgePin() {
    this.noise(0.07, { freq: 2900, q: 1.5, vol: 0.065 });
    this.tone(880, 0.08, { type: 'triangle', vol: 0.065, delay: 0.04, endFreq: 620, attack: 0.005 });
  }
}
