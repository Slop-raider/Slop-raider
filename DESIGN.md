# Wobbly Tower — One Tower Built by Everybody

One shared, wobbly tower stands in a sunlit meadow and grows across visits. Every visitor takes a turn on the crane, drops one silly object onto the stack, holds their breath for three seconds, and watches what happens.

## How it works now

- **One rule: put your thing on top and let go.**
  - On your turn (10 seconds), the crane hands you one of 12 silly things—bathtub, sleeping cow, grand piano, wedding cake, canoe, retro fridge, giant cheese, rubber ducky, velvet sofa, iron anvil, bookshelf, or travel trunk—plus the **first stone** whenever a fresh tower begins.
  - Slide on the canvas to swing the crane and **let go to drop**. Quick-tap to rotate in 30° steps. On-screen **TURN** / **DROP!** buttons and keyboard controls (`←/→` or `A/D` to swing, `↑/W/R` to turn, `Space/↓/Enter` to drop) work alongside touch/mouse.
- **Real 2D physics and distinct object traits.**
  - Every object has a convex hull, mass, moment of inertia, friction, restitution, and center of mass: the grand piano and anvil are heavy (and the piano is lopsided), the sleeping cow is slippery (`friction: 0.15`), the canoe has a curved rocker bottom and elevated center of mass so it tips easily, the wedding cake is tall and light, the giant cheese has a sloped top, and the rubber ducky bounces.
  - A whole-tower structural balance check measures the cumulative center of mass at every layer down the stack so deep off-center loads visibly sway the tower and trigger genuine hinge collapses even on tall stacks.
- **Hold your breath (3 seconds).**
  - Once your dropped object contacts the tower, a three-second countdown begins. The tower creaks and sways, and googly eyes on every item all the way down look up at the new piece (and look tired with drooping eyelids and sweat drops when buried under 6+ things).
  - If the tower stands for three seconds, your name is stamped onto your object and it stays for the next visitor to build on.
- **Anti-spoiler protection.**
  - A drop that misses the tower completely ghosts past lower layers and bounces harmlessly off the grass without toppling the stack. If only the newly dropped piece slips off the top edge while all existing tower items stay standing, the tower survives and the turn passes on.
- **Glorious slow-motion collapse & the Field of Plaques.**
  - If an existing tower block falls or the tower's structural balance breaks, the upper tower unfreezes and tumbles in `0.30x` slow motion with synthesized cow moos, grand piano final chords, duck squeaks, and metallic clangs.
  - A brass plaque is permanently planted in the meadow: *"Here stood X things, Y metres. Then NAME added a canoe."* Anyone can click **PLAQUES** and drag left or right to stroll through the grassy Field of Plaques.
  - Whoever topples a tower starts the next one with the **first stone**.
- **Shared crane, waiting gifts, BOT builders & crooked skyline.**
  - Up to 6 humans share each crane. When fewer than 3 humans are on a tower, clearly marked BOT builders (`CLANK BOT`, `WOBBLE BOT`, `PIP BOT`, `GIZMO BOT`) fill out the rotation so solo visitors still share turns.
  - While waiting for your turn, you can toss the active builder one gift per turn: **GLUE** (high friction and extra grip), **PLANK** (lashes a wide flat wooden board beneath their object to flatten tippy bases like the canoe), or **GUST** (nudges their crane pendulum with swirling wind).
  - When a tower reaches 6 humans, additional towers spawn side by side as a crooked skyline visible in the background and reachable via the **SKYLINE** menu.
- **Altitude changes the world.**
  - `0–12m`: sunlit meadow, grass, and brass plaques.
  - `10m+`: birds fly across and perch on stacked items (scattering when a drop approaches or the tower wobbles).
  - `22m+`: layered clouds drift behind and across the tower.
  - `45m+`: an airplane cruises in and swerves up and over the tower.
  - `70m+`: twilight shifts to starry night.
  - `100m+`: a luminous cratered Moon hangs behind the upper stack.
- **Returning visitors.**
  - Standing towers and plaques persist across visits and restarts. Returning players receive a postcard showing either their standing object (how many things are stacked above it, with a button to glide the camera down and highlight it) or the brass plaque of whoever brought it down.

## Votes and ideas

- **Place a thing that stays → Vote** (`POST /internal/game/grant-vote`, reason `item_placed`).
- **Beat your tower's record height → Idea** (`POST /internal/game/grant-proposal`, reason `tower_record`).
- Each tower displays a dashed golden **RECORD** line in the sky (starting at `8.0m` on a fresh tower). Live progress updates via `POST /internal/game/goal-progress`, and the goal text is registered on startup via `POST /internal/game/goal`.
- When the platform or server is unreachable, the client falls back smoothly to an offline tower with BOT builders (marked `OFFLINE`, granting no rewards) and reconnects automatically when the server returns.

## How it is made

- Plain Node.js 22 ES modules and HTML5 Canvas 2D with zero third-party npm packages.
- `public/items.mjs`: 13 item definitions, convex hulls, physical properties, eye anchors, and plank/glue modifiers.
- `public/physics.mjs`: 120Hz (2×60Hz substep) 2D rigid-body engine using SAT, 2-point Sutherland-Hodgman contact clipping, alternating-order Sequential Impulse resolution, active-zone freezing for tall stacks, and whole-tower structural stress analysis.
- `public/tower.mjs` & `public/bot.mjs`: shared tower state machine (`aim`, `drop`, `hold`, `safe`, `miss`, `collapse`, `plaque`), crane pendulum physics, waiting gifts, and BOT planners—used identically on the server and in offline fallback.
- `public/art.mjs`, `public/scene.mjs`, `public/sound.mjs`: procedural Canvas 2D illustrations, googly eyes, altitude sky & ambient entities, Field of Plaques stroll renderer, and procedural WebAudio sound effects.
- `public/link.mjs` & `public/app.mjs`: WebSocket client, `slopraider_auth_v1` + `window.parent.SlopBallot` sync, touch/mouse/keyboard input, and responsive HUD.
- `server.mjs`, `socket.mjs`, `world.mjs`, `storage.mjs`: HTTP/WebSocket server (`GET /`, `GET /health`, `GET /ws`, `POST /internal/rename`), multi-tower skyline hall, and atomic JSON persistence (`SLOP_TOWER_FILE` or `$STATE_DIRECTORY` / `$XDG_STATE_HOME/slop-raider` / `~/.local/state/slop-raider` / `tmpdir`).

## Checking

- `node --test test/*.test.mjs` verifies item hulls, material physics (sliding cow, glue grip, tall stacks, structural stress), tower turn/gift/miss/collapse/first-stone rules, and full HTTP/WS/Ballot/persistence/welcome-back server integration.
- `node tools/render-shots.mjs /tmp/shots && python3 tools/paint.py /tmp/shots/*.json` renders real Canvas 2D scenes to PNG via Cairo for visual verification.
