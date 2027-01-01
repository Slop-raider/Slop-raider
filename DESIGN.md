# Snowmelt

You start as a single snowflake resting on a snowy mountain peak. Drag left or right (or press Left/Right) to melt and steer downhill through a soft paper-cut valley all the way to the open sea in about two minutes.

## How it plays

- **Leaning and carving:** Drag left or right anywhere on the canvas—or hold left/right of center, or press Left/Right (`A`/`D`)—to lean downhill. Soft earth yields immediately and blooms green along your banks. Slate rock outcrops deflect glancing streams or dam head-on flow into an expanding glowing pool until water spills over the top.
- **Growing heavier:** Touch sparkling hillside trickles to swallow them. As volume rises from Snow Drip to Mighty Torrent, your channel widens, your sound deepens, and your steering gains heavy momentum. A tiny drip is blocked by a sleeping sheep; a brook gently nudges sheep aside; a mighty torrent can uproot and carry the red barn.
- **Floating treasures:** An old boot, one furious goose, a rowing boat with a man still fishing in it, an upright piano, and the red barn float along behind your river head when picked up. Smooth, sweeping bends keep them centered in the current; sharp yanks sling them outward onto the banks.

## Valley choices

Four valley landmarks and a valley-floor village respond to where you route your water:

1. **Farmer's Field:** Parched cracked earth that drinks flow volume to bloom emerald green with swaying golden wheat.
2. **Dry Mill:** Needs steady volume to spin its waterwheel and puff flour from the chimney.
3. **Frog Bend:** A wide outer curve full of lily pads; cutting the inside corner is faster, while sweeping the bend sets the frogs hopping and singing.
4. **Valley Village:** Built right on the natural valley floor. Steering around spares the cottages; running straight through splashes town and encourages it to rebuild slightly away over time.
5. **Cliff Waterfall:** Reaches a thundering mist-and-rainbow cascade if you arrive with enough volume left.

## Ending and naming

When you reach the sea, the roaring water hushes to distant waves and a warm chord. Over several seconds the camera lifts to frame the entire valley from summit to ocean, showing your glowing line through blooming green while carried treasures—including the fisherman—drift out onto the waves. You then name your river and let it dry into the shared valley.

## Shared valley landscape

Every finished river reshapes the persistent valley stored in `valley.json` (location chosen from `SLOP_VALLEY_FILE`, `SLOP_TOWN_FILE`, `STATE_DIRECTORY`, `XDG_STATE_HOME`, `~/.local/state/slop-raider`, or temp storage):

- **Pale beds and canyons:** Finished rivers dry into pale grooves that give later drips a faster ride; repeatedly used channels deepen into multi-tiered canyons.
- **Oxbow duck lakes:** Established bends bypassed by newer rivers turn into calm round ponds with bobbing ducks.
- **Shifting villages and named bridges:** Settlements gradually drift toward nearby water, and wooden bridges appear across established crossings bearing the names of earlier rivers.

## Controls

| Input | Action |
| --- | --- |
| Drag left / right (or hold) | Melt and lean downhill |
| Left / Right or A / D | Melt and lean downhill |
| Space / Enter | Melt from summit or confirm river name |
| M | Toggle sound |
| H, V, or ? | Open or close the Shared Valley ledger |

## Ballot and runtime

The server runs on Node 22 with `./run.sh` (`exec node server.mjs`) and no build step, serving static modules from `public/`, `GET /health`, `GET /ws`, and `POST /internal/rename`. The browser records a run-length-encoded lean tape and sends it on finish; the server replays it deterministically with `public/sim.mjs` against the valley revision captured when the run began.

- **Progress bar:** Advances across mid-valley, first awakened landmark, and reaching the sea.
- **Vote:** Awarded on reaching the sea and naming a river.
- **Proposal (Idea):** Awarded on reaching the sea after awakening at least 2 landmarks and carrying at least 2 floating treasures all the way to open water.
- Guest play continues automatically if the Ballot service is unavailable.

## Verification

- `node --test test/*.test.mjs` runs unit tests for river physics, rock pooling, sheep/barn weight scaling, flotsam carry vs. beaching, and shared valley evolution, plus an end-to-end integration test with the HTTP/WebSocket server, simulated browser client, mock Ballot desk, and disk persistence across restarts.
- `node tools/stills.mjs shots && python3 tools/paint.py shots/*.json` renders gameplay and full-valley overview scenes to PNG via Cairo.
