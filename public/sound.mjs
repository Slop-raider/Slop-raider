// All sound is made here, live. Mostly it is the sound of a room where nothing must be heard.
const GLASSY = new Set(['glass', 'snowglobe', 'vase', 'ship', 'teapot', 'marble', 'piggy', 'lava', 'lamp']);
const METAL = new Set(['clock', 'trophy', 'rooster']);
const SOFT = new Set(['yarn', 'pillow', 'cake']);
const BOX = [523.25, 659.25, 783.99, 659.25, 880, 783.99, 587.33, 698.46, 880, 698.46, 987.77, 880, 523.25, 783.99, 1046.5, 783.99];

export class Sound {
  constructor() { this.ctx = null; this.muted = false; this.beat = 0; this.breath = 0; this.box = null; }
  wake() {
    if (this.muted) return;
    if (!this.ctx) {
      const AC = globalThis.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        const ctx = this.ctx = new AC();
        const squeeze = ctx.createDynamicsCompressor();
        this.out = ctx.createGain(); this.out.gain.value = 0.8;
        this.out.connect(squeeze); squeeze.connect(ctx.destination);
        const n = Math.floor(ctx.sampleRate * 2), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
        this.hush = buf;
        const loop = (type, f, q) => { const s = ctx.createBufferSource(), flt = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = buf; s.loop = true; flt.type = type; flt.frequency.value = f; flt.Q.value = q; g.gain.value = 0; s.connect(flt); flt.connect(g); g.connect(this.out); s.start(); return { g: g.gain, f: flt.frequency }; };
        this.room = loop('lowpass', 150, 0.5); this.room.g.value = 0.02;
        this.scrape = loop('bandpass', 2400, 6);
        this.roll = loop('bandpass', 300, 2.5);
        this.purr = loop('lowpass', 130, 1);
        this.wind = loop('bandpass', 420, 1.4);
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
  // A voice: a buzzy note through a mouth that opens and closes.
  voice(f, to, { at = 0, long = 0.4, vol = 0.12, mouth = [500, 1100, 500], type = 'sawtooth' } = {}) {
    const { ctx } = this, t = ctx.currentTime + at, o = ctx.createOscillator(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.12, t + long * 0.3); o.frequency.linearRampToValueAtTime(to, t + long);
    flt.type = 'bandpass'; flt.Q.value = 2.4; flt.frequency.setValueAtTime(mouth[0], t); flt.frequency.linearRampToValueAtTime(mouth[1], t + long * 0.45); flt.frequency.linearRampToValueAtTime(mouth[2], t + long);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + long * 0.18); g.gain.setValueAtTime(vol, t + long * 0.6); g.gain.linearRampToValueAtTime(0.0001, t + long);
    o.connect(flt); flt.connect(g); g.connect(this.out); o.start(t); o.stop(t + long + 0.05);
  }

  knock(item, v, soft) {
    const k = Math.min(1, v / 900), vol = 0.05 + k * 0.3;
    if (soft > 0.5 || SOFT.has(item)) return this.hiss({ f: 260, to: 120, long: 0.14, vol: vol * 0.7, type: 'lowpass' });
    if (GLASSY.has(item)) { const f = item === 'marble' ? 2900 : 1500 + Math.random() * 500; this.tone(f, { long: 0.1 + k * 0.3, vol: vol * 0.35 }); this.tone(f * 2.76, { long: 0.07 + k * 0.2, vol: vol * 0.2 }); } else if (METAL.has(item)) { this.tone(880, { long: 0.5, vol: vol * 0.3, type: 'triangle' }); this.tone(2210, { long: 0.35, vol: vol * 0.16 }); }
    this.tone(170, { to: 70, long: 0.11, vol: vol * 0.8 }); this.hiss({ f: 900, long: 0.04, vol: vol * 0.4 });
  }
  smash(item) {
    if (item === 'cake') { this.hiss({ f: 500, to: 120, long: 0.4, vol: 0.5, type: 'lowpass' }); this.tone(120, { to: 45, long: 0.3, vol: 0.4 }); return; }
    this.hiss({ f: 5200, to: 2200, long: 0.5, vol: 0.34, q: 0.7 }); this.hiss({ f: 1400, long: 0.16, vol: 0.4 }); this.tone(140, { to: 50, long: 0.22, vol: 0.4 });
    for (let i = 0; i < 15; i++) this.tone(1900 + Math.random() * 4200, { at: Math.random() ** 2 * 0.8, long: 0.08 + Math.random() * 0.25, vol: 0.05 * Math.random() + 0.015 });
    if (METAL.has(item)) for (let i = 0; i < 6; i++) this.tone(1320, { at: i * 0.07, long: 0.1, vol: 0.08, type: 'triangle' });
  }
  can() {
    // The best sound in the game: a tick, a sigh, the long ridged tear, and the lid.
    this.tone(2600, { long: 0.05, vol: 0.2, type: 'square' }); this.tone(1700, { at: 0.07, long: 0.07, vol: 0.14, type: 'triangle' });
    this.hiss({ at: 0.16, f: 6500, to: 3800, long: 0.2, vol: 0.42, q: 0.6 });
    for (let i = 0; i < 26; i++) { const at = 0.36 + i * (0.034 - i * 0.00045); this.hiss({ at, f: 1300 + i * 95, long: 0.03, vol: 0.34, q: 3 }); this.tone(620 + i * 34, { at, long: 0.025, vol: 0.09, type: 'square' }); }
    for (const f of [1568, 2349, 3136]) this.tone(f, { at: 1.08, long: 1.1, vol: 0.1 });
  }
  meow(p = 0.5) { const f = 380 + p * 420; this.voice(f, f * 0.72, { long: 0.95, vol: 0.34, mouth: [700, 1900, 800] }); this.voice(f * 2, f * 1.44, { long: 0.95, vol: 0.05, mouth: [1600, 3000, 1500] }); }

  hear(e) {
    if (!this.on) return;
    switch (e.t) {
      case 'aim': for (let i = 0; i < 5; i++) this.hiss({ at: i * 0.11, f: 700, long: 0.05, vol: 0.035, type: 'lowpass' }); break;
      case 'air': this.hiss({ f: 700, to: 1800, long: 0.13, vol: 0.07 }); break;
      case 'huff': this.voice(300, 210, { long: 0.3, vol: 0.13, mouth: [900, 600, 400], type: 'triangle' }); break;
      case 'arrive': this.hiss({ f: 1500, to: 500, long: 0.4, vol: 0.09 }); this.voice(520, 700, { at: 0.25, long: 0.3, vol: 0.13, mouth: [800, 1500, 900] }); break;
      case 'carried': for (let i = 0; i < 6; i++) this.tone(i % 2 ? 95 : 80, { at: 0.1 + i * 0.35, to: 50, long: 0.1, vol: 0.2 }); this.tone(90, { at: 2.3, to: 50, long: 0.3, vol: 0.35 }); break;
      // Through a closed door.
      case 'sing': { const f = 400 + Math.random() * 220; this.voice(f, f * 0.72, { long: 1.1, vol: 0.13, mouth: [420, 620, 380], type: 'triangle' }); break; }
      case 'knock': if (e.v > 45) this.knock(e.item, e.v, e.soft); break;
      case 'smash': this.smash(e.item); break;
      case 'touch': this.hiss({ f: 500, long: 0.05, vol: 0.05, type: 'lowpass' }); break;
      case 'jump': this.hiss({ f: 300, to: 900, long: 0.16, vol: 0.05 }); break;
      case 'land': this.tone(105, { to: 60, long: 0.08, vol: 0.16 }); break;
      case 'mumble': this.voice(118, 92, { long: 0.5, vol: 0.13, mouth: [300, 520, 260] }); break;
      case 'twitch': this.hiss({ f: 1700, long: 0.5, vol: 0.12, q: 0.6, rise: 0.1 }); this.voice(140, 190, { at: 0.35, long: 0.45, vol: 0.16, mouth: [300, 700, 500] }); break;
      case 'lampon': this.tone(1900, { long: 0.03, vol: 0.3, type: 'square' }); this.tone(1100, { at: 0.05, long: 0.03, vol: 0.18, type: 'square' }); break;
      case 'lampoff': this.tone(1000, { long: 0.03, vol: 0.16, type: 'square' }); break;
      case 'verdict':
        if (e.who === 'cat') { this.voice(210, 130, { long: 0.3, vol: 0.34, mouth: [800, 1200, 600] }); this.tone(196, { at: 0.34, to: 120, long: 0.5, vol: 0.16, type: 'triangle' }); } else {
          this.voice(150, 110, { long: 0.5, vol: 0.2, mouth: [500, 800, 350] });
          [523.25, 659.25, e.alibi ? 1046.5 : 783.99].forEach((f, i) => this.tone(f, { at: 0.3 + i * 0.09, long: 0.5, vol: 0.09, type: 'triangle' }));
          if (e.who === 'dog') this.voice(560, 380, { at: 0.75, long: 0.5, vol: 0.09, mouth: [900, 1300, 800], type: 'triangle' });
        } break;
      case 'bark': for (const at of [0, 0.2]) this.voice(260, 130, { at, long: 0.14, vol: 0.55, mouth: [500, 1000, 500] }); break;
      case 'squeak': this.tone(1300, { to: 2300, long: 0.12, vol: 0.12 }); this.tone(2200, { at: 0.13, to: 1400, long: 0.1, vol: 0.09 }); break;
      case 'spritz': this.hiss({ f: 6000, long: 0.16, vol: 0.24, q: 0.5 }); break;
      case 'ouch': this.voice(720, 900, { long: 0.12, vol: 0.12, mouth: [1200, 1900, 1400] }); break;
      case 'blink': this.voice(480, 560, { long: 0.16, vol: 0.06, mouth: [700, 1200, 700], type: 'triangle' }); break;
      case 'feathers': case 'dogfeathers': this.hiss({ f: 2600, to: 800, long: 0.3, vol: 0.1 }); break;
      case 'gust': this.wind.g.setTargetAtTime(0.13, this.ctx.currentTime, 0.3); this.wind.g.setTargetAtTime(0, this.ctx.currentTime + 1, 0.4); break;
      case 'sticky': this.hiss({ f: 1500, to: 3600, long: 0.2, vol: 0.14, q: 4 }); break;
      case 'snag': this.tone(360, { to: 520, long: 0.08, vol: 0.11, type: 'triangle' }); this.hiss({ f: 1800, long: 0.06, vol: 0.05 }); break;
      case 'wrap': this.tone(240, { to: 180, long: 0.05, vol: 0.07, type: 'triangle' }); break;
      case 'taut': this.tone(220, { to: 310, long: 0.16, vol: 0.14, type: 'triangle' }); break;
      case 'yank': this.voice(520, 780, { long: 0.22, vol: 0.18, mouth: [900, 1800, 1100] }); this.hiss({ f: 900, to: 300, long: 0.2, vol: 0.14 }); break;
      case 'drop_yarn': this.hiss({ f: 1200, to: 500, long: 0.08, vol: 0.07 }); break;
      case 'redthread': this.tone(310, { to: 220, long: 0.35, vol: 0.16, type: 'sawtooth' }); break;
    }
  }
  cue(name) {
    if (!this.on) return;
    if (name === 'can') this.can();
    else if (name === 'shuffle') for (let i = 0; i < 6; i++) this.hiss({ at: i * 0.5, f: i % 2 ? 420 : 900, long: 0.24, vol: 0.13, rise: 0.06 });
    else if (name === 'eat') for (let i = 0; i < 9; i++) this.hiss({ at: i * 0.24 + Math.random() * 0.06, f: 900 + Math.random() * 600, long: 0.07, vol: 0.13 });
    else if (name === 'door') { this.tone(90, { to: 50, long: 0.3, vol: 0.4 }); this.hiss({ f: 400, long: 0.1, vol: 0.2 }); } else if (name === 'sing') this.meow(0.2 + Math.random() * 0.6);
    else if (name === 'alarm') for (let i = 0; i < 9; i++) for (const f of [1046, 1318]) this.tone(f, { at: i * 0.28, long: 0.16, vol: 0.09, type: 'square' });
    else if (name === 'rewind') BOX.concat(BOX.slice(0, 8)).forEach((f, i) => { this.tone(f, { at: 0.3 + i * 0.4, long: 1.1, vol: 0.085 }); this.tone(f * 3, { at: 0.3 + i * 0.4, long: 0.25, vol: 0.018 }); });
  }
  // Called each frame with the night, or null when it is over.
  tick(dt, n) {
    if (!this.on) return;
    const now = this.ctx.currentTime, set = (p, v) => p.setTargetAtTime(v, now, 0.05);
    let slide = 0, glassy = false, roll = 0;
    if (n) for (const b of n.items) {
      if (b.gone || b.asleep || b.vy > 60) continue;
      const v = Math.abs(b.vx) + Math.abs(b.w) * 12;
      if (b.item === 'marble') roll = Math.max(roll, v); else if (v > slide && !SOFT.has(b.item)) { slide = v; glassy = GLASSY.has(b.item); }
    }
    set(this.scrape.g, slide > 6 ? Math.min(0.15, 0.02 + slide * 0.0012) : 0); set(this.scrape.f, (glassy ? 2500 : 800) + slide * 5);
    set(this.roll.g, roll > 8 ? Math.min(0.2, roll * 0.0011) : 0); set(this.roll.f, 220 + roll * 1.8);
    const lying = n && n.cat.rest > 50 && !n.look && n.cat.spot && ['rug', 'basket', 'foot'].includes(n.cat.spot);
    set(this.purr.g, lying ? 0.2 * (0.5 + 0.5 * Math.sin(now * 150)) : 0);
    if (!n || !n.started) return;
    if ((this.beat -= dt) <= 0) { this.beat += 1; const late = n.alarm - n.tick < 900; this.tone(late ? 2400 : 1900, { long: 0.025, vol: late ? 0.05 : 0.016, type: 'square' }); }
    if (n.human.state === 'asleep' && (this.breath -= dt) <= 0) { this.breath = 4.2; this.hiss({ f: 380, to: 620, long: 1.5, vol: 0.035, rise: 0.7 }); this.hiss({ at: 1.9, f: 560, to: 260, long: 1.6, vol: 0.03, rise: 0.4 }); }
  }
}
