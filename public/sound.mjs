// All the noises, made on the spot. The tune is walked rather than played: every few
// centimetres of Gerald is another note, so it runs when he runs and stops when he sits.
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
// Two eight-bar halves; 0 is a rest.
const TUNE = [67, 0, 72, 71, 72, 0, 76, 0, 74, 0, 71, 0, 67, 0, 0, 0, 69, 0, 74, 73, 74, 0, 77, 0, 76, 0, 72, 0, 67, 0, 0, 0, 76, 0, 79, 0, 81, 79, 76, 0, 77, 0, 81, 0, 79, 0, 0, 0, 74, 73, 74, 76, 77, 0, 71, 0, 72, 0, 67, 0, 72, 0, 0, 0];
const BASS = [48, 55, 48, 55, 43, 50, 43, 50, 50, 57, 50, 57, 48, 55, 48, 52, 48, 55, 48, 55, 53, 60, 53, 60, 43, 50, 43, 50, 48, 55, 48, 0];

export class Sound {
  constructor(on = true) { Object.assign(this, { on, ctx: null, last: {}, step: 0, foot: 0 }); }
  wake() {
    if (!this.on) return;
    try {
      if (!this.ctx) {
        const c = (this.ctx = new (window.AudioContext || globalThis.AudioContext || window.webkitAudioContext)()), squash = c.createDynamicsCompressor();
        this.out = c.createGain(); this.out.gain.value = 0.5;
        this.out.connect(squash); squash.connect(c.destination);
        this.hiss = c.createBuffer(1, c.sampleRate, c.sampleRate);
        const d = this.hiss.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
    } catch { this.on = false; }
  }
  toggle() { this.on = !this.on; if (this.on) this.wake(); else this.ctx?.suspend(); return this.on; }
  get ready() { return this.on && this.ctx && this.ctx.state === 'running'; }
  // one note: pitch from and to, how long, how loud
  tone(type, f0, f1, dur, vol, when = 0, soft = 0) {
    const c = this.ctx, t = c.currentTime + when, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006 + soft); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let end = g;
    if (type !== 'sine' && type !== 'triangle') { end = c.createBiquadFilter(); end.type = 'lowpass'; end.frequency.value = Math.min(5200, f0 * 6 + 500); g.connect(end); }
    o.connect(g); end.connect(this.out);
    o.start(t); o.stop(t + dur + 0.03);
  }
  puff(freq, q, dur, vol, when = 0, type = 'bandpass', to = freq) {
    const c = this.ctx, t = c.currentTime + when, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.hiss; s.loop = true;
    f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.out);
    s.start(t); s.stop(t + dur + 0.03);
  }
  // A mouth: a buzz pushed through two resonances.
  vowel(f0, f1, dur, a, b, vol, when = 0) {
    const c = this.ctx, t = c.currentTime + when, o = c.createOscillator();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    for (const [f, v] of [[a, 1], [b, 0.5]]) {
      const q = c.createBiquadFilter(), g = c.createGain();
      q.type = 'bandpass'; q.Q.value = 7; q.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * v, t + 0.03); g.gain.setValueAtTime(vol * v, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(q); q.connect(g); g.connect(this.out);
    }
    o.start(t); o.stop(t + dur + 0.03);
  }
  bark(low = 1, mouth = null) {
    if (mouth === 'trumpet') { this.tone('sawtooth', 392, 392, 0.12, 0.22); this.tone('sawtooth', 523, 510, 0.3, 0.24, 0.13); return; }
    if (mouth === 'duck') { this.tone('square', 900, 1500, 0.08, 0.14); this.tone('square', 1400, 800, 0.12, 0.12, 0.09); return; }
    if (mouth === 'clock') { for (let i = 0; i < 10; i++) this.tone('square', 2100, 2050, 0.03, 0.08, i * 0.045); return; }
    this.vowel(190 * low, 115 * low, 0.17, 620, 1250, mouth ? 0.5 : 1.1); this.puff(700, 1, 0.09, mouth ? 0.08 : 0.2);
  }
  play(e, w, near = 1) {
    if (!this.ready || near <= 0.03) return;
    const now = this.ctx.currentTime, gap = { splash: 0.1, soil: 0.1, scrape: 0.12, bump: 0.15, flutter: 0.2 }[e.type] ?? 0.05;
    if (now - (this.last[e.type] ?? -9) < gap) return;
    this.last[e.type] = now;
    const v = near, P = (...a) => this.puff(...a), T = (...a) => this.tone(...a), mouth = w.dog.mouth;
    switch (e.type) {
      case 'crash': for (let i = 0; i < 9; i++) { T('triangle', 1700 + Math.random() * 2600, 1500 + Math.random() * 900, 0.14 + Math.random() * 0.25, 0.13 * v, i * 0.045 + Math.random() * 0.05); } P(3000, 0.7, 0.35, 0.4 * v); break;
      case 'splash': P(900, 0.8, e.big ? 0.45 : 0.18, (e.big ? 0.6 : 0.22) * v, 0, 'bandpass', 2600); if (e.big) T('sine', 180, 70, 0.2, 0.4 * v); break;
      case 'shake': for (let i = 0; i < 9; i++) P(1900, 1.2, 0.07, 0.24 * v, i * 0.085); break;
      case 'flutter': for (let i = 0; i < 12; i++) P(1100 + i * 40, 1.6, 0.045, 0.26 * v * (1 - i / 14), i * 0.05); T('sine', 520, 380, 0.2, 0.12 * v); break;
      case 'soil': P(420, 1, 0.09, 0.3 * v); break;
      case 'munch': for (let i = 0; i < 4; i++) P(800, 2, 0.06, 0.4 * v, i * 0.14); T('sine', 220, 90, 0.18, 0.25 * v, 0.6); break;
      case 'friend': [72, 76, 79, 84].forEach((m, i) => T('triangle', hz(m), hz(m), 0.25, 0.14 * v, i * 0.07)); break;
      case 'praise': this.vowel(230, 262, 0.2, 430, 1000, 0.8); this.vowel(330, 205, 0.36, 520, 900, 0.9, 0.22); if (e.counted) T('triangle', hz(84), hz(84), 0.4, 0.1, 0.45); if (e.up) [79, 84, 88, 91].forEach((m, i) => T('triangle', hz(m), hz(m), 0.4, 0.14, 0.6 + i * 0.09)); break;
      case 'fall': T('sine', 330, 70, 0.32, 0.4 * v); P(200, 0.8, 0.14, 0.7 * v, 0.24, 'lowpass'); break;
      case 'twirl': T('triangle', 420, 1200, 0.55, 0.16 * v); T('triangle', 1200, 560, 0.4, 0.12 * v, 0.55); break;
      case 'whack': T('square', 190, 140, 0.3, 0.26 * v); T('sine', 520, 500, 0.6, 0.3 * v); break;
      case 'bonk': T('sine', 640, 610, 0.9, 0.34 * v); T('triangle', 160, 90, 0.1, 0.5 * v); break;
      case 'slide': this.vowel(420, 700, 0.8, 800, 1300, 0.5 * v); break;
      case 'howl': { const n = Math.max(1, Math.round(e.dur / 1.1)); for (let i = 0; i < n; i++) this.vowel(270 + i * 28, 410 + i * 28, 0.95, 480, 860, 0.8 * v, i * 1.05); break; }
      case 'sat': P(150, 0.7, 0.2, 0.9 * v, 0, 'lowpass'); T('triangle', 110, 65, 0.24, 0.4 * v); break;
      case 'scared': this.vowel(700, 1100, 0.18, 1000, 1900, 0.4 * v); break;
      case 'tied': [67, 72, 76, 79, 84, 79, 84].forEach((m, i) => { T('sine', hz(m), hz(m), 0.9, 0.22 * v, i * 0.15); T('sine', hz(m) * 2.76, hz(m) * 2.76, 0.4, 0.06 * v, i * 0.15); }); break;
      case 'trick': [72, 76, 79, 84].forEach((m, i) => T('triangle', hz(m), hz(m), 0.3, 0.15 * v, 0.1 + i * 0.09)); break;
      case 'cloth': P(1500, 0.6, 0.22, 0.4 * v, 0, 'bandpass', 420); break;
      case 'knock': case 'in': for (let i = 0; i < 2; i++) T('triangle', 210, 120, 0.09, 0.5 * v, i * 0.16); if (e.type === 'in') T('sawtooth', 130, 250, 0.6, 0.07 * v, 0.3); break;
      case 'out': case 'found': case 'caught': case 'grab': T('triangle', 330, 660, 0.12, 0.26 * v); P(1300, 1, 0.08, 0.2 * v); break;
      case 'passenger': T('sine', 480, 380, 0.3, 0.3 * v); T('sine', 520, 380, 0.35, 0.3 * v, 0.32); break;
      case 'hatoff': T('sine', 380, 900, 0.16, 0.2 * v); break;
      case 'scrape': P(2300 + Math.random() * 900, 5, 0.1, 0.17 * v); break;
      case 'bump': T('triangle', 170, 90, 0.09, 0.3 * v); break;
      case 'leg': P(2600, 1, 0.55, 0.13 * v); break;
      case 'loose': T('triangle', 900, 240, 0.35, 0.26); P(1800, 1, 0.14, 0.3); break;
      case 'grabbed': T('triangle', 260, 520, 0.12, 0.32); break;
      case 'off': case 'bark': this.bark(1, mouth); this.bark(1.05, mouth); break;
      case 'met': case 'fetched': this.bark(1.2, mouth); break;
      case 'notice': if (e.habit === 'pigeon' || Math.random() < 0.35) this.bark(1.1, mouth); else this.vowel(150, 210, 0.16, 500, 900, 0.35); break;
      case 'fine': this.vowel(230, 120, 0.4, 420, 800, 0.32); break;
      case 'home': [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => T('triangle', hz(m), hz(m), 0.6, 0.18, i * 0.08)); this.bark(1.1, mouth); break;
      case 'late': [67, 66, 65, 64].forEach((m, i) => T('triangle', hz(m), hz(m) * (i === 3 ? 0.94 : 1), i === 3 ? 0.9 : 0.25, 0.22, i * 0.28)); break;
      case 'snap': P(3500, 2, 0.04, 0.4); P(2400, 2, 0.05, 0.4, 0.09); break;
      case 'tick': T('triangle', 1500, 1400, 0.05, 0.14); break;
      default:
    }
  }
  // Called every frame. The accordion takes over the tune when he's near the busker.
  walk(w, reed) {
    if (!this.ready) return;
    const n = Math.floor(w.dog.stride * 2.05), now = this.ctx.currentTime;
    if (n === this.foot && !(reed > 0.1 && now - (this.beat || 0) > 0.2)) return;
    if (now - (this.beat || 0) < 0.1) { this.foot = n; return; }
    this.foot = n; this.beat = now;
    const i = this.step++ % TUNE.length, m = TUNE[i], quiet = w.phase === 'walk' ? 1 : 0.5;
    if (m) { this.tone('triangle', hz(m), hz(m), 0.2, 0.12 * quiet * (1 - reed * 0.7)); if (reed > 0.1) for (const d of [1, 1.006, 2]) this.tone('sawtooth', hz(m) * d, hz(m) * d, 0.24, 0.05 * reed, 0, 0.02); }
    if (i % 2 === 0 && BASS[i / 2]) this.tone('triangle', hz(BASS[i / 2]), hz(BASS[i / 2]) * 0.99, 0.2, 0.2 * quiet);
  }
}
