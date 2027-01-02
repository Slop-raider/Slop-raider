// All sound is made here, live: rain on a tin roof, zips, things being put down, and one very good stamp.
const SONG = [392, 493.9, 587.3, 493.9, 440, 523.3, 659.3, 0, 392, 493.9, 587.3, 784, 659.3, 0, 587.3, 0];

export class Sound {
  constructor() { this.ctx = null; this.muted = false; this.beat = 0; this.tickAt = 0; this.calm = 0; }
  wake() {
    if (this.muted) return;
    if (!this.ctx) {
      const AC = globalThis.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        const ctx = this.ctx = new AC(), squeeze = ctx.createDynamicsCompressor();
        this.out = ctx.createGain(); this.out.gain.value = 0.85; this.out.connect(squeeze); squeeze.connect(ctx.destination);
        const n = Math.floor(ctx.sampleRate * 2), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
        this.hush = buf;
        const loop = (type, f, q) => { const s = ctx.createBufferSource(), flt = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = buf; s.loop = true; flt.type = type; flt.frequency.value = f; flt.Q.value = q; g.gain.value = 0; s.connect(flt); flt.connect(g); g.connect(this.out); s.start(); return { g: g.gain, f: flt.frequency }; };
        this.roof = loop('bandpass', 1900, 0.5); this.fog = loop('lowpass', 210, 0.6); this.zipper = loop('bandpass', 2600, 5); this.steam = loop('highpass', 3800, 0.7); this.close = loop('bandpass', 620, 3);
        const whistle = ctx.createOscillator(), wg = ctx.createGain(); whistle.type = 'sine'; whistle.frequency.value = 1900; wg.gain.value = 0; whistle.connect(wg); wg.connect(this.out); whistle.start(); this.whistle = { g: wg.gain, f: whistle.frequency };
      } catch { this.ctx = null; return; }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume?.()?.catch?.(() => {});
  }
  toggle() { this.muted = !this.muted; if (this.muted) this.ctx?.suspend?.(); else this.wake(); return this.muted; }
  get on() { return this.ctx && !this.muted; }
  tone(f, { at = 0, long = 0.2, vol = 0.1, type = 'sine', to = f, rise = 0.004 } = {}) {
    const { ctx } = this, t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + long);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + rise); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(long, rise + 0.01));
    o.connect(g); g.connect(this.out); o.start(t); o.stop(t + long + 0.05);
  }
  hiss({ at = 0, long = 0.2, vol = 0.1, type = 'bandpass', f = 1000, to = f, q = 1, rise = 0.004 } = {}) {
    const { ctx } = this, t = ctx.currentTime + at, s = ctx.createBufferSource(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = this.hush; s.loop = true; flt.type = type; flt.Q.value = q; flt.frequency.setValueAtTime(f, t); if (to !== f) flt.frequency.exponentialRampToValueAtTime(to, t + long);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + rise); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(long, rise + 0.01));
    s.connect(flt); flt.connect(g); g.connect(this.out); s.start(t); s.stop(t + long + 0.05);
  }
  // People don't speak here so much as sound like themselves.
  babble(text, pitch, whisper = false) {
    if (!this.on) return; const n = Math.min(16, Math.ceil(String(text).replace(/[^\p{L}]/gu, '').length / 3.4)), { ctx } = this;
    for (let i = 0; i < n; i++) {
      const at = i * 0.105 + Math.random() * 0.02, k = text.charCodeAt((i * 3) % text.length) % 12, f = pitch * (0.9 + k * 0.022) * (i === n - 1 ? 0.88 : 1), mouth = 420 + (k * 97) % 900;
      if (whisper) { this.hiss({ at, f: mouth * 2.4, q: 2.5, long: 0.1, vol: 0.05, rise: 0.02 }); continue; }
      const t = ctx.currentTime + at, o = ctx.createOscillator(), flt = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.06, t + 0.09); flt.type = 'bandpass'; flt.Q.value = 3; flt.frequency.setValueAtTime(mouth, t); flt.frequency.linearRampToValueAtTime(mouth * 1.3, t + 0.09);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.085, t + 0.02); g.gain.linearRampToValueAtTime(0.0001, t + 0.1); o.connect(flt); flt.connect(g); g.connect(this.out); o.start(t); o.stop(t + 0.13);
    }
  }
  // What something sounds like when it lands, by what it's made of and how much there is of it.
  land(mat, kg, v) {
    if (!this.on) return; const k = Math.min(1, v / 900), deep = Math.min(1, kg / 6), vol = (0.05 + 0.26 * k) * (0.55 + deep * 0.6), low = 190 - deep * 110;
    if (mat === 'cloth') return this.hiss({ f: 420, to: 150, long: 0.16, vol: vol * 0.55, type: 'lowpass' });
    if (mat === 'paper') { this.hiss({ f: 2400, to: 900, long: 0.09, vol: vol * 0.35 }); return this.tone(low, { to: 60, long: 0.09, vol: vol * 0.5 }); }
    if (mat === 'glass') { const f = 1500 + Math.random() * 400; this.tone(f, { long: 0.12 + k * 0.2, vol: vol * 0.3 }); this.tone(f * 2.7, { long: 0.08, vol: vol * 0.14 }); }
    if (mat === 'metal') { const f = 900 - deep * 380; this.tone(f, { long: 0.3, vol: vol * 0.28, type: 'triangle' }); this.tone(f * 2.53, { long: 0.22, vol: vol * 0.12 }); }
    if (mat === 'bell') for (const [m, a, l] of [[1, 0.34, 1.9], [2.4, 0.16, 1.2], [3.9, 0.08, 0.7]]) this.tone(415 * m, { long: l * (0.4 + k), vol: vol * a });
    if (mat === 'squeeze') for (const f of [220, 277, 330]) this.tone(f, { long: 0.35, vol: vol * 0.12, type: 'sawtooth', rise: 0.05 });
    if (mat === 'bouncy') return this.tone(260, { to: 420, long: 0.08, vol: vol * 0.7 });
    if (mat === 'rattle') return this.rattle(k);
    if (mat === 'wet') return this.hiss({ f: 900, to: 260, long: 0.14, vol: vol * 0.9, q: 2 });
    if (mat === 'hot') this.sizzle();
    this.tone(low, { to: low * 0.42, long: 0.11 + deep * 0.1, vol }); this.hiss({ f: 800, long: 0.04, vol: vol * 0.45 });
  }
  lift(mat, kg) { if (!this.on) return; if (mat === 'hot') return this.sizzle(); if (mat === 'cloth') return this.hiss({ f: 1400, to: 700, long: 0.13, vol: 0.06 }); this.tone(200 - Math.min(110, kg * 16), { to: 300 - Math.min(150, kg * 18), long: 0.09, vol: 0.06 }); if (mat === 'squeeze') this.tone(247, { long: 0.5, vol: 0.05, type: 'sawtooth', rise: 0.12 }); if (mat === 'bell') this.tone(415, { long: 1.1, vol: 0.05 }); }
  sizzle() { if (this.on) this.hiss({ f: 5200, to: 3000, long: 0.5, vol: 0.09, type: 'highpass', rise: 0.02 }); }
  rattle(k = 0.5) { if (this.on) for (let i = 0; i < 7; i++) this.hiss({ at: i * 0.045 + Math.random() * 0.02, f: 1500 + Math.random() * 1200, q: 6, long: 0.035, vol: 0.1 + k * 0.1 }); }
  open(how) { if (!this.on) return; if (how === 'lid') { this.tone(900, { to: 1500, long: 0.06, vol: 0.14, type: 'triangle' }); this.tone(520, { at: 0.05, long: 0.25, vol: 0.09, type: 'triangle' }); } else if (how === 'cork') { this.tone(300, { to: 900, long: 0.07, vol: 0.3 }); } else this.hiss({ f: 900, to: 1900, long: 0.18, vol: 0.13 }); }
  clasp() { if (!this.on) return; for (const at of [0, 0.13]) { this.tone(1700, { at, to: 900, long: 0.05, vol: 0.16, type: 'triangle' }); this.hiss({ at, f: 3200, long: 0.03, vol: 0.14 }); } }
  lid() { if (!this.on) return; this.hiss({ f: 500, to: 180, long: 0.2, vol: 0.18, type: 'lowpass' }); this.tone(120, { to: 60, long: 0.16, vol: 0.2, at: 0.05 }); }
  closeCase(full) {
    if (!this.on) return;
    this.lid();
    // Teeth catch as the zip crosses the lid, then the pull drops on the case.
    const f = full ? 1540 : 2950;
    this.hiss({ at: 0.16, f, to: f * 0.56, long: 0.29, rise: 0.14, q: 4, vol: full ? 0.26 : 0.1 });
    for (let i = 0; i < 9; i++) this.hiss({ at: 0.21 + i * 0.025, f: f * 1.4, long: 0.028, vol: full ? 0.13 : 0.055 });
    this.tone(full ? 360 : 740, { at: 0.43, to: 150, type: 'triangle', long: 0.09, vol: 0.12 });
    if (full) {
      this.tone(138, { at: 0.42, to: 48, long: 0.35, vol: 0.38 });
      this.hiss({ at: 0.42, f: 420, to: 120, type: 'lowpass', long: 0.32, vol: 0.26 });
    }
  }
  arrive(kg) { if (!this.on) return; const d = Math.min(1, kg / 14); this.tone(110 - d * 40, { to: 38, long: 0.28, vol: 0.2 + d * 0.22 }); this.hiss({ f: 420, to: 120, long: 0.2, vol: 0.16, type: 'lowpass' }); }
  thunk() { if (!this.on) return; this.tone(150, { to: 34, long: 0.42, vol: 0.6 }); this.tone(74, { to: 40, long: 0.3, vol: 0.4, type: 'triangle' }); this.hiss({ f: 1100, to: 240, long: 0.09, vol: 0.45 }); this.tone(1240, { long: 0.5, vol: 0.05, type: 'triangle', at: 0.02 }); this.hiss({ at: 0.24, f: 1800, long: 0.05, vol: 0.06 }); }
  refuse() { if (!this.on) return; this.tone(180, { long: 0.16, vol: 0.14, type: 'square' }); this.tone(150, { at: 0.18, long: 0.24, vol: 0.14, type: 'square' }); }
  breath(sharp = true) { if (this.on) this.hiss({ f: sharp ? 1500 : 2400, to: sharp ? 3600 : 700, long: sharp ? 0.34 : 0.8, vol: 0.13, q: 1.4, rise: sharp ? 0.2 : 0.1 }); }
  hic() { if (this.on) { this.tone(240, { to: 620, long: 0.08, vol: 0.2, type: 'triangle' }); this.hiss({ at: 0.06, f: 1400, long: 0.05, vol: 0.08 }); } }
  burp() { if (this.on) { this.tone(95, { to: 52, long: 0.55, vol: 0.34, type: 'sawtooth' }); this.sizzle(); } }
  surge() { if (this.on) { this.tone(70, { to: 230, long: 0.5, vol: 0.24 }); for (let i = 0; i < 5; i++) this.tone(660 * 1.26 ** i, { at: 0.15 + i * 0.07, long: 0.3, vol: 0.06, type: 'triangle' }); } }
  pour() { if (!this.on) return; this.hiss({ f: 600, to: 1500, long: 1.1, vol: 0.14, q: 3, rise: 0.1 }); this.tone(1320, { at: 1.15, long: 0.5, vol: 0.06, type: 'triangle' }); }
  gate() { if (!this.on) return; for (const [f, at] of [[196, 0], [293.7, 0.12], [392, 0.3], [587.3, 0.55]]) this.tone(f, { at, long: 2.8, vol: 0.07, rise: 0.5 }); this.hiss({ f: 260, to: 700, long: 1.4, vol: 0.09, rise: 0.5 }); }
  card(how) {
    if (!this.on) return; this.hiss({ f: 2600, to: 1000, long: 0.14, vol: 0.13 }); const notes = { good: [392, 493.9, 587.3, 784], polite: [392, 440], fire: [], row: [311, 330, 311, 330], hush: [233] }[how];
    notes.forEach((f, i) => this.tone(f, { at: 0.18 + i * (how === 'polite' ? 0.5 : 0.13), long: how === 'good' ? 1.3 : 0.7, vol: 0.09, type: how === 'row' ? 'square' : 'triangle' })); if (how === 'fire') this.sizzle();
  }
  tap() { if (this.on) this.tone(700, { to: 500, long: 0.04, vol: 0.06, type: 'triangle' }); }
  offer() { if (!this.on) return; this.hiss({ f: 900, to: 520, long: 0.14, vol: 0.07, type: 'lowpass' }); this.tone(330, { to: 420, long: 0.11, vol: 0.06, type: 'triangle' }); }
  unfold() {
    if (!this.on) return;
    this.hiss({ f: 2200, to: 1100, long: 0.16, vol: 0.12 });
    this.hiss({ at: 0.12, f: 2800, to: 1400, long: 0.14, vol: 0.09 });
    for (const [f, at] of [[392, 0.08], [493.9, 0.2], [587.3, 0.32], [784, 0.46]]) {
      this.tone(f, { at, long: 1.1, vol: 0.08, type: 'triangle', rise: 0.02 });
    }
  }

  // Called every frame with what is going on.
  room(dt, { rain = 1, zip = 0, heat = 0, tick = false, hum = false, near = false, music = false } = {}) {
    if (!this.on || !this.roof) return; const t = this.ctx.currentTime, ease = (g, v, k = 0.08) => g.setTargetAtTime(v, t, k);
    ease(this.roof.g, 0.021 * rain, 0.5); ease(this.fog.g, 0.05, 0.5); ease(this.zipper.g, Math.min(0.2, zip * 0.1), 0.02); ease(this.zipper.f, 1700 + Math.min(1, zip) * 1900, 0.02); ease(this.steam.g, heat >= 1 ? 0.03 : heat > 0.6 ? 0.008 : 0, 0.3); ease(this.whistle.g, heat >= 1 ? 0.022 : 0, 0.4); ease(this.whistle.f, 1900 + Math.sin(t * 31) * 26, 0.01); ease(this.close.g, near ? 0.03 : hum ? 0.012 : 0, 0.1);
    this.tickAt -= dt; if (tick && this.tickAt <= 0) { this.tickAt = 0.5; this.odd = !this.odd; this.tone(this.odd ? 2100 : 1700, { to: 1200, long: 0.03, vol: 0.05, type: 'triangle' }); }
    if (rain > 0.1 && Math.random() < dt * 9 * rain) this.hiss({ f: 1800 + Math.random() * 2600, q: 7, long: 0.03, vol: 0.018 });
    if (music) { this.calm -= dt; if (this.calm <= 0) { const f = SONG[this.beat++ % SONG.length]; this.calm = 0.62; if (f) { this.tone(f, { long: 2.1, vol: 0.05, type: 'triangle' }); this.tone(f * 2, { long: 1.2, vol: 0.016 }); } } } else { this.beat = 0; this.calm = 0.4; }
  }
}
