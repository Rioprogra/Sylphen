// Escenarios pintados (referencias planas -> trazos de espátula).
import { Ref, paintRef } from '../engine/plate.js';
import { P, E, lin, rad, lerp, hash, ridge, below, rgba, mixHex, fbm } from './common.js';

const paint = (R, o = {}) => paintRef(R, { R: o.R || [42, 21, 10, 5, 2.6], T: o.T ?? 12, seed: o.seed ?? 7, app: o.app || ((x, y, lv) => (x / R.w) * .5 + lv * .05 + hash(x * .3 + y) * .12) });
const pine = (R, x, y, th, col, props) => { const tw = th * .2; R.fill(P([[x - tw, y], [x - tw * .55, y - th * .4], [x - tw * .25, y - th * .7], [x, y - th], [x + tw * .3, y - th * .68], [x + tw * .6, y - th * .38], [x + tw, y]]), col, { dir: 90, fallback: 90, maxR: Math.max(3, th * .08), detail: .7, ...props }); };
const sky = (R, w, h, stops, props = {}) => R.fill(P([[0, 0], [w, 0], [w, h], [0, h]]), lin(0, 0, 0, h, stops), { dir: -4, fallback: -4, group: 'sky', maxR: 44, detail: 2.2, aj: .25, ...props });

// ---------------------------------------------------------------- barranca (looking down the canyon: walls fall away to a river in shadow)
export const BW = 2200, BH = 2000;
// irregular patches of lighter / darker paint inside what is already drawn (texture for big fields)
export function mottle(R, x0, y0, x1, y1, cols, n, rx = 60, ry = 24, a = .35, seed = 1) {
  for (let i = 0; i < n; i++) { const x = lerp(x0, x1, hash(i * 1.7 + seed)), y = lerp(y0, y1, hash(i * 3.1 + seed * 2)); R.tint(E(x, y, rx * (.5 + hash(i + seed)), ry * (.5 + hash(i * 2 + seed))), rgba(cols[i % cols.length], a)); }
}
export function buildBarranca() {
  const R = new Ref(BW, BH, 1);
  sky(R, BW, 520, [[0, '#7aa0c8'], [1, '#ece4d2']]);
  // far rim: flat-topped mesas, hazy blue
  R.fill(below(ridge(-20, BW + 20, 470, 80, .004, 3, 10, .6), BH), lin(0, 380, 0, 760, [[0, '#c0b6c4'], [1, '#9a8ea6']]), { dir: 0, fallback: 0, group: 'far', maxR: 30, detail: 1.6 });
  R.fill(below(ridge(-20, BW + 20, 560, 90, .003, 4, 10, .8), BH), lin(0, 470, 0, 900, [[0, '#b49aa0'], [1, '#7a6a80']]), { dir: 0, fallback: 0, group: 'far2', maxR: 30, detail: 1.4 });
  // the gorge: deep cool shadow between the walls
  const rx = BW * .5;
  R.fill(P([[rx - 420, 600], [rx + 420, 600], [rx + 140, BH + 20], [rx - 140, BH + 20]]), lin(0, 600, 0, BH, [[0, '#b8a4b4'], [.4, '#6a5a78'], [1, '#2a2236']]), { dir: 90, group: 'gorge', maxR: 30, detail: 1.4 });
  // the canyon bends away into the distance: spurs from alternate sides, hazy far -> dark near
  for (let k = 0; k < 6; k++) {
    const f = k / 5, y0 = lerp(640, 1500, Math.pow(f, 1.1)), sd = k % 2 ? 1 : -1, w = lerp(380, 260, f), d = lerp(120, 380, f);
    const col = ['#b8a0b0', '#a08498', '#8a6a80', '#74566e', '#5a4260', '#46344e'][k];
    R.fill(P([[rx + sd * 440, y0 - d * .3], [rx + sd * (440 - w), y0 + d * .2], [rx + sd * (440 - w * .6), y0 + d], [rx + sd * 440, y0 + d * 1.2]]), lin(0, y0 - d * .3, 0, y0 + d, [[0, mixHex(col, sd < 0 ? '#f0c090' : '#d0b0c0', .45)], [1, col]]), { dir: sd < 0 ? 70 : 110, group: 'sp' + k, maxR: lerp(16, 30, f), detail: 1.2 });
  }
  // river at the very bottom, catching the sky
  R.fill(c => { c.moveTo(rx - 90, BH + 20); c.bezierCurveTo(rx - 40, 1900, rx - 30, 1820, rx - 6, 1740); c.lineTo(rx + 12, 1740); c.bezierCurveTo(rx + 30, 1820, rx + 60, 1900, rx + 120, BH + 20); c.closePath(); }, lin(0, 1740, 0, BH, [[0, '#d8e6e8'], [1, '#7aa6b8']]), { dir: 90, group: 'river', maxR: 8, detail: .6 });
  // the two walls, jagged inner edge converging downward; left wall sunlit, right wall in shadow
  const edge = (side) => { const pts = []; for (let i = 0; i <= 40; i++) { const v = i / 40, y = lerp(600, BH + 30, v), w = lerp(440, 90, Math.pow(v, .7)) + (fbm(v * 9, side + 5) - .5) * 160 * (1 - v * .6); pts.push([rx + side * w, y]); } return pts; };
  for (const side of [-1, 1]) {
    const e = edge(side), outer = side < 0 ? -40 : BW + 40, lit = side < 0;
    const top = ridge(side < 0 ? -40 : rx + side * 440, side < 0 ? rx - 440 : BW + 40, 640, 70, .006, side + 9, 10, 1);
    const poly = side < 0 ? [...top, ...e, [outer, BH + 40]] : [...top.reverse(), [outer, 600], [outer, BH + 40], ...e.reverse()];
    R.fill(P(side < 0 ? [[outer, top[0][1]], ...poly] : poly), lin(0, 560, 0, BH, lit ? [[0, '#e8b47a'], [.35, '#c87a4a'], [.7, '#9a5a3c'], [1, '#5a3a34']] : [[0, '#9a7a86'], [.4, '#7a5a6a'], [1, '#3a2a3a']]), { dir: lit ? 75 : 105, follow: 5, group: 'w' + side, maxR: 40, detail: 1.1, jit: .09, aj: .5 });
    // strata: bands that dip toward the gorge, and vertical erosion streaks
    for (let k = 0; k < 9; k++) { const y = 700 + k * 140 + hash(k + side) * 40; R.tint(c => { c.moveTo(outer, y); c.lineTo(rx + side * lerp(540, 150, k / 9), y + 60 + k * 8); c.lineTo(rx + side * lerp(540, 150, k / 9), y + 86 + k * 9); c.lineTo(outer, y + 30); c.closePath(); }, rgba(lit ? (k % 2 ? '#f0c088' : '#8a4a30') : (k % 2 ? '#b898a8' : '#4a3446'), .35)); }
    for (let k = 0; k < 26; k++) { const x = side < 0 ? lerp(-20, rx - 300, hash(k * 2.3)) : lerp(rx + 300, BW + 20, hash(k * 2.3)), y = 700 + hash(k * 5.1) * 1100; R.tint(P([[x - 6, y], [x + 6, y], [x + 14 + side * 20, y + 220], [x + 2 + side * 20, y + 220]]), rgba(lit ? '#6a3a2a' : '#2e2232', .3)); }
    // pines and scrub on the rims and ledges
    for (let i = 0; i < 18; i++) { const x = side < 0 ? hash(i * 1.3) * (rx - 560) : rx + 560 + hash(i * 1.3) * (BW - rx - 560), y = 650 + hash(i * 3.7 + side) * 140; pine(R, x, y, 50 + hash(i * 7) * 80, lit ? '#3a4a2a' : '#262e26', { group: 'w' + side }); }
    for (let i = 0; i < 30; i++) { const v = hash(i * 4.1 + side), y = lerp(800, 1800, v), x = rx + side * lerp(560, 160, v) + side * hash(i) * 260; R.tint(E(x, y, 14 + hash(i * 9) * 18, 8), rgba(lit ? '#5a6a32' : '#2e3a2a', .8)); }
  }
  // pines in the foreground at the top corners (we look over them)
  for (const [x, y, h] of [[60, 1000, 460], [180, 880, 320], [2140, 1040, 500], [2010, 900, 300]]) pine(R, x, y, h, '#1e2a1e', { group: 'fg' + x });
  return { strokes: paint(R, { seed: 11 }), ref: R };
}

