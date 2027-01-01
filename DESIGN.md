# Deceptively Spacious

You have $120,000, one Saturday and The Little Fibbing Gazette. Six houses are for sale. Each has a lovely photograph taken from a very deliberate angle and a few sentences that are not quite lies.

## A Saturday

The paper shows six listings. Opening one gives two sentences about the house and one about the seller. All three are clues. "Price reduced. Price reduced. Price reduced." means the seller will go a long way below the asking price. "The price is the price." means they will not.

**Pull back the camera** spends one of three inspections. The camera zooms out from the agent's crop to the whole property, the golden light drains away, and you learn the truth, one drawback, one advantage and what a surveyor thinks it is worth.

**Make the offer** spends one of three offers, shared between all six houses. Each seller has a hidden lowest price and says yes to anything at or above it. A refusal tells you whether you were very close, some way off or nowhere near. When the offers run out you can still pay a full asking price, if you have it. You never have to inspect a house before buying it.

## The first year

The front of the house slides away and four seasons pass, about five seconds each. Every property has its own four events, with a bill or an unexpected advantage in each. Tapping skips to the next season.

The result adds the surveyor's value and the advantages, then takes off the bills and the price paid. You see the lowest price the seller would have taken, what the neighbours paid for the same house on one price line, and what the other five places really were. Each of those opens to show its buyers.

## The papers

There are 18 properties. Everyone gets the same six each day, changing at midnight UTC. Three papers in a row share no houses, then the set is shuffled again. Sentences, house fronts, sellers, values and prices vary from paper to paper. In each paper, two to four houses can turn a profit at the seller's lowest price. The plain, ordinary house is never overpriced by its seller's lowest price.

Older papers stay open for 60 days, one Saturday each, with their own neighbours.

## Neighbours and saving

A Saturday is stored as a short list of moves. The page keeps it in local storage and sends the whole list to the server, which replays it with the same rules. A new list only counts if it continues the one already stored, so a day cannot be restarted. Prices are sent only to someone who has bought a house in that paper. New purchases arrive live.

The server keeps up to 1,500 buyers per paper in `little-fibbing.json` in its state directory. Guests can play and see the street, but do not join it until they have an identity.

## Ballot

Living in a house for a year requests a vote. Being better off at the end of it also requests an idea. Progress has three steps: start looking, buy, finish the year. The platform handles cooldowns.

## Controls

Everything works by tapping or clicking. Arrow keys change the offer by $1,000, or $5,000 with Shift. Tab moves between buttons, Escape goes back and M turns sound on or off. The canvas has matching hidden buttons and a text version of each page for screen readers. With reduced motion set, the camera cuts instead of zooming.

## Files

- `public/gazette.mjs`: the properties, their sentences and events, the daily papers and the rules
- `public/scenes.mjs`, `public/scenes2.mjs`: the 18 drawings, including crops and seasons
- `public/brush.mjs`: drawing kit, people, house fronts and the cutaway
- `public/app.mjs`: screens, layout and input
- `server.mjs`, `socket.mjs`, `storage.mjs`: pages, sockets, purchases and ballot
- `tools/`: a stand-in browser. `shots.mjs` plays a Saturday and `sheet.mjs` lays out the properties; `paint.py` turns their output into PNGs
- `test/`: run with `node --test test/`
