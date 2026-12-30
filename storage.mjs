// Keeps the gallery on disk, outside the repo, so people stay hidden through
// restarts and deploys.
import { accessSync, constants, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { rename, writeFile } from 'node:fs/promises';
import { delimiter, dirname, join } from 'node:path';
import { homedir, tmpdir } from 'node:os';

export function storePath(env = process.env) {
  if (env.SLOP_GALLERY_FILE) return env.SLOP_GALLERY_FILE;
  let home = '';
  try { home = env.HOME || homedir(); } catch {}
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
      return join(place, 'hidden-in-the-picture.json');
    } catch {}
  }
  return null;
}

// Reads what was saved, or null. A file that can't be used is put aside, never overwritten.
export function load(file, use) {
  if (!file) return use(null);
  let text;
  try { text = readFileSync(file, 'utf8'); } catch (err) {
    if (err.code !== 'ENOENT') console.warn('Gallery file unreadable:', err.message);
    return use(null);
  }
  try { return use(JSON.parse(text)); } catch (err) {
    console.warn('Gallery file broken, starting a fresh one:', err.message);
    try { renameSync(file, file + '.broken'); } catch {}
    return use(null);
  }
}

export function keeper(file, pack, wait = 3000) {
  let timer = null, busy = false, dirty = false;
  if (file) mkdirSync(dirname(file), { recursive: true });
  async function save() {
    timer = null;
    if (busy) return later();
    busy = true;
    dirty = false;
    try {
      await writeFile(file + '.new', JSON.stringify(pack()));
      await rename(file + '.new', file);
    } catch (err) {
      dirty = true;
      console.warn('Gallery not saved:', err.message);
    } finally { busy = false; }
  }
  function later() { timer ??= setTimeout(save, wait).unref(); }
  return {
    changed() { if (file) { dirty = true; later(); } },
    flush() {
      if (!file || (!dirty && !busy)) return;
      clearTimeout(timer);
      try {
        writeFileSync(file + '.last', JSON.stringify(pack()));
        renameSync(file + '.last', file);
        dirty = false;
      } catch (err) { console.warn('Gallery not saved on exit:', err.message); }
    },
  };
}
