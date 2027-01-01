// A mechanical music box. Its pins are indexed by town time, in either direction.
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const pins = [76,0,81,79,0,72,76,0,71,74,0,79,78,0,74,0,72,0,76,81,83,0,79,76,74,0,69,72,71,0,67,0];
const bass = [48,52,43,50,45,52,41,43];

export class Sound {
  constructor(on = true) { Object.assign(this, { on, ctx: null, last: -1 }); }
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
  note(m,vol,delay=0,seconds=.6) {
    const f=hz(m);
    this.tone('sine',f,f,seconds,vol,delay);
    this.tone('sine',f*2.01,f*2.01,seconds*.38,vol*.25,delay);
  }
  chime() {
    if(!this.ready)return;
    for(const [ratio,vol] of [[1,.4],[2.01,.22],[2.98,.12],[4.07,.06],[5.41,.03]])
      this.tone('sine',392*ratio,392*ratio,2.4/Math.sqrt(ratio),vol);
  }
  success() {
    if(this.ready)[72,76,79,86,84].forEach((m,i)=>this.note(m,.33,i*.115,1.3));
  }
  tick(before,after) {
    if(!this.ready)return;
    const i=Math.floor(after/3);
    if(i===Math.floor(before/3)||this.ctx.currentTime-this.last<.052)return;
    this.last=this.ctx.currentTime;
    this.puff(i%2?2600:1600,2,.055,.15);
    this.tone('sine',i%2?990:700,400,.036,.13);
    if(pins[i%32])this.note(pins[i%32],.12);
    if(!(i%4))this.note(bass[(i/4)%8],.15,0,.95);
  }
}
