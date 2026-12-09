// "Rarámuri" — documental en tres partes de 60 s. Cada cuadro se repinta con trazos de espátula.
// ?part=1|2|3 elige la parte. timeline.json fija cortes y la entrada de cada frase de la voz (la mezcla lee el mismo archivo).
import { Impasto, Strokes } from './engine/impasto.js';
import { buildSierra, SW, SH } from './scenes/sierra.js';
import { buildMap, MW, MH, MS, MOX, MOY, SIERRA, CHH_C } from './scenes/map.js';
import { buildBarranca, BW, BH, buildCommunity, CW, CH, HOUSE, buildMilpa, LW, LH, buildWeave, buildKitchen, KW, KH, buildPatio, PW, PH, FIRE, buildRiver, RW, RH, buildCircle, OW, OH, CIRC, buildLedge, EW2, EH2 } from './scenes/places.js';
import { person, goat, fire, smoke, birds, K, D, T } from './scenes/figures.js';
import { lerp, clamp, ss, seg, eio, eo, hash } from './scenes/common.js';

const W = 1920, H = 1080;
let E, dyn, PLATES = {}, TL, VZ, PART, txt;
const key = (t, ks, ease = eio) => { if (t <= ks[0][0]) return ks[0][1]; for (let i = 0; i < ks.length - 1; i++) { const [t0, v0] = ks[i], [t1, v1] = ks[i + 1]; if (t < t1) { const k = ease((t - t0) / (t1 - t0)); return Array.isArray(v0) ? v0.map((v, j) => lerp(v, v1[j], k)) : lerp(v0, v1, k); } } return ks[ks.length - 1][1]; };
// keep the camera inside the painted plate
const fit = (cam, w, h) => { const z = Math.max(cam.zoom, W / w, H / h), hw = W / 2 / z, hh = H / 2 / z; return { x: clamp(cam.x, hw, w - hw), y: clamp(cam.y, hh, h - hh), zoom: z, rot: 0 }; };
const up = (b, w, h) => ({ b: E.batch(b.strokes.data()), tex: E.texture(b.ref.ctx.canvas), w, h });
function plate(pl, o) {
  const inTrans = o.appear !== undefined && o.t < o.appear + (o.appDur ?? .6);
  const ua = o.appear === undefined ? 1 : seg(o.t, o.appear + (o.appDur ?? .6) * .55, o.appear + (o.appDur ?? .6));
  if (!o.noUnder && ua > 0) E.under(pl.tex, pl.w, pl.h, { ...o, alpha: (o.alpha ?? 1) * ua, grey: 0 });
  E.draw(pl.b, { grey: 0, ...o, appear: inTrans ? o.appear : -1e6, appDur: .16 });
}
const flush = (o) => { if (dyn.n) E.drawNow(dyn.data(), { grey: 0, run: .12, ...o }); dyn.clear(); };
// a voice phrase's start, or a word's time inside it
const V = (i) => TL.voice['p' + PART][i];
const word = (i, w, n = 0) => { const ws = VZ['p' + PART][i].words.filter(x => x.w.toLowerCase().startsWith(w)); return V(i) + (ws[n] || ws[0]).t; };

// ------------------------------------------------------------------ on-screen text (crisp DOM type over the painting)
const LABELS = {};
function label(id, html, css) { const d = document.createElement('div'); d.className = 'lab'; d.innerHTML = html; d.style.cssText += css; txt.appendChild(d); LABELS[id] = d; return d; }
const show = (id, t, a, b, f = .6) => { const k = Math.min(seg(t, a, a + f), 1 - seg(t, b - f, b)); LABELS[id].style.opacity = k.toFixed(3); LABELS[id].style.transform = `translateY(${((1 - ss(seg(t, a, a + f))) * 8).toFixed(1)}px)`; };
const place = (id, x, y) => { LABELS[id].style.left = x.toFixed(1) + 'px'; LABELS[id].style.top = y.toFixed(1) + 'px'; };
const toScreen = (cam, x, y) => [(x - cam.x) * cam.zoom + W / 2, (y - cam.y) * cam.zoom + H / 2];
const chapter = (id, n, s) => label(id, `<div style="font-family:'Cormorant SC',serif;font-size:30px;letter-spacing:.14em;color:#f8e8c8">${n}</div><div style="font-size:52px;font-style:italic;font-weight:500;line-height:1.05">${s}</div>`, 'left:96px;top:78px;');
const lower = (id, a, b) => label(id, `<div style="font-size:50px;font-weight:600;line-height:1.1">${a}</div><div style="font-family:'Cormorant SC',serif;font-size:27px;letter-spacing:.08em;margin-top:8px;color:#f4dcae">${b}</div>`, 'left:96px;bottom:96px;top:auto;');

