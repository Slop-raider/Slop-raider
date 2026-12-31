// Every noise in the museum, made on the spot with WebAudio.
export class Sound {
  constructor(on = true) { this.on = on; this.ctx = null; this.last = {}; }
  wake() {
    if (!this.on) return;
    try {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!this.ctx && AC) {
        this.ctx = new AC();
        this.out = this.ctx.createGain();
        this.out.gain.value = 0.32;
        this.out.connect(this.ctx.destination);
        this.hiss = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
        const d = this.hiss.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (this.ctx?.state === 'suspended') this.ctx.resume().catch(() => {});
    } catch { this.ctx = null; }
  }
  set(on) { this.on = on; if (on) this.wake(); else this.ctx?.suspend().catch(() => {}); }
  soon(key, ms) { const n = performance.now(); if (n - (this.last[key] ?? -1e9) < ms) return true; this.last[key] = n; return false; }

  tone(a, b, len, { type = 'triangle', gain = 0.3, wait = 0, through } = {}) {
    const t = this.ctx.currentTime + wait, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    if (through) { const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = through; f.Q.value = 2.4; o.connect(f); f.connect(g); } else o.connect(g);
    g.connect(this.out);
    o.start(t); o.stop(t + len + 0.03);
  }
  puff(freq, len, { gain = 0.2, wait = 0, q = 1 } = {}) {
    const t = this.ctx.currentTime + wait, s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    s.buffer = this.hiss; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f); f.connect(g); g.connect(this.out);
    s.start(t, Math.random() * 0.4); s.stop(t + len + 0.02);
  }
  ha(n, pitch, gain, gap = 0.13) {
    for (let i = 0; i < n; i++) {
      const p = pitch * (1 + (Math.random() - 0.5) * 0.12) * (1 - i * 0.018);
      this.puff(1900, 0.04, { gain: gain * 0.4, wait: i * gap });
      this.tone(p * 1.18, p * 0.86, 0.1, { type: 'sawtooth', gain: gain * 2, wait: i * gap + 0.02, through: 1050 });
    }
  }
  play(name) {
    if (!this.on || this.ctx?.state !== 'running') return;
    const chord = (l, gap, len = 0.3) => l.forEach((f, i) => this.tone(f, f, len, { gain: 0.2, wait: i * gap }));
    switch (name) {
      case 'poke': this.tone(300, 170, 0.09, { gain: 0.34 }); this.puff(1400, 0.05, { gain: 0.12 }); break;
      case 'miss': this.tone(250, 180, 0.2, { gain: 0.16, wait: 0.12 }); this.tone(190, 130, 0.34, { gain: 0.16, wait: 0.34 }); break;
      case 'baa': for (let i = 0; i < 9; i++) this.tone(330 - i * 9, 300 - i * 9, 0.075, { type: 'sawtooth', gain: 0.4, wait: 0.12 + i * 0.062, through: 900 }); break;
      case 'laugh': this.ha(9, 420, 0.24); break;
      case 'giggle': if (!this.soon('giggle', 2600)) this.ha(5, 760, 0.055, 0.1); break;
      case 'shake': for (let i = 0; i < 7; i++) this.puff(900 + i * 120, 0.07, { gain: 0.16, wait: i * 0.1 }); break;
      case 'run': for (let i = 0; i < 9; i++) this.tone(210, 120, 0.06, { gain: 0.2 * (1 - i / 10), wait: i * 0.1 }); break;
      case 'brush': if (!this.soon('brush', 70)) this.puff(1100 + Math.random() * 500, 0.09, { gain: 0.045, q: 0.7 }); break;
      case 'stamp': this.tone(180, 95, 0.1, { gain: 0.32 }); this.puff(700, 0.07, { gain: 0.14 }); break;
      case 'dip': if (!this.soon('dip', 60)) this.tone(520 + Math.random() * 160, 780, 0.05, { type: 'sine', gain: 0.1 }); break;
      case 'click': this.tone(540, 420, 0.05, { gain: 0.16 }); break;
      case 'tick': this.tone(880, 860, 0.05, { type: 'sine', gain: 0.16 }); break;
      case 'freeze': this.puff(3000, 0.05, { gain: 0.5 }); this.puff(1800, 0.09, { gain: 0.4, wait: 0.09 }); this.tone(1400, 1390, 0.7, { type: 'sine', gain: 0.1, wait: 0.12 }); break;
      case 'pass': this.puff(500, 0.5, { gain: 0.1, q: 2 }); break;
      case 'near': this.tone(300, 170, 0.09, { gain: 0.34 }); this.tone(95, 60, 0.12, { gain: 0.4, wait: 0.16 }); this.tone(95, 60, 0.12, { gain: 0.4, wait: 0.4 }); break;
      case 'caught': this.tone(300, 170, 0.09, { gain: 0.34 }); this.ha(9, 480, 0.22); break;
      case 'reward': chord([659, 880, 1109, 1319], 0.08); break;
      case 'round': chord([392, 494, 587], 0.07, 0.2); break;
    }
  }
}
