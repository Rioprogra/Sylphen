// Mapa de México pintado: el país en ocre sobre un fondo neutro (sin inventar costas vecinas),
// Chihuahua repintado en terracota y la Sierra Tarahumara al suroeste del estado.
// Datos del contorno: @svg-maps/mexico (CC BY 4.0), ver CREDITS.
import { Ref, paintRef } from '../engine/plate.js';
import { P, lin, rad, hash, fbm } from './common.js';
import { MX } from '../data/mexico.js';

export const MW = 2400, MH = 1350, MS = 2.6, MOX = 170, MOY = 30;
export const toPlate = (x, y) => [MOX + x * MS, MOY + y * MS];
// Sierra Tarahumara: suroeste de Chihuahua, a lo largo de la Sierra Madre Occidental (NNO-SSE)
export const SIERRA = { x: 272, y: 152, rx: 26, ry: 52, rot: -.35 };
export const CHH_C = toPlate(300, 118);

const path = id => { const p = new Path2D(MX.locations.find(l => l.id === id).path); return p; };

function fillPath(R, p2d, fill, props) {
  // Ref.fill takes a path builder; Path2D can't be appended to the current path, so draw it via transform + fill(Path2D)
  const k = R._id(props), c = R.ctx, d = R.idc;
  for (const [x, style] of [[c, typeof fill === 'function' ? fill(c) : fill], [d, R._idStyle(k)]]) {
    x.save(); x.translate(MOX, MOY); x.scale(MS, MS); x.fillStyle = style; x.fill(p2d); x.restore();
  }
  return k;
}

export function buildMap() {
  const R = new Ref(MW, MH, 1);
  R.fill(P([[0, 0], [MW, 0], [MW, MH], [0, MH]]), rad(MW * .45, MH * .45, 100, 1500, [[0, '#4a5a6a'], [.6, '#36424f'], [1, '#232b35']]), { dir: -8, fallback: -8, group: 'bg', maxR: 44, detail: 2, jit: .05 });
  for (const l of MX.locations) {
    if (l.id === 'chh') continue;
    fillPath(R, new Path2D(l.path), lin(0, 0, 0, 500, [[0, '#d6b27c'], [.6, '#c89a62'], [1, '#b8864e']]), { dir: 'edge', fallback: 30, group: 'mx', maxR: 18, detail: 1.2, jit: .07 });
  }
  // Chihuahua in the same ochre in the base plate (the accent is a separate layer that paints over it)
  fillPath(R, path('chh'), lin(0, 0, 0, 500, [[0, '#d6b27c'], [1, '#c89a62']]), { dir: 'edge', fallback: 30, group: 'mx', maxR: 18, detail: 1.2, jit: .07 });
  const base = paintRef(R, { R: [44, 22, 11, 5, 2.6], T: 11, seed: 31 });
  // accent: Chihuahua repainted in terracotta
  const A = new Ref(MW, MH, 1);
  fillPath(A, path('chh'), lin(0, 100, 0, 560, [[0, '#d0703e'], [1, '#b0502e']]), { dir: 'edge', fallback: 60, group: 'chh', maxR: 16, detail: .8, jit: .08 });
  const [cx, cy] = CHH_C;
  const acc = paintRef(A, { R: [16, 8, 4, 2.2], T: 9, seed: 32, app: (x, y, lv) => Math.hypot(x - cx, y - cy) / 700 + lv * .04 });
  // the sierra: green-brown ranges, small peaks with a lit side, clipped to Chihuahua
  const S = new Ref(MW, MH, 1);
  const c = S.ctx, d = S.idc, k = S._id({ dir: 'edge', fallback: 70, group: 'sie', maxR: 8, detail: .6, jit: .08 });
  for (const x of [c, d]) { x.save(); x.translate(MOX, MOY); x.scale(MS, MS); x.clip(path('chh')); x.beginPath(); for (let i = 0; i <= 64; i++) { const a = i / 64 * 6.283, r = 1 + (fbm(a * 1.6, 7) - .5) * .55, ex = Math.cos(a) * SIERRA.rx * r, ey = Math.sin(a) * SIERRA.ry * r, ca = Math.cos(SIERRA.rot), sa = Math.sin(SIERRA.rot); x.lineTo(SIERRA.x + ex * ca - ey * sa, SIERRA.y + ex * sa + ey * ca); } x.closePath(); }
  c.fillStyle = '#6a6a3e'; c.fill(); d.fillStyle = S._idStyle(k); d.fill();
  // peaks: little lit/shadow chevrons inside the range
  for (let i = 0; i < 90; i++) {
    const a = hash(i * 3.3) * 6.283, r = Math.sqrt(hash(i * 7.1)) * .9, px = SIERRA.x + Math.cos(a) * SIERRA.rx * r, py = SIERRA.y + Math.sin(a) * SIERRA.ry * r;
    const ca = Math.cos(SIERRA.rot), sa = Math.sin(SIERRA.rot), qx = SIERRA.x + (px - SIERRA.x) * ca - (py - SIERRA.y) * sa, qy = SIERRA.y + (px - SIERRA.x) * sa + (py - SIERRA.y) * ca, s = 2.2 + hash(i) * 2.2;
    c.fillStyle = '#c8b27a'; c.beginPath(); c.moveTo(qx - s, qy + s * .6); c.lineTo(qx, qy - s * .7); c.lineTo(qx, qy + s * .6); c.fill();
    c.fillStyle = '#3a4426'; c.beginPath(); c.moveTo(qx, qy - s * .7); c.lineTo(qx + s, qy + s * .6); c.lineTo(qx, qy + s * .6); c.fill();
  }
  c.restore(); d.restore();
  const sx = MOX + SIERRA.x * MS, sy = MOY + SIERRA.y * MS;
  const sie = paintRef(S, { R: [8, 4, 2.2, 1.4], T: 8, seed: 33, app: (x, y, lv) => (y - (sy - 140)) / 280 * .9 + lv * .04 });
  return { base: { strokes: base, ref: R }, acc: { strokes: acc, ref: A }, sie: { strokes: sie, ref: S } };
}
