// Persistent storage for standing towers and the Field of Brass Plaques.
// Survives restarts and daily deploys by writing outside the repo directory.

import { readFileSync, writeFileSync, renameSync, mkdirSync, accessSync, constants } from 'node:fs';
import { writeFile, rename } from 'node:fs/promises';
import { delimiter, dirname, join } from 'node:path';
import { homedir, tmpdir } from 'node:os';

const MAX_PLAQUES = 200;
const MAX_TOWERS = 12;

export class WorldStore {
  constructor() {
    this.towers = [];
    this.plaques = [];
    this.onchange = () => {};
  }

  addPlaque(plaque) {
    this.plaques.unshift(plaque);
    if (this.plaques.length > MAX_PLAQUES) {
      this.plaques.length = MAX_PLAQUES;
    }
    this.onchange();
  }

  rename(playerId, newName) {
    let changed = false;
    for (const p of this.plaques) {
      if (p.breakerId === playerId && p.breakerName !== newName) {
        p.breakerName = newName;
        changed = true;
      }
      if (Array.isArray(p.contributors)) {
        for (const c of p.contributors) {
          if (c.ownerId === playerId && c.ownerName !== newName) {
            c.ownerName = newName;
            changed = true;
          }
        }
      }
    }
    if (changed) this.onchange();
  }

  setTowersSnapshot(towers) {
    this.towers = towers.slice(0, MAX_TOWERS);
    this.onchange();
  }

  pack() {
    return JSON.stringify({
      version: 1,
      towers: this.towers,
      plaques: this.plaques,
    });
  }

  unpack(text) {
    const data = JSON.parse(text);
    if (!data || typeof data !== 'object') throw Error('Invalid store format');
    if (Array.isArray(data.towers)) {
      this.towers = data.towers
        .filter((t) => t && typeof t.id === 'string' && Array.isArray(t.bodies))
        .slice(0, MAX_TOWERS);
    }
    if (Array.isArray(data.plaques)) {
      this.plaques = data.plaques
        .filter((p) => p && typeof p.id === 'string' && typeof p.breakerName === 'string')
        .slice(0, MAX_PLAQUES);
    }
  }
}

export function resolveStorePath(env = process.env) {
  if (env.SLOP_TOWER_FILE) return env.SLOP_TOWER_FILE;
  let home = '';
  try {
    home = env.HOME || homedir();
  } catch {}
  const places = [
    env.STATE_DIRECTORY?.split(delimiter)[0],
    env.XDG_STATE_HOME && join(env.XDG_STATE_HOME, 'slop-raider'),
    home && join(home, '.local', 'state', 'slop-raider'),
    join(tmpdir(), 'slop-raider-' + (process.getuid?.() ?? '')),
  ];
  for (const place of places) {
    if (!place) continue;
    try {
      mkdirSync(place, { recursive: true, mode: 0o700 });
      accessSync(place, constants.W_OK);
      return join(place, 'wobbly-tower.json');
    } catch {}
  }
  return null;
}

export function attachPersistence(store, file, debounceMs = 1500) {
  if (!file) return () => {};
  const tmpFile = file + '.new';
  let timer = null;
  let busy = null;
  let dirty = false;

  mkdirSync(dirname(file), { recursive: true });
  try {
    store.unpack(readFileSync(file, 'utf8'));
  } catch (err) {
    if (err.code !== 'ENOENT') {
      console.warn('Tower store unreadable, starting fresh:', err.message);
      try {
        renameSync(file, file + '.broken');
      } catch {}
    }
  }

  const schedule = () => {
    timer ??= setTimeout(flushAsync, debounceMs).unref();
  };

  async function flushAsync() {
    timer = null;
    if (busy) return schedule();
    dirty = false;
    busy = writeFile(tmpFile, store.pack())
      .then(() => rename(tmpFile, file))
      .catch((err) => {
        dirty = true;
        console.warn('Tower store save failed:', err.message);
      })
      .finally(() => {
        busy = null;
      });
  }

  store.onchange = () => {
    dirty = true;
    schedule();
  };

  return () => {
    if (!dirty && !busy) return;
    clearTimeout(timer);
    try {
      writeFileSync(file + '.last', store.pack());
      renameSync(file + '.last', file);
      dirty = false;
    } catch (err) {
      console.warn('Tower store sync save failed:', err.message);
    }
  };
}
