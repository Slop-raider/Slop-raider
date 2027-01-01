// End-to-end server test: real server.mjs + fake slop-platform Ballot API + real client via fakedom.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { openPage } from '../tools/fakedom.mjs';

function startFakePlatform(secret) {
  const calls = [];
  const srv = http.createServer(async (req, res) => {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    const body = raw ? JSON.parse(raw) : {};
    calls.push({ path: req.url, token: req.headers['x-internal-token'], body });
    if (req.headers['x-internal-token'] !== secret) {
      res.writeHead(403); return res.end('{}');
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    if (req.url === '/internal/auth/ensure') {
      return res.end(JSON.stringify({
        auth: { player_id: body.player_id || 'pl_1', token: body.token || 'tok_1', name: body.name || 'MARTA' },
        progress: { votes: 0, proposals: 0 },
      }));
    }
    return res.end(JSON.stringify({ ok: true, granted: true, progress: { votes: 1, proposals: 0 } }));
  });
  return new Promise((resolve) => srv.listen(0, '127.0.0.1', () => resolve({ srv, port: srv.address().port, calls })));
}

test('server.mjs satisfies PLATFORM.md health, static assets, rename, WS & Ballot integration', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'going-up-test-'));
  const tokenFile = join(dir, 'internal.token');
  const storeFile = join(dir, 'building.json');
  const secret = 'test-secret-token-123';
  writeFileSync(tokenFile, secret);

  const plat = await startFakePlatform(secret);
  const gamePort = 18092 + Math.floor(Math.random() * 1000);
  const child = spawn('node', ['server.mjs'], {
    cwd: new URL('..', import.meta.url).pathname,
    env: {
      ...process.env,
      HOST: '127.0.0.1',
      PORT: String(gamePort),
      SLOP_PLATFORM_URL: `http://127.0.0.1:${plat.port}`,
      SLOP_INTERNAL_TOKEN_FILE: tokenFile,
      SLOP_BUILDING_FILE: storeFile,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  try {
    // Wait until /health returns 200
    const base = `http://127.0.0.1:${gamePort}`;
    let healthy = null;
    for (let i = 0; i < 40; i++) {
      try {
        const r = await fetch(base + '/health');
        if (r.ok) { healthy = await r.json(); break; }
      } catch {}
      await new Promise((r) => setTimeout(r, 80));
    }
    assert.deepEqual(healthy, { status: 'ok', online_players: 0 });

    // Static assets served cleanly with relative paths in index.html
    const html = await (await fetch(base + '/')).text();
    assert.match(html, /src="\.\/app\.mjs"/);
    assert.equal((await fetch(base + '/app.mjs')).status, 200);
    assert.equal((await fetch(base + '/art.mjs')).status, 200);

    // Startup registered goal with platform
    assert.ok(plat.calls.some((c) => c.path === '/internal/game/goal' && /Vote/.test(c.body.goal)));

    // Boot real client in fakedom connected to live WebSocket server!
    const page = openPage({ url: base + '/', keep: true });
    await import('../public/app.mjs?t=' + Date.now());
    await page.until(() => page.auth?.player_id === 'pl_1', 4000, 'auth sync');
    await page.pump(2, 10);
    assert.equal((await (await fetch(base + '/health')).json()).online_players, 1);

    // Click RIDE UP -> enters live ride!
    page.el('ride-btn').click();
    await page.until(() => !page.el('ride-dock').hidden, 4000, 'ride dock visible');
    await page.pump(3, 15);
    const snap = page.snapshot();
    assert.ok(snap.ops.length > 30, 'canvas rendered ride frame');

    // Internal rename endpoint enforces token & succeeds with valid token
    const badRename = await fetch(base + '/internal/rename', {
      method: 'POST',
      headers: { 'X-Internal-Token': 'wrong', 'Content-Type': 'application/json' },
      body: JSON.stringify({ player_id: 'pl_1', name: 'KAI' }),
    });
    assert.equal(badRename.status, 403);

    const okRename = await fetch(base + '/internal/rename', {
      method: 'POST',
      headers: { 'X-Internal-Token': secret, 'Content-Type': 'application/json' },
      body: JSON.stringify({ player_id: 'pl_1', name: 'KAI' }),
    });
    assert.equal(okRename.status, 200);
  } finally {
    child.kill('SIGTERM');
    await new Promise((r) => child.once('exit', r));
    plat.srv.close();
    plat.srv.closeAllConnections?.();
    rmSync(dir, { recursive: true, force: true });
  }
});
