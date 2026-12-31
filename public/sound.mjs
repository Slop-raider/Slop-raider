// Crackle, crickets and a cello, all made on the spot.
export class Sound {
  ctx = null; muted = false; next = 0; chirp = 0;
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const A = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!A) return;
    try {
      const c = this.ctx = new A();
      c.resume();
      this.out = c.createGain(); this.out.gain.value = this.muted ? 0 : .8;
      const squash = c.createDynamicsCompressor();
      this.out.connect(squash); squash.connect(c.destination);
      const n = c.sampleRate * 2, b = this.noise = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      // The fire breathing.
      this.roar = this.hiss(260, .7, true);
      // Two slightly quarrelling strings through one wooden box.
      this.bow = c.createGain(); this.bow.gain.value = 0;
      this.box = c.createBiquadFilter(); this.box.type = 'lowpass'; this.box.frequency.value = 300; this.box.Q.value = 2;
      this.box.connect(this.bow); this.bow.connect(this.out);
      this.strings = [1, 1.006, .5].map((k) => { const o = c.createOscillator(); o.type = k === .5 ? 'triangle' : 'sawtooth'; o.frequency.value = 73 * k; o.connect(this.box); o.start(); return [o, k]; });
      this.night = c.createGain(); this.night.gain.value = .0; this.night.connect(this.out);
    } catch { this.ctx = null; }
  }
  hiss(freq, q, loop) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; s.loop = !!loop; f.type = loop ? 'lowpass' : 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0;
    s.connect(f); f.connect(g); g.connect(this.out); s.start();
    return { s, f, g };
  }
  mute(v) { this.muted = v; if (this.ctx) this.out.gain.setTargetAtTime(v ? 0 : .8, this.ctx.currentTime, .05); }
  // Called every frame with how things stand.
  frame({ heat, loom, tension, playing }) {
    const c = this.ctx;
    if (!c) return;
    const t = c.currentTime, big = playing ? loom : 0;
    this.roar.g.gain.setTargetAtTime(.05 + .1 * heat, t, .2);
    this.bow.gain.setTargetAtTime(playing ? .035 + big * .16 + tension * .035 : 0, t, .12);
    this.box.frequency.setTargetAtTime(210 + big * 900 + tension * 160, t, .1);
    const note = 65.4 * 2 ** ((big * 15 + tension * 2) / 12) * (1 + Math.sin(t * 34) * .004);
    for (const [o, k] of this.strings) o.frequency.setTargetAtTime(note * k, t, .09);
    this.night.gain.setTargetAtTime(big > .45 ? 0 : .5 * (1 - big), t, big > .45 ? .03 : .9);
    if (t > this.next) { this.next = t + .04 + Math.random() * .5 / (.25 + heat); this.crack(.05 + Math.random() * .16 * heat); }
    if (t > this.chirp) { this.chirp = t + .55 + Math.random() * .7; this.cricket(3900 + Math.random() * 500); }
  }
  crack(v, f = 1400 + Math.random() * 3500, long = .035) {
    const { s, g } = this.hiss(f, 3), t = this.ctx.currentTime;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + long); s.stop(t + long + .02);
  }
  cricket(f) {
    const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.frequency.value = f; g.gain.value = 0;
    for (let i = 0; i < 4; i++) { g.gain.setValueAtTime(.0001, t + i * .065); g.gain.linearRampToValueAtTime(.03, t + i * .065 + .018); g.gain.linearRampToValueAtTime(.0001, t + i * .065 + .05); }
    o.connect(g); g.connect(this.night); o.start(t); o.stop(t + .3);
  }
  slide(type, from, to, long, v) {
    const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + long);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + long * .25); g.gain.exponentialRampToValueAtTime(.0008, t + long);
    o.connect(g); g.connect(this.out); o.start(t); o.stop(t + long + .05);
  }
  breath(from, to, long, v) {
    const { s, f, g } = this.hiss(from, 4), t = this.ctx.currentTime;
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + long);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + long * .7); g.gain.linearRampToValueAtTime(.0001, t + long); s.stop(t + long + .05);
  }
  hit(what) {
    if (!this.ctx) return;
    if (what === 'twig') { this.breath(300, 1500, .35, .3); this.crack(.4, 900, .09); this.crack(.3, 2600, .06); }
    if (what === 'gasp') { this.breath(700, 2100, .32, .5); this.breath(1100, 2900, .26, .28); this.slide('square', 330, 560, .16, .035); }
    if (what === 'huddle') { this.slide('triangle', 210, 180, .5, .06); this.breath(500, 420, .5, .1); }
    if (what === 'yawn') { this.slide('triangle', 260, 120, 1.7, .11); this.breath(600, 300, 1.6, .13); }
    if (what === 'squint') this.slide('triangle', 300, 420, .25, .08);
    if (what === 'creature') { this.slide('sine', 180, 270, .5, .09); this.slide('sine', 190, 254, .6, .07); }
    if (what === 'flinch') { this.slide('sine', 90, 28, 1.6, .7); this.slide('sine', 47, 33, 2.6, .5); }
    if (what === 'pick') this.crack(.16, 700, .05);
    if (what === 'tap') this.crack(.22, 420, .07);
    if (what === 'claps') for (let i = 0; i < 26; i++) setTimeout(() => this.ctx && this.crack(.13 + Math.random() * .12, 500 + Math.random() * 500, .05), 100 + i * 60 + Math.random() * 90);
  }
}
