// The six props as instruments. A Kit is fed the same small events whether you are
// performing or being played back, and it makes the same noises both times.
import { DOWN, MOVE, UP } from './take.mjs';
import { TAU, clamp, hash } from './pen.mjs';

// ---------- one-off noises, worked out sample by sample ----------
export function samples(rate) {
  const make = (len, fn) => { const d = new Float32Array(Math.ceil(len * rate)); let most = 0; fn(d); for (const v of d) most = Math.max(most, Math.abs(v)); for (let i = 0; i < d.length; i++) d[i] *= Math.min(1, (d.length - i) / 200) / (most || 1); return d; };
  const modes = (list) => (d) => { for (const [f, a, die, ph = 0] of list) for (let i = 0; i < d.length; i++) { const t = i / rate; d[i] += Math.sin(TAU * f * t + ph) * a * Math.exp(-t * die); } };
  const grit = (d, a, die, smooth, seed) => { let y = 0; for (let i = 0; i < d.length; i++) { y += ((hash(i, seed) * 2 - 1) - y) * smooth; d[i] += y * a * Math.exp((-i / rate) * die); } };
  const out = {};
  out.clop = make(0.2, (d) => { modes([[610, 1, 46], [1130, 0.75, 62, 1], [1910, 0.35, 90, 2], [300, 0.5, 40]])(d); grit(d, 1.6, 240, 0.5, 1); });
  out.clip = make(0.16, (d) => { modes([[840, 1, 60], [1490, 0.7, 75, 1], [2300, 0.3, 110]])(d); grit(d, 1.2, 280, 0.6, 2); });
  // Six different bits of cutlery.
  for (let n = 0; n < 6; n++) out['clink' + n] = make(0.75, (d) => {
    const f = 1750 + n * 520 + hash(n, 5) * 260;
    modes([[f, 1, 9 + n], [f * 1.006, 0.6, 8], [f * 1.53, 0.7, 14], [f * 2.41, 0.55, 20, 1], [f * 3.17, 0.4, 32, 2], [f * 0.43, 0.25, 40]])(d);
    grit(d, 1.4, 320, 0.9, n + 9);
  });
  out.crash = make(1.1, (d) => { for (let n = 0; n < 26; n++) { const at = Math.floor(hash(n, 1) ** 1.6 * 0.5 * rate), f = 1300 + hash(n, 2) * 5200, a = 0.4 + hash(n, 3) * 0.7, die = 9 + hash(n, 4) * 22; for (let i = at; i < d.length; i++) { const t = (i - at) / rate; d[i] += (Math.sin(TAU * f * t) + 0.6 * Math.sin(TAU * f * 1.52 * t)) * a * Math.exp(-t * die); } } grit(d, 2.2, 14, 0.8, 4); });
  out.splat = make(0.4, (d) => { grit(d, 5, 17, 0.12, 6); grit(d, 1.6, 34, 0.6, 7); let ph = 0; for (let i = 0; i < d.length; i++) { const t = i / rate; ph += TAU * (62 + 190 * Math.exp(-t * 24)) / rate; d[i] += Math.sin(ph) * 1.1 * Math.exp(-t * 13); } });
  out.boom = make(2.6, (d) => { modes([[47, 1.1, 1.5], [71, 0.9, 1.7, 1], [103, 0.8, 2.1, 2], [146, 0.65, 2.4], [191, 0.5, 2.8, 1], [263, 0.42, 3.4, 2], [347, 0.32, 4], [489, 0.24, 5, 1], [702, 0.16, 7, 2]])(d); for (let i = 0; i < d.length; i++) { const t = i / rate; d[i] *= 1 + 0.45 * Math.sin(TAU * (6.4 - t) * t); } grit(d, 2.4, 3.2, 0.06, 8); grit(d, 0.8, 30, 0.7, 3); });
  out.hiss = make(2, (d) => { for (let i = 0; i < d.length; i++) d[i] = hash(i, 77) * 2 - 1; });
  // Thunder is a tin sheet rattling: noise that lurches.
  out.rumble = make(3, (d) => { let a = 0, b = 0; for (let i = 0; i < d.length; i++) { const t = i / rate; a += ((hash(i, 31) * 2 - 1) - a) * 0.05; b += (a - b) * 0.12; d[i] = (b * 3.2 + a * 0.5) * (0.62 + 0.38 * Math.sin(TAU * 11 * t + 2.4 * Math.sin(TAU * 2 * t))); } });
  // People clapping, not quite together.
  out.clap = make(0.09, (d) => { grit(d, 1, 70, 0.55, 12); modes([[1050, 0.35, 90]])(d); });
  return out;
}

