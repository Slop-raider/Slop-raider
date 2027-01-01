// Tactile Web Audio foley: eyelid blinks, watering eye shimmer, spot chimes,
// drowsy misses, dawn birdsong, and crisp Morning Flipbook page flips.

export class Sound {
  constructor() {
    try { this.muted = localStorage.getItem('blink_mute') === 'yes'; } catch { this.muted = false; }
    this.ctx = null;
    this.strainGain = null;
    this.strainOsc = null;
  }

  enable() {
    if (this.muted) return;
    try {
      this.ctx ??= new AudioContext();
      this.ctx.resume().catch(() => {});
      if (!this.strainOsc) {
        const c = this.ctx;
        this.strainGain = c.createGain();
        this.strainGain.gain.value = 0;
        this.strainGain.connect(c.destination);
        this.strainOsc = c.createOscillator();
        this.strainOsc.type = 'sine';
        this.strainOsc.frequency.value = 396;
        this.strainOsc.connect(this.strainGain);
        this.strainOsc.start();
      }
    } catch {
      this.muted = true;
    }
  }

  toggle() {
    this.muted = !this.muted;
    try { localStorage.setItem('blink_mute', this.muted ? 'yes' : 'no'); } catch {}
    if (this.muted) {
      this.ctx?.suspend().catch(() => {});
    } else {
      this.enable();
      this.flip();
    }
  }

  tone(f0, f1, dur, vol, type = 'sine', delay = 0) {
    const c = this.ctx;
    if (this.muted || !c) return;
    const o = c.createOscillator();
    const g = c.createGain();
    const at = c.currentTime + delay;
    o.type = type;
    o.frequency.setValueAtTime(Math.max(20, f0), at);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), at + dur);
    g.gain.setValueAtTime(Math.max(0.0002, vol), at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start(at);
    o.stop(at + dur + 0.015);
  }

  // Continuous gentle rising shimmer when eyes start watering (water in 0..1)
  strain(water) {
    if (!this.strainGain || !this.ctx || this.muted) return;
    const level = water > 0 ? Math.min(0.045, water * 0.045) : 0;
    this.strainGain.gain.setTargetAtTime(level, this.ctx.currentTime, 0.06);
    if (this.strainOsc) {
      this.strainOsc.frequency.setTargetAtTime(360 + water * 190, this.ctx.currentTime, 0.08);
    }
  }

  openEyes() {
    this.tone(190, 310, 0.11, 0.045, 'triangle');
  }

  blink() {
    this.strain(0);
    this.tone(240, 88, 0.13, 0.075, 'triangle', 0);
    this.tone(125, 215, 0.13, 0.05, 'sine', 0.21);
  }

  spot(step) {
    const root = 440 * 2 ** ((Math.min(step, 12) * 1.1) / 12);
    this.tone(root, root * 1.005, 0.36, 0.075, 'sine', 0);
    this.tone(root * 1.5, root * 1.505, 0.44, 0.055, 'triangle', 0.065);
  }

  wrong() {
    this.tone(165, 92, 0.24, 0.11, 'triangle', 0);
    this.tone(124, 74, 0.28, 0.08, 'sine', 0.06);
  }

  sleep() {
    this.strain(0);
    const notes = [330, 261.6, 220, 174.6];
    notes.forEach((f, i) => this.tone(f, f * 0.96, 0.62, 0.055, 'sine', i * 0.16));
  }

  dawn() {
    this.strain(0);
    const chord = [392, 493.9, 587.3, 784];
    chord.forEach((f, i) => this.tone(f, f * 1.008, 0.85, 0.05, 'triangle', i * 0.08));
    // Tiny sunlit bird chirp
    this.tone(1480, 2120, 0.11, 0.032, 'sine', 0.38);
    this.tone(1720, 2360, 0.12, 0.03, 'sine', 0.52);
  }

  flip() {
    this.tone(520, 210, 0.055, 0.05, 'triangle', 0);
    this.tone(940, 420, 0.038, 0.028, 'sine', 0.012);
  }
}