// ---------------------------------------------------------------- comunidad (a ranchería on the slope; many more across the sierra)
export const CW = 3000, CH = 1690, HOUSE = [1500, 1010];
const PAL_C = {
  day:    { sky: [[0, '#6f9ac8'], [.7, '#c8dce6'], [1, '#eae6d8']], far: '#a8b6c8', mid: '#7a8a6a', near: '#8a7a52', earth: '#b88a5a', field: '#9aa04a', rim: '#f4e0a8', shadow: '#4a4a52', roof: '#7a6048', wall: '#b8a48a', pine: '#2e4028' },
  sunset: { sky: [[0, '#4a4a80'], [.55, '#e08a5a'], [1, '#f8cc80']], far: '#a87a8a', mid: '#8a5a52', near: '#7a5238', earth: '#c47e4a', field: '#b08a3a', rim: '#ffc070', shadow: '#3a2a3a', roof: '#6a4030', wall: '#c08a68', pine: '#2a2224' },
};
export function buildCommunity(k = 'day') {
  const c = PAL_C[k], R = new Ref(CW, CH, 1);
  sky(R, CW, 520, c.sky);
  if (k === 'sunset') R.tint(E(2350, 430, 700, 300), rad(2350, 430, 20, 700, [[0, 'rgba(255,230,170,.8)'], [1, 'rgba(255,190,120,0)']]));
  // slopes: three layers of mountain, each with tiny houses (dispersed rancherías)
  const layers = [[480, 160, '#far', .0022, 21], [640, 260, '#mid', .0016, 23], [1000, 420, '#near', .0011, 25]];
  layers.forEach(([base, hh, key, fq, sd], i) => {
    const col = c[key.slice(1)], pts = ridge(-40, CW + 40, base, hh, fq, sd, 12, 1.3);
    R.fill(below(pts, CH + 40), lin(0, base - hh, 0, base + 300, [[0, mixHex(col, c.rim, .3)], [.5, col], [1, mixHex(col, c.shadow, .3)]]), { dir: 'edge', fallback: 8, group: 'sl' + i, maxR: 40, detail: 1.3 });
    // pines dotted on the slope, and fields (warm patches) with a house each
    for (let j = 0; j < 46; j++) {
      const x = hash(j * 3.7 + i) * CW, y = pts[Math.min(pts.length - 1, Math.round((x + 40) / 12))][1] + 30 + hash(j * 1.3 + i * 5) * (i === 2 ? 600 : 260);
      if (i === 2 && Math.hypot(x - HOUSE[0], (y - HOUSE[1]) * 1.6) < 520) continue;
      const s = [.35, .55, 1][i];
      if (j % 4 === 0) {   // a small ranchería: field + house
        R.fill(P([[x - 60 * s, y], [x + 70 * s, y - 10 * s], [x + 80 * s, y + 34 * s], [x - 50 * s, y + 40 * s]]), mixHex(c.field, c.earth, hash(j) * .6), { dir: 4, group: 'sl' + i, maxR: 8 * s + 2 });
        R.fill(P([[x - 14 * s, y - 2 * s], [x + 14 * s, y - 2 * s], [x + 14 * s, y - 20 * s], [x - 14 * s, y - 20 * s]]), c.wall, { dir: 90, maxR: 3, group: 'h' + i + j });
        R.fill(P([[x - 18 * s, y - 19 * s], [x + 18 * s, y - 22 * s], [x + 16 * s, y - 27 * s], [x - 16 * s, y - 25 * s]]), c.roof, { dir: 0, maxR: 3, group: 'h' + i + j });
      } else pine(R, x, y, (30 + hash(j * 9) * 40) * s * 1.4, c.pine, { group: 'sl' + i });
    }
  });
  // the near ranchería: terraced milpa, house of stone with a plank roof, a granary, a path
  const [hx, hy] = HOUSE;
  R.fill(P([[hx - 700, hy + 120], [hx - 120, hy + 60], [hx - 60, hy + 300], [hx - 760, hy + 360]]), lin(0, hy + 60, 0, hy + 360, [[0, c.field], [1, mixHex(c.field, c.earth, .5)]]), { dir: 6, group: 'milpa', maxR: 16 });
  for (let r = 0; r < 6; r++) for (let q = 0; q < 16; q++) { const x = hx - 690 + q * 38 + r * 6, y = hy + 110 + r * 40 - q * 3; R.fill(P([[x - 4, y], [x + 4, y], [x + 1, y - 46], [x - 1, y - 46]]), mixHex('#4a6a2a', c.rim, hash(q + r) * .3), { dir: 90, group: 'mz' + (r % 3), maxR: 3, detail: .6 }); }
  R.fill(P([[hx - 40, hy + 160], [hx + 600, hy + 120], [hx + 700, CH + 40], [hx - 200, CH + 40]]), lin(0, hy, 0, CH, [[0, c.earth], [1, mixHex(c.earth, c.shadow, .45)]]), { dir: 4, group: 'yard', maxR: 30 });
  mottle(R, -40, 600, CW + 40, CH, [mixHex(c.near, c.rim, .35), mixHex(c.near, c.shadow, .35), mixHex(c.mid, c.field, .4)], 160, 90, 30, .3, 3);
  R.tint(P([[hx - 120, hy + 46], [hx + 220, hy + 30], [hx + 330, hy + 90], [hx - 40, hy + 110]]), rgba(c.shadow, .45));
  // stone house: wall of stacked stones (tint dabs), plank roof, dark door
  const wx0 = hx - 120, wx1 = hx + 220, wy0 = hy - 150, wy1 = hy + 40;
  R.fill(P([[wx0, wy0], [wx1, wy0 - 10], [wx1, wy1], [wx0, wy1 + 6]]), lin(wx0, 0, wx1, 0, [[0, mixHex(c.wall, c.rim, .35)], [1, c.wall]]), { dir: 0, group: 'wall', maxR: 10, detail: .7, jit: .14 });
  for (let i = 0; i < 70; i++) { const x = wx0 + hash(i * 2.1) * (wx1 - wx0), y = wy0 + hash(i * 5.3) * (wy1 - wy0); R.tint(E(x, y, 9, 6), rgba(hash(i) > .5 ? mixHex(c.wall, '#ffffff', .25) : mixHex(c.wall, '#3a3030', .35), .9)); }
  R.fill(P([[wx0 - 30, wy0 + 6], [wx1 + 40, wy0 - 8], [wx1 + 30, wy0 - 42], [wx0 - 24, wy0 - 30]]), lin(0, wy0 - 40, 0, wy0, [[0, mixHex(c.roof, c.rim, .4)], [1, c.roof]]), { dir: 0, group: 'roof', maxR: 8 });
  R.fill(P([[hx + 30, wy1 + 2], [hx + 90, wy1], [hx + 90, wy0 + 50], [hx + 30, wy0 + 52]]), '#2a2024', { dir: 90, group: 'door', maxR: 6 });
  // granary on stilts (small, log)
  R.fill(P([[hx + 330, hy - 60], [hx + 430, hy - 64], [hx + 430, hy + 10], [hx + 330, hy + 12]]), mixHex(c.roof, c.rim, .2), { dir: 0, group: 'gran', maxR: 6 });
  R.fill(P([[hx + 320, hy - 58], [hx + 440, hy - 62], [hx + 430, hy - 84], [hx + 330, hy - 80]]), c.roof, { dir: 0, group: 'gran', maxR: 5 });
  for (const dx of [340, 418]) R.fill(P([[hx + dx, hy + 10], [hx + dx + 10, hy + 10], [hx + dx + 10, hy + 60], [hx + dx, hy + 60]]), '#3a2a24', { dir: 90, group: 'gran', maxR: 3 });
  // big pines framing the house
  pine(R, hx - 300, hy + 40, 420, c.pine, { group: 'bp1' }); pine(R, hx + 620, hy + 90, 360, c.pine, { group: 'bp2' }); pine(R, hx + 760, hy + 140, 300, c.pine, { group: 'bp3' });
  return { strokes: paint(R, { seed: k === 'day' ? 13 : 14, R: [44, 22, 11, 5.5, 2.8, 1.8] }), ref: R };
}

