# Slop Raider: loop it and it's yours

A live land grab for everybody on the site at once. Leave your patch, drag a tail around something and come home: everything inside the loop is yours. Land, coins, slimes, chests, rivals and the Slop King. If anybody touches your tail while you are out, you are splatted.

## Rules worth keeping

- One control (a direction) and one idea (the loop). New things should be something to loop, not a new button.
- Play starts at once: one island that never stops, with bots up to 12 blobs. Bots are always marked as such and leave when people come. At most 18 people share an island, then a second one opens.
- Your own tail never hurts you. A newcomer and their patch are safe for 5 seconds.
- A loop only fills what that very tail closed in, so nobody is swallowed by a loop elsewhere.
- Chests hold one of three things: Hot Sauce (faster, 9 s), a bubble (your tail can't be cut, 12 s) or a big splash of land.
- A volcano comes about once a minute: 5 seconds of smoke, then 40 seconds to loop it (looping the smoke counts, too). It rains ten splats of land for whoever does, about 1.5% of the island, near and far. Falling slop takes land from rivals, but never their last bit, never a newcomer's patch, and nobody gets splatted by it. Bots only go once it is up, so people have a head start.
- Coins only buy hats, and hats only look good.
- The star marks the biggest patch. Loop the Slop King for 60 coins and his crown. Until he whistles it back 35 seconds later, the wearer gets bows from their ducklings and extra attention from nearby bots. Splat the wearer to take the crown and 25 bonus coins on top of the usual 10. Transfers keep the original deadline and give no ballot credit. If the wearer leaves or has no surviving killer, the King keeps the crown for his return.

## Ballot

Own 5% of the island → Vote. Loop the Slop King → Idea. Both count only on the server's own islands, once per life. The platform keeps the cooldowns.

## How it fits together

- `public/world.mjs` rules, `public/bot.mjs` bots, `public/arena.mjs` one live island. No sockets in there, so the browser can run an island itself when the server is away (no rewards then).
- `hall.mjs` who is on which island, invite links, today's best (in memory, so it also starts again after a deploy). `server.mjs` HTTP, sockets and the platform.
- `public/link.mjs` the browser's copy. It walks ahead with the same `stride()` as the server.
- `public/look.mjs`, `view.mjs`, `hud.mjs` drawing, `public/app.mjs` everything else.

## Checking

- `node --test test/*.test.mjs`
- `node tools/crowd.mjs 120 60 30` puts 120 players and 60 watchers on the real server. Last time: nobody dropped, news every 65 ms (99% within 84 ms), a third of one core.
- `tools/page.mjs` runs the real app without a browser, and `tools/paint.py` paints what it drew with Cairo.
- On an island of bots a volcano is mostly looped 5 to 20 seconds after it rises, and hardly ever left to burp.
- Bots reach 5% after 47 s (median) and live for 36 s. They are not people: watch real first games before making anything harder.
