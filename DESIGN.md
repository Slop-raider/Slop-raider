# Ticktown

You’re the clock in a little town square. It’s 8:59 AM and someone needs your help. The town waits for your first touch. Left to itself after that, it takes about two minutes to reach midnight.

## Playing the clock

Drag around the dial in either direction. A full turn of the red hand moves the town one hour. Drag the sun sideways to cover several hours at once. Light follows on a spring, so the shadows can swing past you. The clock winds back as far as 6 AM.

Release to let time run. Hold still on the dial to freeze the minute. The barber keeps cutting and the ice cream can still melt. Tap **Chime** to make everyone look up. Ring within six town minutes of the hour and the mayor goes into the fountain.

The wish panel shows the next clue. Tapping the panel opens help. The book opens the town chronicle. Both pause the day. The speaker toggles sound. The music box follows the clock forward and backward, with a tick every three town minutes.

| Keys | Action |
| --- | --- |
| Left and Right | Wind backward and forward |
| Down | Freeze the clock |
| Space | Chime |
| H or ? | Help |
| B | Chronicle |
| M | Sound |
| Enter after success | Advance to midnight |

## Three wishes

The wishes rotate with the town’s day number. The characters with thought bubbles are the ones to watch.

1. **Love at first toot.** Chime from 10:00 through 10:24 AM to keep the postman at the fountain. The tuba player arrives at 10:35. Going back before 10 cancels his wait.
2. **The bakery thief.** Ring from 12:10 through 12:39 PM to snag the thief’s coat. Wind back past noon to shut the window before he gets loose at 1 PM.
3. **Two spoons, one sundae.** Hold still for two real seconds from 2:15 through 2:44 PM. Wind ahead to Grandma’s arrival at 3:15 PM before the cone melts four real seconds later.

Missed a chance? Wind back and try again. A wish stays granted once it succeeds. **Midnight** on the wish panel then lets you finish early.

## Trust and trouble

Five hearts represent 100 trust. Winding backward costs about three times as much as winding forward. Chiming costs five points. Holding still starts costing trust after one second. At zero, a repairman climbs a ladder for 18 seconds. Between noon and 1 PM he climbs back down for lunch at half speed. If he reaches the top first, the clock gets replaced and the day ends without a chronicle entry.

There are two optional pranks. Hold the dial still for four seconds straight to leave the barber’s customer bald. Ring on the hour to dunk the mayor. They count even if they happen before the wish comes true.

## The next morning

At midnight the town records a page whether the wish succeeded or failed. The postman and musician can share a noisy home, the thief can go to work for the baker, and Grandma can open a sundae stand. An overworked barber brings a wig shop to town.

People who play at the same time run independent clocks. Their pages enter the shared book in finishing order. The server keeps the latest 1,000 pages and the lasting changes to the square in `town.json`. The save location comes from `SLOP_TOWN_FILE`, the service state directory, user state storage or temporary storage. The browser keeps a tape of the current day’s inputs to replay after a lost connection while the tab remains open.

## Ballot

The server plays back the inputs with the same clock simulation as the browser. The progress bar tracks the first wish step, the completed wish and midnight. Finishing with a granted wish earns a vote. Finishing with the wish and both pranks also earns a proposal. Platform cooldowns apply. Guest play works when the ballot service is unavailable.

## Runtime and checks

The game uses Node 22, Canvas 2D and Web Audio. `./run.sh` starts the foreground server with no build step. `/health` reports the number of connected players. The browser loads relative modules and connects to `/ws` for the town and the ballot bridge.

`node --test test/*.test.mjs` covers the wishes, clock, repairman, server replay, HTTP routes, WebSocket frames, controls, ballot integration and persistence. The integration test connects the actual handlers to an in-memory transport, a simulated browser and a mock ballot service.

`node tools/stills.mjs shots` records sample scenes. `python3 tools/paint.py shots/*.json` renders them to PNG with Cairo.
