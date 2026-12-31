// What's lying around the camp. Every object is a set of outlines in a box from -1 to 1,
// so the same shape can be held by the fire and thrown on the sheet.

// "M0 0 L1 0 Q.. C.. Z" with absolute numbers, flattened to points.
export function path(d) {
  const out = [];
  let line = null, x = 0, y = 0;
  for (const [, k, rest] of d.matchAll(/([MLQCZ])([^MLQCZ]*)/g)) {
    const n = (rest.match(/-?(?:\d*\.\d+|\d+)/g) || []).map(Number);
    if (k === 'M') out.push(line = [[x = n[0], y = n[1]]]);
    if (k === 'L') for (let i = 0; i < n.length; i += 2) line.push([x = n[i], y = n[i + 1]]);
    if (k === 'Q') for (let i = 0; i < n.length; i += 4) {
      const [a, b, c, e] = n.slice(i, i + 4);
      for (let s = 1; s <= 7; s++) { const t = s / 7, u = 1 - t; line.push([u * u * x + 2 * u * t * a + t * t * c, u * u * y + 2 * u * t * b + t * t * e]); }
      x = c; y = e;
    }
    if (k === 'C') for (let i = 0; i < n.length; i += 6) {
      const [a, b, c, e, f, g] = n.slice(i, i + 6);
      for (let s = 1; s <= 10; s++) { const t = s / 10, u = 1 - t, p = u * u * u, q = 3 * u * u * t, r = 3 * u * t * t, w = t * t * t; line.push([p * x + q * a + r * c + w * f, p * y + q * b + r * e + w * g]); }
      x = f; y = g;
    }
  }
  return out;
}
export function round(x, y, rx, ry = rx, n = 18) {
  return Array.from({ length: n }, (_, i) => [x + rx * Math.cos(i / n * 2 * Math.PI), y + ry * Math.sin(i / n * 2 * Math.PI)]);
}
// A bendy stick through the points, getting thicker or thinner on the way.
export function stick(points, w0, w1 = w0) {
  const l = [], r = [];
  points.forEach(([x, y], i) => {
    const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, w = w0 + (w1 - w0) * i / (points.length - 1);
    l.push([x - dy / n * w, y + dx / n * w]); r.push([x + dy / n * w, y - dx / n * w]);
  });
  return [...l, ...r.reverse()];
}
const finger = (x, y, X, Y, w) => [stick([[x, y], [X, Y]], w * 1.05, w * .92), round(X, Y, w * .95, w * .95, 12)];
const area = (p) => p.reduce((s, [x, y], i) => { const [X, Y] = p[(i + 1) % p.length]; return s + x * Y - X * y; }, 0) / 2;
// Solid pieces all turn one way and holes the other, so a plain fill joins them up.
const wind = (p, way) => (Math.sign(area(p)) === way ? p : [...p].reverse());

function cone() {
  const l = [], r = [];
  for (let i = 0; i < 9; i++) {
    const t = i / 8, y = -.78 + t * 1.42, w = .16 + .5 * Math.sin(Math.PI * (.12 + t * .74));
    l.push([-w * .8, y - .02], [-w - .1, y + .13]); r.push([w * .8, y - .02], [w + .1, y + .13]);
  }
  return [[0, -.95], ...r, [.12, .82], [-.12, .82], ...l.reverse()];
}
const sieve = [];
for (const [y, n, w] of [[-.08, 7, .72], [.14, 6, .6], [.36, 5, .44], [.55, 3, .22]]) for (let i = 0; i < n; i++) sieve.push(round(-w + 2 * w * i / (n - 1), y, .062, .068, 10));