// Drops whatever was planned for a dial without making it jump.
function still(dial, at) { if (dial.cancelAndHoldAtTime) dial.cancelAndHoldAtTime(at); else { const v = dial.value; dial.cancelScheduledValues(at); dial.setValueAtTime(v, at); } }

const RATE = 32000;
let bank = null;
export const prepare = () => (bank ||= samples(RATE)); // slow enough to feel, so it's done while the door card is up

export class Sound {
  constructor(on = true) { this.on = on; this.ctx = null; this.last = -1; }
  // Must be called from a touch or a click the first time.
  wake() {
    try {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!this.ctx && AC) {
        const x = this.ctx = new AC({ latencyHint: 'interactive' });
        this.out = x.createGain();
        this.out.gain.value = this.on ? 0.8 : 0;
        const press = x.createDynamicsCompressor();
        press.threshold.value = -14; press.ratio.value = 5; press.attack.value = 0.003; press.release.value = 0.16;
        this.out.connect(press); press.connect(x.destination);
        this.buf = {};
        for (const [k, d] of Object.entries(prepare())) { const b = this.buf[k] = x.createBuffer(1, d.length, RATE); b.getChannelData(0).set(d); }
        // Two rooms: the cupboard you work in, and the theatre above it.
        const room = (len, die, wet) => {
          const b = x.createBuffer(2, Math.ceil(x.sampleRate * len), x.sampleRate), into = x.createGain(), v = x.createConvolver(), g = x.createGain();
          for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** die; }
          v.buffer = b; g.gain.value = wet; into.connect(this.out); into.connect(v); v.connect(g); g.connect(this.out);
          return into;
        };
        this.studio = room(0.25, 3, 0.1);
        this.theatre = room(1.5, 3.2, 0.26);
      }
      if (this.ctx?.state !== 'running') this.ctx?.resume?.()?.catch?.(() => {});
    } catch (err) { console.warn('No sound:', err); this.ctx = null; }
  }
  get ready() { return this.ctx?.state === 'running'; }
  set(on) { this.on = on; if (on) this.wake(); if (this.ctx) this.out.gain.setTargetAtTime(on ? 0.8 : 0, this.ctx.currentTime, 0.02); }
  play(name, { when = 0, gain = 0.5, rate = 1, dest = this.theatre } = {}) {
    if (!this.ready) return;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain();
    s.buffer = this.buf[name]; s.playbackRate.value = rate; g.gain.value = gain;
    s.connect(g); g.connect(dest); s.start(this.ctx.currentTime + when);
  }
  applause(seconds, size = 1) {
    const n = Math.round(seconds * 26 * size);
    for (let i = 0; i < n; i++) { const t = Math.random() * seconds; this.play('clap', { when: t, gain: (0.05 + Math.random() * 0.13) * Math.min(1, t * 2.5, (seconds - t) * 1.4), rate: 0.7 + Math.random() * 0.7 }); }
  }
  tick(high) { if (this.ready) this.play('clip', { gain: 0.09, rate: high ? 2.6 : 1.9, dest: this.studio }); }
}

