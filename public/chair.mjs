// Sitting in her chair: a played match comes back move for move, and you watch the grandparent.
import { CHAPTERS } from './matches.mjs';
import { LOOKS, judge, replay } from './replay.mjs';
import { spot } from './herside.mjs';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const LOOK_SECONDS = { 6: 3.4, 9: 3, 13: 2.7 };
const FLUSTER = ['“Goodness, is that the kettle?”', '“Hm? Jump? What jump?”', '“This teapot wants a good polish.”', '“Was that there before? My eyes, you know.”'];
const HURT = ['“I was trying, you know.”', '“That was my best idea all morning.”', '“Oh. I thought that was rather clever.”'];
const TRICK_SAYS = { hum: '“Hmm-hm-hmmm…”', sigh: '“Ohhh dear, oh dear.”', biscuits: '“Whoops! Butterfingers.”', squirrel: '“Ooh, look! A squirrel!”' };

export class Chair {
  // review: only play this fib (an index), and show it for what it was.
  constructor(match, { sound, review = null, teach = false, onOver, onReviewed, announce = () => {} }) {
    Object.assign(this, { match, sound, teach, onOver, onReviewed, announce });
    this.game = replay(match);
    this.age = this.game.age;
    this.review = review === null ? null : this.game.fibs[review] || this.game.fibs[0];
    this.pace = clamp(9 / this.game.turns.length, 0.62, 1);
    let seed = 7;
    for (const ch of JSON.stringify(match)) seed = (Math.imul(seed, 31) + ch.charCodeAt(0)) | 0;
    this.rng = () => { seed = (Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0; return (seed >>> 0) / 4294967296; };
    this.i = this.review ? this.review.first : 0;
    this.phase = 'arrive';
    this.timer = this.review ? 1 : teach ? 3.2 : 1.6;
    this.looks = LOOKS;
    this.spent = [];
    this.wait = null;
    this.hold = null;
    this.turn = null;
    this.left = 0; // seconds left to look up
    this.target = 'you';
    this.view = {
      clock: 0, board: this.game.beats[this.i].before, anim: null, lift: null, mood: 'play', eyes: null, speech: '', mine: '',
      last: null, reveal: null, hum: null, rolling: 0, squirrel: 0, spilled: false, window: 0, looks: LOOKS, review: Boolean(this.review),
      caption: this.review ? `Move ${this.review.n}, from her side` : teach ? 'Did they skip a jump, or walk into yours? Watch the board and their eyes.' : 'Their move first. Watch them.',
    };
    this.say(CHAPTERS[match.ch].intro(match.gp), true);
  }

  say(text, mine = false) { this.view[mine ? 'mine' : 'speech'] = text; this.hush = 2.4; }
  get canLook() { return this.phase === 'run' && !this.review && this.left > 0 && this.looks > 0 && !this.view.anim; }

  step(dt, L) {
    const V = this.view;
    V.clock += dt;
    V.squirrel = Math.max(0, V.squirrel - dt / 2.3);
    V.rolling = Math.max(0, V.rolling - dt / 2.7);
    if (this.hush > 0 && this.phase !== 'ending' && (this.hush -= dt) <= 0) { V.speech = ''; V.mine = ''; }
    if (this.phase === 'arrive' && (this.timer -= dt) <= 0) { this.phase = 'run'; if (!this.teach && !this.review) V.caption = ''; }
    else if (this.phase === 'run') this.run(dt);
    else if (this.phase === 'look' && (this.timer -= dt) <= 0) {
      this.phase = 'run';
      V.mood = 'play'; V.reveal = null; V.speech = '';
      this.wait = Math.min(this.wait ?? 1, 0.9);
    }
    V.window = this.canLook ? this.left / this.full : 0;
    V.looks = this.looks;
    const to = this.aim(L), e = V.eyes, q = Math.min(1, dt * 11);
    V.eyes = e ? { x: e.x + (to.x - e.x) * q, y: e.y + (to.y - e.y) * q } : to;
  }

  aim(L) {
    const t = this.target;
    if (Array.isArray(t)) return spot(L, t[0], t[1]);
    if (t === 'tea') return L.tea;
    if (t === 'window') return { x: L.windowRect.x + L.windowRect.w / 2, y: L.windowRect.y + L.windowRect.h / 2 };
    return { x: L.cx, y: L.h + 200 };
  }

  run(dt) {
    const V = this.view, beat = this.game.beats[this.i];
    if (V.anim) {
      V.anim.t += dt / V.anim.dur;
      if (V.anim.t >= 1) { const done = V.anim.done; V.anim = null; done(); }
      return;
    }
    if (this.hold) {
      if ((this.hold.t -= dt) <= 0) { const fn = this.hold.fn; this.hold = null; fn(); }
      return;
    }
    if (this.left > 0) this.left = Math.max(0, this.left - dt);
    if (this.review && this.turn === this.review) return this.showUp();
    if (!beat) return this.finish();
    if (this.wait === null) { this.wait = this.total = this.waitFor(beat); this.roam = [Math.floor(this.rng() * 6), Math.floor(this.rng() * 6)]; }
    this.wait -= dt;
    this.think(beat, 1 - this.wait / this.total);
    if (this.wait <= 0) { this.wait = null; this.i++; this.play(beat); }
  }

  waitFor(beat) {
    if (this.left > 0) return this.left;
    const before = this.game.beats[this.i - 1]?.k, d = beat.wait * this.pace;
    if (beat.k === 'g') return 0.6;
    if (beat.k === 'tea' || beat.k === 'rule') return 0.9;
    if (beat.k === 'p') return ['hum', 'biscuits', 'squirrel'].includes(before) ? clamp(d, 0.55, 1.15) : clamp(d, 1, 2.8);
    return clamp(d, 0.7, 2);
  }

  // Where their eyes go while they make up their mind. A fib has to look at the jump first.
  think(beat, t) {
    if (this.left > 0 || beat.k === 'g' || beat.k === 'tea' || beat.k === 'rule') {
      if (this.left <= 0) this.target = this.turn?.glance || this.target;
      return;
    }
    if (this.view.squirrel > 0.2) { this.target = 'window'; return; }
    const fib = beat.turn?.fib;
    if (beat.k === 'p') this.target = t < 0.3 ? this.roam : t < 0.66 ? (fib ? fib.jump.cap : beat.move.cap || beat.move.to) : beat.move.from;
    else if (beat.k === 'stop') this.target = t < 0.7 ? fib.jump.cap : 'you';
    else this.target = t < 0.5 ? this.roam : beat.at || 'tea';
  }

  move(beat, hers, done) {
    const m = beat.move, V = this.view;
    V.board = beat.after;
    V.lift = null;
    V.anim = { from: m.from, to: m.to, piece: beat.after[m.to[0]][m.to[1]], hop: m.jump, hers, t: 0, dur: m.jump ? 0.62 : 0.5, done };
    V.last = { from: m.from[0] < 0 ? m.to : m.from, to: m.to };
  }

  play(beat) {
    const V = this.view, s = this.sound, next = this.game.beats[this.i];
    if (beat.k === 'g' || beat.k === 'tea' || beat.k === 'rule') { this.left = 0; this.turn = null; V.mood = 'play'; }
    if (beat.k === 'hum') { V.hum = beat.at; V.mood = 'hum'; s.hum(false); }
    else if (beat.k === 'sigh') { V.mood = 'sigh'; s.sigh(); }
    else if (beat.k === 'biscuits') { V.rolling = 1; V.spilled = true; s.biscuits(); }
    else if (beat.k === 'squirrel') { V.squirrel = 1; s.squirrel(); }
    else if (beat.k === 'lift') { V.lift = beat.at; s.pickup(); }
    else if (beat.k === 'chat') {
      this.target = 'you';
      V.mood = 'warm';
      V.mine = '“…”';
      V.speech = '“…”';
      V.caption = 'You two were chatting.';
      this.hold = { t: 1.5, fn: () => { V.mine = ''; V.speech = ''; V.caption = ''; V.mood = 'play'; } };
      return;
    }
    if (TRICK_SAYS[beat.k]) return this.say(TRICK_SAYS[beat.k]);

    if (beat.k === 'p') {
      if (beat.crowned) s.crown(); else if (beat.captured) s.capture(false); else s.clack();
      this.move(beat, false, () => { V.hum = null; if (V.mood !== 'hum') V.mood = 'play'; if (next?.k !== 'p' && next?.k !== 'stop' && beat.turn.last === this.i - 1) this.moved(beat.turn); });
    } else if (beat.k === 'stop') {
      V.lift = null;
      V.hum = null;
      this.moved(beat.turn);
    } else if (beat.k === 'g') {
      if (beat.crowned) s.crown(); else if (beat.captured) s.capture(true); else s.clack();
      if (beat.captured) this.say(['“Gotcha!”', '“Yes! Right into my trap!”', '“Boom. Taken.”'][this.match.ch], true);
      this.move(beat, true, () => {});
    } else if (beat.k === 'tea') {
      this.target = 'tea';
      s.teaPour();
      V.speech = '';
      this.say('“…la la la…”', true);
      V.caption = 'They turn to pour the tea. Your hand slips.';
      this.move(beat, true, () => {
        this.hold = { t: 1.2, fn: () => {
          if (beat.ok) { s.milkSpoon(); V.caption = 'They take a very, very long time with the milk.'; }
          else { V.board = beat.before; V.last = null; this.target = 'you'; s.clack(); this.say('“Hey!”'); V.caption = 'You put it back.'; }
          this.hold = { t: 1.7, fn: () => { V.caption = ''; V.last = null; } };
        } };
      });
    } else if (beat.k === 'rule') {
      s.capture(true);
      this.say(CHAPTERS[this.match.ch].inventedRules[beat.kind] || '“That’s in the rules!”', true);
      this.move(beat, true, () => { this.say(beat.ok ? '“Oh right, of course.”' : '“Is that in the box?”'); this.hold = { t: 1.9, fn: () => {} }; });
    }
  }

  // They have finished a move: now is the time to look up, until her own hand moves.
  moved(turn) {
    const V = this.view;
    V.mood = 'play';
    this.turn = turn;
    turn.glance = this.rng() < (turn.fib ? 0.7 : 0.3) ? 'you' : 'down';
    this.target = turn.glance;
    if (this.review) { this.hold = { t: 0.8, fn: () => {} }; return; }
    this.full = this.left = LOOK_SECONDS[this.age] * (this.pace < 0.8 ? 0.85 : 1);
    V.caption = this.teach ? 'On purpose? Tap their face to look up. Or let it go.' : '';
    this.teach = false;
    this.announce(`Move ${turn.n}. You can look up now.`);
  }

  look() {
    const V = this.view;
    if (!this.canLook) {
      if (this.phase === 'run' && !this.review) V.caption = this.looks ? 'Wait until they have moved.' : 'No looks left. Just watch.';
      return false;
    }
    this.looks--;
    this.left = 0;
    this.spent.push(this.turn.n);
    this.phase = 'look';
    V.caption = '';
    if (this.turn.fib) this.fluster(this.turn);
    else {
      V.mood = 'hurt';
      this.target = 'you';
      this.sound.hurt();
      this.say(HURT[(this.turn.n + this.match.ch) % HURT.length]);
      this.timer = 2.3;
      this.announce('That was an honest move. They look hurt.');
    }
    return true;
  }

  fluster(turn) {
    const V = this.view;
    V.mood = 'fib';
    V.mine = '';
    V.reveal = turn.fib;
    this.target = 'tea';
    this.sound.fluster();
    this.say(FLUSTER[(turn.n + this.match.ch) % FLUSTER.length]);
    this.timer = 3.2;
    this.announce('Caught! They go pink and look at the teapot.');
  }

  showUp() {
    this.fluster(this.review);
    this.hush = 0;
    this.phase = 'reviewed';
    this.view.caption = '';
    this.onReviewed?.(this.review);
  }

  finish() {
    const V = this.view;
    this.phase = 'over';
    V.mood = 'warm';
    V.last = null;
    V.caption = '';
    this.target = 'you';
    this.sound.herWin();
    const made = judge(this.game, this.spent);
    let used = 0;
    const rows = [];
    for (const t of this.game.turns) {
      const looked = this.spent.includes(t.n);
      if (t.fib) rows.push({ n: t.n, kind: t.fib.kind, fate: looked ? 'caught' : used < LOOKS ? 'past' : 'spent' });
      else if (looked) rows.push({ n: t.n, kind: 'honest', fate: 'wrong' });
      if (looked) used++;
    }
    this.onOver?.({ ...made, rows, looks: this.spent.slice() });
  }

  // The same choice she gets at 22.
  end(ending) {
    const V = this.view;
    this.phase = 'ending';
    V.speech = '';
    if (ending === 'keep') {
      V.mood = 'hug';
      this.sound.warmEnding();
      V.mine = '“I won!”';
      V.speech = '“You did. Fair and square.”';
    } else {
      V.mood = 'fib';
      this.target = 'tea';
      this.sound.fluster();
      V.mine = '“I saw that.”';
      V.speech = '“Saw what? …Oh, all right. Biscuit?”';
    }
  }
}
