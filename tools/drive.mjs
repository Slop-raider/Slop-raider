// Shared by tools/play.mjs and the server test.
import { BOTS } from './bots.mjs';

// Steers with a finger the way the sensible bot would, and praises now and then.
export async function drive(page, probe, each = () => {}) {
  const w = probe.world, t0 = w.t;
  let down = false, n = 0;
  while (w.phase === 'walk') {
    const v = BOTS.sensible(w), on = Math.hypot(v.x, v.y) > 0.05;
    if (++n % 40 === 0) { if (down) page.finger('up', 0, 0); down = false; page.tap(200, 200); }
    if (on && !down) { page.finger('down', 200, 300); down = true; }
    if (on) page.finger('move', 200 + v.x * 74, 300 + v.y * 74 * 0.7); else if (down) { page.finger('up', 200, 300); down = false; }
    await page.pump(6);
    await each(w.t - t0);
  }
  if (down) page.finger('up', 200, 300);
  await page.until(() => page.button('Choose his present'), 9000, 'the photo');
}