// ------------------------------------------------------------------ looks
const POST = {
  dawn:  { expo: 1.02, sat: 1.02, contrast: 1.03, vig: .26, lightCol: [1, .92, .82] },
  day:   { expo: 1.03, sat: 1.04, contrast: 1.04, vig: .22 },
  warm:  { expo: 1.04, sat: 1.06, contrast: 1.05, vig: .26, lightCol: [1, .9, .76] },
  inner: { expo: 1.05, sat: 1.04, contrast: 1.06, vig: .38, lightCol: [1, .86, .66], light: [.6, -.7, .6] },
  night: { expo: 1.08, sat: 1.0, contrast: 1.06, vig: .42, lightCol: [1, .7, .45], light: [0, .2, .5], norm: 3.8 },
  dusk:  { expo: 1.04, sat: 1.05, contrast: 1.06, vig: .32, lightCol: [1, .78, .55], light: [.3, -.3, .55] },
};

// ------------------------------------------------------------------ crowds
// dancers circle the centre stepping on the beat (sonajas in hand); musicians stand to one side
const BEAT = () => 60 / TL.bpm;
function dancers(t, cx, cy, rx, ry, n, h, o = {}) {
  const list = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + t * (o.speed ?? .12), x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
    const f = Math.sin(a) > 0 ? -1 : 1;   // moving direction (counter-clockwise on screen)
    list.push({ y, draw: () => person(dyn, x, y, h * (.85 + (y - cy + ry) / (2 * ry) * .3), { kind: i % 3 === 2 ? 'w' : 'm', id: i + 3, f, phase: t / BEAT() * Math.PI + i * .5, bob: 1, hold: i % 3 === 2 ? null : 'sonaja', arm: [.12, .3 + .35 * Math.abs(Math.sin(t / BEAT() * Math.PI + i))], elbow: .9, t, dark: o.dark, light: o.light, lit: o.lit }) });
  }
  return list;
}
const drawSorted = list => list.sort((a, b) => a.y - b.y).forEach(p => p.draw());

