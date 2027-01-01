// Procedural Web Audio soundscape for Snowmelt.
// Grows with the river: a single plink -> babbling brook -> low roar + valley music -> quiet sea hush.

const PENTATONIC = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00];

export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.running = false;
    this.master = null;
    this.babbleGain = null;
    this.babbleFilter = null;
    this.roarGain = null;
    this.roarFilter = null;
    this.noteTimer = 0;
    this.stepIdx = 0;
  }

  wake() {
    if (this.muted) return;
    if (!this.ctx) {
      const AC = globalThis.AudioContext || window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        const ctx = this.ctx = new AC();
        this.master = ctx.createGain();
        this.master.gain.value = 0.52;
        this.master.connect(ctx.destination);

        // Create looping white-noise buffer for babble & deep roar layers
        const sr = ctx.sampleRate || 22050;
        const len = Math.floor(sr * 2);
        const buf = ctx.createBuffer(1, len, sr);
        const data = buf.getChannelData(0);
        let last = 0;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          // Soft pink-ish tilt for natural water texture
          last = (last + 0.08 * white) / 1.08;
          data[i] = last * 2.2;
        }

        // Layer 1: High/mid babbling brook
        const babSrc = ctx.createBufferSource();
        babSrc.buffer = buf;
        babSrc.loop = true;
        this.babbleFilter = ctx.createBiquadFilter();
        this.babbleFilter.type = 'bandpass';
        this.babbleFilter.frequency.value = 950;
        this.babbleFilter.Q.value = 1.6;
        this.babbleGain = ctx.createGain();
        this.babbleGain.gain.value = 0.001;
        babSrc.connect(this.babbleFilter).connect(this.babbleGain).connect(this.master);
        babSrc.start(0);

        // Layer 2: Deep rushing low river roar
        const roarSrc = ctx.createBufferSource();
        roarSrc.buffer = buf;
        roarSrc.loop = true;
        this.roarFilter = ctx.createBiquadFilter();
        this.roarFilter.type = 'lowpass';
        this.roarFilter.frequency.value = 260;
        this.roarGain = ctx.createGain();
        this.roarGain.gain.value = 0.001;
        roarSrc.connect(this.roarFilter).connect(this.roarGain).connect(this.master);
        roarSrc.start(0);

        this.running = true;
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx?.state === 'suspended') {
      this.ctx.resume?.().catch?.(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master && this.ctx) {
      const now = this.ctx.currentTime;
      this.master.gain.setTargetAtTime(this.muted ? 0.0001 : 0.52, now, 0.06);
    }
    return this.muted;
  }

  // Update continuous river soundscape & valley music riding on top
  update(sim, dt) {
    if (!this.running || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;

    if (!sim.started) {
      this.babbleGain.gain.setTargetAtTime(0.001, now, 0.15);
      this.roarGain.gain.setTargetAtTime(0.001, now, 0.15);
      return;
    }

    if (sim.finished) {
      // Reaching the sea: everything goes quiet except a gentle distant sea breath
      this.babbleGain.gain.setTargetAtTime(0.012, now, 0.9);
      this.roarGain.gain.setTargetAtTime(0.028, now, 1.1);
      this.roarFilter.frequency.setTargetAtTime(160, now, 0.8);
      return;
    }

    const v = Math.min(1, Math.max(0, (sim.volume - 1) / 9));
    const speedNorm = Math.min(1.4, sim.speed / 95);
    const babble = (0.04 + v * 0.15) * (0.7 + speedNorm * 0.35);
    const roar = Math.pow(v, 1.35) * 0.36 * (0.8 + speedNorm * 0.3) + (sim.inBedDepth >= 55 ? 0.06 : 0);

    this.babbleGain.gain.setTargetAtTime(babble, now, 0.12);
    this.babbleFilter.frequency.setTargetAtTime(780 + Math.sin(now * 2.8) * 180 + v * 450, now, 0.15);
    this.roarGain.gain.setTargetAtTime(roar, now, 0.18);
    this.roarFilter.frequency.setTargetAtTime(180 + v * 280 + sim.spillBoost * 220, now, 0.15);

    // Gentle evolving valley music riding on top of the water!
    const interval = Math.max(0.28, 0.82 - v * 0.38);
    this.noteTimer += dt;
    if (this.noteTimer >= interval) {
      this.noteTimer = 0;
      this.stepIdx++;
      const idx = (this.stepIdx * 3 + Math.floor(sim.x / 170)) % PENTATONIC.length;
      const freq = PENTATONIC[idx] * (sim.volume < 2.2 ? 2 : 1);
      this.tone(freq, 0.055 + v * 0.035, 0.24, 'sine', 1.03);
      // Mill adds a gentle wooden percussive rhythm once awakened
      if (sim.landmarks.mill.done && this.stepIdx % 2 === 0) {
        this.tone(196, 0.04, 0.09, 'triangle', 0.92);
      }
      // Frogs add a playful low croak pulse once awakened
      if (sim.landmarks.frogs.done && this.stepIdx % 4 === 1) {
        this.tone(146.8, 0.045, 0.14, 'sawtooth', 1.18);
      }
    }
  }

  // Trigger distinct expressive event sounds
  onEvent(ev) {
    if (!this.running || !this.ctx || this.muted) return;
    switch (ev.type) {
      case 'melt':
        // Single crystalline snowmelt plink!
        this.tone(880, 0.16, 0.32, 'sine', 1.15);
        this.tone(1318.5, 0.09, 0.42, 'sine', 1.0);
        break;
      case 'trickle': {
        const base = 440 + Math.min(480, (ev.vol || 2) * 36);
        this.tone(base, 0.12, 0.18, 'sine', 1.22);
        this.tone(base * 1.25, 0.09, 0.25, 'triangle', 1.04);
        break;
      }
      case 'pool':
        this.tone(240 + (ev.p || 0) * 180, 0.05, 0.11, 'sine', 1.25);
        break;
      case 'spill':
        this.tone(330, 0.14, 0.35, 'triangle', 1.45);
        this.tone(523.25, 0.11, 0.4, 'sine', 1.12);
        break;
      case 'sheep_block':
      case 'sheep_nudge':
        // Soft woolen baa
        this.tone(235, 0.09, 0.22, 'sawtooth', 0.94);
        break;
      case 'pickup':
        if (ev.kind === 'goose') {
          this.honk();
        } else if (ev.kind === 'piano') {
          this.chord([261.63, 329.63, 392.00, 493.88], 0.08, 0.7);
        } else {
          this.tone(523.25, 0.1, 0.2, 'triangle', 1.12);
          this.tone(659.25, 0.09, 0.25, 'sine', 1.0);
        }
        break;
      case 'goose_honk':
        this.honk();
        break;
      case 'piano_plink':
        this.chord([293.66, 392.00, 440.00], 0.05, 0.55);
        break;
      case 'beach':
        this.tone(220, 0.09, 0.22, 'triangle', 0.78);
        break;
      case 'landmark':
        this.chord([392.00, 493.88, 587.33, 783.99], 0.1, 0.75);
        break;
      case 'waterfall':
        this.chord(ev.mighty ? [261.63, 392.00, 523.25, 659.25] : [329.63, 440.00], 0.11, 0.9);
        break;
      case 'bridge':
        this.tone(587.33, 0.07, 0.26, 'sine', 1.0);
        break;
      case 'sea':
        // Warm resolved hush chord as the camera lifts over the whole valley!
        this.chord([261.63, 329.63, 392.00, 493.88, 587.33], 0.11, 2.2);
        break;
    }
  }

  honk() {
    this.tone(415, 0.11, 0.13, 'sawtooth', 0.88);
  }

  chord(freqs, amp, dur) {
    for (let i = 0; i < freqs.length; i++) {
      this.tone(freqs[i], amp * 0.7, dur, 'sine', 1.0, i * 0.045);
    }
  }

  tone(freq, amp, dur, type = 'sine', bend = 1.0, delay = 0) {
    if (!this.ctx || !this.master || this.muted) return;
    try {
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(40, freq), now);
      if (bend !== 1.0) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * bend), now + dur);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(Math.max(0.001, amp), now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain).connect(this.master);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    } catch {}
  }
}
