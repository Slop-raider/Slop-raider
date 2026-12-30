// WebSocket connection manager + SlopBallot iframe bridge + offline single-player fallback.
import { TowerRoom } from './tower.mjs';

const AUTH_STORAGE_KEY = 'slopraider_auth_v1';

export function readStoredAuth() {
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return { player_id: '', token: '', name: '' };
    const parsed = JSON.parse(raw);
    return {
      player_id: typeof parsed?.player_id === 'string' ? parsed.player_id : '',
      token: typeof parsed?.token === 'string' ? parsed.token : '',
      name: typeof parsed?.name === 'string' ? parsed.name : '',
    };
  } catch {
    return { player_id: '', token: '', name: '' };
  }
}

export function saveAndSyncAuth(auth) {
  if (!auth?.player_id || !auth?.token) return;
  const clean = {
    player_id: auth.player_id,
    token: auth.token,
    name: auth.name || '',
  };
  try {
    window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(clean));
  } catch {}
  try {
    window.parent?.SlopBallot?.syncAuth?.(clean);
  } catch {}
}

export function syncBallotProgress(progress) {
  if (!progress) return;
  try {
    window.parent?.SlopBallot?.syncProgress?.(progress);
  } catch {}
}

export class GameLink {
  constructor(onMessage, onStatus) {
    this.onMessage = onMessage;
    this.onStatus = onStatus;
    this.ws = null;
    this.tries = 0;
    this.retryAt = 0;
    this.taken = false;
    this.offlineRoom = null;
    this.offlineGuest = null;
    this.offlinePlaques = [];
    this.fallbackAt = performance.now() + 2600;
    this.preferredTowerId = null;
    this.connect();
  }

  get online() {
    return this.ws?.readyState === 1;
  }

  connect() {
    if (this.taken) return;
    this.retryAt = Infinity;
    let ws;
    try {
      const wsUrl = new URL('/ws', window.location.href).href.replace(/^http/, 'ws');
      ws = this.ws = new WebSocket(wsUrl);
    } catch {
      this.retryAt = performance.now() + 3500;
      return;
    }

    ws.onopen = () => {
      if (ws !== this.ws) return;
      this.tries = 0;
      this.stopOffline();
      this.onStatus?.({ online: true, offline: false, taken: false });
      ws.send(JSON.stringify({
        t: 'hello',
        auth: readStoredAuth(),
        towerId: this.preferredTowerId,
      }));
    };

    ws.onmessage = (ev) => {
      if (ws !== this.ws) return;
      let msg;
      try {
        msg = JSON.parse(ev.data);
      } catch {
        return;
      }
      if (msg.t === 'auth' && msg.auth) {
        saveAndSyncAuth(msg.auth);
        if (msg.progress) syncBallotProgress(msg.progress);
      } else if (msg.t === 'reward' && msg.progress) {
        syncBallotProgress(msg.progress);
      }
      this.onMessage(msg);
    };

    ws.onclose = (ev) => {
      if (ws !== this.ws) return;
      this.ws = null;
      if (ev.code === 4001) {
        this.taken = true;
        this.onStatus?.({ online: false, offline: false, taken: true });
        this.onMessage({ t: 'taken' });
        return;
      }
      this.retryAt = performance.now() + Math.min(18000, 900 * 2 ** Math.min(5, this.tries++));
      this.fallbackAt = Math.min(this.fallbackAt, performance.now() + 2200);
      this.onStatus?.({ online: false, offline: Boolean(this.offlineRoom), taken: false });
    };
  }

  reconnectAfterTaken() {
    this.taken = false;
    this.tries = 0;
    this.connect();
  }

  startOffline() {
    if (this.offlineRoom) return;
    const auth = readStoredAuth();
    const name = (auth.name || 'YOU').toUpperCase().slice(0, 12);
    const send = (m) => this.onMessage(m);
    this.offlineGuest = { id: 'offline-you', name, send, all: send };
    this.offlineRoom = new TowerRoom({
      id: 'offline-1',
      name: 'Offline Tower',
      onCollapse: ({ plaque }) => {
        this.offlinePlaques.unshift(plaque);
        this.onMessage({ t: 'new_plaque', plaque });
      },
    });
    this.offlineRoom.join(this.offlineGuest);
    this.onMessage({ t: 'plaques', plaques: this.offlinePlaques });
    this.onStatus?.({ online: false, offline: true, taken: false });
  }

  stopOffline() {
    if (!this.offlineRoom) return;
    this.offlineRoom.leave(this.offlineGuest);
    this.offlineRoom = null;
    this.offlineGuest = null;
  }

  send(msg) {
    if (msg.t === 'switch' && msg.towerId) {
      this.preferredTowerId = msg.towerId;
    }
    if (this.offlineRoom) {
      this.offlineRoom.hear(this.offlineGuest, msg);
    } else if (this.online) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  tick(now) {
    if (!this.ws && !this.taken && now >= this.retryAt) {
      this.connect();
    }
    if (!this.online && !this.taken && !this.offlineRoom && now >= this.fallbackAt) {
      this.startOffline();
    }
    if (this.offlineRoom) {
      this.offlineRoom.tick(now);
    }
  }
}