// ================================================================== PART 1 · Ubicación y habitantes
const P1 = {
  async build() {
    PLATES.dawn = up(buildSierra('dawn'), SW, SH);
    const m = buildMap(); PLATES.map = up(m.base, MW, MH); PLATES.chh = up(m.acc, MW, MH); PLATES.sie = up(m.sie, MW, MH);
    PLATES.bar = up(buildBarranca(), BW, BH);
    PLATES.com = up(buildCommunity('day'), CW, CH);
    PLATES.day = up(buildSierra('day', 9), SW, SH);
    chapter('c1', 'Parte 1', 'Ubicación geográfica'); chapter('c2', 'Parte 1', 'Número de habitantes');
    lower('loc', 'Sierra Tarahumara', 'Chihuahua · México');
    label('mx', 'MÉXICO', "font-family:'Cormorant SC',serif;font-size:64px;letter-spacing:.3em;color:#fff4dc;");
    label('chh', 'CHIHUAHUA', "font-family:'Cormorant SC',serif;font-size:46px;letter-spacing:.22em;color:#fff4dc;");
    label('sie', 'Sierra Tarahumara', "font-size:44px;font-style:italic;font-weight:600;color:#f6f0d0;");
    lower('cen', 'Más de 90 000 hablantes de rarámuri', 'Censo de Población y Vivienda 2020 · INEGI');
  },
  shots() {
    const c = TL.cuts.p1;
    return [[c[0], this.aerial, .9, 'dawn'], [c[1], this.map, .7, 'day'], [c[2], this.canyon, .6, 'day'], [c[3], this.community, .6, 'day'], [c[4], this.aerial2, .7, 'day']];
  },
  aerial(t, tr) {
    const cam = fit({ x: lerp(980, 1300, t / 9), y: 700, zoom: lerp(.96, 1.04, ss(t / 9)) }, SW, SH);
    plate(PLATES.dawn, { t, cam, ...tr });
    birds(dyn, 600 + t * 30, 330, 16, t, 4, '#3a3040'); flush({ t, cam });
    show('c1', t, 1.0, 6.4, .8); show('loc', t, 2.2, 7.2, .8);
  },
  map(t, tr) {
    const c0 = TL.cuts.p1[1], tc = word(0, 'chihuahua'), ts = word(1, 'sierra');
    const sx = MOX + (SIERRA.x + 6) * MS, sy = MOY + SIERRA.y * MS;
    const cam = fit({ x: key(t, [[c0, 1200], [tc - .3, 1200], [tc + 3, CHH_C[0]], [ts - .8, CHH_C[0]], [ts + 2.2, sx]]), y: key(t, [[c0, 690], [tc - .3, 690], [tc + 3, CHH_C[1] + 40], [ts - .8, CHH_C[1] + 40], [ts + 2.2, sy]]), zoom: key(t, [[c0, .82], [tc - .3, .86], [tc + 3, 1.75], [ts - .8, 1.85], [ts + 2.2, 2.6]]) }, MW, MH);
    plate(PLATES.map, { t, cam, ...tr });
    plate(PLATES.chh, { t, cam, appear: tc - .1, appDur: 1.4, noUnder: t < tc + 1.2 });
    plate(PLATES.sie, { t, cam, appear: ts - .2, appDur: 1.3, noUnder: t < ts + 1 });
    const [mx, my] = toScreen(cam, MOX + 420 * MS, MOY + 300 * MS); place('mx', mx - 160, my - 40); show('mx', t, c0 + .9, tc + .6, .6);
    const [cx, cy] = toScreen(cam, CHH_C[0] + 120, CHH_C[1] - 120); place('chh', cx - 120, cy - 30); show('chh', t, tc + .5, ts + 1.4, .6);
    const [qx, qy] = toScreen(cam, sx + 70, sy - 10); place('sie', qx, qy - 30); show('sie', t, ts + .3, TL.cuts.p1[2] + .2, .6);
  },
  canyon(t, tr) {
    const c0 = TL.cuts.p1[2], k = ss(seg(t, c0, TL.cuts.p1[3]));
    const cam = fit({ x: 1100, y: lerp(640, 1480, k), zoom: lerp(.98, 1.1, k) }, BW, BH);
    plate(PLATES.bar, { t, cam, ...tr });
    // the river glints far below; a hawk circles
    for (let i = 0; i < 14; i++) { const y = 1720 + hash(i) * 260, x = BW * .52 + (hash(i * 3) - .5) * (y - 1680) * .9 + Math.sin(t * 2 + i) * 6; dyn.push({ x, y, ang: 0, len: 10 + hash(i * 7) * 20, wid: 2.5, c: [1, 1, .96], type: 3, alpha: .5 + .5 * Math.sin(t * 3 + i * 2), seed: i }); }
    birds(dyn, 700 + Math.cos(t * .5) * 200, 900 + Math.sin(t * .5) * 80, 22, t, 1, '#2a2026');
    flush({ t, cam });
  },
  community(t, tr) {
    const c0 = TL.cuts.p1[3], c1 = TL.cuts.p1[4], k = eio(seg(t, c0 + .6, c1 - .8));
    const cam = fit({ x: lerp(HOUSE[0] + 40, CW / 2, k), y: lerp(HOUSE[1] + 40, CH / 2, k), zoom: lerp(1.4, .64, Math.pow(k, .8)) }, CW, CH);
    plate(PLATES.com, { t, cam, ...tr });
    const [hx, hy] = HOUSE;
    smoke(dyn, hx + 160, hy - 190, 40, t, { n: 16, wind: .8, alpha: .3 }); flush({ t, cam, run: 0 });
    goat(dyn, hx + 360 + Math.sin(t * .4) * 10, hy + 200, 50, { id: 1, f: -1, graze: .7, t, walk: .3 });
    goat(dyn, hx + 450, hy + 230, 46, { id: 2, f: 1, col: '#6a4a3a', spot: '#e8e0d0', graze: .4, t });
    goat(dyn, hx + 300, hy + 250, 40, { id: 3, f: 1, col: '#e8dcc8', graze: .9, t });
    person(dyn, hx - 10, hy + 150, 150, { kind: 'w', id: 0, f: 1, lit: -1, baby: true });
    person(dyn, hx + 60, hy + 160, 98, { kind: 'g', id: 4, f: -1, lit: -1, arm: [.1, .6 + .2 * Math.sin(t * 2)] });
    person(dyn, hx - 330, hy + 200, 158, { kind: 'm', id: 0, f: 1, lit: -1, hold: 'hoe', arm: [.6 + .3 * Math.sin(t * 2.4), .9 + .3 * Math.sin(t * 2.4)], elbow: .5 });
    flush({ t, cam });
    show('c2', t, c0 + .9, c0 + 5.8, .8);
    show('cen', t, word(4, 'comunidades') - .6, c1 - .2, .8);
  },
  aerial2(t, tr) {
    const c0 = TL.cuts.p1[4];
    const cam = fit({ x: lerp(900, 1500, seg(t, c0, 60)), y: 640, zoom: lerp(1.0, 1.05, seg(t, c0, 60)) }, SW, SH);
    plate(PLATES.day, { t, cam, ...tr });
    birds(dyn, 300 + (t - c0) * 40, 420, 14, t, 3, '#3a4048'); flush({ t, cam });
  },
};