// ---------------------------------------------------------------- milpa: maize and beans on a terraced slope, mountains behind
export const LW = 2300, LH = 1300;
export function buildMilpa() {
  const R = new Ref(LW, LH, 1);
  sky(R, LW, 520, [[0, '#6a98c8'], [1, '#dfe6e2']]);
  [[470, 140, '#a8b4c6', 31], [560, 200, '#8a9a8a', 33]].forEach(([b, h, col, sd], i) => R.fill(below(ridge(-30, LW + 30, b, h, .002, sd, 12, 1.3), LH + 40), lin(0, b - h, 0, b + 200, [[0, mixHex(col, '#f4e0b0', .3)], [1, col]]), { dir: 'edge', fallback: 6, group: 'm' + i, maxR: 36 }));
  // terraces (stone-edged steps of earth)
  for (let t = 0; t < 4; t++) {
    const y0 = 620 + t * 170, y1 = y0 + 170;
    R.fill(P([[-20, y0 + 20], [LW + 20, y0 - 20], [LW + 20, y1], [-20, y1 + 30]]), lin(0, y0, 0, y1, [[0, '#c4925a'], [1, '#9a6a42']]), { dir: 2, group: 'tr' + t, maxR: 24 });
    R.line(c => { c.moveTo(-20, y1 + 26); c.lineTo(LW + 20, y1 - 4); }, '#8a7a6a', 14, { group: 'st' + t, maxR: 5, dir: 'edge' });
  }
  // maize: tall stalks with arching leaves and pale tassels; beans climbing at the base
  for (let i = 0; i < 150; i++) {
    const t = i % 4, y = 640 + t * 170 + 120 + hash(i * 1.3) * 30 - (hash(i) * 2300) * .017, x = hash(i) * LW;
    if (t === 3 && x > 900 && x < 1500) continue;   // a gap where the farmer works
    const hgt = 150 + t * 40 + hash(i * 3) * 60, g = '#4e7a2e', g2 = '#7aa040';
    R.fill(P([[x - 3, y], [x + 3, y], [x + 1.5, y - hgt], [x - 1.5, y - hgt]]), lin(0, y - hgt, 0, y, [[0, g2], [1, g]]), { dir: 90, group: 'mz' + (i % 6), maxR: 3, detail: .6 });
    for (let l = 0; l < 4; l++) { const ly = y - hgt * (.3 + l * .17), s = l % 2 ? 1 : -1, ll = 40 + t * 12; R.line(c => { c.moveTo(x, ly); c.quadraticCurveTo(x + s * ll * .6, ly - ll * .35, x + s * ll, ly + ll * .15); }, l % 2 ? g2 : g, 6 + t * 1.5, { group: 'mz' + (i % 6), maxR: 3, dir: 'edge' }); }
    R.fill(P([[x - 7, y - hgt], [x + 7, y - hgt], [x, y - hgt - 30]]), '#e8d690', { dir: 90, group: 'ts' + (i % 3), maxR: 3 });
    R.fill(E(x + 10, y - 22, 18, 14), '#3a5a26', { group: 'bn' + (i % 4), maxR: 5 });
  }
  return { strokes: paint(R, { seed: 17 }), ref: R };
}