const kinds = {
  fork: { name: 'a fork', color: '#aeb9c4', solid: [stick([[0, -.05], [0, .5], [0, .95]], .055, .1), round(0, .94, .1), ...path('M-.36 -.45 L.36 -.45 Q.38 -.1 .06 .04 L-.06 .04 Q-.38 -.1 -.36 -.45 Z'), ...[-.3, -.1, .1, .3].map((x) => stick([[x, -.4], [x * 1.04, -.99]], .062, .03))], marks: [['#f4eede', .025, [[0, .15], [0, .85]]]] },
  glove: { name: 'a glove', color: '#b4543f', solid: [...path('M-.38 .05 Q-.42 -.2 -.34 -.26 L.36 -.26 Q.44 0 .32 .5 L-.3 .5 Q-.36 .3 -.38 .05 Z'), ...finger(-.27, -.15, -.38, -.68, .1), ...finger(-.07, -.2, -.1, -.86, .1), ...finger(.13, -.2, .16, -.83, .1), ...finger(.3, -.15, .4, -.64, .09), ...finger(-.28, .28, -.72, -.1, .11), ...path('M-.38 .5 L.4 .5 L.44 .92 L-.42 .92 Z')], marks: [['#eab27a', .05, [[-.38, .62], [.41, .62]]], ['#eab27a', .05, [[-.39, .78], [.42, .78]]]] },
  pinecone: { name: 'a pinecone', color: '#8a5a38', solid: [cone(), stick([[0, .75], [.06, .98]], .06, .05)], marks: [-.5, -.24, .02, .28, .52].map((y) => ['#c98f55', .03, [[-.42 + Math.abs(y) * .2, y], [-.2, y + .1], [0, y], [.2, y + .1], [.42 - Math.abs(y) * .2, y]]]) },
  colander: { name: 'a colander', color: '#7fa3a0', solid: [...path('M-.84 -.3 L.84 -.3 C.84 .3 .5 .74 .2 .76 L-.2 .76 C-.5 .74 -.84 .3 -.84 -.3 Z M-.92 -.42 L.92 -.42 L.92 -.28 L-.92 -.28 Z M-.28 .72 L.28 .72 L.34 .9 L-.34 .9 Z'), round(-.9, -.22, .16, .16, 14), round(.9, -.22, .16, .16, 14)], holes: [...sieve, round(-.95, -.16, .07, .07, 10), round(.95, -.16, .07, .07, 10)], marks: [['#d8ece4', .035, [[-.86, -.36], [.86, -.36]]]] },
  boot: { name: 'a boot', color: '#c29a35', solid: [...path('M-.52 -.95 L.12 -.92 L.14 .1 Q.2 .3 .5 .34 Q.94 .4 .92 .72 L-.5 .72 Q-.56 .2 -.52 -.95 Z M-.54 .66 L.96 .66 L.95 .86 L.02 .86 L-.02 .78 L-.12 .78 L-.14 .92 L-.54 .92 Z')], marks: [['#f0d780', .05, [[-.5, -.78], [.12, -.76]]], ['#7c5c1e', .05, [[-.5, .68], [.92, .68]]]] },
  umbrella: { name: 'a bent umbrella', color: '#56649a', solid: [...path('M-.96 .02 C-.9 -.6 -.45 -.9 0 -.92 C.3 -.9 .52 -.78 .62 -.62 L.98 -.86 L.9 -.42 L.99 -.1 Q.74 -.24 .56 -.02 Q.32 -.22 .06 -.02 Q-.2 -.2 -.44 .0 Q-.7 -.18 -.96 .02 Z'), stick([[0, -1], [.02, -.3], [.02, .3], [.08, .72]], .035), stick([[.08, .7], [.06, .88], [-.06, .97], [-.2, .92], [-.24, .76]], .05), stick([[.5, -.1], [.7, .1], [.66, .3]], .025, .012)], marks: [['#93a5d8', .025, [[0, -.9], [-.3, -.5], [-.44, -.02]]], ['#93a5d8', .025, [[0, -.9], [.1, -.4], [.06, -.04]]], ['#93a5d8', .025, [[.62, -.6], [.6, -.3], [.56, -.04]]]] },
  kettle: { name: 'a kettle', color: '#5d7488', solid: [...path('M-.5 -.18 C-.75 .2 -.72 .8 -.5 .86 L.42 .86 C.64 .8 .66 .2 .42 -.18 Z M-.3 -.12 Q-.04 -.4 .22 -.12 Z M.45 .5 C.75 .4 .62 -.05 .98 -.24 L.8 -.34 C.5 -.2 .55 .1 .36 .16 Z'), round(-.04, -.33, .09), stick(path('M-.52 -.02 C-.7 -1.1 .62 -1.1 .44 -.02')[0], .055)], marks: [['#a9c0ca', .04, [[-.52, .1], [-.58, .4], [-.52, .68]]]] },
  branch: { name: 'a branch', color: '#7b6147', solid: [stick([[.05, 1], [-.04, .5], [.04, .1], [-.06, -.3]], .11, .07), stick([[.02, .2], [.3, -.05], [.42, -.4], [.72, -.66]], .065, .025), stick([[.4, -.32], [.3, -.62], [.42, -.95]], .045, .015), stick([[-.05, -.25], [-.34, -.5], [-.42, -.92]], .065, .015), stick([[-.3, -.46], [-.62, -.52], [-.88, -.8]], .04, .015), stick([[-.05, -.28], [.04, -.6], [-.06, -.92]], .055, .015), stick([[-.02, .52], [-.34, .3], [-.62, .28]], .05, .015), stick([[.52, -.5], [.82, -.42], [.98, -.5]], .03, .012)], marks: [['#b79268', .03, [[.02, .9], [-.03, .5], [.03, .12]]]] },
  shears: { name: 'garden shears', color: '#7d9358', solid: [stick([[-.36, .5], [0, .02], [.2, -.4], [.3, -.98]], .07, .015), stick([[.36, .5], [0, .02], [-.2, -.4], [-.3, -.98]], .07, .015), ...path('M-.05 .05 L.24 -.42 L.32 -.98 L.02 -.35 Z M.05 .05 L-.24 -.42 L-.32 -.98 L-.02 -.35 Z'), round(-.42, .68, .26, .3), round(.42, .68, .26, .3), round(0, 0, .1)], holes: [round(-.42, .68, .14, .18, 14), round(.42, .68, .14, .18, 14)], marks: [['#e0e8d0', .025, [[.04, -.3], [.28, -.88]]], ['#e0e8d0', .025, [[-.04, -.3], [-.28, -.88]]]] },
  banjo: { name: 'a banjo', color: '#c98a4a', solid: [round(0, .5, .46, .46, 28), stick([[0, .3], [0, -.7]], .065), ...path('M-.09 -.62 L.09 -.62 L.14 -.98 L-.14 -.98 Z'), ...[[-.72, 1], [-.88, 1], [-.72, -1], [-.88, -1]].map(([y, s]) => stick([[0, y], [s * .24, y]], .03, .045))], marks: [['#f3e4c2', .5, [[-.09, .5], [.09, .5]]], ['#5c3a1c', .02, [[-.03, -.6], [-.03, .74]]], ['#5c3a1c', .02, [[.03, -.6], [.03, .74]]], ['#5c3a1c', .05, [[-.12, .72], [.12, .72]]]] },
};
export const PROPS = Object.keys(kinds);
export const props = Object.fromEntries(Object.entries(kinds).map(([id, k]) => {
  const outline = [...k.solid.map((p) => wind(p, 1)), ...(k.holes || []).map((p) => wind(p, -1))];
  const xs = k.solid.flat().map((p) => p[0]), ys = k.solid.flat().map((p) => p[1]);
  return [id, { id, name: k.name, color: k.color, marks: k.marks, outline, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }];
}));
export const listed = (ids) => { const n = ids.map((id) => props[id].name); return n.slice(0, -1).join(', ') + ' and ' + n.at(-1); };