// ================================================================== PART 2 · Formas de vida, tradiciones y costumbres
const P2 = {
  async build() {
    PLATES.milpa = up(buildMilpa(), LW, LH);
    PLATES.weave = up(buildWeave(), KW, KH);
    PLATES.kit = up(buildKitchen(), KW, KH);
    PLATES.pday = up(buildPatio('day'), PW, PH);
    PLATES.pnight = up(buildPatio('night'), PW, PH);
    PLATES.snight = up(buildSierra('night', 6), SW, SH);
    chapter('c3', 'Parte 2', 'Formas de vida'); chapter('c4', 'Parte 2', 'Tradiciones y costumbres');
  },
  shots() { const c = TL.cuts.p2; return [[c[0], this.milpa, .9, 'day'], [c[1], this.weave, .5, 'inner'], [c[2], this.kitchen, .5, 'inner'], [c[3], this.fiesta, .6, 'warm'], [c[4], this.night, .6, 'night'], [c[5], this.sierraNight, .8, 'night']]; },
  milpa(t, tr) {
    const k = ss(t / TL.cuts.p2[1]);
    const cam = fit({ x: lerp(1020, 1240, k), y: lerp(760, 790, k), zoom: lerp(1.02, 1.16, k) }, LW, LH);
    plate(PLATES.milpa, { t, cam, ...tr });
    const sw = Math.sin(t * 2.2);
    person(dyn, 1140, 1180, 250, { kind: 'm', id: 2, f: 1, lit: -1, hold: 'hoe', arm: [.7 + .35 * sw, 1.0 + .35 * sw], elbow: .5 });
    person(dyn, 1420, 1150, 230, { kind: 'w', id: 1, f: -1, lit: -1, hold: 'basket', arm: [.5, .5], elbow: 1.2 });
    flush({ t, cam });
    show('c3', t, 1.0, 6.4, .8);
  },
  weave(t, tr) {
    const c0 = TL.cuts.p2[1], k = ss(seg(t, c0, TL.cuts.p2[2]));
    const cam = fit({ x: 1060, y: lerp(560, 520, k), zoom: lerp(1.0, 1.12, k) }, KW, KH);
    plate(PLATES.weave, { t, cam, ...tr });
    // two hands pull a palm strip through the weave (forearms rise from the weaver's lap)
    const p = (t - c0) * 1.6, skin = '#8a5a3a', dkS = '#5e3a28', ltS = '#b07a50';
    const st = [[1060 - 150, 470], [1060 + 150, 466 + Math.sin(p) * 26]];
    T(dyn, st[0][0], st[0][1], st[1][0] + 40, st[1][1] - 4, 16, '#e0c88a', { c2: '#b89a5a' });
    for (const s of [-1, 1]) {
      const hx = 1060 + s * (150 + Math.sin(p + (s > 0 ? 1.6 : 0)) * 26), hy = 476 + Math.cos(p * 1.1 + s) * 14;
      const ex = hx + s * 300, ey = hy + 640, ang = Math.atan2(hy - ey, hx - ex), L = Math.hypot(hx - ex, hy - ey);
      // forearm: overlapping soft dabs (no knife streaks, so it reads as skin, not wood)
      for (let j = 0; j < 7; j++) { const u = j / 6, x = lerp(ex, hx + s * 30, u), y = lerp(ey, hy + 50, u); D(dyn, x, y, lerp(62, 44, u), j % 2 ? skin : '#7e5236', { ang, sx: 1.6, sy: 1, c2: dkS, hgt: .5 }); }
      D(dyn, hx + s * 30 + Math.cos(ang) * -20, hy + 60, 30, ltS, { ang, sx: 2.2, sy: .6, alpha: .5, hgt: .3 });
      D(dyn, hx + s * 6, hy + 16, 40, skin, { sx: 1.15, sy: .85, c2: dkS, hgt: .5 });
      for (let f = 0; f < 4; f++) D(dyn, hx - s * (26 + f * 3), hy - 8 + f * 13, 9, f % 2 ? skin : ltS, { ang: s > 0 ? Math.PI + .2 : -.2, sx: 2.4, sy: 1, c2: dkS, hgt: .4 });
      D(dyn, hx + s * 4, hy - 20, 9, ltS, { ang: s > 0 ? Math.PI - .7 : -2.44, sx: 2.3, c2: skin, hgt: .4 });
    }
    flush({ t, cam, run: 0 });
  },
  kitchen(t, tr) {
    const c0 = TL.cuts.p2[2], k = ss(seg(t, c0, TL.cuts.p2[3]));
    const cam = fit({ x: lerp(1000, 980, k), y: lerp(600, 690, k), zoom: lerp(1.0, 1.16, k) }, KW, KH);
    plate(PLATES.kit, { t, cam, ...tr });
    D(dyn, 960, 880, 120, '#ff8a30', { sx: 2.6, sy: .5, alpha: .35, hgt: .1 }); fire(dyn, 960, 915, 150, t); fire(dyn, 700, 880, 95, t + 1.3); fire(dyn, 1230, 890, 90, t + 2.1); flush({ t, cam, run: 0, hgt: .6 });
    smoke(dyn, 980, 690, 90, t, { n: 14, wind: .3, alpha: .11, speed: .09 }); flush({ t, cam, run: 0 });
  },
  fiesta(t, tr) {
    const c0 = TL.cuts.p2[3], c1 = TL.cuts.p2[4], k = ss(seg(t, c0, c1));
    const cam = fit({ x: lerp(1180, 1320, k), y: lerp(980, 860, k), zoom: lerp(1.4, .9, k) }, PW, PH);
    plate(PLATES.pday, { t, cam, ...tr });
    const L = [];
    // families watching at the edges
    [[420, 1180, 'w', 5, 1, true], [520, 1220, 'g', 6, 1], [600, 1170, 'm', 7, 1], [2050, 1200, 'w', 8, -1], [2160, 1180, 'e', 9, -1], [1960, 1240, 'b', 10, -1], [300, 1260, 'ew', 11, 1], [1800, 1290, 'w', 12, -1, false, 1], [1900, 1310, 'w', 13, -1, false, 1], [2250, 1260, 'm', 14, -1], [360, 1330, 'w', 15, 1, false, 1], [470, 1350, 'g', 16, 1, false, 1], [2320, 1320, 'ew', 17, -1, false, 1]].forEach(([x, y, kind, id, f, baby, sit]) => L.push({ y, draw: () => person(dyn, x, y, kind === 'g' || kind === 'b' ? 130 : 200, { kind, id, f, lit: -1, baby, sit }) }));
    // musicians: violin and guitar
    L.push({ y: 1120, draw: () => person(dyn, 820, 1120, 210, { kind: 'm', id: 1, f: 1, lit: -1, hold: 'violin', arm: [.3, 1.2], t }) });
    L.push({ y: 1150, draw: () => person(dyn, 700, 1150, 210, { kind: 'm', id: 3, f: 1, lit: -1, hold: 'guitar', arm: [.6, .9], t }) });
    L.push(...dancers(t, 1320, 1120, 340, 110, 10, 200, { lit: -1 }));
    drawSorted(L); flush({ t, cam });
    show('c4', t, c0 + .9, c0 + 5.8, .8);
  },
  night(t, tr) {
    const c0 = TL.cuts.p2[4], k = ss(seg(t, c0, TL.cuts.p2[5] + .6));
    const cam = fit({ x: 1300, y: lerp(960, 900, k), zoom: lerp(1.1, .95, k) }, PW, PH);
    plate(PLATES.pnight, { t, cam, ...tr });
    fire(dyn, FIRE[0], FIRE[1], 170, t); flush({ t, cam, run: 0, hgt: .6 });
    smoke(dyn, FIRE[0], FIRE[1] - 200, 70, t, { n: 12, wind: .4, alpha: .16, col: '#8a7a7a' }); flush({ t, cam, run: 0 });
    const L = dancers(t, FIRE[0], FIRE[1] + 10, 330, 90, 10, 190, { dark: .75, light: '#ffa050', lit: 0 });
    L.push({ y: 1160, draw: () => person(dyn, 760, 1160, 200, { kind: 'm', id: 1, f: 1, hold: 'violin', arm: [.3, 1.2], t, dark: .75, light: '#ffa050', lit: 1 }) });
    drawSorted(L); flush({ t, cam });
  },
  sierraNight(t, tr) {
    const c0 = TL.cuts.p2[5], k = ss(seg(t, c0, 60));
    const cam = fit({ x: 1200, y: lerp(800, 700, k), zoom: lerp(1.14, .98, k) }, SW, SH);
    plate(PLATES.snight, { t, cam, ...tr });
    // a few fires far away on the slopes: other gatherings
    for (const [x, y] of [[700, 1080], [1650, 1010], [1240, 1180]]) { const fl = .7 + .3 * Math.sin(t * 7 + x); D(dyn, x, y, 7 * fl, '#ffb050', { alpha: .9 }); D(dyn, x, y, 22, '#ff8a30', { alpha: .18 * fl }); }
    flush({ t, cam, run: 0 });
  },
};

