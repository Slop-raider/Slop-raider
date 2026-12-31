// Puts a painting on screen: draws any rectangle of it, and keeps finished tiles
// so that sliding around five thousand units of brushwork stays smooth.
import { Pen, drawThing } from './props.mjs';

export function drawRegion(ctx, scene, x0, y0, x1, y1, fine = true) {
  const view = [x0, y0, x1, y1], pen = new Pen(ctx, fine);
  for (const o of scene.things) {
    const b = o.box;
    if (b[2] + 14 < x0 || b[0] - 14 > x1 || b[3] + 14 < y0 || b[1] - 14 > y1) continue;
    drawThing(pen, o, view);
  }
}

const PX = 512, LOW = -3;
export const newCanvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

export class Easel {
  constructor(scene, { canvas = newCanvas, most = 110 } = {}) {
    Object.assign(this, { scene, canvas, most, tiles: new Map(), free: [], age: 0, base: [] });
    // The whole picture, small: painted first, and shown wherever a sharp tile is missing.
    const n = PX / 2 ** LOW;
    for (let k = 0; k * n < scene.h; k++) for (let i = 0; i * n < scene.w; i++) this.base.push([LOW, i, k, -1]);
  }
  key(l, i, k) { return (l - LOW) * 1e6 + i * 1e3 + k; }
  get ready() { return this.base.every(([l, i, k]) => this.tiles.has(this.key(l, i, k))); }

  paint(l, i, k) {
    const scale = 2 ** l, size = PX / scale;
    if (this.tiles.size >= this.most) {
      let old = null, oldId;
      for (const [id, t] of this.tiles) if (!t.keep && t.used < this.age - 1 && (!old || t.used < old.used)) { old = t; oldId = id; }
      if (old) { this.tiles.delete(oldId); this.free.push(old.el); }
    }
    const el = this.free.pop() || this.canvas(PX, PX), ctx = el.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#d8cdb8';
    ctx.fillRect(0, 0, PX, PX);
    ctx.setTransform(scale, 0, 0, scale, -i * PX, -k * PX);
    drawRegion(ctx, this.scene, i * size, k * size, (i + 1) * size, (k + 1) * size, scale > 0.3);
    this.tiles.set(this.key(l, i, k), { el, used: this.age, keep: l === LOW });
  }

  // cam: {x, y, z} is the middle of the view and the zoom in screen pixels per unit.
  // Returns how many tiles are still waiting for paint.
  draw(ctx, cam, w, h, dpr, budget = 7) {
    const until = performance.now() + budget, eff = cam.z * dpr;
    const best = Math.max(LOW, Math.min(1, Math.ceil(Math.log2(eff) - 0.4)));
    const x0 = cam.x - w / 2 / cam.z, y0 = cam.y - h / 2 / cam.z, x1 = x0 + w / cam.z, y1 = y0 + h / cam.z;
    const todo = this.base.filter(([l, i, k]) => !this.tiles.has(this.key(l, i, k)));
    this.age++;
    for (let l = LOW; l <= best; l++) {
      const size = PX / 2 ** l;
      for (let k = Math.max(0, Math.floor(y0 / size)); k * size < Math.min(this.scene.h, y1); k++) {
        for (let i = Math.max(0, Math.floor(x0 / size)); i * size < Math.min(this.scene.w, x1); i++) {
          const t = this.tiles.get(this.key(l, i, k));
          if (!t) { if (l === best && l !== LOW) todo.push([l, i, k, Math.hypot((i + 0.5) * size - cam.x, (k + 0.5) * size - cam.y)]); continue; }
          if (l === best || l === LOW) t.used = this.age;
          const a = Math.floor((i * size - x0) * eff), b = Math.floor((k * size - y0) * eff);
          ctx.drawImage(t.el, a, b, Math.ceil(((i + 1) * size - x0) * eff) - a, Math.ceil(((k + 1) * size - y0) * eff) - b);
        }
      }
    }
    todo.sort((a, b) => a[3] - b[3]);
    let done = 0;
    for (const [l, i, k] of todo) { this.paint(l, i, k); done++; if (performance.now() > until) break; }
    return todo.length - done;
  }
}
