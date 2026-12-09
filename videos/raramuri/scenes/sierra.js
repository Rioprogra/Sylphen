// La Sierra Tarahumara desde el aire: crestas en capas de valor (lejos claro y frío, cerca oscuro y cálido),
// niebla en las barrancas, pinos en las crestas cercanas. Un mismo dibujo, cuatro luces del día.
import { Ref, paintRef, rnd, seedRng } from '../engine/plate.js';
import { KNIFE, DAB } from '../engine/impasto.js';
import { P, E, lin, rad, lerp, hash, ridge, below, rgba, mixHex } from './common.js';

export const SW = 2400, SH = 1350;

export const SKY = {
  //            sky stops (top -> horizon)                              sun [x,y,r]     far ridge  near ridge  rim light   mist       pines
  dawn:   { sky: ['#4a5a88', '#8c8aa8', '#e6a684', '#f8d6a4'], sun: [1650, 500, 60], far: '#a7a6c2', near: '#2c2b3c', rim: '#f0b080', mist: '#efd8cc', pine: '#232a2c', haze: .55 },
  day:    { sky: ['#5f8fc4', '#8fb4d6', '#c9dce6', '#e8ecea'], sun: null, far: '#a9b8cc', near: '#3d4a33', rim: '#e8d6a0', mist: '#f0f2ee', pine: '#2a3a26', haze: .4, earth: '#8a6a48' },
  night:  { sky: ['#0e1430', '#1e2550', '#4a3a68', '#9a5a5a'], sun: null, far: '#4c4a72', near: '#0e0e1c', rim: '#c07a6a', mist: '#6a6890', pine: '#0a0c14', haze: .45 },
  sunset: { sky: ['#2e2c62', '#7a4a78', '#e0784a', '#f8c46c'], sun: [1180, 640, 78], far: '#b07a8a', near: '#1e1424', rim: '#ffb060', mist: '#f0a880', pine: '#1a1018', haze: .6 },
};