// ================================================================== PART 3 · Cosmovisión y cierre
const P3 = {
  async build() {
    PLATES.river = up(buildRiver(), RW, RH);
    PLATES.circ = up(buildCircle(), OW, OH);
    PLATES.pdusk = up(buildPatio('dusk'), PW, PH);
    PLATES.sun = up(buildSierra('sunset', 8), SW, SH);
    PLATES.ledge = up(buildLedge(), EW2, EH2);
    PLATES.comS = up(buildCommunity('sunset'), CW, CH);
    chapter('c5', 'Parte 3', 'Cosmología: formas de ver el mundo');
  },
  shots() { const c = TL.cuts.p3; return [[c[0], this.river, .9, 'day'], [c[1], this.circle, .6, 'warm'], [c[2], this.ceremony, .6, 'dusk'], [c[3], this.elder, .6, 'warm'], [c[4], this.families, .6, 'warm'], [c[5], this.finale, .7, 'warm']]; },
  river(t, tr) {
    const k = ss(t / TL.cuts.p3[1]);
    const cam = fit({ x: lerp(1000, 1500, k), y: 700, zoom: 1.03 }, RW, RH);
    plate(PLATES.river, { t, cam, ...tr });
    // moving water: short bright streaks drifting downstream
    for (let i = 0; i < 70; i++) { const ph = (t * .25 + hash(i)) % 1, y = 680 + ph * 600, xc = lerp(1200, 1150, ph) + Math.sin(ph * 5) * 120, x = xc + (hash(i * 3) - .5) * lerp(120, 700, ph); dyn.push({ x, y, ang: (hash(i * 5) - .5) * .2, len: lerp(14, 60, ph), wid: lerp(2, 5, ph), c: [.96, .98, 1], type: 3, alpha: .55 * Math.sin(ph * Math.PI), seed: i }); }
    flush({ t, cam });
    birds(dyn, 500 + t * 26, 200, 14, t, 2, '#3a3036'); flush({ t, cam });
    show('c5', t, 1.0, 6.6, .8);
  },
  circle(t, tr) {
    const c0 = TL.cuts.p3[1], c1 = TL.cuts.p3[2], k = eio(seg(t, c0 + .8, c1 - .4));
    const cam = fit({ x: 1100, y: lerp(1640, 900, k), zoom: lerp(1.05, 1.0, k) }, OW, OH);
    plate(PLATES.circ, { t, cam, ...tr });
    const L = [], n = 18;
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, x = CIRC[0] + Math.cos(a) * 420, y = CIRC[1] + Math.sin(a) * 90; L.push({ y, draw: () => person(dyn, x, y, 140 * (.9 + Math.sin(a) * .1), { kind: ['w', 'm', 'w', 'g', 'm', 'e'][i % 6], id: i, f: Math.cos(a) > 0 ? -1 : 1, back: Math.sin(a) > .5, lit: 0, light: '#ffb070', arm: [.1 + .05 * Math.sin(t + i), .1] }) }); }
    drawSorted(L); flush({ t, cam });
  },
  ceremony(t, tr) {
    const c0 = TL.cuts.p3[2], k = ss(seg(t, c0, TL.cuts.p3[3]));
    const cam = fit({ x: FIRE[0], y: lerp(900, 960, k), zoom: lerp(.95, 1.18, k) }, PW, PH);
    plate(PLATES.pdusk, { t, cam, ...tr });
    fire(dyn, FIRE[0], FIRE[1], 150, t); flush({ t, cam, run: 0, hgt: .6 });
    smoke(dyn, FIRE[0], FIRE[1] - 180, 80, t, { n: 14, wind: .35, alpha: .13, col: '#c8b0a8', speed: .08 }); flush({ t, cam, run: 0 });
    const L = [];
    // people gathered around the fire, some seated; a violinist plays slowly
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + .2, x = FIRE[0] + Math.cos(a) * 360, y = FIRE[1] + Math.sin(a) * 110 + 10; const sit = i % 3 === 1 ? 1 : 0; L.push({ y, draw: () => person(dyn, x, y, 200, { kind: ['w', 'm', 'ew', 'm', 'w', 'b'][i % 6], id: i + 20, f: Math.cos(a) > 0 ? -1 : 1, back: Math.sin(a) < -.4 ? false : Math.sin(a) > .6, sit, lit: Math.cos(a) > 0 ? -1 : 1, light: '#ffb060', dark: .3, arm: [.15, .15 + .08 * Math.sin(t * 1.5 + i)] }) }); }
    L.push({ y: FIRE[1] - 40, draw: () => person(dyn, FIRE[0] + 520, FIRE[1] - 40, 200, { kind: 'm', id: 1, f: -1, hold: 'violin', arm: [.3, 1.2], t: t * .5, lit: -1, light: '#ffb060', dark: .3 }) });
    drawSorted(L); flush({ t, cam });
  },
  elder(t, tr) {
    const c0 = TL.cuts.p3[3], c1 = TL.cuts.p3[4], k = ss(seg(t, c0 + 4, c1));
    const camBg = fit({ x: 1180, y: lerp(640, 620, k), zoom: lerp(1.1, 1.0, k) }, SW, SH);
    plate(PLATES.sun, { t, cam: camBg, ...tr });
    const camFg = { x: EW2 / 2, y: lerp(EH2 / 2 + 60, EH2 / 2 + 20, k), zoom: lerp(1.16, 1.0, k) };
    plate(PLATES.ledge, { t, cam: camFg, ...tr });
    const point = ss(seg(t, c0 + 3.2, c0 + 4.4)) * (1 - ss(seg(t, c0 + 7.6, c0 + 8.6)));
    person(dyn, 860, 900, 440, { kind: 'e', id: 5, back: true, sit: 1, f: 0, lit: 1, light: '#ffb060', dark: .25, arm: [.15, .2 + point * 1.6], elbow: .1 });
    person(dyn, 1100, 912, 300, { kind: 'g', id: 2, back: true, sit: 1, f: 0, lit: 1, light: '#ffb060', dark: .25, arm: [.1, .1] });
    flush({ t, cam: camFg });
  },
  families(t, tr) {
    const c0 = TL.cuts.p3[4], k = ss(seg(t, c0, TL.cuts.p3[5]));
    const cam = fit({ x: lerp(HOUSE[0] + 60, HOUSE[0] + 120, k), y: HOUSE[1] + 60, zoom: lerp(1.45, 1.2, k) }, CW, CH);
    plate(PLATES.comS, { t, cam, ...tr });
    const [hx, hy] = HOUSE;
    smoke(dyn, hx + 160, hy - 190, 40, t, { n: 16, wind: .8, alpha: .3, col: '#e8c0a8' }); flush({ t, cam, run: 0 });
    const L = [];
    L.push({ y: hy + 160, draw: () => person(dyn, hx - 20, hy + 160, 160, { kind: 'w', id: 1, f: 1, lit: 1, light: '#ffc070', baby: true }) });
    L.push({ y: hy + 150, draw: () => person(dyn, hx - 110, hy + 150, 150, { kind: 'ew', id: 4, f: 1, lit: 1, light: '#ffc070' }) });
    L.push({ y: hy + 175, draw: () => person(dyn, hx + 80, hy + 175, 165, { kind: 'm', id: 2, f: -1, lit: 1, light: '#ffc070' }) });
    // children run and play on the yard
    for (let i = 0; i < 3; i++) { const ph = t * .9 + i * 2.1, x = hx + 220 + Math.sin(ph) * 180 + i * 40, y = hy + 230 + i * 26; const f = Math.cos(ph) > 0 ? 1 : -1; L.push({ y, draw: () => person(dyn, x, y, 100, { kind: i % 2 ? 'b' : 'g', id: 7 + i, f, phase: t * 9 + i, bob: 1, lit: 1, light: '#ffc070', arm: [.5 + .4 * Math.sin(t * 9 + i), .5 - .4 * Math.sin(t * 9 + i)] }) }); }
    L.push({ y: hy + 260, draw: () => goat(dyn, hx + 520, hy + 260, 48, { id: 1, f: -1, graze: .7, t }) });
    drawSorted(L); flush({ t, cam });
  },
  finale(t, tr) {
    const c0 = TL.cuts.p3[5], k = ss(seg(t, c0, 59));
    const cam = fit({ x: lerp(1200, 1180, k), y: lerp(860, 620, k), zoom: lerp(1.12, 1.0, k) }, SW, SH);
    plate(PLATES.sun, { t, cam, ...tr });
    birds(dyn, 400 + (t - c0) * 34, 380, 16, t, 4, '#2a1e2a'); flush({ t, cam });
  },
};

