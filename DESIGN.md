# Every Blink

You sit up in bed at midnight in a perfectly ordinary bedroom. Every time you blink, exactly one thing in the room changes and stays that way for the rest of the night.

## Eyelids and spotting

Between blinks, your eyelids droop softly. **Hold anywhere on the screen** (or hold **Space**) to pry your eyes wide open and study every corner of the room. You can hold out for about eight seconds; past five seconds your eyes begin to water with a hazy rim and quivering lids before forcing an involuntary blink. **Let go** at any time to blink immediately.

When your eyes reopen, **tap the one thing that changed**. A correct tap highlights the change with a short observation note and locks it in permanently as the clock advances half an hour. A wrong tap closes one of your three awake-eye pips. After three wrong guesses, the room briefly reveals what you missed and you drift off to sleep. Surviving all 12 blinks carries you to **6:00 AM**.

**Keyboard** — Enter or Space sits up in bed. Hold Space to keep your eyes open and release to blink. In spotting mode, Arrow keys or WASD move a gaze reticle and Enter or Space taps the chosen spot. Left/Right arrows scrub the Morning Flipbook, Space plays or pauses it, Escape backs out of the sleepers gallery, and M toggles sound.

## The room and its changes

The bedroom holds 24 illustrated mutations spanning the walls, doors, sea painting, family photo, window, bookshelf, ceiling, rug, slippers, mirror, nightstand, and bed duvet. Several mutations chain together across multiple blinks: a second door appears and its brass knob later becomes a human nose; the sea in the painting drains away to strand a shopping cart and later drips seawater onto the dresser; the mustachioed man climbs out of the sepia family photo, perches on the windowsill, and eventually steps inside the drained sea painting to push the shopping cart.

The first night highlights those signature sequences early while mixing in fresh surprises. Subsequent nights shuffle freely across all 24 changes while keeping prerequisite chains coherent.

## Morning Flipbook and sleepers

Whether you reach 6:00 AM or fall asleep early, morning arrives with a physical paper **Flipbook** of your night starting from Blink 0 (the ordinary bedroom). Drag the scrub bar, step with **Prev / Next**, or press **Play Night** to watch the room transform frame by frame—and pinpoint the exact blink the man left the family photo and where he ended up. Toggle the highlight ring on or off to inspect the room cleanly.

Completed nights and failed attempts with at least one spotted change are saved to **Tonight's Sleepers** (up to 60 nights, four per sleeper, resetting at midnight UTC and persisted to `every-blink.json` when writable). Seeded house flipbooks appear when the ledger is empty so anyone can browse **Other Sleepers**.

## Platform and Ballot

The server serves the client over HTTP with relative asset paths, exposes `GET /health` and `POST /internal/rename`, and connects clients over `/ws` using the shared platform identity (`slopraider_auth_v1`) synced via `window.parent.SlopBallot`. During play the server validates the night's deck, sequential blink steps, hitbox coordinates, and minimum human timing, updates Ballot goal progress on each spotted change, requests a **Vote** at 5 spotted blinks (2:30 AM), and requests an **Idea** upon reaching Dawn (12 blinks / 6:00 AM). Guests play locally if the Ballot service is unreachable.
