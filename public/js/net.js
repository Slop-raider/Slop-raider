const AUTH_KEY = 'slopraider_auth_v1';

export function loadSavedAuth() {
  try {
    const raw = window.localStorage.getItem(AUTH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') return parsed;
  } catch {
    // ignore
  }
  return null;
}

export function saveAuth(auth) {
  if (!auth || !auth.player_id) return;
  const clean = {
    player_id: auth.player_id,
    token: auth.token || '',
    name: auth.name || '',
  };
  try {
    window.localStorage.setItem(AUTH_KEY, JSON.stringify(clean));
  } catch {
    // ignore
  }
  try {
    window.parent?.SlopBallot?.syncAuth?.(clean);
  } catch {
    // ignore cross-origin if any
  }
}

export function syncParentProgress(progress) {
  if (!progress) return;
  try {
    window.parent?.SlopBallot?.syncProgress?.(progress);
  } catch {
    // ignore
  }
}

export function openParentBallot() {
  try {
    if (window.parent?.SlopBallot?.open) {
      window.parent.SlopBallot.open();
      return true;
    }
  } catch {
    // ignore
  }
  return false;
}

export class GameSocket {
  constructor(handlers) {
    this.handlers = handlers;
    this.ws = null;
    this.connected = false;
    this.reconnectDelay = 700;
    this.shouldReconnect = true;
    this.pendingName = '';
  }

  connect(preferredName = '') {
    if (preferredName) this.pendingName = preferredName;
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws`;

    try {
      this.ws = new WebSocket(url);
    } catch {
      this.scheduleReconnect();
      return;
    }

    this.ws.addEventListener('open', () => {
      this.connected = true;
      this.reconnectDelay = 700;
      const saved = loadSavedAuth();
      this.send({
        type: 'hello',
        player_id: saved?.player_id || '',
        token: saved?.token || '',
        name: this.pendingName || saved?.name || '',
      });
      this.handlers.onConnect?.();
    });

    this.ws.addEventListener('message', (ev) => {
      let msg;
      try {
        msg = JSON.parse(ev.data);
      } catch {
        return;
      }
      if (!msg || !msg.type) return;

      if (msg.type === 'welcome') {
        if (msg.auth) saveAuth(msg.auth);
        if (msg.progress) syncParentProgress(msg.progress);
      } else if (msg.type === 'auth_update' && msg.auth) {
        saveAuth(msg.auth);
      } else if (msg.type === 'progress' && msg.progress) {
        syncParentProgress(msg.progress);
      } else if (msg.type === 'reward' && msg.progress) {
        syncParentProgress(msg.progress);
      }

      this.handlers.onMessage?.(msg);
    });

    this.ws.addEventListener('close', () => {
      this.connected = false;
      this.handlers.onDisconnect?.();
      if (this.shouldReconnect) this.scheduleReconnect();
    });

    this.ws.addEventListener('error', () => {
      try {
        this.ws?.close();
      } catch {}
    });
  }

  scheduleReconnect() {
    const delay = this.reconnectDelay;
    this.reconnectDelay = Math.min(5000, Math.round(this.reconnectDelay * 1.5));
    setTimeout(() => this.connect(), delay);
  }

  send(payload) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }
}