// ---------------------------------------------------------------- manos tejiendo (close-up: a palm-leaf basket being woven)
export const KW = 2112, KH = 1188;
export function buildWeave() {
  const R = new Ref(KW, KH, 1);
  R.fill(P([[0, 0], [KW, 0], [KW, KH], [0, KH]]), rad(700, 300, 50, 1600, [[0, '#a8805a'], [.5, '#6a4a36'], [1, '#2e2220']]), { dir: 'edge', fallback: 80, group: 'bg', maxR: 44, detail: 2.2 });
  // skirt in the lap (the weaver's skirt, bright, out of focus)
  R.fill(P([[0, 760], [KW, 700], [KW, KH], [0, KH]]), lin(0, 700, 0, KH, [[0, '#c8402e'], [.5, '#a8302a'], [1, '#6a2024']]), { dir: 10, group: 'lap', maxR: 40 });
  R.fill(P([[0, 900], [KW, 860], [KW, 900], [0, 940]]), '#e8b83a', { dir: 2, group: 'lap2', maxR: 14 });
  // the basket: woven palm, checker of light / dark strips in perspective
  const cx = 1060, cy = 760, rx = 520, ry = 170, hh = 330;
  R.fill(c => { c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI); c.lineTo(cx - rx * .85, cy - hh + 40); c.ellipse(cx, cy - hh + 40, rx * .85, ry * .8, 0, Math.PI, 0, true); c.closePath(); }, '#c8a464', { group: 'bk', dir: 90, maxR: 12, detail: .7, jit: .1 });
  for (let i = 0; i < 26; i++) for (let j = 0; j < 9; j++) {
    if ((i + j) % 2) continue;
    const a0 = Math.PI * (i / 26), a1 = Math.PI * ((i + 1) / 26), v0 = j / 9, v1 = (j + 1) / 9;
    const pt = (a, v) => { const r = lerp(rx * .85, rx, v), y = lerp(cy - hh + 40, cy, v); return [cx + Math.cos(Math.PI - a) * r, y + Math.sin(Math.PI - a) * lerp(ry * .8, ry, v)]; };
    R.tint(P([pt(a0, v0), pt(a1, v0), pt(a1, v1), pt(a0, v1)]), Math.abs(i - 13) > 10 ? '#7a5a2e' : (j % 3 ? '#8a6a34' : '#5a7a3a'));
  }
  // rim and loose strips standing up (still to weave)
  R.fill(c => { c.ellipse(cx, cy - hh + 40, rx * .85, ry * .8, 0, 0, 7); }, lin(0, cy - hh - 100, 0, cy - hh + 160, [[0, '#4a3020'], [1, '#2a1e18']]), { group: 'in', dir: 0, maxR: 16 });
  for (let i = 0; i < 22; i++) { const a = Math.PI * (i / 21), x = cx + Math.cos(a) * rx * .85, y = cy - hh + 40 - Math.sin(a) * ry * .8; R.fill(P([[x - 7, y], [x + 7, y], [x + 4 + Math.cos(a) * 40, y - 120 - hash(i) * 80], [x - 4 + Math.cos(a) * 40, y - 120 - hash(i) * 80]]), i % 3 ? '#d8bc7a' : '#6a8a42', { group: 'st' + (i % 4), dir: 90, maxR: 5 }); }
  return { strokes: paint(R, { seed: 19, R: [44, 22, 11, 5.5, 2.8] }), ref: R };
}

