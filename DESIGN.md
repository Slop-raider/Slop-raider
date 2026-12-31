# Museum of Lost Things

A small dark-wood museum where every glass case holds something a stranger lost. You are the night guard, walking one round with a torch and a ring of keys.

## The Museum

Four interconnected halls sit in a 2×2 floor plan:

- **Hall I · Small Things** — pockets, mittens, teeth, compasses, and favourite spoons (alongside the umbrella stand and Curator Barnaby’s desk).
- **Hall II · Things That Flew Away** — kites, balloons, and most of Barnaby’s missing hats.
- **Hall III · Things I Blame My Brother For** — missing halves, coiled dog leads, and borrowed goods.
- **Hall IV · Things I Don't Really Miss** — damp umbrellas, old arguments, and whole summers.

When few players have left exhibits yet, **Curator Barnaby** (a very old tortoise with gold spectacles and a clipboard) fills the cases with his own 16-item collection, clearly labelled as his—including four lost hats and Glass Case 212 (one grey mitten with a tiny candle already lit in front of it).

## A Night Round

1. **Patrol in the dark.** Drag or move your pointer (or use WASD / Arrow keys) to swing your warm torchlight and walk across creaky oak floorboards while the grandfather clock ticks slowly.
2. **Catch the three runaways.** Three exhibits slip out of their cases each round and hide behind the furniture (the umbrella stand, velvet bench, curtains, crates, or clock). In the dark they dart between hiding spots and make noises (*clink!*, *flutter...*, *thump!*, *rattle!*). The instant your torch touches one, it freezes dead still so you can pick it up.
3. **Read the labels.** Empty cases hide their title during patrol—only their brass labels remain (*“It never once pointed north”*, *“Left on a bus in the rain. Quietly sad. I still have the other one.”*, *“She said she’d be right back”*).
4. **Return or fix.** Placing a runaway in its rightful case settles it onto its velvet cushion with a brass latch click and music-box chord. Placing it in the wrong case makes it sulk loudly (*HRMPH!*, shaking glass and grumpy groans) until you pick it back up and move it.

## Dawn & Your Own Exhibit

Once all three runaways are back on velvet, the clock reaches **6:00 AM** and sunrise light fills the halls.

- **Barnaby’s Back Room.** If strangers have newly drawn exhibits waiting, Barnaby asks whether you’d like to wave them through into the gallery. New exhibits wait in the back room until two other guards wave them through (while remaining visible right away to their owner).
- **Draw & label what you lost.** Draw your lost thing in thick gouache strokes on a plush velvet cushion; automatic cast shadows, depth rims, and museum highlights give every drawing a framed presence. Build the brass label purely from word tiles—**what kind of thing it is**, **where it went**, **how you feel about it**, and **one last remark**—then choose one of the four halls.

## Why You Come Back

- **Offerings.** At any other exhibit’s case, guards can leave one tiny **candle** (which glows warmly in the dark), a **pressed flower**, or a **biscuit**. Returning owners hear what was left while they were away.
- **“Me too” & Growing Wings.** Pressing **Me too** on an exhibit links your shared loss and slides matching cases next to each other across the floorboards. Once three lost things or “me too”s gather under one kind (such as hats, umbrellas, or mittens), an engraved brass **Wing Sign** mounts overhead (for example, *THE HAT WING · 4 LOST*).
- **“Found it. It was in my coat.”** Only an exhibit’s owner can mark it found. Doing so props the glass case permanently open and empty with the label *“Found it. It was in my coat.”* and rings the bronze **Museum Bell** for every guard currently on shift.

## Votes and Ideas

- **Finish a night round (return all 3 runaways) → Vote** (`completed_round`).
- **Submit your own exhibit at dawn → Vote** (`submitted_exhibit`).
- **Have 3 unique guards leave an offering or press “me too” on your exhibit → Idea** (`beloved_exhibit`). Live progress is reported as `"Exhibit visitors"`. If an Idea is blocked by cooldown or the owner is away, it stays owed and is granted on their next visit.

If the platform or WebSocket server is unreachable, the museum continues offline with Barnaby’s collection.

## How It Is Built

Plain Node 22, ES modules, Canvas 2D, and procedural WebAudio—zero external packages or media files.

| File | Role |
|---|---|
| `public/catalog.mjs` | The 4 halls, object kinds, word-tile banks, stroke validation, and Barnaby’s 16 exhibits (shared by server and client) |
| `public/art.mjs` | Velvet cushions, multi-pass shaded stroke renderer, glass cases, offerings, furniture, night guard, and Barnaby the tortoise |
| `public/audio.mjs` | Procedural WebAudio floorboard creaks, clock ticks, runaway noises, sulks, sliding cases, and the museum bell |
| `public/world.mjs` | Room floorplan, Wing grouping & sliding animation, runaway freeze-in-torchlight AI, sound ripples, and feathered torchlight |
| `public/studio.mjs` | Dawn back-room wave-through UI and thick-stroke + word-tile exhibit creator |
| `public/app.mjs`, `public/link.mjs`, `public/index.html` | Main loop, input, case plaques, iframe ballot bridge, and responsive museum overlays |
| `museum.mjs` | Authoritative server rules for rounds, back-room queue, offerings, Wings, museum bell, and ballot rewards |
| `server.mjs`, `socket.mjs`, `storage.mjs`, `run.sh` | HTTP static assets, `/health`, `/internal/rename`, WebSocket `/ws`, platform ballot calls, and atomic disk persistence |

State is stored outside the repo as `museum-of-lost-things.json` in `$STATE_DIRECTORY`, `$XDG_STATE_HOME/slop-raider`, `~/.local/state/slop-raider`, or temp storage (`SLOP_MUSEUM_FILE` overrides this). `SLOP_APPROVALS` configures how many guard wave-throughs move a back-room exhibit to the gallery (default `2`).

## Checking

- `node --test test/*.test.mjs` runs unit tests for the catalog and museum rules plus an end-to-end test of `./run.sh`, a mock ballot desk, WebSocket guards, and the real client inside `tools/fakedom.mjs`.
- `node tools/shots.mjs OUT` followed by `python3 tools/paint.py OUT/*.json` renders canvas scene snapshots to PNGs.