export function drawSierra(R, k) {
  const pal = SKY[k];
  const HZ = 700;
  // sky
  R.fill(P([[0, 0], [SW, 0], [SW, HZ + 120], [0, HZ + 120]]), lin(0, 0, 0, HZ + 60, pal.sky.map((c, i) => [i / (pal.sky.length - 1), c])), { dir: -4, fallback: -4, group: 'sky', maxR: 46, jit: .06, detail: 2.2, aj: .25 });
  if (pal.sun) {
    const [x, y, r] = pal.sun;
    R.tint(E(x, y, r * 9, r * 6), rad(x, y, r, r * 9, [[0, 'rgba(255,236,190,.85)'], [.3, 'rgba(255,190,120,.35)'], [1, 'rgba(255,170,110,0)']]));
    R.fill(E(x, y, r, r), rad(x, y, 0, r, [[0, '#fffbe8'], [.8, '#ffe8a8'], [1, '#ffd078']]), { maxR: 10, group: 'sun', detail: .6 });
  }
  // a few long cloud bands (knife-flat)
  const cloud = (x, y, w, h, col) => R.tint(c => { for (let i = 0; i < 6; i++) { const u = (i / 5 - .5); c.moveTo(x + u * w * 1.6 + w * .5, y + Math.abs(u) * h * .6); c.ellipse(x + u * w * 1.6, y + Math.abs(u) * h * .6, w * (.45 - Math.abs(u) * .3), h * (1.3 - Math.abs(u)), 0, 0, 7); } }, lin(0, y - h * 1.3, 0, y + h, [[0, rgba(col, .95)], [1, rgba(mixHex(col, pal.sky[2], .5), .2)]]));
  if (k === 'day') { cloud(500, 170, 340, 36, '#e8eef2'); cloud(1500, 120, 420, 40, '#dfe8ee'); cloud(2050, 260, 260, 26, '#eef2f2'); }
  else if (k === 'night') { for (let i = 0; i < 70; i++) R.fill(E(hash(i * 3.1) * SW, hash(i * 7.7) * 520, 2.2, 2.2), '#e8e4f8', { maxR: 2, group: 'star' + (i % 9) }); }
  else { cloud(420, 200, 380, 30, mixHex(pal.sky[1], pal.rim, .45)); cloud(1800, 300, 460, 26, mixHex(pal.sky[2], pal.rim, .5)); cloud(1250, 420, 300, 18, mixHex(pal.sky[2], '#ffffff', .25)); }
  // ridges: 7 layers far -> near
  const N = 7;
  for (let i = 0; i < N; i++) {
    const f = i / (N - 1);
    const base = lerp(HZ + 10, SH + 40, Math.pow(f, 1.15));
    const h = lerp(170, 640, f);
    const pts = ridge(-40, SW + 40, base, h, lerp(.0034, .0019, f), 11 + i * 7, 10, lerp(1.5, 2.3, f));
    // the barranca: a deep V notch cut through the middle layers
    if (i >= 2 && i <= 4) { const cx = 1080 + i * 70, w = lerp(260, 520, f); pts.forEach(p => { const d = Math.abs(p[0] - cx) / w; if (d < 1) p[1] += (1 - d) * (1 - d) * lerp(160, 420, f); }); }
    const col = mixHex(pal.far, pal.near, Math.pow(f, .62));
    const topCol = mixHex(col, pal.rim, lerp(.45, .18, f) * (k === 'night' ? .5 : 1));
    const botCol = mixHex(col, pal.mist, lerp(pal.haze, .05, f));
    R.fill(below(pts, SH + 60), lin(0, base - h, 0, base + 120, [[0, topCol], [.55, col], [1, botCol]]), { dir: 'edge', follow: 3, fallback: lerp(-10, 20, hash(i)), group: 'r' + i, maxR: lerp(30, 44, f), detail: lerp(1.6, 1.1, f), jit: .07, aj: .5 });
    // sunlit faces: a warm plane on the side of each peak facing the light
    const lx = pal.sun ? pal.sun[0] : 600;
    for (let j = 1; j < pts.length - 6; j += 5) {
      const [x, y] = pts[j], [x2, y2] = pts[j + 5];
      if (y2 < y - 18 && (x < lx)) continue;
      if (y > y2 + 18 && x > lx) continue;
      if (hash(j * 3 + i) > .45) continue;
      const d = lerp(40, 150, f);
      R.tint(P([[x, y + 2], [x2, y2 + 2], [x2 + d * .3, y2 + d], [x - d * .2, y + d * .7]]), rgba(pal.rim, lerp(.22, .14, f) * (k === 'night' ? .4 : 1)));
    }
    // mist pooled in the valley in front of this ridge
    if (i < N - 1 && i > 0) {
      const my = base + lerp(10, 40, f), c0 = R.ctx;
      c0.save(); c0.filter = `blur(${lerp(20, 40, f)}px)`; c0.globalCompositeOperation = 'source-atop';
      c0.fillStyle = rgba(pal.mist, k === 'day' ? .35 : .55); c0.beginPath(); c0.ellipse(SW * (.3 + hash(i * 5) * .4), my, SW * .5, lerp(40, 90, f), 0, 0, 7); c0.fill(); c0.restore();
    }
    // pines on the near ridges: narrow dark spires along the crest
    if (i >= N - 3) {
      const s = lerp(.6, 1.6, (i - (N - 3)) / 2);
      for (let j = 0; j < pts.length * 1.6; j++) {
        if (hash(j * 1.7 + i * 9) > .6) continue;
        const jj = Math.min(pts.length - 1, Math.floor(j / 1.6)), [x0, y0] = pts[jj];
        const x = x0 + (hash(j * 2.3) - .5) * 12, y = y0 + 6 + hash(j * 5.1 + i) * 60 * s;
        const th = (22 + hash(j + i) * 46) * s, tw = th * (.16 + hash(j * 3) * .1), lean = (hash(j * 7) - .5) * th * .12;
        R.fill(P([[x - tw, y + 6], [x - tw * .5, y - th * .45], [x + lean, y - th], [x + tw * .55, y - th * .4], [x + tw, y + 6]]), lin(0, y - th, 0, y, [[0, mixHex(pal.pine, pal.rim, k === 'night' ? .05 : .2)], [1, pal.pine]]), { dir: 90, fallback: 90, group: 'r' + i, maxR: 6, detail: .7 });
      }
    }
  }
}

export function buildSierra(k, seed = 5) {
  const R = new Ref(SW, SH, 1);
  drawSierra(R, k);
  const st = paintRef(R, { R: [46, 23, 11, 5.5, 3], T: 12, seed, app: (x, y, lv) => (x / SW) * .55 + lv * .05 + hash(x * .3 + y) * .12 });
  return { strokes: st, ref: R };
}
