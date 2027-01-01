// Lightweight stand-in browser DOM to run public/app.mjs directly under Node tests.
import { readFileSync } from 'node:fs';
import { recorder } from './recorder.mjs';

export function openPage({ width = 1100, height = 720, url = 'http://127.0.0.1:8092/game/', keep = false, storage = {} } = {}) {
  const page = { errors: [], frames: [], ids: new Map(), listeners: {} };

  class ClassList {
    constructor(el) { this.el = el; }
    _set() { return new Set(String(this.el.className || '').split(/\s+/).filter(Boolean)); }
    _save(s) { this.el.className = [...s].join(' '); }
    add(...cls) { const s = this._set(); for (const c of cls) s.add(c); this._save(s); }
    remove(...cls) { const s = this._set(); for (const c of cls) s.delete(c); this._save(s); }
    toggle(c, force) {
      const s = this._set();
      const on = force === undefined ? !s.has(c) : Boolean(force);
      if (on) s.add(c); else s.delete(c);
      this._save(s);
      return on;
    }
    contains(c) { return this._set().has(c); }
  }

  class El {
    constructor(tag) {
      Object.assign(this, {
        tagName: tag, children: [], dataset: {}, attrs: {}, listeners: {},
        className: '', hidden: false, words: '', parent: null, style: {},
      });
      this.classList = new ClassList(this);
    }
    set id(v) { this._id = v; page.ids.set(v, this); }
    get id() { return this._id; }
    set textContent(v) { this.words = String(v); this.children = []; }
    get textContent() { return this.words + this.children.map((c) => (typeof c === 'string' ? c : c.textContent)).join(''); }
    set innerHTML(v) { this.words = String(v).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); this.children = []; }
    get innerHTML() { return this.words; }
    append(...kids) { for (const k of kids) { if (k && typeof k === 'object') k.parent = this; this.children.push(k); } }
    replaceChildren(...kids) { this.children = []; this.words = ''; this.append(...kids); }
    remove() { if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this); }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    getAttribute(k) { return this.attrs[k] ?? null; }
    addEventListener(k, fn) { (this.listeners[k] ||= []).push(fn); }
    fire(k, e = {}) { const ev = { type: k, preventDefault() {}, ...e }; for (const fn of this.listeners[k] || []) fn(ev); }
    setPointerCapture() {}
    focus() {}
    click() { if (!this.onclick) throw Error('nothing happens on clicking ' + (this.id || this.textContent)); this.onclick({}); }
    getContext() {
      if (!this.ctx) this.ctx = recorder({ keep });
      return this.ctx;
    }
  }

  const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  for (const m of html.matchAll(/<(\w+)([^>]*?)\sid="([\w-]+)"([^>]*)>([^<]*)/g)) {
    const el = new El(m[1]);
    el.id = m[3];
    el.words = m[5].trim();
    el.hidden = /\shidden\b/.test(m[2] + m[4]);
  }
  const body = new El('body');
  const store = new Map(Object.entries(storage));
  const localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) };
  const window = {
    innerWidth: width,
    innerHeight: height,
    devicePixelRatio: 1,
    localStorage,
    location: { href: url },
    addEventListener: (k, fn) => (page.listeners[k] ||= []).push(fn),
    parent: null,
  };
  window.parent = { SlopBallot: { syncAuth: (a) => { page.auth = a; }, syncProgress: (p) => { page.progress = p; } } };

  Object.assign(globalThis, {
    window,
    localStorage,
    document: {
      getElementById: (id) => {
        const el = page.ids.get(id);
        if (!el) throw Error('no #' + id + ' in index.html');
        return el;
      },
      createElement: (t) => new El(t),
      body,
      hidden: false,
    },
    requestAnimationFrame: (fn) => { page.frames.push(fn); return page.frames.length; },
  });

  return Object.assign(page, {
    window,
    store,
    el: (id) => page.ids.get(id),
    async pump(n = 1, gap = 0) {
      for (let i = 0; i < n; i++) {
        const c = page.ids.get('c').getContext();
        c.ops.length = 0;
        if (c.depth()) throw Error('canvas state left unbalanced');
        for (const fn of page.frames.splice(0)) fn(performance.now());
        await new Promise((r) => setTimeout(r, gap));
      }
    },
    async until(test, ms = 6000, what = String(test)) {
      const end = performance.now() + ms;
      while (!test()) {
        if (performance.now() > end) throw Error('waited in vain for ' + what);
        await page.pump(1, 8);
      }
    },
    finger(kind, x, y, id = 1) { page.el('c').fire('pointer' + kind, { pointerId: id, clientX: x, clientY: y, button: 0 }); },
    drag(points) { points.forEach(([x, y], i) => page.finger(i ? 'move' : 'down', x, y)); page.finger('up', ...points.at(-1)); },
    snapshot() {
      const c = page.el('c');
      return { width: c.width, height: c.height, ops: c.getContext().ops, layers: [{ width: c.width, height: c.height, ops: c.getContext().ops }] };
    },
  });
}
