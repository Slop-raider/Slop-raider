// Every noise in the hotel, made on the spot: shoes on stairs, an elephant trying to be quiet,
// and a small orchestra that tiptoes.
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// A tiptoeing tune in G minor: pizzicato bass, and a clarinet that comes in when it dares. 0 is a rest.
const BASS = [43, 50, 46, 50, 43, 50, 46, 50, 48, 55, 51, 55, 45, 51, 50, 54];
const TUNE = [0, 0, 67, 0, 70, 0, 69, 67, 66, 0, 67, 0, 62, 0, 0, 0, 0, 0, 72, 0, 75, 0, 74, 72, 70, 69, 67, 66, 67, 0, 0, 0];
const hz = (n) => 440 * 2 ** ((n - 69) / 12);

export class Sound {
  constructor() { this.ctx = null; this.muted = false; this.mood = null; this.step = 0; this.next = 0; this.stairs = 0; }
  unlock() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = globalThis.AudioContext || window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      const c = (this.ctx = new AC()), squash = c.createDynamicsCompressor(); this.out = c.createGain(); this.out.gain.value = 0.8; this.out.connect(squash); squash.connect(c.destination);
      const len = Math.floor(c.sampleRate * 1.2); this.hiss = c.createBuffer(1, len, c.sampleRate); const d = this.hiss.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') try { this.ctx.resume()?.catch?.(() => {}); } catch {}
    return this.ctx;
  }
  toggle() { this.muted = !this.muted; if (this.muted) try { this.ctx?.suspend(); } catch {} else this.unlock(); return !this.muted; }
  tone(f, dur, { type = 'sine', vol = 0.12, at = 0, to = 0, attack = 0.01, wob = 0, wobHz = 6, filter = 0 } = {}) {
    const c = this.unlock(); if (!c) return; const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(Math.max(25, f), t); if (to) o.frequency.exponentialRampToValueAtTime(Math.max(25, to), t + dur);
    if (wob) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.setValueAtTime(wobHz, t); lg.gain.value = wob; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.03); }
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(attack + 0.02, dur));
    if (filter) { const q = c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.setValueAtTime(filter, t); o.connect(q); q.connect(g); } else o.connect(g);
    g.connect(this.out); o.start(t); o.stop(t + dur + 0.03);
  }
  noise(dur, { f = 900, to = 0, q = 1, vol = 0.12, at = 0, type = 'bandpass', attack = 0.008 } = {}) {
    const c = this.unlock(); if (!c) return; const t = c.currentTime + at, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.hiss; s.loop = dur > 1; b.type = type; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur); b.Q.setValueAtTime(q, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(attack + 0.02, dur)); s.connect(b); b.connect(g); g.connect(this.out); s.start(t); s.stop(t + dur + 0.03);
  }
  play(name, a = 1) { const f = this[name + '_']; if (f) f.call(this, a); }

  thump_(v) { this.tone(68, 0.26, { vol: 0.34 * v, to: 34, attack: 0.004 }); this.noise(0.1, { f: 180, vol: 0.14 * v, q: 0.7 }); }
  shoe_(v) { this.noise(0.05, { f: 1500, vol: 0.05 * v, q: 2 }); this.tone(180, 0.05, { vol: 0.07 * v, to: 110, type: 'triangle' }); }
  knock_() { for (const at of [0]) { this.noise(0.06, { f: 420, vol: 0.34, q: 2.4, at }); this.tone(165, 0.12, { vol: 0.3, to: 90, at, type: 'triangle', attack: 0.002 }); } }
  door_() { this.tone(210, 0.5, { type: 'sawtooth', vol: 0.035, to: 340, filter: 900, wob: 18, wobHz: 11 }); this.noise(0.06, { f: 900, vol: 0.1 }); }
  shut_() { this.noise(0.1, { f: 240, vol: 0.34, q: 0.8 }); this.tone(90, 0.2, { vol: 0.24, to: 50 }); this.noise(0.04, { f: 2200, vol: 0.06, at: 0.09 }); }
  creak_() { this.tone(300, 0.34, { type: 'sawtooth', vol: 0.028, to: 420, filter: 1100, wob: 26, wobHz: 17 }); }
  scrape_() { this.noise(0.34, { f: 260, vol: 0.14, q: 1.5 }); }
  click_() { this.noise(0.03, { f: 2600, vol: 0.18, q: 3 }); this.tone(900, 0.03, { vol: 0.06 }); }
  crash_() { this.noise(0.5, { f: 700, to: 140, vol: 0.5, q: 0.5 }); this.tone(70, 0.5, { vol: 0.4, to: 30 }); for (let i = 0; i < 7; i++) this.noise(0.05, { f: 700 + (i * 377) % 1400, vol: 0.16, q: 3, at: 0.1 + i * 0.075 }); this.tone(340, 0.7, { vol: 0.05, to: 290, wob: 40, wobHz: 24, at: 0.12 }); }
  clatter_() { for (let i = 0; i < 6; i++) this.tone(700 + (i * 313) % 900, 0.09, { type: 'triangle', vol: 0.07, at: i * 0.06 }); }
  crack_() { this.noise(0.09, { f: 1800, vol: 0.16, q: 1 }); this.noise(0.3, { f: 2600, vol: 0.05, at: 0.1 }); }
  squish_(v) { this.tone(150, 0.2, { vol: 0.14 * v, to: 260, wob: 30, wobHz: 14 }); this.noise(0.16, { f: 380, to: 800, vol: 0.08 * v, q: 2 }); }
  squeak_() { this.tone(520 + Math.random() * 160, 0.16, { type: 'triangle', vol: 0.06, to: 760, wob: 20, wobHz: 30 }); }
  bigpop_() { this.tone(130, 0.16, { vol: 0.4, to: 620, attack: 0.003 }); this.noise(0.25, { f: 900, vol: 0.2, at: 0.05, q: 0.6 }); this.tone(880, 0.2, { vol: 0.07, to: 1320, at: 0.14 }); }
  pop_(v) { this.tone(260 * v, 0.07, { vol: 0.14, to: 700 * v, attack: 0.003 }); }
  tuck_() { this.tone(700, 0.08, { vol: 0.1, to: 320 }); this.tone(520, 0.1, { type: 'triangle', vol: 0.08, at: 0.06, to: 660 }); }
  grab_() { this.tone(240, 0.1, { vol: 0.08, to: 330 }); }
  pick_() { this.noise(0.05, { f: 1300, vol: 0.07 }); this.tone(390, 0.06, { vol: 0.06, to: 520 }); }
  paper_() { this.noise(0.14, { f: 3200, vol: 0.08 }); }
  cloth_() { this.noise(0.24, { f: 1500, to: 700, vol: 0.07, q: 0.7, attack: 0.04 }); }
  flump_(v) { this.noise(0.16, { f: 340, vol: 0.16 * v, q: 0.7 }); this.tone(110, 0.14, { vol: 0.12 * v, to: 70 }); }
  dust_() { for (let i = 0; i < 6; i++) this.noise(0.1, { f: 2400, vol: 0.035, at: i * 0.16, q: 0.8, attack: 0.03 }); }
  splash_() { this.noise(0.5, { f: 900, to: 2200, vol: 0.18, q: 0.6, attack: 0.02 }); for (let i = 0; i < 5; i++) this.tone(420 + i * 90, 0.07, { vol: 0.06, to: 800, at: 0.14 + i * 0.07 }); }
  tap_() { this.noise(0.5, { f: 1900, vol: 0.06, q: 0.8, attack: 0.1 }); this.tone(560, 0.1, { type: 'triangle', vol: 0.05, to: 480 }); }
  munch_() { for (let i = 0; i < 4; i++) this.noise(0.07, { f: 700 + (i % 2) * 300, vol: 0.13, q: 1.6, at: i * 0.13 }); }
  purr_() { this.tone(92, 0.5, { vol: 0.09, wob: 9, wobHz: 22, attack: 0.08 }); }
  sulk_() { this.tone(330, 0.5, { type: 'sawtooth', vol: 0.06, to: 180, filter: 1000, wob: 14, wobHz: 20, attack: 0.02 }); this.noise(0.4, { f: 800, vol: 0.08, at: 0.05 }); } // through her nose
  tummy_() { this.tone(64, 1.5, { vol: 0.12, to: 88, wob: 8, wobHz: 7, attack: 0.5 }); }
  rumble_(v) { this.tone(58, 1, { type: 'triangle', vol: 0.34 * v, to: 44, wob: 14, wobHz: 9, attack: 0.05 }); this.noise(0.8, { f: 120, vol: 0.2 * v, q: 1 }); this.tone(150, 0.4, { vol: 0.08 * v, to: 90, at: 0.5, wob: 20, wobHz: 12 }); }
  sniff_() { for (const at of [0, 0.2]) this.noise(0.13, { f: 1700, to: 2600, vol: 0.09, at, attack: 0.06, q: 1.4 }); }
  sneeze_() { this.noise(0.3, { f: 900, to: 2400, vol: 0.12, attack: 0.25 }); this.noise(0.6, { f: 1400, to: 300, vol: 0.5, at: 0.32, q: 0.5 }); this.tone(330, 0.5, { type: 'sawtooth', vol: 0.14, to: 520, at: 0.32, filter: 1500 }); this.tone(60, 0.4, { vol: 0.3, at: 0.32, to: 32 }); }
  swish_() { this.noise(0.14, { f: 900, to: 2000, vol: 0.06 }); this.noise(0.14, { f: 2000, to: 900, vol: 0.06, at: 0.17 }); }
  trumpet_() { this.tone(390, 0.5, { type: 'sawtooth', vol: 0.1, to: 620, filter: 1900, wob: 12, wobHz: 18, attack: 0.04 }); this.tone(590, 0.34, { type: 'sawtooth', vol: 0.06, to: 480, at: 0.42, filter: 1700, wob: 14, wobHz: 20 }); }
  inhale_() { this.noise(0.5, { f: 500, to: 1900, vol: 0.09, attack: 0.3, q: 0.9 }); }
  exhale_() { this.noise(0.5, { f: 1500, to: 450, vol: 0.08, q: 0.8, attack: 0.04 }); }
  gasp_() { this.noise(0.9, { f: 2000, to: 420, vol: 0.2, q: 0.7, attack: 0.03 }); this.tone(110, 0.6, { vol: 0.12, to: 70, wob: 9, wobHz: 15 }); }
  cough_() { for (const at of [0, 0.2]) { this.noise(0.12, { f: 700, vol: 0.28, at, q: 0.9 }); this.tone(190, 0.1, { type: 'sawtooth', vol: 0.1, to: 120, at, filter: 800 }); } }
  mutter_(p) { const n = 5; for (let i = 0; i < n; i++) this.tone((170 + ((i * 97) % 90)) * p, 0.07, { type: 'triangle', vol: 0.05, at: i * 0.085, to: (150 + ((i * 53) % 110)) * p }); }
  hm_() { this.tone(150, 0.24, { type: 'triangle', vol: 0.11, to: 205, attack: 0.05 }); }
  ask_() { this.tone(294, 0.12, { type: 'triangle', vol: 0.12 }); this.tone(277, 0.14, { type: 'triangle', vol: 0.12, at: 0.14 }); this.tone(370, 0.4, { type: 'triangle', vol: 0.12, at: 0.3 }); }
  tense_() { for (let i = 0; i < 9; i++) this.tone(196, 0.05, { type: 'triangle', vol: 0.045, at: i * 0.075 }); }
  shout_(word) { const w = String(word); if (/Ding/.test(w)) return this.tone(1318, 0.9, { vol: 0.16 }); if (/Quack/.test(w)) return this.tone(420, 0.24, { type: 'sawtooth', vol: 0.14, to: 280, filter: 1500 }); if (/Parp/.test(w)) return this.tone(98, 0.6, { type: 'sawtooth', vol: 0.2, filter: 700, wob: 3 }); if (/Whirr/.test(w)) return this.tone(160, 0.8, { type: 'sawtooth', vol: 0.06, wob: 50, wobHz: 26, filter: 900 }); if (/Clank/.test(w)) return this.clatter_(); if (/Click/.test(w)) return this.click_(); if (/Tweet/.test(w)) { this.tone(2100, 0.1, { vol: 0.1, to: 2900 }); return this.tone(2500, 0.12, { vol: 0.1, to: 1900, at: 0.13 }); } if (/Gurgle|Drip/.test(w)) { for (let i = 0; i < 4; i++) this.tone(320 + i * 60, 0.09, { vol: 0.12, to: 620, at: i * 0.09 }); return; } this.tone(150, 0.3, { type: 'sawtooth', vol: 0.12, to: 110, filter: 700, wob: 10 }); }
  ding_() { this.tone(1318, 1, { vol: 0.14 }); this.tone(2637, 0.6, { vol: 0.05 }); }
  win_() { [392, 494, 587, 784].forEach((f, i) => this.tone(f, 0.22, { type: 'triangle', vol: 0.1, at: i * 0.075 })); }
  lose_() { [294, 277, 262, 196].forEach((f, i) => this.tone(f, 0.28, { type: 'triangle', vol: 0.11, at: i * 0.15, wob: 4 })); }
  silence_() { this.tone(98, 1.6, { vol: 0.16, to: 92 }); for (let i = 0; i < 3; i++) this.noise(0.02, { f: 3200, vol: 0.09, at: 0.9 + i, q: 5 }); }
  pencil_() { for (let i = 0; i < 6; i++) this.noise(0.12, { f: 3400, vol: 0.06, at: i * 0.16, q: 1.6, attack: 0.04 }); }
  pen_() { this.noise(0.09, { f: 4200, vol: 0.022, q: 1.4, attack: 0.03 }); }
  pat_() { this.tone(210, 0.1, { vol: 0.16, to: 150 }); this.tone(520, 0.16, { type: 'triangle', vol: 0.06, at: 0.03, to: 620 }); }
  flash_() { this.noise(0.06, { f: 3000, vol: 0.2 }); this.tone(1900, 0.5, { vol: 0.03, to: 3800, at: 0.05 }); }
  // Shoes on the stairs, nearer and nearer.
  climb(u) { const now = performance.now(); if (now < this.stairs) return; this.stairs = now + 620 - u * 190; const v = 0.25 + u * u * 0.95; this.noise(0.07, { f: 300 + u * 500, vol: 0.13 * v, q: 1.2 }); this.tone(120, 0.09, { type: 'triangle', vol: 0.16 * v, to: 74, attack: 0.003 }); }
  // mood: null is silence; speed 1 is an easy tiptoe.
  music(mood, speed = 1) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return; const c = this.ctx; if (!mood) { this.mood = null; return; } if (this.mood !== mood) { this.mood = mood; this.step = 0; this.next = c.currentTime + 0.1; }
    if (this.next < c.currentTime - 0.5) this.next = c.currentTime + 0.05;
    while (this.next < c.currentTime + 0.18) {
      const at = this.next - c.currentTime, i = this.step++, quiet = mood === 'visit' ? 0.55 : 1, beat = 0.27 / clamp(speed, 0.7, 1.7);
      if (i % 2 === 0) { const n = BASS[(i / 2) % BASS.length]; this.tone(hz(n), 0.16, { type: 'triangle', vol: 0.12 * quiet, at, attack: 0.004 }); } else if (mood !== 'visit') this.noise(0.03, { f: 5200, vol: 0.014, at });
      const k = Math.floor(i / 32) % 4, n = TUNE[i % 32]; if (n && (mood === 'street' || k > 0) && !(mood === 'visit' && k !== 2)) this.tone(hz(n + (mood === 'street' ? 12 : 0)), beat * 1.5, { type: mood === 'street' ? 'sine' : 'square', vol: (mood === 'street' ? 0.07 : 0.022) * quiet, at, attack: 0.02, filter: 1400, wob: 2, wobHz: 5 });
      this.next += beat;
    }
  }
}
