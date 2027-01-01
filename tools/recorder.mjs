// A stand-in Canvas 2D context that writes down what it is asked to draw.
// tools/paint.py turns the notes into a PNG; the tests use it to drive the client.
const PLAIN = ['setTransform', 'translate', 'rotate', 'scale', 'beginPath', 'closePath', 'moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo', 'rect', 'arc', 'ellipse', 'fill', 'stroke', 'clip', 'fillRect', 'strokeRect', 'clearRect', 'fillText', 'strokeText', 'setLineDash', 'drawImage'];

export function recorder({ keep = true } = {}) {
  const ops = [], stack = [], ctx = { ops };
  const state = { fillStyle: '#000000', strokeStyle: '#000000', globalAlpha: 1, lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', font: '700 12px sans-serif', textAlign: 'left', textBaseline: 'alphabetic' };
  const note = (op) => { if (keep) ops.push(op); };
  const gradient = (kind) => (...args) => { const g = { kind, args, stops: [] }; g.addColorStop = (s, c) => g.stops.push([s, c]); return g; };
  ctx.createLinearGradient = gradient('linear');
  ctx.createRadialGradient = gradient('radial');
  ctx.measureText = (t) => ({ width: String(t).length * parseFloat(/([\d.]+)px/.exec(state.font)?.[1] || 12) * (/serif/.test(state.font) && /700/.test(state.font) ? 0.69 : 0.58) });
  ctx.getImageData = (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4).fill(128) });
  for (const k of Object.keys(state)) Object.defineProperty(ctx, k, { get: () => state[k], set: (v) => { if (v === undefined || (typeof v === 'number' && !Number.isFinite(v))) throw Error(k + ' set to ' + v); state[k] = v; note([k, v]); } });
  for (const fn of PLAIN) {
    ctx[fn] = (...args) => {
      for (const a of args) if (typeof a === 'number' && !Number.isFinite(a)) throw Error(fn + ' got ' + a);
      note([fn, ...args]);
    };
  }
  ctx.save = () => { stack.push({ ...state }); note(['save']); };
  ctx.restore = () => { if (!stack.length) throw Error('restore without save'); Object.assign(state, stack.pop()); note(['restore']); };
  ctx.depth = () => stack.length;
  return ctx;
}