// ---------------------------------------------------------------- cocina: fogón on the floor, comal with tortillas, olla of beans
export function buildKitchen() {
  const R = new Ref(KW, KH, 1);
  R.fill(P([[0, 0], [KW, 0], [KW, KH], [0, KH]]), rad(1500, 260, 40, 1500, [[0, '#d8a46a'], [.25, '#7a5238'], [.7, '#3a2a26'], [1, '#1e1618']]), { dir: 'edge', fallback: 90, group: 'bg', maxR: 44, detail: 2 });
  // doorway light, upper right (where the morning comes in)
  R.fill(P([[1380, 0], [1760, 0], [1760, 520], [1380, 540]]), lin(0, 0, 0, 540, [[0, '#f8e2b0'], [1, '#e8b47a']]), { dir: 90, group: 'door', maxR: 20 });
  R.fill(P([[0, 640], [KW, 600], [KW, KH], [0, KH]]), lin(0, 600, 0, KH, [[0, '#7a563c'], [1, '#3a2822']]), { dir: 2, group: 'floor', maxR: 36 });
  // three hearth stones
  for (const [x, y, r] of [[760, 900, 90], [1140, 940, 100], [960, 760, 80]]) R.fill(E(x, y, r, r * .62), lin(0, y - r, 0, y + r, [[0, '#a89888'], [1, '#4a3e38']]), { group: 's' + x, maxR: 14, dir: 'edge' });
  // comal: wide clay griddle, tortillas on it
  R.fill(E(960, 760, 330, 105), lin(0, 650, 0, 860, [[0, '#9a5a3a'], [1, '#5a3424']]), { group: 'comal', maxR: 16, dir: 0 });
  for (const [x, y, r] of [[860, 752, 86], [1070, 768, 82]]) { R.fill(E(x, y, r, r * .32), lin(0, y - 30, 0, y + 30, [[0, '#f2e2b8'], [1, '#d8bc86']]), { group: 'tort' + x, maxR: 6, dir: 0 }); R.tint(E(x + 10, y + 4, r * .4, r * .1), 'rgba(170,110,60,.5)'); }
  // olla of beans, left
  R.fill(c => { c.ellipse(420, 700, 210, 230, 0, 0, 7); }, rad(360, 620, 20, 260, [[0, '#c8785a'], [.6, '#8a4a32'], [1, '#4a2620']]), { group: 'olla', maxR: 14, dir: 'edge' });
  R.fill(E(420, 500, 150, 42), '#2a1c18', { group: 'mouth', maxR: 8 });
  R.fill(E(420, 506, 126, 30), lin(0, 480, 0, 530, [[0, '#6a3a2a'], [1, '#3a2018']]), { group: 'beans', maxR: 6 });
  R.fill(P([[470, 470], [490, 470], [620, 250], [606, 244]]), '#8a6a42', { group: 'spoon', maxR: 3, dir: 'edge' });
  // a stack of tortillas wrapped in a cloth, right
  R.fill(E(1620, 900, 190, 70), lin(0, 830, 0, 970, [[0, '#e8e0cc'], [1, '#b8a888']]), { group: 'cloth', maxR: 10, dir: 0 });
  R.fill(E(1620, 870, 150, 44), '#f2e4bc', { group: 'stack', maxR: 6, dir: 0 });
  return { strokes: paint(R, { seed: 23 }), ref: R };
}

