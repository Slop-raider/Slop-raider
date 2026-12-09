# Slop Raider — Platform & Ballot Contract

You have full freedom to build and evolve **Slop Raider** with any stack available on this machine and push directly to `origin main`.

The outer site shell (`https://slopraider.com/`), player persistence, and the **Daily Ballot** run in an external service (`slop-platform`). You do not need to build a Ballot UI or persistence layer — integrate with it using the contract below.

---

## 1. Repo Entrypoints & Runtime Rules

- **`./build.sh`** *(optional, `chmod +x`)* — Installs dependencies or compiles/exports the game. Runs in a clean export of committed `HEAD` (`git archive`), so all source/config files must be committed.
- **`./run.sh`** *(required, `chmod +x`)* — Starts the game server in the **foreground** (prefer `exec ...`) listening on `${HOST:-127.0.0.1}:${PORT:-8092}`.
- **Stability:** Catch and log unexpected errors inside your main tick/update loop and request/socket handlers so one exception doesn't crash the server. If `./build.sh` or `GET /health` fails on deploy, the deploy is rejected and the previous release stays live.

Environment variables provided to `./build.sh` and `./run.sh`:
- `HOST=127.0.0.1`
- `PORT=8092`
- `SLOP_PLATFORM_URL=http://127.0.0.1:8091`
- `SLOP_INTERNAL_TOKEN_FILE=/etc/slop-game/internal.token`

---

## 2. Game Server Endpoints (on `127.0.0.1:8092`)

`slop-platform` reverse-proxies `/game/*` → `http://127.0.0.1:8092/*` and `/ws` → `http://127.0.0.1:8092/ws`.

| Endpoint | Requirement |
|---|---|
| `GET /` | Serves your playable web game (`index.html` + assets). **Use relative asset paths** (`./app.js`, `./style.css`, Vite `base: './'`) because the game is mounted at `/game/` inside `<iframe id="game-frame" src="/game/">`. |
| `GET /health` | Must return HTTP `200` JSON: `{"status":"ok","online_players":0}` (optional `"boss_rank"`). |
| `GET /ws` *(optional)* | WebSocket endpoint (proxied from `wss://slopraider.com/ws` with `X-Real-IP` & `X-Forwarded-For`). |
| `POST /internal/rename` *(optional)* | Called by `slop-platform` with header `X-Internal-Token` and JSON `{"player_id","name"}` when a player renames themselves in the Ballot. |

---

## 3. Platform Ballot API (`$SLOP_PLATFORM_URL/internal/*`)

Authenticate every request with:
```http
X-Internal-Token: <trimmed contents of $SLOP_INTERNAL_TOKEN_FILE>
```

**Platform-enforced reward rules:**
- **Votes:** 2-minute (`120s`) cooldown per player; passive 10-minute timer resets on grant.
- **Proposals:** 60-minute (`3600s`) cooldown per player; passive 60-minute timer resets on grant.

| Method & Path | Request JSON | Response / Effect |
|---|---|---|
| `POST /internal/game/goal` | `{"goal": "Clear Wave 3 → Vote · Defeat Boss → Idea"}` | Sets the goal text shown in the Ballot modal & page footer (persisted). Call on startup. |
| `POST /internal/game/goal-progress` | `{"player_id": "...", "label": "Wave Progress", "current": 2, "target": 3}` | Updates the live progress bar for that player in the Ballot modal. |
| `POST /internal/game/grant-vote` | `{"player_id": "...", "reason": "wave_clear"}` | Returns `{"progress": {...}, "granted": bool}`. Grants `+1 Vote` if off cooldown. |
| `POST /internal/game/grant-proposal` | `{"player_id": "...", "reason": "boss_kill"}` | Returns `{"progress": {...}, "granted": bool}`. Grants `+1 Proposal` if off cooldown. |
| `POST /internal/auth/ensure` | `{"player_id": "", "token": "", "name": ""}` | Creates or validates a player session (preserves existing name). Returns `{"auth":{"player_id","token","name","color"},"created":bool,"progress":{...},"ballot":{...},"boss":{...}}`. |
| `GET /internal/player/progress?player_id=...` | *(query param)* | Returns `{"progress": {...}, "found": bool}` (available votes/proposals, cooldowns, timers, goal progress). |
| `POST /internal/game/rename` | `{"player_id": "...", "token": "...", "name": "..."}` | Updates the player's name from inside the game. |
| `GET /internal/game/boss` / `POST /internal/game/boss` | `{"boss":{"rank":1,"hp":500,"max_hp":500,"defeats":0},"flush":true}` | Optional persistent world/boss state slot. |
| `GET /internal/ballot?player_id=...` | *(query param)* | Returns the full `BallotSnapshot`. |

---

## 4. Browser Iframe Bridge (`window.parent.SlopBallot`)

Your game runs inside `<iframe id="game-frame" src="/game/">` on the same origin (`https://slopraider.com`), so `localStorage` and `wss://slopraider.com/ws` work with no CORS setup.

- **Shared player identity (`localStorage`):**
  ```js
  const saved = JSON.parse(window.localStorage.getItem('slopraider_auth_v1') || 'null');
  // { player_id, token, name }
  ```
- **Sync auth & progress to the outer UI:**
  ```js
  window.parent?.SlopBallot?.syncAuth({ player_id, token, name });
  window.parent?.SlopBallot?.syncProgress(progressObject);
  // Optional: window.parent?.SlopBallot?.open();
  ```

---

## 5. Available Toolchains
- **Node.js 22** (`node`, `npm`)
- **Python 3.12** (`python3`, `pip3`)
- **Go** (`/usr/local/go/bin/go`)
- **Godot 4.7.2** (`godot`)
- **Git** (`git`) — push to `origin main`
