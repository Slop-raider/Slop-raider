// Everything that comes off the projector: films, title cards, the countdown, the
// credits, and the dust.
import { Pen, TAU, between, ease, go, hash, part } from './pen.mjs';
import { drawArtist } from './artist.mjs';

const CREAM = 0.93;
function border(p) {
  p.wash(0.03);
  p.box(22, 22, 596, 436, null, 10, 0.6, 3); p.box(32, 32, 576, 416, null, 6, 0.4, 1.5);
  for (const [x, y, sx, sy] of [[32, 32, 1, 1], [608, 32, -1, 1], [32, 448, 1, -1], [608, 448, -1, -1]]) p.at(x, y, 0, sx, sy, () => { p.bow(0, 0, 38, 0, Math.PI / 2, 0.6, 3); p.bow(14, 14, 16, 0, TAU, 0.5, 2.5); p.dot(14, 14, 5, 0.7); });
}
// What somebody "says". Used by the films as a shot.
export const card = (text, size = 42) => (p) => { border(p); p.words(text, 320, 240, size, CREAM, 470); };

export function drawFilm(p, film, t) {
  let shot = film.shots[0], i = 0;
  while (i < film.shots.length && film.shots[i][0] <= t) shot = film.shots[i++];
  if (t >= 28.3) { border(p); p.text('The End', 320, 232, 70, CREAM); p.line([230, 290, 410, 290], 0.5, 2.5); return; }
  shot[1](p, t);
  if (t > 27.6) { // the iris closes
    const [x, y] = film.iris || [320, 240], r = (1 - ease(part(t, 27.6, 28.25))) * 620;
    const c = p.c;
    c.beginPath(); c.arc(x, y, r + 700, 0, TAU); c.strokeStyle = p.css(0.02); c.lineWidth = 1400; c.stroke();
  }
}
export function drawLeader(p, t, len) {
  const n = Math.ceil(len - t), v = t % 1;
  p.wash(0.62);
  const c = p.c;
  c.beginPath(); c.moveTo(320, 240); c.arc(320, 240, 460, -Math.PI / 2, -Math.PI / 2 + v * TAU); c.closePath(); c.fillStyle = p.css(0.48); c.fill();
  p.line([0, 240, 640, 240], 0.15, 2.5); p.line([320, 0, 320, 480], 0.15, 2.5);
  p.dot(320, 240, 190, null, 0.95, 5); p.dot(320, 240, 168, null, 0.95, 5);
  p.text(String(Math.max(1, n)), 320, 252, 230, 0.05, { font: '700' });
}
// A person at their desk, as seen by a camera. `words` go underneath.
export function drawDeskShot(p, { look, motion, bow = 0, over = '', name = '', under = '' }, t) {
  p.sky(0.1, 0.3); p.glow(320, 190, 330, 0.95, 0.55);
  p.at(320, 238, 0, 0.98, 0.98, () => drawArtist(p, look, motion, t, { bow }));
  if (!name) return;
  p.box(-10, 372, 660, 120, 0.03, 0, null);
  p.line([60, 372, 580, 372], 0.55, 2);
  if (over) p.text(over, 320, 392, 19, 0.75, { font: 'italic 400' });
  p.text(name, 320, 421, 34, CREAM);
  if (under) p.text(under, 320, 453, 18, 0.75, { font: 'italic 400' });
}
export function drawTitle(p, film, t = 9) {
  border(p);
  p.fade(part(t, 0.1, 0.5), () => p.text('Tonight', 320, 112, 25, 0.7, { font: 'italic 400' }));
  p.fade(part(t, 0.5, 1), () => p.words(film.name, 320, 205, 53, CREAM, 500));
  p.line([320 - 120 * part(t, 0.9, 1.4), 296, 320 + 120 * part(t, 0.9, 1.4), 296], 0.5, 2.5);
  p.fade(part(t, 1.1, 1.6), () => p.words(film.line, 320, 350, 23, 0.8, 440, { font: 'italic 400' }));
}
export const CREDITS = 11, BIT = 8.6; // seconds; how much of the soundtrack is heard
export function drawCredits(p, film, t, artist) {
  if (t < 3) return drawTitle(p, film, t);
  drawDeskShot(p, { ...artist, bow: between(t, 9, 11.5) ? go(t, 9, 9.5, 0, 1) - go(t, 10.3, 10.8, 0, 1) : 0 }, t);
}

// Runs anything through the projector: clipped to the frame, a little unsteady, dusty.
export function project(c, x, y, w, tint, t, draw) {
  const s = w / 640, beat = Math.floor(t * 14), r = (n) => hash(beat, n, 5);
  c.save();
  c.beginPath(); c.rect(x, y, w, w * 0.75); c.clip();
  c.translate(x, y); c.scale(s, s);
  c.save();
  c.translate(320 + (r(1) - 0.5) * 1.6, 240 + (r(2) - 0.5) * 2.2); c.scale(1.012, 1.012); c.translate(-320, -240);
  const p = new Pen(c, tint);
  draw(p);
  c.restore();
  c.fillStyle = `rgba(0,0,0,${(r(3) * 0.075).toFixed(3)})`; c.fillRect(0, 0, 640, 480);
  c.lineCap = 'round';
  for (let n = 0; n < 5; n++) if (r(n + 10) < 0.5) { c.fillStyle = r(n + 20) < 0.5 ? 'rgba(255,250,235,.55)' : 'rgba(10,5,5,.5)'; c.fillRect(r(n + 30) * 640, r(n + 40) * 480, 1 + r(n + 50) * 3.5, 1 + r(n + 60) * 3.5); }
  const scratch = hash(Math.floor(t / 1.7), 9);
  if (scratch < 0.5) { c.fillStyle = 'rgba(255,250,235,.16)'; c.fillRect(80 + scratch * 900 + r(7) * 3, 0, 1.4, 480); }
  const v = c.createRadialGradient(320, 240, 210, 320, 240, 430);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.38)');
  c.fillStyle = v; c.fillRect(0, 0, 640, 480);
  c.restore();
}
