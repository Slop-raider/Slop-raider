// Zero-dependency procedural Web Audio synthesizer for arcade punch & feedback
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.xpCombo = 0;
    this.lastXpAt = 0;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, endFreq, duration, type = 'triangle', gainVal = 0.08, delay = 0) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freq), now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  noise(duration = 0.09, gainVal = 0.06, filterFreq = 1200) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const sampleCount = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
  }

  shoot(weapon = 'carbine', isLocal = true) {
    const vol = isLocal ? 0.065 : 0.022;
    if (weapon === 'scatter') {
      this.noise(0.11, vol * 1.4, 900);
      this.tone(240, 75, 0.1, 'sawtooth', vol * 0.9);
    } else if (weapon === 'railgun') {
      this.tone(980, 210, 0.17, 'sawtooth', vol * 1.1);
      this.tone(1600, 420, 0.12, 'sine', vol * 0.7);
    } else if (weapon === 'saw') {
      this.tone(520, 740, 0.09, 'square', vol * 0.65);
    } else {
      this.tone(620 + Math.random() * 70, 220, 0.07, 'triangle', vol);
    }
  }

  hit(crit = false) {
    if (crit) {
      this.tone(860, 1280, 0.08, 'triangle', 0.07);
    } else {
      this.tone(290 + Math.random() * 60, 130, 0.045, 'square', 0.032);
    }
  }

  splat() {
    this.tone(210, 62, 0.11, 'sine', 0.075);
    this.noise(0.07, 0.045, 700);
  }

  dash() {
    this.noise(0.12, 0.07, 2000);
    this.tone(320, 780, 0.11, 'sine', 0.055);
  }

  overdrive() {
    this.tone(180, 880, 0.35, 'sawtooth', 0.11);
    this.tone(360, 1240, 0.35, 'triangle', 0.09, 0.05);
    this.noise(0.28, 0.09, 600);
  }

  playerHit() {
    this.tone(160, 55, 0.18, 'sawtooth', 0.12);
    this.noise(0.12, 0.08, 420);
  }

  pickupXp() {
    const now = performance.now();
    if (now - this.lastXpAt < 900) {
      this.xpCombo = Math.min(12, this.xpCombo + 1);
    } else {
      this.xpCombo = 0;
    }
    this.lastXpAt = now;
    const base = 520 * Math.pow(1.06, this.xpCombo);
    this.tone(base, base * 1.25, 0.075, 'sine', 0.055);
  }

  pickupHeal() {
    this.tone(440, 660, 0.1, 'sine', 0.07);
    this.tone(660, 880, 0.12, 'sine', 0.07, 0.08);
  }

  levelUp() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => {
      this.tone(n, n * 1.02, 0.13, 'triangle', 0.08, i * 0.065);
    });
  }

  bossAlarm() {
    for (let i = 0; i < 3; i++) {
      this.tone(260, 190, 0.22, 'sawtooth', 0.09, i * 0.28);
    }
  }

  bossDeath() {
    this.noise(0.55, 0.12, 420);
    const notes = [392, 523, 659, 784, 1046];
    notes.forEach((n, i) => {
      this.tone(n, n, 0.22, 'triangle', 0.095, i * 0.085);
    });
  }

  reward() {
    const notes = [587, 740, 880, 1175];
    notes.forEach((n, i) => {
      this.tone(n, n * 1.01, 0.18, 'sine', 0.095, i * 0.07);
    });
  }
}

export const audio = new SoundEngine();
