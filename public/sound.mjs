// Paper, a camera, a doorbell, and a small tune for each season.
const KEY = 'fibbing_mute';
const TUNES = [[523, 659, 784, 1047, 880, 784, 659, 784], [587, 740, 880, 1175, 988, 880, 740, 880], [440, 523, 659, 880, 784, 659, 523, 494], [392, 494, 587, 784, 740, 587, 494, 392]];
export class Sound {
  constructor() { this.muted = false; try { this.muted = localStorage.getItem(KEY) === 'yes'; } catch {} }
  wake() {
    if (this.muted) return;
    try {
      if (!this.ctx) {
        const c = this.ctx = new AudioContext();
        this.out = c.createGain(); this.out.gain.value = .8; this.out.connect(c.destination);
        const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        this.noise = b;
      }
      this.ctx.resume().catch(() => {});
    } catch { this.muted = true; }
  }
  toggle() {
    this.muted = !this.muted;
    try { localStorage.setItem(KEY, this.muted ? 'yes' : 'no'); } catch {}
    if (this.muted) this.ctx?.suspend().catch(() => {}); else { this.wake(); this.bell(); }
  }
  note(hz, end, len, vol, type = 'sine', wait = 0) {
    const c = this.ctx;
    if (this.muted || !c) return;
    const o = c.createOscillator(), v = c.createGain(), at = c.currentTime + wait;
    o.type = type; o.frequency.setValueAtTime(hz, at); o.frequency.exponentialRampToValueAtTime(end, at + len);
    v.gain.setValueAtTime(.0001, at); v.gain.linearRampToValueAtTime(vol, at + .008); v.gain.exponentialRampToValueAtTime(.0001, at + len);
    o.connect(v); v.connect(this.out); o.start(at); o.stop(at + len + .02);
  }
  hiss(hz, len, vol, wait = 0, kind = 'bandpass') {
    const c = this.ctx;
    if (this.muted || !c) return;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), v = c.createGain(), at = c.currentTime + wait;
    s.buffer = this.noise; f.type = kind; f.frequency.value = hz; f.Q.value = .9;
    v.gain.setValueAtTime(vol, at); v.gain.exponentialRampToValueAtTime(.0001, at + len);
    s.connect(f); f.connect(v); v.connect(this.out); s.start(at); s.stop(at + len);
  }
  paper() { this.hiss(3200, .12, .16); this.hiss(1900, .16, .1, .07); }
  tap() { this.note(520, 420, .06, .07, 'triangle'); }
  bell() { this.note(988, 980, .5, .1); this.note(784, 778, .8, .1, 'sine', .22); }
  // the shutter, then a slide whistle heading for the truth
  pull(len) { this.hiss(4200, .05, .3); this.hiss(2600, .06, .25, .1); this.note(1150, 210, len, .07, 'triangle', .5); }
  truth() { this.note(150, 48, .3, .35, 'triangle'); this.hiss(900, .12, .2); this.note(233, 220, .5, .08, 'sawtooth', .1); this.note(185, 174, .7, .08, 'sawtooth', .1); }
  post() { this.hiss(1500, .5, .14); this.note(220, 90, .12, .2, 'triangle', .85); this.note(200, 80, .12, .18, 'triangle', 1.02); }
  no() { this.note(262, 247, .22, .09, 'sawtooth'); this.note(196, 160, .5, .09, 'sawtooth', .24); }
  yes() { [523, 659, 784, 1047, 1319].forEach((f, i) => this.note(f, f, .5, .1, 'triangle', i * .09)); for (let i = 0; i < 5; i++) this.note(2600 + i * 310, 2500 + i * 300, .12, .03, 'sine', .55 + i * .05); }
  season(s, len) { TUNES[s].forEach((f, i) => { this.note(f, f, .7, .055, 'sine', i * len / 8); this.note(f * 2, f * 2, .3, .018, 'sine', i * len / 8); }); }
  bill() { this.hiss(2400, .1, .2); this.note(180, 110, .2, .2, 'triangle', .06); }
  perk() { this.note(880, 880, .12, .1, 'triangle'); this.note(1319, 1319, .4, .1, 'triangle', .1); }
}
