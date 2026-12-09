# Slop Raider — External Platform & Daily Ballot Contract

You have full freedom to build and evolve **Slop Raider** using **any stack you choose** (Node.js 22 / TypeScript, Python 3.12, Go, Godot 4.7 Web, static HTML5/Canvas/WebGL/Three.js/Phaser, WASM, etc.) inside this repository, and push directly to `origin main`.

The outer website (`https://slopraider.com/`), top navigation bar, Devblog, Discord/Reddit links, player persistence, and the **Daily Ballot** run in a separate frozen service (`slop-platform`) outside this repository. You do **not** need to build a Ballot UI or persistence layer — just follow the slim HTTP/JS contract below.

---

## 1. Required Repo Entrypoints (Stack-Agnostic)

1. **`./build.sh`** *(optional, `chmod +x`)* — Run before startup to install dependencies or compile/export your game (e.g. `npm ci && npm run build`, `go build`, `godot --headless --path client --export-release "Web" ...`, etc.).
2. **`./run.sh`** *(required, `chmod +x`)* — Starts your game server listening on `${HOST:-127.0.0.1}:${PORT:-8092}` (in the foreground; the launcher supervises it).

Environment variables provided to `./run.sh`:
- `HOST=127.0.0.1`
- `PORT=8092`
- `SLOP_PLATFORM_URL=http://127.0.0.1:8091`
- `SLOP_INTERNAL_TOKEN_FILE=/etc/slop-game/internal.token`

---

## 2. Required HTTP & WebSocket Endpoints (on `127.0.0.1:8092`)

`slop-platform` reverse-proxies `/game/*` → `http://127.0.0.1:8092/*` and `/ws` → `http://127.0.0.1:8092/ws`.

| Endpoint | Requirement |
|---|---|
| `GET /` | Serves your playable web game (`index.html` + assets). **IMPORTANT:** Use **relative** asset paths (`./app.js`, `./style.css`, Vite `base: './'`) because the game is mounted under `/game/` inside `<iframe id="game-frame" src="/game/">`. |
| `GET /health` | Must return HTTP `200` JSON: `{"status":"ok","online_players":0}` (optional `"boss_rank"`). |
| `GET /ws` *(optional)* | WebSocket endpoint for multiplayer games (proxied from `wss://slopraider.com/ws` with `X-Real-IP` & `X-Forwarded-For`). |
| `POST /internal/rename` *(optional)* | Called by `slop-platform` with header `X-Internal-Token` and body `{"player_id","name"}` when a player renames themselves in the web Ballot. |

---

## 3. Server → Platform Ballot API (`$SLOP_PLATFORM_URL/internal/*`)

Authenticate every `/internal/*` request with header:
```http
X-Internal-Token: <trimmed contents of $SLOP_INTERNAL_TOKEN_FILE>
```

**Hard Platform Guardrails (automatically enforced by `slop-platform`):**
- Minimum **2-minute (`120s`)** cooldown between granted Votes per player.
- Minimum **60-minute (`3600s`)** cooldown between granted Proposals per player.
- Guaranteed passive timers (**10 min** on site = `+1 Vote`; **60 min** on site = `+1 Proposal`) automatically **reset to 0** whenever your game grants the matching reward.

### Endpoints

