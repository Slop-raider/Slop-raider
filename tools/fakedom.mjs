// Just enough of a browser to run public/app.mjs under Node: elements by id from
// index.html, canvases that record what is drawn, frames and fingers on demand.
import { readFileSync } from 'node:fs';
import { recorder } from './recorder.mjs';

export function openPage({ width = 1100, height = 720, url = 'http://127.0.0.1:8092/game/', keep = false, storage = {} } = {}) {
  const page = { color: [128, 128, 128], errors: [], frames: [], ids: new Map(), listeners: {} };
  class El {
    constructor(tag) { Object.assign(this, { tagName: tag, width: 300, height: 150, children: [], dataset: {}, attrs: {}, listeners: {}, className: '', hidden: false, disabled: false, words: '', parent: null }); this.style = {}; }
    set id(v) { this._id = v; page.ids.set(v, this); }
    get id() { return this._id; }
    getBoundingClientRect() { return { left: 0, top: 0, width: this.id === 'c' ? window.innerWidth : this.width, height: this.id === 'c' ? window.innerHeight : this.height }; }
    set textContent(v) { this.words = String(v); this.children = []; }
    get textContent() { return this.words + this.children.map((c) => (typeof c === 'string' ? c : c.textContent)).join(''); }
    append(...kids) { for (const k of kids) { if (k && typeof k === 'object') k.parent = this; this.children.push(k); } }
    replaceChildren(...kids) { this.children = []; this.words = ''; this.append(...kids); }
    remove() { if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this); }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    getAttribute(k) { return this.attrs[k] ?? null; }
    addEventListener(k, fn) { (this.listeners[k] ||= []).push(fn); }
    fire(k, e = {}) { const ev = { type: k, preventDefault() {}, ...e }; for (const fn of this.listeners[k] || []) fn(ev); }
    setPointerCapture() {}
    focus() { globalThis.document.activeElement = this; }
    click() { if (!this.onclick || this.hidden || this.disabled) throw Error('nothing happens on clicking ' + (this.id || this.textContent)); this.onclick({}); }
    getContext() {
      if (!this.ctx) { this.ctx = recorder({ keep }); this.ctx.getImageData = () => ({ data: new Uint8ClampedArray([...page.color, 255]) }); }
      return this.ctx;
    }
  }
  const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  for (const m of html.matchAll(/<(\w+)([^>]*?)\sid="([\w-]+)"([^>]*)>([^<]*)/g)) { const el = new El(m[1]); el.id = m[3]; el.words = m[5].trim(); el.hidden = /\shidden\b/.test(m[2] + m[4]); }
  const body = new El('body');
  const store = new Map(Object.entries(storage));
  const localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) };
  const window = { innerWidth: width, innerHeight: height, devicePixelRatio: 1, localStorage, location: { href: url }, addEventListener: (k, fn) => (page.listeners[k] ||= []).push(fn), parent: null };
  window.parent = { SlopBallot: { syncAuth: (a) => { page.auth = a; }, syncProgress: (p) => { page.progress = p; } } };
  // Sound that nobody hears but the tests can count.
  page.audio = { starts: 0, voices: new Set() };
  const dial = (value = 0) => { const d = { value }; for (const k of ['setValueAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime', 'setTargetAtTime', 'cancelScheduledValues', 'cancelAndHoldAtTime']) d[k] = (...a) => { for (const v of a) if (!Number.isFinite(v)) throw Error(k + ' got ' + v); if (k.startsWith('exp') && a[0] <= 0) throw Error('exponential ramp to ' + a[0]); return d; }; return d; };
  class AudioContext {
    constructor() { this.state = 'suspended'; this.sampleRate = 8000; this.t0 = performance.now(); this.destination = {}; }
    get currentTime() { return (performance.now() - this.t0) / 1000; }
    resume() { this.state = 'running'; return Promise.resolve(); }
    suspend() { this.state = 'suspended'; return Promise.resolve(); }
    node(more = {}) { const n = { gain: dial(1), frequency: dial(440), Q: dial(1), playbackRate: dial(1), threshold: dial(), ratio: dial(), attack: dial(), release: dial(), connect: (o) => { if (!o) throw Error('connected to nothing'); return o; }, disconnect() {}, start(w = 0) { if (!(w >= 0)) throw Error('start at ' + w); if ('buffer' in n && !n.buffer) throw Error('started without a buffer'); page.audio.starts++; if (n.loop || n.osc) page.audio.voices.add(n); }, stop() { page.audio.voices.delete(n); }, ...more }; return n; }
    createBuffer(ch, n) { const d = Array.from({ length: ch }, () => new Float32Array(n)); return { getChannelData: (i) => d[i] }; }
  }
  for (const k of ['Gain', 'BiquadFilter', 'DynamicsCompressor', 'Convolver']) AudioContext.prototype['create' + k] = function () { return this.node(); };
  AudioContext.prototype.createBufferSource = function () { return this.node({ buffer: null }); };
  AudioContext.prototype.createOscillator = function () { return this.node({ osc: true }); };
  Object.assign(globalThis, {
    window, localStorage, AudioContext,
    document: { addEventListener() {}, getElementById: (id) => { const el = page.ids.get(id); if (!el) throw Error('no #' + id + ' in index.html'); return el; }, createElement: (t) => new El(t), body, hidden: false },
    requestAnimationFrame: (fn) => { page.frames.push(fn); return page.frames.length; },
  });
  return Object.assign(page, {
    window, store, el: (id) => page.ids.get(id),
    // Runs n animation frames; each starts the main canvas's notes afresh.
    async pump(n = 1, gap = 0) {
      for (let i = 0; i < n; i++) {
        const c = page.ids.get('c').getContext();
        c.ops.length = 0;
        if (c.depth()) throw Error('canvas state left unbalanced');
        for (const fn of page.frames.splice(0)) fn(performance.now());
        await new Promise((r) => setTimeout(r, gap));
      }
    },
    async until(test, ms = 6000, what = String(test)) { const end = performance.now() + ms; while (!test()) { if (performance.now() > end) throw Error('waited in vain for ' + what); await page.pump(1, 8); } },
    finger(kind, x, y, id = 1) { page.el('c').fire('pointer' + kind, { pointerId: id, clientX: x, clientY: y, button: 0 }); },
    tap(x, y) { page.finger('down', x, y); page.finger('up', x, y); },
    drag(points) { points.forEach(([x, y], i) => page.finger(i ? 'move' : 'down', x, y)); page.finger('up', ...points.at(-1)); },
    button(words) { const all = [...page.ids.values()].flatMap(function walk(e) { return typeof e === 'string' ? [] : [e, ...e.children.flatMap(walk)]; }); return all.find((e) => e.onclick && e.textContent.includes(words)); },
    // Everything needed to paint the canvas for real: nested canvases are numbered.
    snapshot() {
      const seen = new Map(), layers = [];
      const pack = (el) => {
        if (seen.has(el)) return seen.get(el);
        const n = layers.push(null) - 1;
        seen.set(el, n);
        layers[n] = { width: el.width, height: el.height, ops: el.getContext().ops.map((op) => (op[0] === 'drawImage' ? ['drawImage', pack(op[1]), ...op.slice(2)] : op)) };
        return n;
      };
      pack(page.el('c'));
      return { width: layers[0].width, height: layers[0].height, ops: layers[0].ops, layers };
    },
  });
}