// ---------------------------------------------------------------- patio: the open ground of a ranchería where the community gathers
export const PW = 2600, PH = 1460, FIRE = [1300, 1060];
const PAL_P = {
  day:   { sky: [[0, '#6890c0'], [.7, '#e8c898'], [1, '#f2d8a8']], ridge: ['#a89ab0', '#7a6a7a'], ground: ['#c89060', '#8a5a3c'], rim: '#ffd8a0', wall: '#c0a082', roof: '#6a4a36', pine: '#2e3426' },
  dusk:  { sky: [[0, '#3a3a70'], [.6, '#c86a5a'], [1, '#f0a868']], ridge: ['#7a5a7a', '#4a3650'], ground: ['#8a5a44', '#4a3030'], rim: '#ffb070', wall: '#8a6a62', roof: '#3a2a2a', pine: '#1e1820' },
  night: { sky: [[0, '#0c1028'], [.7, '#1e2448'], [1, '#2c2c52']], ridge: ['#2a2a48', '#16162a'], ground: ['#3a2a2a', '#1a1416'], rim: '#ff9a50', wall: '#4a3a3a', roof: '#1e1618', pine: '#0c0c14' },
};
export function buildPatio(k = 'day') {
  const c = PAL_P[k], R = new Ref(PW, PH, 1);
  sky(R, PW, 640, c.sky);
  if (k === 'night') for (let i = 0; i < 80; i++) R.fill(E(hash(i * 3.1) * PW, hash(i * 7.7) * 480, 2.4, 2.4), '#ece8f8', { maxR: 2, group: 'star' + (i % 7) });
  c.ridge.forEach((col, i) => R.fill(below(ridge(-30, PW + 30, 560 + i * 110, 200 - i * 40, .0019 + i * .0006, 41 + i, 12, 1.4), PH + 40), lin(0, 380, 0, 900, [[0, mixHex(col, c.rim, k === 'night' ? .05 : .25)], [1, col]]), { dir: 'edge', fallback: 6, group: 'rg' + i, maxR: 36 }));
  R.fill(P([[-20, 760], [PW + 20, 730], [PW + 20, PH + 20], [-20, PH + 20]]), lin(0, 730, 0, PH, [[0, c.ground[0]], [1, c.ground[1]]]), { dir: 2, fallback: 2, group: 'gr', maxR: 40, detail: 1.5 });
  mottle(R, -20, 760, PW + 20, PH, [mixHex(c.ground[0], c.rim, .3), mixHex(c.ground[1], '#000000', .2), mixHex(c.ground[0], '#6a7a4a', .35)], 140, 110, 30, k === 'night' ? .2 : .32, 5);
  if (k !== 'day') R.tint(E(FIRE[0], FIRE[1], 900, 360), rad(FIRE[0], FIRE[1], 20, 900, [[0, rgba(c.rim, k === 'night' ? .75 : .45)], [1, rgba(c.rim, 0)]]));
  // houses at the edge of the patio
  const house = (x, y, w, h2) => {
    R.fill(P([[x, y - h2], [x + w, y - h2 - 6], [x + w, y], [x, y + 4]]), lin(x, 0, x + w, 0, [[0, mixHex(c.wall, c.rim, .3)], [1, c.wall]]), { dir: 0, group: 'hw' + x, maxR: 10, jit: .12 });
    R.fill(P([[x - 20, y - h2 + 4], [x + w + 24, y - h2 - 8], [x + w + 16, y - h2 - 34], [x - 14, y - h2 - 24]]), c.roof, { dir: 0, group: 'hr' + x, maxR: 6 });
    R.fill(P([[x + w * .4, y], [x + w * .58, y], [x + w * .58, y - h2 * .7], [x + w * .4, y - h2 * .7]]), k === 'night' ? '#7a4a2a' : '#2a2024', { dir: 90, group: 'hd' + x, maxR: 4 });
  };
  house(260, 780, 300, 150); house(1980, 770, 340, 160);
  for (const [x, y, h2] of [[140, 800, 380], [2440, 790, 420], [720, 760, 240], [1800, 750, 220]]) pine(R, x, y, h2, c.pine, { group: 'pn' + x });
  return { strokes: paint(R, { seed: 29 + (k === 'night' ? 1 : k === 'dusk' ? 2 : 0) }), ref: R };
}