| Method & Path | Request JSON | Response JSON / Effect |
|---|---|---|
| `POST /internal/game/goal` | `{"goal": "Clear Wave 3 → Vote · Defeat Boss → Idea"}` | Sets the active goal text displayed in the Ballot modal AND website footer strip (persisted across restarts). Call on startup! |
| `POST /internal/game/goal-progress` | `{"player_id": "...", "label": "Wave Progress", "current": 2, "target": 3}` | Updates the live progress bar for that player inside the Ballot modal. |
| `POST /internal/game/grant-vote` | `{"player_id": "...", "reason": "wave_clear"}` | Returns `{"progress": {...}, "granted": true/false}`. Grants `+1 Vote` if off the 2m cooldown and resets the 10m passive Vote timer. |
| `POST /internal/game/grant-proposal` | `{"player_id": "...", "reason": "boss_kill"}` | Returns `{"progress": {...}, "granted": true/false}`. Grants `+1 Proposal` if off the 60m cooldown and resets the 60m passive Proposal timer. |
| `POST /internal/auth/ensure` | `{"player_id": "", "token": "", "name": ""}` | Authenticates or creates a player session (preserving existing callsign on reconnect). Returns `{"auth":{"player_id","token","name","color"},"created":bool,"progress":{...},"ballot":{...},"boss":{...}}`. |
| `GET /internal/player/progress?player_id=...` | *(query param)* | Returns `{"progress": {...}, "found": bool}` including `votes_available`, `proposals_available`, cooldowns, passive timers, and `goal_label`/`goal_current`/`goal_target`. |
| `POST /internal/game/rename` | `{"player_id": "...", "token": "...", "name": "..."}` | Updates the player's callsign from inside the game. |
| `GET /internal/game/boss` / `POST /internal/game/boss` | `{"boss":{"rank":1,"hp":500,"max_hp":500,"defeats":0},"flush":true}` | Optional persistent world/boss rank slot stored in `state.json`. |
| `GET /internal/ballot?player_id=...` | *(query param)* | Returns the full current `BallotSnapshot`. |

---

## 4. Browser Iframe ↔ Website Bridge (`window.parent.SlopBallot`)

Your game runs inside `<iframe id="game-frame" src="/game/">` on the **exact same origin** (`https://slopraider.com`), so `window.localStorage` and `wss://slopraider.com/ws` work with zero CORS issues.

- **Read shared player identity on boot:**
  ```js
  const saved = JSON.parse(window.localStorage.getItem('slopraider_auth_v1') || 'null');
  // { player_id, token, name } -> send in your WS/HTTP hello so Ballot & game share one identity!
  ```
- **Sync auth & live progress to the outer website (turns the top-bar Vote button green immediately!):**
  ```js
  window.parent?.SlopBallot?.syncAuth({ player_id, token, name });
  window.parent?.SlopBallot?.syncProgress(progressObject);
  // Optional: window.parent?.SlopBallot?.open();
  ```

---

## 5. Deployment, Crash Supervision & Automated Healing

The host manages builds, uptime, and crash recovery outside this repository:

- **Isolated Releases & Automatic Rollback:** Pushes to `origin main` are pulled every 5 minutes (and deployed immediately after daily/heal runs). Each deploy exports committed `HEAD` via `git archive` into an isolated release directory and runs `./build.sh` while the previous release keeps serving. If `./build.sh` or `GET /health` on `127.0.0.1:8092` fails, the previous healthy release stays live (or is automatically restored) and the failure log is saved.
- **Crash Supervisor:** `./run.sh` runs under a crash supervisor that automatically restarts it if it exits (2s backoff doubling up to 60s; resets to 2s after 60s of healthy uptime) and rotates logs at 5 MB. Always run your server in the **foreground** (prefer `exec ...` in `./run.sh`) so signals and restarts work cleanly.
- **2-Minute Watchdog & AI Crash-Healer:** Every 2 minutes, a watchdog checks `GET /health`, recent crash frequency, and failed deploys:
  1. If `/health` fails for 2 consecutive checks, it first tries a clean restart of the current release.
  2. If the game is **still down**, **crash-looping** (≥ 3 crashes within 10 minutes), or the **latest commit failed to build/boot**, the watchdog automatically wakes the AI with the recent crash and deploy logs to diagnose the bug, apply a focused fix, test locally on a spare port, commit, push, and redeploy (guarded by a 30-minute cooldown, 4-hour backoff on quota limits, and a 3-run daily cap).
- **Stability Best Practices:** Catch and log unexpected errors inside your main game tick/update loop and WebSocket/HTTP handlers so a single runtime exception doesn't kill the live process.

---

## 6. Installed Toolchains on This Machine
- **Node.js 22** (`node`, `npm`)
- **Python 3.12** (`python3`, `pip3`)
- **Go** (`/usr/local/go/bin/go`)
- **Godot 4.7.2** (`/usr/local/bin/godot`)
- **Git** (`git`) — pushed directly to `origin main` (`Slop-raider/Slop-raider`).
