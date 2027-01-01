// The page on its own: no platform, no server, a keyboard and a mouse.
import test from 'node:test';
import assert from 'node:assert/strict';
import { openPage } from '../tools/fakedom.mjs';
import { recorder } from '../tools/recorder.mjs';
import { edition, homes } from '../public/gazette.mjs';
import { scenes, show, inside } from '../public/scenes.mjs';

test('every property draws in every season, whatever its front', () => {
  for (const k of Object.keys(scenes)) {
    const g = recorder({ keep: false });
    for (const look of [0, 1, 2]) show(g, k, { look }, scenes[k].crop, 0, 0, 300, 200);
    for (let s = 0; s < 4; s++) for (const p of [0, .2, .5, .8, 1]) show(g, k, { look: s, t: s * 3 + p * 5, cut: p, live: true, s, p, good: homes[k].year[s][1] > 0, you: {} }, inside(scenes[k].live, 390, 440), 0, 0, 390, 440);
    assert.equal(g.depth(), 0, k);
  }
});

test('a guest buys a house with mouse and keyboard, and it is still there tomorrow', async (t) => {
  let time = 0;
  t.mock.method(performance, 'now', () => time);
  t.mock.method(Date, 'now', () => Date.UTC(2027, 0, 1, 9));
  globalThis.TESTING = true;
  globalThis.WebSocket = class {}; // never connects
  const page = openPage({ width: 1200, height: 780, keep: true });
  await import('../public/app.mjs');
  const pump = async (ms = 20) => { time += ms; await page.pump(); assert.equal(page.el('c').getContext().depth(), 0); };
  const key = (k, more) => page.listeners.keydown[0]({ key: k, preventDefault() {}, ...more });
  const L = edition(1).listings;
  await pump();
  page.tap(200, 180); await pump(); // the top left photograph
  assert.match(page.el('page').textContent, new RegExp(L[0].title));
  const offered = () => Number(/Offer \$(\d+),000/.exec(page.button('Offer $').textContent)[1]);
  await pump(); const was = offered(); key('ArrowRight'); await pump(); assert.equal(offered(), was + 1); key('ArrowLeft', { shiftKey: true }); await pump(); assert.equal(offered(), was - 4);
  page.drag([[300, 620], [56, 620]]); await pump(); assert.ok(offered() < L[0].asking / 2, 'the slider reaches the bottom');
  key('Escape'); await pump(); assert.ok(page.button(L[3].title));
  for (const i of [0, 1, 2]) { page.button(L[i].title).click(); await pump(); page.button('Pull back').click(); await pump(6000); await pump(); page.button('Back to the listing').click(); await pump(); page.button('The paper').click(); await pump(); }
  page.button(L[3].title).click(); await pump(); assert.ok(page.button('No inspections left').disabled);
  for (let i = 0; i < 3; i++) { page.drag([[300, 620], [50, 620]]); await pump(); page.button('Offer $').click(); await pump(2500); await pump(); page.button('Back to the listing').click(); await pump(); }
  page.button('Pay the asking price').click(); await pump(2500); await pump(); page.button('Move in').click(); await pump();
  for (let i = 0; i < 5; i++) { (page.button('Skip to the next') || page.button('Finish the year'))?.click(); await pump(30); }
  await pump(); assert.match(page.el('page').textContent, /You are the whole street/);
  const { logs } = JSON.parse(page.store.get('deceptively_spacious_v1'));
  assert.equal(logs[1].length, 8); assert.deepEqual(logs[1].at(-1), ['year']);
  page.button('sound').click(); assert.equal(page.store.get('fibbing_mute'), 'yes');
});
