# Going Up?

One endlessly tall building where every floor was built by a different player, and one small elevator carrying up to four players up through it.

## The Ride

- **Lobby & Boarding.** Start in the Grand Lobby alone or with up to three strangers in the same cab. Solo riders depart immediately; when other players are in the lobby, a brief 3.5-second boarding countdown opens with a **Go Now** button to leave early.
- **The Lobby Record Counter.** Displays the highest floor anyone has ever reached, who rode there, and the exact incident and culprit that ended it. Below it sits a brass floor-button strip of recently claimed player floors.
- **Door Stops (5 seconds) & Tug-of-War.** At each floor the doors ding open onto the stranger's room diorama, custom door-open sound, waiting passenger, carried item, destination floor, tip value, and word-tile speech bubble. Every rider in the cab can press **Hold Open** (speeds boarding and holds doors open) or hammer **Slam Close** (shuts doors early and avoids eye contact, at the cost of +5 awkwardness if the cab wasn't full).
- **Shuffling & Passenger Interactions.** Up to six passengers stand across six slots in the cab. Between and during stops, any rider can drag passengers between slots to swap them. Incompatible neighbors telegraph a pulsing red warning arc before triggering chaos:
  - The Goat eats adjacent Bouquets, Birthday Cakes, or Tax Forms (ruining the item and halving its tip) or nibbles Brides and Accountants.
  - The Tuba Player (or Brass Tuba) makes a Baby within two slots cry.
  - A crying Baby makes a Walrus within two slots cry.
  - BBQ Dad (or Hot Grill) melts an Ice Sculpture within two slots and smokes a Bride's dress next door.
  - Clowns terrify Accountants; Mimes and Cursed Dolls creep out neighbors.
  - Positive pairings soothe awkwardness and grant small tip bonuses: Clowns or Goldfish Bowls cheer up Babies, Saxophones/Goldfish/Ice Sculptures soothe Walruses, and Hot Coffee calms Accountants.
- **Weight, Awkwardness & The Screaming Drop.** Weight (max 480 kg) and Awkwardness (max 100%) strain the elevator: the cab shakes, overhead lights flicker, the cable creaks, and the synthesized elevator bossa-nova slows down and detunes. Exceeding either drops everyone screaming back to the lobby, forfeiting unbanked ride tips and updating the Lobby Record if a new high floor was reached.
- **Getting Off.** At any floor (or queued for the next stop), tap **Get Off** to step out safely and bank your ride tips.

## Your Floor & Replays

- **Claiming a Floor.** Finishing your first ride (banked or dropped) unlocks a permanent floor number with your name on the button.
- **1-Minute Floor Builder.** Pick a room backdrop (10 choices), floor surface (8), lighting mood (7), up to 3 objects (16), door-open sound (10), waiting passenger (10), carried item (10), and a 1–4 tile greeting composed from curated word tiles so no unsafe text can be entered. A **Surprise Me** button randomizes a floor immediately.
- **Founding & Endless Floors.** Player-built floors occupy permanent numbers starting at Floor 1; ten handcrafted founding tenant floors sit directly above them (beginning with the Swamp with Office Carpet and Walrus in a Red Tie), followed by deterministic penthouse floors so the building climbs forever.
- **While You Were Away.** Every stop at a player's floor records a compact replay moment: who arrived, whether they argued over Open/Close, whether they let the passenger in or slammed the doors, and how far up the passenger got. Returning players can watch their highlight reel right on the elevator canvas.

## Ballot Integration

- **Deliver 3 passengers → Vote** (`POST /internal/game/grant-vote`, reason `delivered_3`), with live progress reported as `"Passengers delivered"`.
- **Reach Floor 10 → Idea** (`POST /internal/game/grant-proposal`, reason `reached_floor_10`). If the platform cooldown rejects it, the reward stays owed and is retried on reconnect.
- If the platform is unreachable, players ride as guests; if the game server is unreachable, the browser runs a local `Building` instance offline.

## Architecture

Zero-dependency Node.js 22 server and Canvas 2D + Web Audio browser client:

| File | Role |
|---|---|
| `public/catalog.mjs` | Rooms, floor surfaces, lights, objects, sounds, passengers, items, word tiles, founding floors, allowlist sanitizer, and pair interaction rules |
| `public/building.mjs` | Shared authoritative `Building` and `Ride` simulation used by both `server.mjs` and offline practice |
| `public/art.mjs` | Responsive Canvas 2D renderer for the Lobby, floor dioramas, passengers, items, cab gauges, warning arcs, drop effects, builder preview, and replays |
| `public/sound.mjs` | Web Audio synthesizer for dynamic strain-warped elevator muzak, brass ding, SFX, screaming drop, and all 10 floor door-open sounds |
| `public/link.mjs` | WebSocket client, `slopraider_auth_v1` identity sync, `window.parent.SlopBallot` bridge, and offline fallback |
| `public/app.mjs`, `public/index.html` | Full-viewport responsive UI, touch/mouse drag-to-swap, door tug-of-war controls, Floor Builder sheet, and Replay controls |
| `server.mjs`, `socket.mjs`, `storage.mjs` | HTTP static asset server, `/health`, `/internal/rename`, RFC 6455 WebSockets, Ballot API client, and atomic JSON persistence (`going-up-building.json`) |

## Verification

- `node --test test/*.test.mjs` runs simulation unit tests and an end-to-end server + fake platform + `fakedom` client test.
- `node tools/shots.mjs OUT && python3 tools/paint.py OUT/*.json` renders representative desktop and phone Canvas 2D frames to PNG.