const PARTS = { 1: P1, 2: P2, 3: P3 };
let EDIT;
export async function setup(canvas, part) {
  PART = part; TL = await (await fetch('timeline.json')).json(); VZ = await (await fetch('audio/voz/voz.json')).json();
  await document.fonts.load('italic 500 52px "Cormorant Garamond"'); await document.fonts.load('600 50px "Cormorant Garamond"'); await document.fonts.load('500 30px "Cormorant SC"');
  E = new Impasto(canvas, { W, H, ss: 2 }); dyn = new Strokes(8192); txt = document.getElementById('txt');
  const P = PARTS[part]; await P.build();
  EDIT = P.shots().map(([t0, fn, d, look]) => [t0, fn.bind(P), d, look]);
  window.DUR = TL.dur;
  return frame;
}
function frame(t) {
  let i = 0; while (i < EDIT.length - 1 && t >= EDIT[i + 1][0]) i++;
  for (const d of Object.values(LABELS)) d.style.opacity = 0;
  E.begin([.36, .3, .26]);
  const [t0, fn, d, look] = EDIT[i];
  const post = { ...POST[look] };
  if (i === 0 && t < d) fn(t, { appear: 0, appDur: d });            // first lay-in of the part
  else if (d > 0 && t < t0 + d && i > 0) { EDIT[i - 1][1](t, {}); fn(t, { appear: t0, appDur: d }); }
  else fn(t, {});
  // end of part 3: the low sun rakes across the paint, then the light goes out
  if (PART === 3 && i === EDIT.length - 1) {
    const k = seg(t, 55.5, 59.4);
    post.light = [lerp(-.9, -.98, k), lerp(-.2, -.1, k), lerp(.3, .08, ss(k))]; post.norm = lerp(4.5, 9, k); post.lightCol = [1, .82, .6];
    post.expo = (post.expo || 1) * (1 - ss(k)); post.lift = [0, 0, 0];
  }
  E.finish(post);
}
