// WebSocket client link, shared slopraider_auth_v1 identity, Ballot iframe bridge,
// and seamless local Building fallback when offline.
import { Building } from './building.mjs';

const KEY = 'slopraider_auth_v1';

export function whoAmI() {
  try {
    const a = JSON.parse(window.localStorage.getItem(KEY) || 'null') || {};
    const s = (v) => (typeof v === 'string' ? v : '');
    return { player_id: s(a.player_id), token: s(a.token), name: s(a.name) };
  } catch {
    return { player_id: '', token: '', name: '' };
  }
}

function remember(auth) {
  try { window.localStorage.setItem(KEY, JSON.stringify(auth)); } catch {}
  try { window.parent?.SlopBallot?.syncAuth?.(auth); } catch {}
}

function progressed(p) {
  try { if (p) window.parent?.SlopBallot?.syncProgress?.(p); } catch {}
}

export class Link {
  constructor(onmessage, onstatus) {
    Object.assign(this, {
      onmessage,
      onstatus,
      ws: null,
      tries: 0,
      retryAt: Infinity,
      giveUpAt: performance.now() + 2800,
      taken: false,
      practice: null,
      guest: null,
      lastTick: 0,
    });
    this.connect();
  }

  get live() { return this.ws?.readyState === 1; }

  connect() {
    this.retryAt = Infinity;
    let ws;
    try {
      ws = this.ws = new WebSocket(new URL('/ws', window.location.href).href.replace(/^http/, 'ws'));
    } catch {
      this.ws = null;
      this.retryAt = performance.now() + 4000;
      return;
    }
    ws.onopen = () => {
      if (ws !== this.ws) return;
      this.tries = 0;
      const wasPractice = Boolean(this.practice);
      this.practice = null;
      ws.send(JSON.stringify({ t: 'hello', auth: whoAmI() }));
      this.onstatus('live', wasPractice);
    };
    ws.onmessage = (e) => {
      if (ws !== this.ws) return;
      let m;
      try { m = JSON.parse(e.data); } catch { return; }
      if (m.t === 'auth' && m.auth?.player_id) {
        remember({ player_id: m.auth.player_id, token: m.auth.token, name: m.auth.name || '' });
      }
      if (m.t === 'auth' || m.t === 'reward') progressed(m.progress);
      this.onmessage(m);
    };
    ws.onclose = (e) => {
      if (ws !== this.ws) return;
      this.ws = null;
      if (e.code === 4001) {
        this.taken = true;
        return this.onstatus('taken');
      }
      this.retryAt = performance.now() + Math.min(20_000, 800 * 2 ** Math.min(5, this.tries++));
      this.giveUpAt = Math.min(this.giveUpAt === Infinity ? performance.now() + 2800 : this.giveUpAt, performance.now() + 2800);
      this.onstatus(this.practice ? 'practice' : 'lost');
    };
  }

  takeBack() {
    this.taken = false;
    this.tries = 0;
    this.connect();
  }

  startPractice() {
    this.giveUpAt = Infinity;
    this.practice = new Building();
    this.guest = {
      id: '',
      name: (whoAmI().name || 'YOU').toUpperCase().slice(0, 16),
      send: (m) => queueMicrotask(() => this.practice && this.onmessage(m)),
    };
    this.lastTick = performance.now();
    this.onstatus('practice');
    this.practice.join(this.guest);
  }

  send(m) {
    if (this.live) this.ws.send(JSON.stringify(m));
    else if (this.practice) this.practice.hear(this.guest, m);
    else return false;
    return true;
  }

  tick(now) {
    if (this.taken) return;
    if (!this.ws && now >= this.retryAt) this.connect();
    if (!this.live && !this.practice && now >= this.giveUpAt) this.startPractice();
    if (this.practice && now - this.lastTick >= 100) {
      const dt = Math.min(0.25, (now - this.lastTick) / 1000);
      this.lastTick = now;
      this.practice.tick(dt);
    }
  }
}
