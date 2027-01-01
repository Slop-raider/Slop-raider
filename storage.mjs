// Keeps the shared bedroom on disk, outside the repo, so it survives restarts and deploys.
import { accessSync, constants, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { rename, writeFile } from 'node:fs/promises';
import { delimiter, dirname, join } from 'node:path';
import { homedir, tmpdir } from 'node:os';

export function storePath(env = process.env) {
  if (env.SLOP_BEDROOM_FILE) return env.SLOP_BEDROOM_FILE;
  // Earlier games kept their worlds here. Move in next door and leave theirs alone.
  const old = env.SLOP_VALLEY_FILE || env.SLOP_TOWN_FILE;
  let home = '';
  try { home = env.HOME || homedir(); } catch {}
  const places = [
    old && dirname(old),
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
      return join(place, 'bedroom.json');
    } catch {}
  }
  return null;
}

// Reads what was saved, or null. A broken file is preserved aside, never overwritten silently.
export function load(file, use) {
  if (!file) return use(null);
  let text;
  try { text = readFileSync(file, 'utf8'); } catch (err) {
    if (err.code !== 'ENOENT') console.warn('Bedroom file unreadable:', err.message);
    return use(null);
  }
  try { return use(JSON.parse(text)); } catch (err) {
    console.warn('Bedroom file broken, starting fresh:', err.message);
    try { renameSync(file, file + '.broken'); } catch {}
    return use(null);
  }
}

export function keeper(file, pack, wait = 2500) {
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
      console.warn('Bedroom not saved:', err.message);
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
      } catch (err) { console.warn('Bedroom not saved on exit:', err.message); }
    },
  };
}
