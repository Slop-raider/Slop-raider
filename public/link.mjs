// The line to everybody else's Gerald, and the player identity shared with the page around
// us. If nobody answers, there is still a dog.
const KEY = 'slopraider_auth_v1';
export function whoAmI() {
  try {
    const a = JSON.parse(window.localStorage.getItem(KEY) || 'null') || {}, s = (v) => (typeof v === 'string' ? v : '');
    return { player_id: s(a.player_id), token: s(a.token), name: s(a.name) };
  } catch { return { player_id: '', token: '', name: '' }; }
}
function remember(auth) {
  try { window.localStorage.setItem(KEY, JSON.stringify(auth)); } catch {}
  try { window.parent?.SlopBallot?.syncAuth?.(auth); } catch {}
}
export class Link {
  constructor(onmessage) { Object.assign(this, { onmessage, ws: null, tries: 0, taken: false, ready: false, held: [] }); this.connect(); }
  get live() { return this.ws?.readyState === 1; }
  connect() {
    let ws;
    try { ws = this.ws = new WebSocket(new URL('/ws', window.location.href).href.replace(/^http/, 'ws')); } catch { return this.later(); }
    ws.onopen = () => { if (ws === this.ws) { this.tries = 0; ws.send(JSON.stringify({ t: 'hello', auth: whoAmI() })); } };
    ws.onmessage = (e) => {
      if (ws !== this.ws) return;
      let m;
      try { m = JSON.parse(e.data); } catch { return; }
      if (m.t === 'auth' && m.auth?.player_id) remember({ player_id: m.auth.player_id, token: m.auth.token, name: m.auth.name || '' });
      if (m.progress) try { window.parent?.SlopBallot?.syncProgress?.(m.progress); } catch {}
      if (m.t === 'auth' || m.t === 'guest') { this.ready = true; this.release(); }
      this.onmessage(m);
    };
    ws.onclose = (e) => {
      if (ws !== this.ws) return;
      this.ws = null;
      this.ready = false;
      if (e.code === 4001) { this.taken = true; return this.onmessage({ t: 'taken' }); } // another tab has the leash
      this.onmessage({ t: 'lost' });
      this.later();
    };
  }
  later() { setTimeout(() => { if (!this.ws && !this.taken) this.connect(); }, Math.min(20_000, 800 * 2 ** Math.min(5, this.tries++))); }
  takeBack() { this.taken = false; this.tries = 0; this.connect(); }
  send(m) { if (this.live) this.ws.send(JSON.stringify(m)); return this.live; }
  // For things that must arrive in the end, like how a walk went.
  post(m) { if (this.ready && this.live && !this.held.length) return this.send(m); if (this.held.length < 30) this.held.push(m); return false; }
  release() { if (!this.held.length || !this.ready || !this.live) return; this.send(this.held.shift()); setTimeout(() => this.release(), 260); }
}