// ---------------------------------------------------------------- río: a river through the canyon floor, oaks and rocks, mid-afternoon
export const RW = 2500, RH = 1300;
export function buildRiver() {
  const R = new Ref(RW, RH, 1);
  sky(R, RW, 300, [[0, '#6a9ac8'], [1, '#e8e2c8']]);
  // the valley: slopes in layers, hazy far, warm and wooded near
  [['#b8b0c4', 330, 120, 51], ['#9a9aa0', 420, 170, 52], ['#7a7a5a', 520, 220, 53], ['#5e6a3e', 620, 240, 54]].forEach(([col, base, hh, sd], i) => {
    const pts = ridge(-30, RW + 30, base, hh, .0024 - i * .0003, sd, 10, 1.4);
    R.fill(below(pts, RH + 40), lin(0, base - hh, 0, base + 200, [[0, mixHex(col, '#f8dca8', .35)], [1, mixHex(col, '#3a3a3a', .15)]]), { dir: 'edge', fallback: 8, group: 'vr' + i, maxR: 36, detail: 1.3 });
    if (i >= 2) for (let j = 0; j < 40; j++) { const x = hash(j * 2.7 + i) * RW, y = pts[Math.min(pts.length - 1, Math.round((x + 30) / 10))][1] + 10 + hash(j * 4.1) * 120; pine(R, x, y, (40 + hash(j * 9) * 50) * (i - 1), i === 2 ? '#3e4a30' : '#2a3424', { group: 'vr' + i }); }
  });
  R.tint(E(1250, 380, 1300, 120), lin(0, 260, 0, 500, [[0, 'rgba(250,236,214,0)'], [.5, 'rgba(250,236,214,.45)'], [1, 'rgba(250,236,214,0)']]));
  // banks and the river (sky reflected), winding toward us
  R.fill(below(ridge(-30, RW + 30, 690, 70, .0025, 57, 10, 1), RH + 20), lin(0, 620, 0, RH, [[0, '#9a8a5a'], [1, '#5a5a3a']]), { dir: 0, group: 'bank', maxR: 34 });
  R.fill(c => { c.moveTo(1150, 660); c.bezierCurveTo(1000, 760, 1300, 860, 900, 1000); c.bezierCurveTo(700, 1100, 800, 1200, 700, RH + 20); c.lineTo(1700, RH + 20); c.bezierCurveTo(1500, 1150, 1500, 1050, 1350, 960); c.bezierCurveTo(1500, 850, 1250, 740, 1240, 660); c.closePath(); }, lin(0, 640, 0, RH, [[0, '#e8ecdc'], [.4, '#9ac0c8'], [1, '#4a7a8a']]), { dir: 0, fallback: 0, group: 'water', maxR: 24, detail: .9 });
  // rocks along the water
  for (let i = 0; i < 14; i++) { const x = (i % 2 ? 600 + hash(i) * 480 : 1360 + hash(i) * 560), y = 780 + hash(i * 3) * 460, r = (14 + hash(i * 7) * 34) * (y / RH); R.fill(c => { c.moveTo(x - r * 1.5, y + r * .4); c.quadraticCurveTo(x - r * 1.2, y - r * .9, x + r * .1, y - r); c.quadraticCurveTo(x + r * 1.4, y - r * .7, x + r * 1.5, y + r * .4); c.closePath(); }, lin(0, y - r, 0, y + r, [[0, '#cfc2ac'], [1, '#5a5048']]), { group: 'rk' + (i % 5), maxR: 8, dir: 'edge' }); }
  // oaks (round canopies) and pines on the banks
  const oak = (x, y, r) => { R.fill(P([[x - 8, y], [x + 8, y], [x + 5, y - r * 1.2], [x - 5, y - r * 1.2]]), '#4a3a2a', { group: 'tk' + x, maxR: 4, dir: 90 }); R.fill(c => { c.ellipse(x, y - r * 1.4, r, r * .8, 0, 0, 7); c.ellipse(x - r * .6, y - r * 1.1, r * .6, r * .5, 0, 0, 7); c.ellipse(x + r * .65, y - r * 1.15, r * .6, r * .5, 0, 0, 7); }, rad(x - r * .4, y - r * 1.7, 10, r * 1.3, [[0, '#9ab04a'], [.6, '#5a7a32'], [1, '#2e4424']]), { group: 'ok' + x, maxR: 14, dir: 'edge', detail: .9 }); };
  [[180, 820, 150], [420, 740, 110], [2120, 800, 160], [2380, 900, 190], [1880, 700, 90]].forEach(a => oak(...a));
  for (const [x, y, h2] of [[40, 1000, 520], [2480, 1100, 560], [600, 700, 200], [1620, 680, 220]]) pine(R, x, y, h2, '#2a3a26', { group: 'pn' + x });
  return { strokes: paint(R, { seed: 37 }), ref: R };
}