export class Kit {
  constructor(sound, place = 'studio') {
    this.sound = sound; this.ok = sound.ready;
    this.hold = Array.from({ length: 6 }, () => null);
    this.count = 0;
    if (!this.ok) return;
    this.x = sound.ctx;
    this.out = this.x.createGain();
    this.out.connect(sound[place]);
    this.long = [];
  }
  // e: {t, p, k, x, y}. when: seconds on the audio clock; now if left out.
  feed(e, when = 0) {
    if (!this.ok) return;
    const w = Math.max(this.x.currentTime, when), x = e.x / 63, y = e.y / 63;
    this.luck = 0; this.seed = e.t * 7 + e.p; // chance is part of the performance, so it repeats
    const h = this.hold[e.p];
    if (!h && e.k !== DOWN) return;
    if (e.k === DOWN) this.hold[e.p] = { w, t: e.t, x, y, far: 0, seen: e.t };
    let speed = 0, step = 0;
    if (e.k !== DOWN) { step = Math.hypot(x - h.x, y - h.y); speed = clamp(step / Math.max(0.03, (e.t - h.seen) / 1000) / 3.2); h.far += step; h.x = x; h.y = y; h.seen = e.t; }
    [this.coconut, this.pig, this.cutlery, this.sponge, this.thunder, this.whistle][e.p].call(this, e.k, w, x, y, this.hold[e.p], { speed, step, held: h ? (e.t - h.t) / 1000 : 0 });
    if (e.k === UP) this.hold[e.p] = null;
  }
  r() { return hash(this.seed, ++this.luck); }

  shot(name, w, gain, rate = 1) {
    const s = this.x.createBufferSource(), g = this.x.createGain();
    s.buffer = this.sound.buf[name]; s.playbackRate.value = rate; g.gain.value = gain;
    s.connect(g); g.connect(this.out); s.start(w);
  }
  gain(v = 0) { const g = this.x.createGain(); g.gain.value = v; g.connect(this.out); return g; }
  filter(type, f, q, to) { const n = this.x.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; }
  noise(to, w, name = 'hiss') { const s = this.x.createBufferSource(); s.buffer = this.sound.buf[name]; s.loop = true; s.connect(to); s.start(w, this.r() * 1.5); return s; }
  // A pitched slide through the given [seconds, hertz] points.
  slide(w, points, gain, { type = 'sine', band = 0, q = 2, attack = 0.012, growl = 0 } = {}) {
    const o = this.x.createOscillator(), g = this.gain(0), end = points.at(-1)[0];
    o.type = type;
    points.forEach(([t, f], i) => o.frequency[i ? 'exponentialRampToValueAtTime' : 'setValueAtTime'](f, w + t));
    g.gain.setValueAtTime(0, w); g.gain.linearRampToValueAtTime(gain, w + attack);
    g.gain.setValueAtTime(gain, w + Math.max(attack, end * 0.6)); g.gain.linearRampToValueAtTime(0, w + end);
    o.connect(band ? this.filter('bandpass', band, q, g) : g);
    if (growl) { const l = this.x.createOscillator(), d = this.x.createGain(); l.frequency.value = growl; d.gain.value = points[0][1] * 0.12; l.connect(d); d.connect(o.frequency); l.start(w); l.stop(w + end); }
    o.start(w); o.stop(w + end + 0.02);
  }
  puff(w, f0, f1, len, gain, q = 2, attack = 0.01) {
    const g = this.gain(0), f = this.filter('bandpass', f0, q, g), s = this.noise(f, w);
    f.frequency.setValueAtTime(f0, w); f.frequency.exponentialRampToValueAtTime(f1, w + len);
    g.gain.setValueAtTime(0, w); g.gain.linearRampToValueAtTime(gain, w + attack); g.gain.linearRampToValueAtTime(0, w + len);
    s.stop(w + len + 0.02);
  }

