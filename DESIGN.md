# Hidden in the Picture

One enormous, busy painting that everybody shares. You are a small, blank, white creature. You paint yourself until you disappear into it, and then you go looking for everyone else who did the same.

## Hiding

- **Place.** Drag yourself anywhere, pick one of five poses (stand, curl up, stretch, hang, lie flat; tap a pose again to flip it), and tap "I am *a sheep*" to choose what you claim to be from the things around you.
- **Paint, 60 seconds.** Touch the picture to pick up a colour; touch yourself to paint. There is a brush in three sizes, a dunk that covers all of you, and stamps: stripes, bricks, wool, half a teapot, leaf, dots. The stamps use the same drawing code as the scenery, so they match it. Undo steps back; holding Peek shows what is behind you.
- **Freeze.** You stay there after you close the game, and through server restarts. One hiding place per person per painting. You can come out and hide again.
- Someone who is looking at the spot when you freeze is only told about you once they look away (or after a minute), so nobody sees you pop into place.

## Looking

- Drag, pinch, scroll or use the arrow keys. Tapping while far out zooms in instead of spending a tap.
- **Five taps a round**, then 25 seconds of rest. The server counts them, so reloading doesn't refill them.
- Find somebody and they laugh, shake off their paint and run away: "PIP hid as a baguette for 3 days." Everybody in the picture sees it.
- Tap something with a face and it gives you a half-lidded, disappointed stare. Other things are simply named.
- **The giveaway:** eyes are closed and nearly invisible, but they open for about half a second now and then. Every 32 seconds or so at first, every 6 after eight days. After three days hiders also get the giggles. Blinks are worked out from the clock, so everyone sees the same one.

## While you were away

The server notes who had you in view, who tapped within a few centimetres and who found you. If you are online you are told live ("ANN is staring right at you. Don't breathe."). If not, a replay plays when you return: magnifying glasses sliding past, fingers poking beside you while your eyes follow them, and the one that got you.

## Paintings and the museum

- Five themes take turns: market, harbour, messy kitchen, night trains, jungle. A fresh one, with a new layout, hangs every seven days.
- Last week's painting stays up one more week. It can be searched but not hidden in, so the longest possible stay is 14 days. Whoever is still in it when it comes down is recorded as never found.
- The museum shows the 18 longest hiders in golden frames, exactly as they were painted, with the piece of painting they hid in.

## Bots

When fewer than six people are hiding in the current painting, up to five museum bots join. They wear a paper BOT tag, paint themselves hastily, blink often and are counted separately on screen. Finding one never earns a vote.

## Votes and ideas

- **Find a real person → vote** (`grant-vote`, reason `found_person`).
- **Stay hidden while ten different people search the picture → idea** (`grant-proposal`, reason `stayed_hidden`). Somebody has searched once they spend a tap in your painting. Only players known to the platform count. Progress is reported as "Searchers fooled".
- An idea the platform won't grant yet, because of its cooldown, is kept and asked for again the next time that player connects.
- If the platform is unreachable you play as a guest and the server keeps retrying. If the game server is unreachable the browser runs a private practice picture; what you painted there is sent in when the server returns, if the same painting is still up.

## How it is made

Plain Node 22 and Canvas 2D, no packages and no image files.

| File | What it does |
|---|---|
| `public/brush.mjs` | Wobbly shapes, brush dabs, and the patterns shared by scenery and body paint |
| `public/props.mjs`, `props2.mjs` | Over 100 kinds of things and how each is painted |
| `public/scenes.mjs` | The five layouts. A theme and a seed always give the same list of things, on server and client |
| `public/easel.mjs` | Draws any rectangle of a painting; caches 512 px tiles at five zoom levels |
| `public/body.mjs` | Poses, hit testing, checking and drawing paint, eyes, blink timing |
| `public/gallery.mjs` | All the rules. The server runs one; the browser runs its own for practice |
| `public/actors.mjs`, `replay.mjs`, `sound.mjs` | Runners, stares, labels; the replay; synthesised sound |
| `public/link.mjs`, `app.mjs`, `index.html` | Connection and shared identity; camera, brush and buttons |
| `server.mjs`, `socket.mjs`, `storage.mjs` | HTTP, WebSocket, ballot calls, and the saved gallery |

Paint travels and is stored as a short list of strokes and stamps (at most 220), not as an image. Browsers get a hider's position and paint, because they have to draw them, but not the name or what they claim to be until they are found.

The gallery is saved as `hidden-in-the-picture.json` in `$STATE_DIRECTORY`, `$XDG_STATE_HOME/slop-raider`, `~/.local/state/slop-raider` or the temp directory, whichever is usable first. `SLOP_GALLERY_FILE` overrides that.

## Checking

- `node --test test/*.test.mjs` covers the paintings, the rules, and the real server with the real client running in a small stand-in browser (`tools/fakedom.mjs`).
- `node tools/shots.mjs OUT` draws the paintings and `node tools/play.mjs OUT [phone] [replay]` plays the client; `python3 tools/paint.py OUT/*.json` turns either into PNGs. These show the canvas only, not the HTML buttons on top of it.