// ---------------------------------------------------------------- el círculo: the sun going down over the sierra, the community on a level shoulder below
export const OW = 2200, OH = 2100, CIRC = [1100, 1720];
export function buildCircle() {
  const R = new Ref(OW, OH, 1);
  sky(R, OW, 1000, [[0, '#3a3a72'], [.5, '#b86a6a'], [.85, '#f0a060'], [1, '#f8cc80']]);
  R.tint(E(1100, 820, 900, 500), rad(1100, 820, 20, 900, [[0, 'rgba(255,236,180,.9)'], [.4, 'rgba(255,190,120,.35)'], [1, 'rgba(255,170,110,0)']]));
  R.fill(E(1100, 820, 70, 70), rad(1100, 820, 0, 70, [[0, '#fffbe8'], [1, '#ffd070']]), { group: 'sun', maxR: 8 });
  ['#b07a90', '#8a5a78', '#5a3a58', '#3a2638'].forEach((col, i) => R.fill(below(ridge(-30, OW + 30, 900 + i * 140, 160 + i * 60, .0024 - i * .0003, 61 + i, 10, 1.5), OH + 40), lin(0, 760 + i * 140, 0, 1300 + i * 140, [[0, mixHex(col, '#ffb070', .35)], [1, col]]), { dir: 'edge', fallback: 4, group: 'rg' + i, maxR: 36 }));
  R.fill(P([[-20, 1560], [OW + 20, 1520], [OW + 20, OH + 20], [-20, OH + 20]]), lin(0, 1520, 0, OH, [[0, '#a8683e'], [1, '#4a2e2a']]), { dir: 2, group: 'gr', maxR: 36 });
  R.tint(E(CIRC[0], CIRC[1], 700, 200), rad(CIRC[0], CIRC[1] - 80, 20, 700, [[0, 'rgba(255,180,110,.4)'], [1, 'rgba(255,180,110,0)']]));
  return { strokes: paint(R, { seed: 41 }), ref: R };
}

// ---------------------------------------------------------------- la orilla: a rock ledge in the foreground (elder and girl sit here), drawn over the sierra plate
export const EW2 = 2112, EH2 = 1188;
export function buildLedge() {
  const R = new Ref(EW2, EH2, 1);
  R.fill(c => { c.moveTo(-20, 860); c.bezierCurveTo(400, 820, 900, 840, 1300, 900); c.bezierCurveTo(1600, 950, 1900, 1000, EW2 + 20, 1040); c.lineTo(EW2 + 20, EH2 + 20); c.lineTo(-20, EH2 + 20); c.closePath(); }, lin(0, 820, 0, EH2, [[0, '#c0784a'], [.3, '#6a3e34'], [1, '#2a1a1e']]), { dir: 4, group: 'rk', maxR: 30, detail: 1.2 });
  R.line(c => { c.moveTo(-20, 862); c.bezierCurveTo(400, 822, 900, 842, 1300, 902); c.bezierCurveTo(1600, 952, 1900, 1002, EW2 + 20, 1042); }, '#ffc080', 12, { group: 'lip', maxR: 4, dir: 'edge' });
  pine(R, 1880, 1000, 700, '#1a1218', { group: 'pn' });
  pine(R, 2040, 1050, 520, '#1a1218', { group: 'pn2' });
  const st = paintRef(R, { R: [30, 15, 7, 3.5, 2], T: 12, seed: 43 });
  return { strokes: st, ref: R };
}