  // Tap: clop. Hold it and lift: clip-clop. Rub: scrape.
  coconut(k, w, x, y, h, { step, held }) {
    const pitch = 0.78 + x * 0.55;
    if (k === DOWN) this.shot('clop', w, 0.95 - y * 0.25, pitch);
    else if (k === UP) { if (held > 0.13) this.shot('clip', w, 0.6, pitch); } else if (step > 0.03) this.puff(w, 900 * pitch, 1300 * pitch, 0.06, 0.4 + step, 3);
  }
  // Squeeze: squeak. Let go: the wheeze. Higher up is higher.
  pig(k, w, x, y, h, { speed, held }) {
    const f = 1050 - y * 480 + x * 90;
    if (k === DOWN) { this.slide(w, [[0, f * 0.62], [0.05, f * 1.25], [0.13, f * 1.42], [0.2, f * 1.1]], 0.42, { type: 'sawtooth', band: f * 1.9, q: 1.6, growl: 58 }); this.puff(w, 2400, 3400, 0.1, 0.1); }
    else if (k === MOVE) { if (speed > 0.16) this.slide(w, [[0, f * 0.9], [0.05, f * (1 + speed * 0.5)], [0.1, f * 0.85]], 0.16 + speed * 0.2, { type: 'sawtooth', band: f * 1.9, q: 1.6, growl: 70 }); }
    else { const l = 0.16 + Math.min(0.4, held * 0.35); this.slide(w, [[0, f * 1.15], [l * 0.4, f * 0.9], [l, f * 0.42]], 0.27, { type: 'sawtooth', band: f * 1.4, q: 1.4, growl: 41, attack: 0.03 }); this.puff(w, 1900, 700, l, 0.16, 1.2); }
  }
  // Touch: a clink. Drag: the whole canteen.
  cutlery(k, w, x, y, h, { speed, held }) {
    const clink = (at, gain) => this.shot('clink' + Math.floor(this.r() * 6), w + at, gain * (0.7 + this.r() * 0.5), 0.72 + x * 0.5 + this.r() * 0.35);
    if (k === DOWN) { clink(0, 0.42); clink(0.02 + this.r() * 0.03, 0.16); }
    else if (k === MOVE) {
      const n = 1 + Math.round(speed * 3);
      for (let i = 0; i < n; i++) clink(this.r() * 0.045, 0.1 + speed * 0.32);
      h.loud = Math.max((h.loud || 0) * 0.8, speed);
      if (speed > 0.42 && w - (h.crashed || 0) > 0.17) { h.crashed = w; this.shot('crash', w, speed * 0.6, 0.75 + this.r() * 0.5); }
    } else if (h.far > 0.3) { for (let i = 0; i < 4; i++) clink(0.05 + i * i * 0.035 + this.r() * 0.05, 0.22 / (i + 1) * (0.5 + (h.loud || 0))); } else if (held > 0.25) clink(0, 0.14);
  }
  // Slap: splat and drips. Squeeze slowly and let go: a kiss.
  sponge(k, w, x, y, h, { speed, step, held }) {
    const f = 0.8 + x * 0.45;
    if (k === DOWN) {
      this.puff(w, 420 * f, 950 * f, 0.13, 0.34, 1.6);
      const g = this.gain(0), b = this.filter('bandpass', 620 * f, 7, g), s = this.noise(b, w), l = this.x.createOscillator(), d = this.x.createGain();
      b.frequency.setValueAtTime(620 * f, w + 0.14); b.frequency.exponentialRampToValueAtTime(2700 * f, w + 1.7);
      g.gain.setValueAtTime(0, w + 0.14); g.gain.linearRampToValueAtTime(0.5, w + 1.1); g.gain.linearRampToValueAtTime(0.12, w + 5);
      l.type = 'square'; l.frequency.setValueAtTime(19, w); l.frequency.linearRampToValueAtTime(46, w + 1.5); d.gain.value = 260; l.connect(d); d.connect(b.frequency); l.start(w);
      h.stop = (at) => { still(g.gain, at); g.gain.setTargetAtTime(0, at, 0.008); s.stop(at + 0.1); l.stop(at + 0.1); };
      this.long.push(h);
    } else if (k === MOVE) { h.wet = (h.wet || 0) + step; if (h.wet > 0.16) { h.wet = 0; const up = this.r() > 0.5; this.puff(w, (up ? 380 : 1100) * f, (up ? 1300 : 420) * f, 0.1 + this.r() * 0.08, 0.35 + speed * 0.6, 3); } }
    else {
      h.stop?.(w);
      this.long = this.long.filter((v) => v !== h);
      if (held < 0.3) {
        this.shot('splat', w, 0.95, 0.8 + x * 0.5);
        for (let i = 0; i < 2 + Math.floor(this.r() * 2); i++) this.slide(w + 0.24 + i * 0.21 + this.r() * 0.08, [[0, 700 + this.r() * 300], [0.05, 1500 + this.r() * 700]], 0.17, { attack: 0.004 });
      } else {
        const big = clamp((held - 0.3) / 0.9, 0.35, 1);
        this.slide(w, [[0, 520 * f], [0.045, 2100 * f], [0.07, 2600 * f]], 0.4 * big + 0.12, { attack: 0.004 });
        this.puff(w, 3200, 1500, 0.05, 0.9 * big, 1, 0.002);
        this.slide(w + 0.055, [[0, 330 * f], [0.09, 250 * f], [0.24 * big + 0.06, 170 * f]], 0.2 * big, { type: 'triangle', attack: 0.02 });
      }
    }
  }
  // Tap: a great tin bong. Shake: a storm.
  thunder(k, w, x, y, h, { speed }) {
    if (k === DOWN) {
      this.shot('boom', w, 0.8, 0.75 + (1 - y) * 0.7);
      if (!this.storm) { this.storm = this.gain(0); this.stormy = this.filter('lowpass', 300, 1.2, this.storm); this.rattle = this.noise(this.stormy, w, 'rumble'); }
    } else if (k === MOVE) {
      const g = this.storm.gain;
      still(g, w); g.setTargetAtTime(0.25 + speed * 1.35, w, 0.035); g.setTargetAtTime(0, w + 0.14, 0.4);
      this.stormy.frequency.setTargetAtTime(240 + speed * 1500, w, 0.05);
      if (speed > 0.75 && w - (h.cracked || 0) > 0.3) { h.cracked = w; this.shot('boom', w, 0.5, 1.2 + this.r() * 0.5); }
    }
  }
  // Hold to blow. Up is up.
  whistle(k, w, x, y, h) {
    const f = 430 * 2 ** ((1 - y) * 2.1);
    if (k === DOWN) {
      const g = this.gain(0), o = this.x.createOscillator(), o2 = this.x.createOscillator(), g2 = this.x.createGain(), v = this.x.createOscillator(), vd = this.x.createGain(), ag = this.gain(0), af = this.filter('bandpass', f * 2, 3, ag), a = this.noise(af, w);
      o.frequency.setValueAtTime(f * 0.93, w); o.frequency.setTargetAtTime(f, w, 0.02); o2.type = 'triangle'; o2.frequency.setValueAtTime(f * 2, w); g2.gain.value = 0.09;
      v.frequency.value = 6.2; vd.gain.value = f * 0.014; v.connect(vd); vd.connect(o.frequency); vd.connect(o2.frequency);
      o.connect(g); o2.connect(g2); g2.connect(g);
      g.gain.setValueAtTime(0, w); g.gain.linearRampToValueAtTime(0.36, w + 0.035); ag.gain.setValueAtTime(0, w); ag.gain.linearRampToValueAtTime(0.16, w + 0.01); ag.gain.setTargetAtTime(0.06, w + 0.04, 0.05);
      for (const n of [o, o2, v]) n.start(w);
      h.bend = (hz, at) => { o.frequency.setTargetAtTime(hz, at, 0.025); o2.frequency.setTargetAtTime(hz * 2, at, 0.025); af.frequency.setTargetAtTime(hz * 2, at, 0.025); };
      h.stop = (at) => { for (const q of [g, ag]) { still(q.gain, at); q.gain.setTargetAtTime(0, at, 0.018); } for (const n of [o, o2, v, a]) n.stop(at + 0.15); };
      this.long.push(h);
    } else if (k === MOVE) h.bend?.(f, w);
    else { h.stop?.(w); this.long = this.long.filter((v) => v !== h); }
  }
  // Puts everything down at once.
  hush() {
    if (!this.ok || this.quiet) return;
    this.quiet = true; this.ok = false;
    const at = this.x.currentTime;
    this.out.gain.setTargetAtTime(0, at, 0.03);
    for (const h of this.long) h.stop?.(at + 0.1);
    this.rattle?.stop(at + 0.5);
    setTimeout(() => this.out.disconnect(), 700);
  }
}
