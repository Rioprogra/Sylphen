// Rarámuri: documental en acuarela, 3 partes de 60 s. render(t) es función pura de t (0–180 s).
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const TLD = window.TL; window.DUR = TLD.dur; window.FPS = TLD.fps;
let PAPER_IMG;
const OFF = document.createElement('canvas'); OFF.width = W * RES; OFF.height = H * RES; const octx = OFF.getContext('2d');
const MK = document.createElement('canvas'); MK.width = W / 4; MK.height = H / 4; const mctx = MK.getContext('2d');
const WORD = (txt, n = 0) => { const ws = TLD.lines.flatMap(l => l.words).filter(w => w.w.toLowerCase().startsWith(txt.toLowerCase())); return ws[Math.min(n, ws.length - 1)].t; };

function paper(c) { c.drawImage(PAPER_IMG, 0, 0, W, H); }
function skyGrad(c, top, bot, y0 = 0, y1 = H, a = .85) {
  const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, rgba(top, a)); g.addColorStop(1, rgba(bot, a * .55));
  c.fillStyle = g; c.fillRect(-W, y0 - 2000, W * 3, y1 - y0 + 4000);
}
function mistBand(c, y, h, a = .55, col = '#f1e9da') {
  const g = c.createLinearGradient(0, y - h, 0, y + h); g.addColorStop(0, rgba(col, 0)); g.addColorStop(.5, rgba(col, a)); g.addColorStop(1, rgba(col, 0));
  c.fillStyle = g; c.fillRect(-W, y - h, W * 3, h * 2);
}
// cámara de paralaje: capa con profundidad d (0 lejos … 1 cerca)
function layerCam(c, cam, d, fn) {
  c.save(); const z = 1 + (cam.z - 1) * d, cx = cam.cx ?? 960, cy = cam.cy ?? 540;
  c.translate(cx, cy); c.scale(z, z); c.translate(-cx - cam.x * d, -cy - cam.y * d); fn(); c.restore();
}
// revelado con borde de pincel (clip ondulado de izquierda a derecha)
function brushClip(c, p, seed = 1, x0 = -300, x1 = 2300) {
  const X = lerp(x0, x1, eio(p)); c.beginPath(); c.moveTo(-3000, -3000);
  for (let y = -3000; y <= 4000; y += 60) c.lineTo(X + (fbm(y * .004 + seed) - .5) * 260, y);
  c.lineTo(-3000, 4000); c.closePath(); c.clip();
}

// ============ ESCENAS ============
const LIGHT = {
  morning: { top: '#b9cbd6', bot: '#f3e2c8', tint: '#c9d6dc', far: ['#a7b6c2', '#94a6b4', '#839784', '#93a07a', '#a98a62', '#4f6540'], mist: '#efe6d4', sun: null },
  golden: { top: '#d9b98e', bot: '#f6e3c0', tint: '#e8c99a', far: ['#c2a98e', '#a99686', '#8e8f70', '#9a8f62', '#9c7a50', '#4b5a36'], mist: '#f3dfbc', sun: [1500, 330, 46, '#f2c46a'] },
  evening: { top: '#4f5878', bot: '#d9a27c', tint: '#8a7f98', far: ['#8a86a0', '#6f708c', '#56607a', '#4c5868', '#3f4a52', '#2b3530'], mist: '#c9a38e', sun: null },
  sunset: { top: '#6a5a86', bot: '#f2a65e', tint: '#d78c6c', far: ['#b48aa0', '#9a7896', '#7c6886', '#64587a', '#4a4462', '#2c2a3c'], mist: '#eab08a', sun: [1240, 600, 58, '#f7c062'] },
};
function buildAerial(L, seed) {
  const P = LIGHT[L], S = [];
  const spec = [[500, 230, .0021, .55, 0, 0], [600, 260, .0024, .62, 0, 0], [720, 290, .0022, .68, 20, .26], [840, 300, .002, .74, 50, .34], [970, 300, .0018, .82, 70, .5], [1150, 240, .0022, .92, 90, .9]];
  spec.forEach(([y, amp, f, a, trees, tsc], i) => S.push(mountainLayer({ x0: -700, x1: 2700, y, amp, freq: f, seed: seed + i * 3, col: P.far[i], a, trees, treeSc: tsc, treeCol: mixc(P.far[i], C.ink, .35), bottom: y + 520, sharp: i < 5 ? 1.45 : 1.1, streaks: 40 + i * 10 })));
  return { P, S };
}
function drawAerial(c, lt, D, cam, extra) {
  const { P, S } = D; paper(c); skyGrad(c, P.top, P.bot, 0, 700, .8);
  if (P.sun) sun(c, P.sun[0] - cam.x * .05, P.sun[1] - cam.y * .05, P.sun[2], P.sun[3], .85);
  if (extra && extra.sky) extra.sky(c);
  const depth = [.12, .22, .36, .55, .75, 1];
  S.forEach((sp, i) => {
    layerCam(c, cam, depth[i], () => {
      if (extra && extra.reveal) { c.save(); brushClip(c, extra.reveal(i), i * 3.1); blit(c, sp); c.restore(); } else blit(c, sp);
      if (i < 5) mistBand(c, [520, 620, 740, 860, 990][i] + 30, 80, .45, P.mist);
    });
  });
}

const SC = {};
// --- 1. aérea de apertura (mañana) ---
SC.aerialA = {
  build: () => buildAerial('morning', 11),
  draw(c, lt, D) {
    const cam = { x: lerp(160, -120, ss(lt / 8)), y: lerp(-20, 30, lt / 8), z: lerp(1.0, 1.08, lt / 8) };
    drawAerial(c, lt, D, cam, { reveal: i => seg(lt, .05 + i * .32, 1.5 + i * .32) });
    const b = seg(lt, 1.2, 2.4) * (1 - seg(lt, 5.6, 6.6));
    if (b > 0) { c.save(); c.globalAlpha = b;
      hand(c, 'Rarámuri', 140, 250, seg(lt, 1.2, 2.6), { font: '"Cormorant Garamond"', weight: '500', size: 128, col: C.ink });
      hand(c, 'El pueblo de la Sierra Tarahumara', 146, 316, seg(lt, 1.9, 3.2), { font: '"Cormorant Garamond"', weight: '400', size: 46, col: C.ink2 });
      withSeed(5, () => drawS(c, mk(qcurve(146, 342, 760, 338, -4, 20), 5, C.red, { prof: 'even', nb: 4, a: .8 }), seg(lt, 2.2, 3.2)));
      c.restore(); }
  }
};
// --- 2. mapa de México ---
const SIERRA = [[-108.75, 29.7], [-107.9, 29.75], [-107.15, 28.9], [-106.6, 27.9], [-106.25, 26.9], [-106.35, 26.0], [-107.0, 25.75], [-107.7, 26.2], [-108.25, 26.9], [-108.6, 27.8], [-108.9, 28.8]];
const proj = (lon, lat) => { const p = GEO.proj; return [960 + (lon - p.lon0) * p.k * p.c, 540 - (lat - p.lat0) * p.k]; };
function inPoly(x, y, poly) { let s = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) s = !s; } return s; }
SC.map = {
  build() {
    const sierra = SIERRA.map(p => proj(...p)), peaks = [];
    withSeed(41, () => { let n = 0, guard = 0; while (n < 70 && guard++ < 5000) { const x = rnd(680, 800), y = rnd(250, 440); if (!inPoly(x, y, sierra) || !inPoly(x, y, GEO.chihuahua[0])) continue; peaks.push([x, y]); n++; } });
    peaks.sort((a, b) => a[1] - b[1]);
    const glyphs = withSeed(42, () => peaks.map(([x, y], i) => { const w = rnd(5, 8), h = rnd(5, 9); return [mk([[x - w, y], [x, y - h], [x + w * .9, y]], 1.6, i % 3 ? '#6d6a3e' : '#4e6e3c', { prof: 'even', nb: 0, a: .85, rough: .25 }), mk(polar(x + rnd(-6, 6), y + 3, -1.57, 3, 0, 3), 3.2, '#4e6e3c', { prof: 'leaf', nb: 0, a: .7 })]; }).flat());
    const coast = withSeed(43, () => GEO.mexico.map(r => mk(r, 2.2, C.ink2, { prof: 'even', nb: 0, a: .55, rough: .3 })));
    const chi = withSeed(44, () => mk(GEO.chihuahua[0], 2.6, '#8e2e1c', { prof: 'even', nb: 0, a: .7, rough: .3 }));
    return { glyphs, coast, chi };
  },
  draw(c, lt, D, t) {
    paper(c);
    const pz = eio(seg(t, 14.0, 18.8)), z = lerp(1, 3.1, pz), fx = lerp(960, 742, pz), fy = lerp(560, 352, pz);
    c.save(); c.translate(960, 540); c.scale(z, z); c.translate(-fx, -fy);
    withSeed(50, () => {
      wash(c, [[-200, -200], [2200, -200], [2200, 1300], [-200, 1300]], '#a9c3cf', .32, 2, 6);
      for (const r of GEO.neighbors) wash(c, r, '#e4d6bb', .55, 2, 1.2);
    });
    c.save(); brushClip(c, seg(t, 5.6, 7.4), 2.2, 150, 1900);
    withSeed(51, () => { for (const r of GEO.mexico) wash(c, r, '#d8b47e', .7, 3, 1.6); });
    for (const s of D.coast) drawS(c, s);
    c.restore();
    // Chihuahua
    const pc = seg(t, WORD('Chihuahua') - .1, WORD('Chihuahua') + .9);
    if (pc > 0) { c.save(); const [cx, cy] = [785, 330]; c.beginPath(); c.arc(cx, cy, 190 * eo(pc), 0, 7); c.clip();
      withSeed(52, () => wash(c, GEO.chihuahua[0], C.red, .5, 3, 1)); drawS(c, D.chi); c.restore(); }
    // sierra
    const ps = seg(t, WORD('Sierra') - .3, WORD('Sierra') + 1.6);
    if (ps > 0) { withSeed(53, () => { c.save(); c.beginPath(); GEO.chihuahua[0].forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.clip(); c.globalAlpha = ss(ps); wash(c, SIERRA.map(p => proj(...p)), '#6f7f45', .28, 2, 1.2); c.restore(); }); drawList(c, D.glyphs, ps); }
    c.restore();
    // rótulos (en pantalla, sin zoom)
    const S = (x, y) => [(x - fx) * z + 960, (y - fy) * z + 540];
    const fadeWide = 1 - seg(t, 13.6, 14.6);
    c.save(); c.globalAlpha = fadeWide;
    hand(c, 'MÉXICO', 1010, 600, seg(t, 6.8, 7.8), { font: '"Cormorant Garamond"', weight: '500', size: 64, col: C.ink2 });
    hand(c, 'Océano Pacífico', 470, 760, seg(t, 7.0, 8.0), { size: 34, col: '#4b6b7a' });
    hand(c, 'Golfo de México', 1300, 470, seg(t, 7.2, 8.2), { size: 34, col: '#4b6b7a' });
    hand(c, 'Estados Unidos', 470, 170, seg(t, 7.3, 8.3), { size: 30, col: '#6b6256', a: .7 });
    c.restore();
    { const [ax, ay] = S(790, 330); note(c, t, WORD('Chihuahua') + .3, 14.2, ax + 30, ay - 10, ax + 150, ay - 110, 'Chihuahua', { size: 46, col: '#8e2e1c' }); }
    { const [ax, ay] = S(770, 360); note(c, t, WORD('rarámuri') - .1, 14.2, ax + 10, ay + 30, ax + 120, ay + 150, 'pueblo rarámuri (tarahumara)', { size: 40 }); }
    { const [ax, ay] = S(730, 360); note(c, t, WORD('Tarahumara', 1) + .2, 22.5, ax - 20, ay, ax - 560, ay - 150, 'Sierra Tarahumara', { size: 56, col: C.ink }); }
    { const [ax, ay] = S(745, 395); note(c, t, WORD('Tarahumara', 1) + 1.6, 22.5, null, null, ax - 560, ay - 60, 'parte de la Sierra Madre Occidental', { size: 32, col: C.ink2 }); }
  }
};
// --- 3. barrancas y bosques ---
SC.canyon = {
  build() {
    const lay = [];
    lay.push(mountainLayer({ y: 430, amp: 110, freq: .0025, seed: 71, col: '#a7b6c2', a: .55, bottom: 900, sharp: 1.3 }));
    lay.push(mountainLayer({ y: 520, amp: 90, freq: .0017, seed: 72, col: '#b9a08a', a: .6, bottom: 1000, sharp: 1.6, trees: 40, treeSc: .22, treeCol: '#6f7a62' }));
    lay.push(mountainLayer({ y: 600, amp: 120, freq: .002, seed: 73, col: '#c08a66', a: .55, bottom: 1100, sharp: 1.5, trees: 60, treeSc: .3, treeCol: '#5d6e48', fade: .3 }));
    // paredes de la barranca
    const wall = (side, seed) => withSeed(seed, () => {
      const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40, x = side < 0 ? lerp(-260, 900, u) : lerp(2180, 1040, u); const y = lerp(side < 0 ? 330 : 370, 1240, Math.pow(u, .62)) - (fbm(u * 7 + seed) - .5) * 110 * (1 - u * .5); pts.push([x, y]); }
      return canvasSprite(-520, 300, 2960, 1120, c => {
        const poly = side < 0 ? [...pts, [860, 1400], [-520, 1400]] : [...pts, [1080, 1400], [2440, 1400]];
        washGrad(c, poly, side < 0 ? C.rock : C.rockD, .78, .55, 560, 1300, 3, 3);
        for (let k = 0; k < 70; k++) { const i = Math.floor(rnd(2, 38)), [x, y] = pts[i], dy = rnd(10, 260); drawS(c, mk(qcurve(x - side * rnd(-40, 160), y + dy, x - side * rnd(200, 520), y + dy + rnd(-20, 40), rnd(-10, 10), 10), rnd(4, 11), pick([C.rockD, C.rockL, '#8a5a3c', '#a5704c']), { prof: 'even', nb: 3, a: .35 })); }
        for (let k = 0; k < 40; k++) { const i = Math.floor(rnd(1, 36)), [x, y] = pts[i]; drawS(c, mk(qcurve(x - side * rnd(0, 120), y + rnd(10, 40), x - side * rnd(0, 140), y + rnd(120, 320), rnd(-10, 10), 8), rnd(5, 14), mixc(C.rockD, C.ink, .3), { prof: 'tip', nb: 3, a: .3 })); }
        drawS(c, mk(pts, 5, mixc(C.rockD, C.ink, .4), { prof: 'even', nb: 4, a: .6 }));
        for (let k = 0; k < 70; k++) { const i = Math.floor(rnd(0, 26)), [x, y] = pts[i]; const T = pine(rnd(.4, .75), mixc(C.pine, C.pineD, rnd())); c.save(); c.translate(x + rnd(-40, 40), y + rnd(0, 120 * (1 - i / 40))); for (const s of T) drawS(c, s); c.restore(); }
        for (let k = 0; k < 18; k++) { const i = Math.floor(rnd(0, 34)), [x, y] = pts[i]; const T = oak(rnd(.35, .55)); c.save(); c.translate(x - side * rnd(20, 200), y + rnd(40, 200)); for (const s of T) drawS(c, s); c.restore(); }
      });
    });
    const river = withSeed(75, () => canvasSprite(700, 1050, 560, 400, c => {
      const L = [], R = []; for (let i = 0; i <= 20; i++) { const y = 1100 + i * 14, x = 970 + Math.sin(i * .5) * 50; L.push([x - 20 - i * 2.2, y]); R.push([x + 20 + i * 2.2, y]); }
      wash(c, [...L, ...R.reverse(), ], C.river, .8, 3, 2);
      for (let k = 0; k < 10; k++) { const y = rnd(1110, 1370), x = 970 + Math.sin((y - 1100) / 14 * .5) * 50; drawS(c, mk(qcurve(x - 14, y, x + 14, y, 1, 4), 2, '#eef2f0', { prof: 'even', nb: 0, a: .7 })); }
    }));
    const front = withSeed(79, () => canvasSprite(-500, 760, 1500, 800, c => { const R = []; for (let i = 0; i <= 40; i++) { const u = i / 40, x = lerp(-500, 900, u); R.push([x, 900 + Math.pow(u, 2.2) * 500 - (fbm(u * 5) - .5) * 80]); }
      washGrad(c, [...R, [-500, 1560]], '#5a4a3a', .9, .95, 860, 1400, 3, 3); drawS(c, mk(R, 6, C.ink2, { prof: 'even', nb: 4, a: .6 }));
      for (let k = 0; k < 26; k++) { const [x, y] = R[Math.floor(rnd(0, 26))]; const T = pine(rnd(.7, 1.1), C.pineD); c.save(); c.translate(x, y + rnd(0, 30)); for (const s of T) drawS(c, s); c.restore(); } }));
    return { lay, wl: wall(-1, 76), wr: wall(1, 77), river, front };
  },
  draw(c, lt, D, t) {
    paper(c);
    const k = ss(lt / 15), cam = { x: lerp(-60, 60, k), y: lerp(-60, 180, eio(seg(lt, 1, 13))), z: lerp(1.0, 1.1, k) };
    layerCam(c, cam, .05, () => skyGrad(c, '#bccbd3', '#f3e2c8', -200, 640, .8));
    D.lay.forEach((sp, i) => layerCam(c, cam, [.15, .3, .45][i], () => { blit(c, sp); mistBand(c, [500, 580, 660][i], 60, .4); }));
    layerCam(c, cam, .7, () => { blit(c, D.river); mistBand(c, 1010, 90, .35); blit(c, D.wl); blit(c, D.wr); });
    layerCam(c, cam, 1, () => blit(c, D.front));
    for (let i = 0; i < 3; i++) { const a = lt * .35 + i * 2.1; bird(c, 1250 + Math.cos(a) * 140, 330 + Math.sin(a) * 40 - cam.y * .2, .9, t, i); }
    note(c, t, WORD('montañas') - .2, 33, null, null, 1380, 230 - cam.y * .15, 'montañas', { size: 44 });
    note(c, t, WORD('barrancas') + .2, 33, 970, 1000 - cam.y * .7, 1250, 640, 'barrancas', { size: 44 });
    note(c, t, WORD('bosques') + .4, 33, 360, 560 - cam.y * .7, 160, 330, 'bosques de pino y encino', { size: 44 });
  }
};
// --- 4. comunidades: rancherías dispersas (Tema 2) ---
const HOUSES = [[540, 760, 1.25], [880, 700, .9], [1290, 790, 1.1], [300, 640, .6], [1600, 660, .62], [1110, 610, .5], [700, 590, .45], [1780, 760, .8], [160, 860, 1.0], [1450, 560, .4], [420, 540, .38], [960, 520, .34], [1880, 560, .36], [1230, 520, .3], [620, 500, .3], [1640, 500, .3]];
SC.pueblo = {
  build() {
    const mt = [mountainLayer({ y: 430, amp: 120, seed: 81, col: '#a7b6c2', a: .55, bottom: 900 }), mountainLayer({ y: 520, amp: 140, seed: 82, col: '#8a9c84', a: .6, bottom: 1000, trees: 50, treeSc: .26, treeCol: '#55664a' })];
    const slope = withSeed(83, () => canvasSprite(-400, 380, 2800, 1100, c => {
      const R = ridgeLine(-400, 2400, 560, 90, .0015, 8, 20, 1);
      washGrad(c, [...R, [2400, 1480], [-400, 1480]], C.ochre, .62, .5, 500, 1100, 3, 3);
      // milpas pequeñas y veredas
      for (let k = 0; k < 9; k++) { const x = rnd(0, 1900), y = rnd(600, 980), w = rnd(80, 180) * (y / 900), h = w * .35;
        wash(c, [[x, y], [x + w, y - h * .2], [x + w * 1.05, y + h], [x + w * .05, y + h * 1.1]], '#b5a25e', .45, 2, 2);
        for (let r = 0; r < 6; r++) drawS(c, mk(qcurve(x + 6, y + r * h / 6 + 4, x + w - 4, y + r * h / 6 - h * .2 + 4, 0, 6), 2, '#7d7a40', { prof: 'even', nb: 0, a: .5 })); }
      drawS(c, mk(qctrl(-100, 1000, 700, 820, 1700, 900, 30), 9, '#d9c49c', { prof: 'even', nb: 4, a: .7 }));
      drawS(c, mk(qctrl(900, 1100, 1200, 760, 1500, 600, 24), 6, '#d9c49c', { prof: 'even', nb: 3, a: .6 }));
      for (let k = 0; k < 40; k++) { const T = rnd() < .6 ? pine(rnd(.4, .9)) : oak(rnd(.5, .9)); const x = rnd(-300, 2300), y = rnd(560, 1100); c.save(); c.translate(x, y); for (const s of T) drawS(c, s); c.restore(); }
      for (let k = 0; k < 60; k++) { const T = rnd() < .5 ? shrub(rnd(.6, 1.2)) : grass(rnd(.8, 1.4)); c.save(); c.translate(rnd(-300, 2300), rnd(620, 1100)); for (const s of T) drawS(c, s); c.restore(); }
    }));
    const houses = HOUSES.map(([x, y, s], i) => ({ x, y, s, spr: sprite(house(s, 200 + i)) }));
    return { mt, slope, houses };
  },
  draw(c, lt, D, t) {
    paper(c);
    const k = eio(seg(lt, 6.5, 12.5)), cam = { x: lerp(-180, 0, k), y: lerp(60, 0, k), z: lerp(1.3, 1.0, k), cx: 760, cy: 620 };
    layerCam(c, cam, .1, () => skyGrad(c, '#c4d2d8', '#f3e2c8', -100, 600, .75));
    D.mt.forEach((sp, i) => layerCam(c, cam, [.25, .45][i], () => { blit(c, sp); mistBand(c, [520, 620][i], 60, .4); }));
    layerCam(c, cam, .85, () => {
      blit(c, D.slope);
      const burst = seg(t, WORD('numerosas') - .3, WORD('comunidades') + .6);
      D.houses.forEach((h, i) => {
        const late = i >= 8, a = late ? ss(seg(burst, (i - 8) / 10, (i - 8) / 10 + .3)) : ss(seg(lt, .2 + i * .15, 1.4 + i * .15));
        blit(c, h.spr, h.x, h.y, a); if (a > .5 && i % 2 === 0) smoke(c, h.x + 20 * h.s, h.y - 60 * h.s, h.s, t + i, .3 * a);
      });
      // familias
      person(c, 640, 800, 1.05, { g: 'w', act: 'stand', t, seed: 3, skirt: C.red, blouse: C.gold, scarf: C.blue });
      person(c, 676, 806, 1.0, { g: 'k', girl: true, act: 'stand', t, seed: 4, skirt: C.violet, blouse: C.pink, scarf: C.red });
      person(c, 612, 804, 1.0, { g: 'k', act: 'wave', t, seed: 5 });
      person(c, lerp(980, 1130, seg(lt, 0, 17)), 880 - seg(lt, 0, 17) * 40, 1.05, { g: 'm', act: 'walk', t, seed: 6, speed: .8 });
      person(c, lerp(940, 1090, seg(lt, 0, 17)), 884 - seg(lt, 0, 17) * 40, 1.0, { g: 'w', act: 'walk', t, ph: 1.3, seed: 7, speed: .8, skirt: C.green, blouse: C.white, scarf: C.red });
      person(c, 1380, 840, .95, { g: 'w', act: 'stand', t, seed: 8, skirt: C.blue, blouse: C.pink, scarf: C.gold });
      goat(c, 1450, 850, .9, { t, graze: 1, seed: 9 }); goat(c, 1500, 870, .85, { t, graze: 1, ph: 2, seed: 10, col: '#8a6a4a', flip: 1 });
    });
    note(c, t, WORD('comunidades') + .2, 52, null, null, 120, 330, 'rancherías dispersas en la sierra', { size: 42 });
    // dato censal
    const a = seg(t, WORD('censales') - .1, WORD('censales') + .8) * (1 - seg(t, 50.6, 51.6));
    if (a > 0) {
      c.save(); c.globalAlpha = a; const x = 1180, y = 170;
      const n = Math.round(91554 * eo(seg(t, WORD('censales'), WORD('censales') + 2.2))), s = n.toLocaleString('es-MX').replace(/,/g, ' ');
      hand(c, s, x, y + 90, 1, { font: '"Cormorant Garamond"', weight: '600', size: 112, col: C.ink, haloA: .85 });
      hand(c, 'hablantes de lengua rarámuri (tarahumara),', x + 4, y + 146, seg(t, WORD('miles') - .2, WORD('miles') + 1), { size: 36, haloA: .85 });
      hand(c, 'de 3 años y más', x + 4, y + 190, seg(t, WORD('miles') + .4, WORD('miles') + 1.4), { size: 36, haloA: .85 });
      hand(c, 'INEGI · CENSO DE POBLACIÓN Y VIVIENDA 2020', x + 6, y + 238, seg(t, WORD('miles') + .8, WORD('miles') + 2.2), { font: '"IBM Plex Mono"', weight: '400', size: 19, col: C.ink2, haloA: .85 });
      withSeed(84, () => drawS(c, mk(qcurve(x, y + 110, x + 330, y + 106, -3, 14), 5, C.red, { prof: 'even', nb: 4, a: .75 }), seg(t, WORD('censales') + .4, WORD('censales') + 1.2)));
      c.restore();
    }
  }
};
// --- 5. aérea dorada (cierre de la parte 1) ---
SC.aerialB = { build: () => buildAerial('golden', 31), draw(c, lt, D, t) { drawAerial(c, lt, D, { x: lerp(-80, 140, lt / 9), y: lerp(10, -10, lt / 9), z: lerp(1.04, 1.12, lt / 9) }, { sky: c => { for (let i = 0; i < 4; i++) bird(c, 600 + lt * 30 + i * 46, 300 + Math.sin(i * 2) * 30, .8, t, i); } }); } };

// --- 6. milpa: maíz y frijol (Tema 3) ---
SC.milpa = {
  build() {
    const mt = [mountainLayer({ y: 420, amp: 130, seed: 91, col: '#a7b6c2', a: .55, bottom: 900 }), mountainLayer({ y: 520, amp: 150, seed: 92, col: '#8a9c84', a: .62, bottom: 1000, trees: 60, treeSc: .3, treeCol: '#55664a' })];
    const field = withSeed(93, () => canvasSprite(-400, 420, 2800, 1000, c => {
      const R = ridgeLine(-400, 2400, 600, 60, .0015, 3, 20, 1);
      washGrad(c, [...R, [2400, 1420], [-400, 1420]], C.ochre, .6, .55, 560, 1100, 3, 3);
      wash(c, [[760, 640], [1900, 610], [2100, 1100], [600, 1100]], '#9c7a50', .35, 3, 6);
      for (let r = 0; r < 12; r++) { const y = 650 + r * r * 3.4 + r * 6; drawS(c, mk(qcurve(760 - r * 14, y, 1900 + r * 16, y - 26, -4, 16), 3 + r * .4, '#7a5a3a', { prof: 'even', nb: 3, a: .45 })); }
      for (let k = 0; k < 30; k++) { const T = rnd() < .6 ? pine(rnd(.4, .8)) : oak(rnd(.5, .8)); c.save(); c.translate(rnd(-300, 700), rnd(600, 760)); for (const s of T) drawS(c, s); c.restore(); }
      for (let k = 0; k < 40; k++) { const T = grass(rnd(.8, 1.5)); c.save(); c.translate(rnd(-300, 2300), rnd(900, 1100)); for (const s of T) drawS(c, s); c.restore(); }
    }));
    const casa = sprite(house(1.6, 301, { stone: true }));
    const rows = []; for (let r = 0; r < 5; r++) for (let i = 0; i < 9; i++) { const v = r / 4, y = 670 + v * v * 330 + v * 40; rows.push({ x: 840 + i * (120 + r * 20) - r * 30 + hash(r * 9 + i) * 30, y, s: .45 + v * .75, seed: 400 + r * 20 + i }); }
    return { mt, field, casa, rows };
  },
  draw(c, lt, D, t) {
    paper(c);
    const cam = { x: lerp(-60, 40, ss(lt / 15)), y: 0, z: lerp(1.0, 1.1, ss(lt / 15)), cx: 1100, cy: 760 };
    layerCam(c, cam, .1, () => skyGrad(c, '#c4d2d8', '#f3e2c8', -100, 600, .75));
    D.mt.forEach((sp, i) => layerCam(c, cam, [.25, .45][i], () => { blit(c, sp); mistBand(c, [520, 620][i], 60, .4); }));
    layerCam(c, cam, .9, () => {
      blit(c, D.field); blit(c, D.casa, 330, 690); smoke(c, 360, 600, 1.4, t, .3);
      const gC = lerp(.35, 1, ss(seg(t, WORD('agricultura'), WORD('maíz') + .4))), gB = seg(t, WORD('frijol') - .2, WORD('frijol') + 1.2);
      const people = [[1080, 930, 2.0, { g: 'm', act: 'hoe', speed: .5, seed: 11, sash: C.red }], [1500, 880, 1.7, { g: 'm', act: 'hoe', speed: .45, ph: 2, seed: 12, band: C.blue, flip: 1 }], [lerp(470, 720, lt / 16), 905, 1.8, { g: 'w', act: 'walk', speed: .55, seed: 13, skirt: C.blue, blouse: C.red, scarf: C.gold }], [560, 875, 1.1, { g: 'k', girl: true, act: 'stand', seed: 14, skirt: C.pink, blouse: C.gold, scarf: C.violet }]];
      const items = [...D.rows.map(r => ({ y: r.y, f: () => { const S = corn(r.s, gC, r.seed); c.save(); c.translate(r.x, r.y); for (const s of S) drawS(c, s); c.restore();
        if (gB > 0) { const B = bean(r.s * .9, gB, r.seed + 7); c.save(); c.translate(r.x + 40 * r.s, r.y + 4); drawList(c, B, gB); c.restore(); } } })),
        ...people.map(([x, y, s, o]) => ({ y, f: () => person(c, x, y, s, { ...o, t }) }))];
      items.sort((a, b) => a.y - b.y).forEach(it => it.f());
    });
    note(c, t, WORD('maíz') - .1, 75.4, 1310, 560, 1430, 380, 'maíz', { size: 54 });
    note(c, t, WORD('frijol') + .2, 75.4, 1400, 900, 1640, 1000, 'frijol', { size: 54 });
    note(c, t, WORD('comunitario') + .2, 70, null, null, 1290, 250, 'trabajo en la milpa', { size: 42 });
  }
};
// --- 7. artesanías y alimentos (lámina) ---
function basketStrokes() { return withSeed(501, () => { const S = [], rx = 130, ry = 46, h = 120;
  for (let i = 0; i < 16; i++) { const y = -h + i * h / 15, rr = rx * (1 - .14 * (i / 15)); S.push(mk(ellipsePts(0, y, rr, ry * (1 - .14 * i / 15), 24, 0, Math.PI), 9, i % 2 ? '#c9a45a' : '#a8843e', { prof: 'even', nb: 3, a: .8 })); }
  for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI, x = Math.cos(a) * rx; S.push(mk(qcurve(x, -h + Math.sin(a) * ry, x * .86, Math.sin(a) * ry * .86, 0, 6), 3, '#7a5a2a', { prof: 'even', nb: 0, a: .5 })); }
  S.push(mk(ellipsePts(0, -h, rx, ry, 36), 6, '#8a6a32', { prof: 'even', nb: 3, a: .85 })); return S; }); }
function basketSprite() { return withSeed(504, () => canvasSprite(-170, -200, 340, 280, c => { wash(c, [...ellipsePts(0, -120, 132, 47, 20, Math.PI, 0), ...ellipsePts(0, 0, 114, 40, 20, 0, Math.PI)], '#d8b56a', .55, 3, 1.5); wash(c, ellipsePts(0, -120, 120, 40, 24), '#8a6a32', .4, 2, 1); for (const s of basketStrokes()) drawS(c, s); })); }
function ollaSprite() { return withSeed(502, () => canvasSprite(-150, -260, 300, 290, c => {
  wash(c, ellipsePts(0, -100, 118, 100, 36), '#b0603a', .85, 3, 1.5);
  wash(c, [[-58, -190], [58, -190], [70, -228], [-70, -228]], '#9c4f30', .9, 3, 1);
  wash(c, ellipsePts(-40, -130, 34, 44, 20), '#d99a6a', .35, 2, 2);
  drawS(c, mk(ellipsePts(0, -228, 70, 12, 30), 5, '#5a2e1c', { prof: 'even', nb: 0, a: .7 }));
  for (let i = 0; i < 3; i++) drawS(c, mk(ellipsePts(0, -150 + i * 22, 100 - i * 4, 20, 26, 0, Math.PI), 3, '#5a2e1c', { prof: 'even', nb: 0, a: .55 }));
  drawS(c, mk(ellipsePts(0, -100, 118, 100, 36, -.2, Math.PI * .6), 6, '#6a3420', { prof: 'even', nb: 3, a: .6 })); })); }
function foodSprite() { return withSeed(503, () => canvasSprite(-180, -90, 520, 160, c => {
  wash(c, ellipsePts(0, 0, 150, 44, 36), '#4a3c34', .85, 3, 1.5);
  for (let i = 0; i < 3; i++) { wash(c, ellipsePts(-30 + i * 22, -8 - i * 7, 84, 26, 30), mixc('#ead7a8', '#d9bc80', i / 3), .9, 2, 1); drawS(c, mk(ellipsePts(-30 + i * 22, -8 - i * 7, 84, 26, 30), 2.4, '#a8844e', { prof: 'even', nb: 0, a: .6 })); for (let k = 0; k < 8; k++) { const x = -30 + i * 22 + rnd(-60, 60), y = -8 - i * 7 + rnd(-14, 14); c.fillStyle = rgba('#8a6a3a', .5); c.beginPath(); c.arc(x, y, rnd(2, 4), 0, 7); c.fill(); } }
  wash(c, [...ellipsePts(240, -10, 78, 26, 20, 0, Math.PI), ...ellipsePts(240, -10, 78, 22, 20, Math.PI, Math.PI * 2)], '#9c4f30', .85, 3, 1);
  wash(c, ellipsePts(240, -18, 66, 18, 26), '#c9a46a', .95, 3, 1);
  for (let k = 0; k < 40; k++) { c.fillStyle = rgba('#a88450', .5); c.beginPath(); c.arc(240 + rnd(-55, 55), -18 + rnd(-12, 12), 1.6, 0, 7); c.fill(); } })); }
function reveal(c, spr, x, y, p, seed) { if (p <= 0) return; c.save(); c.translate(x, y); if (p < 1) brushClip(c, p, seed, spr.x0 - 120, spr.x1 + 120); blit(c, spr); c.restore(); }
SC.objetos = {
  build: () => ({ basket: basketSprite(), olla: ollaSprite(), food: foodSprite() }),
  draw(c, lt, D, t) {
    paper(c);
    const z = lerp(1.0, 1.05, lt / 7); c.save(); c.translate(960, 560); c.scale(z, z); c.translate(-960, -560);
    withSeed(505, () => wash(c, ellipsePts(960, 760, 760, 70, 30), '#c4a77c', .25, 3, 4));
    reveal(c, D.basket, 400, 760, seg(t, WORD('artesanías') - .5, WORD('artesanías') + .8), 1);
    reveal(c, D.olla, 900, 770, seg(t, WORD('artesanías') + .1, WORD('artesanías') + 1.3), 2);
    reveal(c, D.food, 1360, 740, seg(t, WORD('alimentos') - .4, WORD('alimentos') + .9), 3);
    c.restore();
    note(c, t, WORD('artesanías') + .2, 81.4, 400, 600, 180, 380, 'cestería tejida con palma y sotol', { size: 42 });
    note(c, t, WORD('artesanías') + .8, 81.4, 900, 520, 780, 400, 'ollas de barro', { size: 42 });
    note(c, t, WORD('alimentos') + .1, 81.4, 1420, 720, 1240, 900, 'tortillas y pinole de maíz', { size: 42 });
  }
};
// --- 8. pastoreo de cabras ---
SC.cabras = {
  build() {
    const mt = [mountainLayer({ y: 430, amp: 120, seed: 111, col: '#a7b6c2', a: .55, bottom: 900 }), mountainLayer({ y: 540, amp: 120, seed: 112, col: '#8a9c84', a: .62, bottom: 1000, trees: 50, treeSc: .3, treeCol: '#55664a' })];
    const slope = withSeed(113, () => canvasSprite(-400, 420, 2800, 1000, c => {
      const R = ridgeLine(-400, 2400, 640, 70, .0016, 12, 20, 1);
      washGrad(c, [...R, [2400, 1420], [-400, 1420]], '#b8a06a', .6, .5, 560, 1100, 3, 3);
      for (let k = 0; k < 30; k++) { const T = rnd() < .5 ? pine(rnd(.5, .9)) : oak(rnd(.5, .9)); c.save(); c.translate(rnd(-300, 2300), rnd(640, 760)); for (const s of T) drawS(c, s); c.restore(); }
      for (let k = 0; k < 70; k++) { const T = rnd() < .4 ? shrub(rnd(.7, 1.3)) : grass(rnd(1, 1.6)); c.save(); c.translate(rnd(-300, 2300), rnd(760, 1100)); for (const s of T) drawS(c, s); c.restore(); }
      for (let i = 0; i < 16; i++) { const x = 1250 + i * 34, y = 760 + i * 6; drawS(c, mk([[x, y], [x + rnd(-2, 2), y - 46]], 4, C.woodD, { prof: 'even', nb: 0, a: .85 })); }
      drawS(c, mk(qcurve(1250, 736, 1790, 826, 4, 20), 4, C.wood, { prof: 'even', nb: 2, a: .8 }));
      drawS(c, mk(qcurve(1250, 752, 1790, 842, 4, 20), 4, C.wood, { prof: 'even', nb: 2, a: .8 }));
    }));
    return { mt, slope, casa: sprite(house(1.5, 120, { stone: false })) };
  },
  draw(c, lt, D, t) {
    paper(c);
    const cam = { x: lerp(60, -140, ss(lt / 9)), y: 0, z: 1.38, cx: 1000, cy: 840 };
    layerCam(c, cam, .1, () => skyGrad(c, '#c4d2d8', '#f3e2c8', -100, 600, .75));
    D.mt.forEach((sp, i) => layerCam(c, cam, [.25, .45][i], () => { blit(c, sp); mistBand(c, [520, 640][i], 60, .4); }));
    layerCam(c, cam, .9, () => {
      blit(c, D.slope); blit(c, D.casa, 1500, 700); smoke(c, 1530, 610, 1.3, t, .3);
      person(c, 1420, 760, 1.4, { g: 'm', act: 'stand', t, seed: 21, band: C.red });
      const G = [[600, 900, 1.3, C.cream], [720, 930, 1.2, '#8a6a4a'], [820, 880, 1.1, C.cream], [930, 950, 1.35, '#3d3129'], [1040, 905, 1.15, C.cream], [470, 960, 1.4, '#c8b088'], [1150, 940, 1.2, '#8a6a4a']];
      const items = G.map(([x, y, s, col], i) => ({ y, f: () => goat(c, x + Math.sin(t * .3 + i) * 10, y, s * 1.5, { t, graze: 1, ph: i * 1.7, seed: 30 + i, col, flip: i % 2 }) }));
      items.push({ y: 980, f: () => person(c, lerp(330, 480, lt / 9), 990, 2.3, { g: 'k', girl: true, act: 'walk', t, speed: .6, seed: 22, skirt: C.red, blouse: C.blue, scarf: C.gold }) });
      items.sort((a, b) => a.y - b.y).forEach(i => i.f());
    });
    note(c, t, 82.2, 89.4, null, null, 140, 300, 'pastoreo de cabras', { size: 46 });
    note(c, t, 83.0, 89.4, null, null, 140, 352, 'y vivienda de madera y piedra', { size: 38, col: C.ink2 });
  }
};
// --- 9. celebración comunitaria (atardecer / noche) ---
function buildFiesta(seed) {
  const mt = [mountainLayer({ y: 440, amp: 260, seed: seed, col: '#5a6080', a: .7, bottom: 1000, sharp: 1.45 }), mountainLayer({ y: 560, amp: 220, seed: seed + 1, col: '#3f4660', a: .8, bottom: 1100, trees: 60, treeSc: .32, treeCol: '#2c3040', sharp: 1.45 })];
  const ground = withSeed(seed + 2, () => canvasSprite(-400, 560, 2800, 900, c => {
    const R = ridgeLine(-400, 2400, 680, 40, .002, seed, 20, 1);
    washGrad(c, [...R, [2400, 1460], [-400, 1460]], '#4a3a30', .85, .9, 640, 1200, 3, 3);
    for (let k = 0; k < 24; k++) { const T = pine(rnd(.5, 1), '#2a3428'); c.save(); c.translate(rnd(-300, 2300), rnd(660, 720)); for (const s of T) drawS(c, s); c.restore(); }
  }));
  return { mt, ground };
}
const DANCERS = [['m', C.red], ['w', C.red, C.gold, C.blue], ['m', C.blue], ['w', C.violet, C.pink, C.red], ['m', C.red], ['w', C.blue, C.red, C.gold], ['m', C.gold], ['w', C.green, C.gold, C.red], ['m', C.red], ['w', C.pink, C.white, C.violet]];
function drawFiesta(c, lt, D, t, cam, o = {}) {
  paper(c);
  layerCam(c, cam, .08, () => { skyGrad(c, o.skyTop || '#3e4668', o.skyBot || '#d9956a', -600, 720, .9);
    if (o.stars) withSeed(5, () => { for (let i = 0; i < 90; i++) { const x = rnd(-200, 2200), y = rnd(-700, 420); c.fillStyle = rgba('#f4ecd8', o.stars * rnd(.3, .9) * (.7 + .3 * Math.sin(t * 2 + i))); c.beginPath(); c.arc(x, y, rnd(1, 2.4), 0, 7); c.fill(); } });
    if (o.moon) moon(c, 1460, 40, 34); });
  D.mt.forEach((sp, i) => layerCam(c, cam, [.2, .4][i], () => blit(c, sp)));
  layerCam(c, cam, .9, () => {
    blit(c, D.ground);
    const fx = 960, fy = 860, items = [];
    const n = DANCERS.length, rx = o.rx || 300, ry = o.ry || 80;
    DANCERS.forEach((d, i) => { const a = i / n * Math.PI * 2 + t * (o.spin ?? .18), x = fx + Math.cos(a) * rx, y = fy + Math.sin(a) * ry, s = 1.55 + Math.sin(a) * .25;
      items.push({ y, f: () => person(c, x, y, s, { g: d[0], act: 'dance', t, ph: i * .9, speed: .9, seed: 60 + i, band: d[1], sash: d[1], skirt: d[1], blouse: d[2], scarf: d[3], flip: Math.cos(a) > 0 ? 0 : 1, skin: '#7a4c32' }) }); });
    items.push({ y: fy + 1, f: () => fire(c, fx, fy + 6, 1.3, t) });
    // músicos
    const out = {};
    items.push({ y: 905, f: () => { person(c, 470, 905, 1.85, { g: 'm', act: 'violin', t, seed: 70, band: C.red, out, skin: '#7a4c32' });
      // violín y arco
      const s = 1.85; withSeed(71, () => { const vx = 470 + 22 * s, vy = 905 - 84 * s; wash(c, ellipsePts(vx, vy, 9 * s, 5 * s, 16), '#8a4a22', .95, 2, .5); drawS(c, mk([[vx, vy], [vx + 28 * s, vy - 10 * s]], 2.4 * s, '#4a2a16', { prof: 'even', nb: 0, a: .9 }));
        const bx = out.handR ? 470 + out.handR[0] * s : vx; const by = out.handR ? 905 + out.handR[1] * s : vy; drawS(c, mk([[bx - 26 * s, by + 8 * s], [bx + 26 * s, by - 12 * s]], 1.4 * s, '#d9c49c', { prof: 'even', nb: 0, a: .9 })); }); } });
    items.push({ y: 915, f: () => { person(c, 330, 915, 1.8, { g: 'm', act: 'drum', t, seed: 72, band: C.gold, skin: '#7a4c32' });
      withSeed(73, () => { const s = 1.8; wash(c, ellipsePts(330 + 18 * s, 915 - 58 * s, 15 * s, 15 * s, 20), '#e6d3a8', .95, 2, .5); drawS(c, mk(ellipsePts(330 + 18 * s, 915 - 58 * s, 15 * s, 15 * s, 20), 3 * s, '#8b6a4a', { prof: 'even', nb: 0, a: .9 })); }); } });
    // gente que mira
    [[1480, 930, 'w', C.blue], [1560, 920, 'k', C.red], [1640, 940, 'm', C.red], [1720, 925, 'w', C.gold]].forEach(([x, y, g, col], i) => items.push({ y, f: () => person(c, x, y, 1.7, { g, girl: g === 'k', act: 'stand', t, seed: 80 + i, skirt: col, blouse: C.pink, scarf: C.red, band: col, skin: '#7a4c32' }) }));
    items.sort((a, b) => a.y - b.y).forEach(i => i.f());
  });
  // sombra cálida de noche
  const g = c.createRadialGradient(960 - cam.x * .9, 820, 200, 960 - cam.x * .9, 820, 1300); g.addColorStop(0, 'rgba(40,30,40,0)'); g.addColorStop(1, `rgba(30,26,46,${o.dark ?? .35})`); c.fillStyle = g; c.fillRect(0, 0, W, H);
}
SC.fiesta = {
  build: () => buildFiesta(131),
  draw(c, lt, D, t) {
    const cam = { x: lerp(-80, 60, lt / 9), y: lerp(30, 0, lt / 9), z: lerp(1.18, 1.05, ss(lt / 9)), cy: 820 };
    drawFiesta(c, lt, D, t, cam);
    note(c, t, WORD('música') - .1, 96.8, 520, 700, 420, 520, 'violín', { size: 46, col: '#f3e2c8', haloCol: '#2b2520', haloA: .55 });
    note(c, t, WORD('música') + .4, 96.8, 360, 760, 150, 640, 'tambor', { size: 46, col: '#f3e2c8', haloCol: '#2b2520', haloA: .55 });
    note(c, t, WORD('danzas') + .1, 96.8, 1100, 760, 1250, 560, 'danza', { size: 46, col: '#f3e2c8', haloCol: '#2b2520', haloA: .55 });
  }
};
SC.fiestaB = {
  build: () => buildFiesta(141),
  draw(c, lt, D, t) {
    const up = eio(seg(lt, 4.5, 11.5)), cam = { x: lerp(40, -40, lt / 12), y: lerp(0, -380, up), z: lerp(1.0, .94, up), cy: 700 };
    drawFiesta(c, lt, D, t, cam, { skyTop: '#2c3452', skyBot: '#b97a62', stars: up, moon: 1, dark: .45 });
  }
};
// --- 10. vestimenta (lámina) ---
SC.ropa = {
  build: () => ({}),
  draw(c, lt, D, t) {
    paper(c); withSeed(150, () => wash(c, ellipsePts(960, 1000, 620, 60, 30), '#c4a77c', .35, 3, 4));
    const p = ss(seg(lt, 0, 1.2));
    c.save(); c.globalAlpha = p;
    person(c, 760, 1000, 6.6, { g: 'w', act: 'stand', t, seed: 151, skirt: C.red, skirt2: C.gold, blouse: C.blue, scarf: C.gold });
    person(c, 1160, 1000, 6.6, { g: 'm', act: 'stand', t, seed: 152, band: C.red, sash: C.red });
    c.restore();
    note(c, t, 96.6, 101.0, 770, 820, 300, 700, 'falda amplia y blusa de colores', { size: 40 });
    note(c, t, 97.1, 101.0, 770, 450, 330, 340, 'pañuelo en la cabeza', { size: 40 });
    note(c, t, 97.4, 101.0, 1165, 420, 1330, 300, 'koyera: banda en la cabeza', { size: 40 });
    note(c, t, 97.8, 101.0, 1185, 620, 1330, 700, 'camisa y tagora de manta', { size: 40 });
  }
};
// --- 11. tejer: de generación en generación ---
SC.tejer = {
  build() {
    const wall = withSeed(160, () => canvasSprite(-200, -100, 2320, 900, c => { for (let i = 0; i < 14; i++) { const y = -60 + i * 58; drawS(c, mk(qcurve(-220, y + rnd(-6, 6), 2100, y + rnd(-6, 6), rnd(-6, 6), 30), 54, mixc('#b89878', '#9c8064', rnd()), { prof: 'even', nb: 3, a: .2, rough: .3 })); } }));
    const ground = withSeed(161, () => canvasSprite(-200, 600, 2320, 600, c => { washGrad(c, [[-200, 700], [2120, 690], [2120, 1200], [-200, 1200]], '#c9aa78', .7, .5, 700, 1100, 3, 3); }));
    return { wall, ground, basket: basketSprite() };
  },
  draw(c, lt, D, t) {
    paper(c); const z = lerp(1.0, 1.08, lt / 10); c.save(); c.translate(960, 700); c.scale(z, z); c.translate(-960 - lt * 5, -700);
    blit(c, D.wall); blit(c, D.ground);
    const g = c.createRadialGradient(700, 300, 50, 700, 300, 1400); g.addColorStop(0, 'rgba(255,214,150,.28)'); g.addColorStop(1, 'rgba(255,214,150,0)'); c.fillStyle = g; c.fillRect(-300, -300, W + 600, H + 600);
    sitter(c, 760, 1000, 5.2, { g: 'w', t, seed: 162, skirt: C.violet, blouse: C.red, scarf: C.blue, act: 'weave', speed: .5 });
    c.save(); c.translate(1010, 1000); c.scale(.85, .85); reveal(c, D.basket, 0, 0, seg(lt, 0, 8), 4); c.restore();
    sitter(c, 1300, 1010, 5.0, { g: 'k', t, seed: 163, skirt: C.gold, blouse: C.pink, scarf: C.red, act: 'reach', girl: true, flip: 1 });
    withSeed(164, () => { for (let i = 0; i < 5; i++) drawS(c, mk(qcurve(1110 + i * 16, 960, 1190 + i * 18, 930 - Math.sin(t * 2 + i) * 6, 8, 6), 5, '#c9a45a', { prof: 'even', nb: 0, a: .85 })); });
    c.restore();
  }
};
// figura sentada: falda como montículo y torso encima
function sitter(c, x, y, s, o) {
  const ks = o.g === 'k' ? .62 : 1;
  withSeed(o.seed, () => { c.save(); c.translate(x, y); c.scale(s * ks, s * ks);
    const sk = o.skirt || C.red; wash(c, [...ellipsePts(4, 0, 40, 40, 24, Math.PI, Math.PI * 2)], sk, .9, 3, .8);
    for (let k = 0; k < 6; k++) drawS(c, mk(qcurve(-14 + k * 7, -36, -34 + k * 15, 0, 2, 5), 1.2, mixc(sk, C.ink, .4), { prof: 'even', nb: 0, a: .45 }));
    if (o.skirt2) drawS(c, mk(qcurve(-34, -6, 42, -6, -3, 8), 3, o.skirt2, { prof: 'even', nb: 0, a: .8 }));
    c.restore(); });
  person(c, x, y + 10 * s * ks, s, { ...o, seated: true });
}

// --- 12. cosmología: el sol y la luna sobre la sierra ---
SC.cosmos = {
  build() {
    const mt = [mountainLayer({ y: 450, amp: 150, seed: 171, col: '#a7b6c2', a: .55, bottom: 900 }), mountainLayer({ y: 560, amp: 170, seed: 172, col: '#8a9c84', a: .62, bottom: 1000, trees: 60, treeSc: .3, treeCol: '#55664a' })];
    const valley = withSeed(173, () => canvasSprite(-400, 480, 2800, 1000, c => {
      const R = ridgeLine(-400, 2400, 690, 80, .0018, 5, 20, 1);
      washGrad(c, [...R, [2400, 1480], [-400, 1480]], '#a89a64', .62, .5, 600, 1100, 3, 3);
      const L = [], Rr = []; for (let i = 0; i <= 30; i++) { const u = i / 30, y = 760 + u * u * 360, x = 980 + Math.sin(u * 5) * 160 * u; L.push([x - 6 - u * 90, y]); Rr.push([x + 6 + u * 90, y]); }
      wash(c, [...L, ...Rr.reverse()], C.river, .8, 3, 2);
      for (let k = 0; k < 50; k++) { const T = rnd() < .55 ? pine(rnd(.4, 1)) : oak(rnd(.5, 1)); let x = rnd(-300, 2300); const y = rnd(700, 1100); if (Math.abs(x - 1000) < 200) x += 400; c.save(); c.translate(x, y); for (const s of T) drawS(c, s); c.restore(); }
      for (let k = 0; k < 50; k++) { const T = grass(rnd(1, 1.6)); c.save(); c.translate(rnd(-300, 2300), rnd(800, 1100)); for (const s of T) drawS(c, s); c.restore(); }
    }));
    return { mt, valley, casa: sprite(house(.7, 175)) };
  },
  draw(c, lt, D, t) {
    paper(c);
    const day = seg(lt, 0, 18), cam = { x: lerp(-40, 40, day), y: 0, z: lerp(1.02, 1.08, day) };
    const top = mixc('#b9cbd6', '#6f6a92', ss(seg(lt, 9, 18))), bot = mixc('#f3e2c8', '#f0b07a', ss(seg(lt, 8, 18)));
    layerCam(c, cam, .1, () => { skyGrad(c, top, bot, -100, 640, .82);
      const a = lerp(Math.PI * 1.08, Math.PI * 1.9, ss(day)); sun(c, 960 + Math.cos(a) * 760, 640 + Math.sin(a) * 520, 44, mixc('#f6d77a', '#f2a050', day), .85);
      const pm = seg(t, WORD('creencias') - .6, WORD('creencias') + 2.5); if (pm > 0) { c.save(); c.globalAlpha = ss(pm); moon(c, 360, lerp(420, 230, ss(pm)), 30); c.restore(); } });
    D.mt.forEach((sp, i) => layerCam(c, cam, [.25, .45][i], () => { blit(c, sp); mistBand(c, [540, 660][i], 60, .4, mixc('#efe6d4', '#f0c9a0', day)); }));
    layerCam(c, cam, .9, () => {
      blit(c, D.valley);
      const pc = seg(t, WORD('comunitaria', 1) - .6, WORD('comunitaria', 1) + .8); blit(c, D.casa, 1500, 760, ss(pc)); if (pc > .5) smoke(c, 1515, 720, .7, t, .3);
      if (pc > 0) { c.save(); c.globalAlpha = ss(pc); person(c, 1440, 790, .8, { g: 'w', t, seed: 176, skirt: C.red, blouse: C.gold, scarf: C.blue }); person(c, 1410, 792, .78, { g: 'm', t, seed: 177 }); person(c, 1465, 794, .8, { g: 'k', t, seed: 178 }); c.restore(); }
      const pv = seg(t, WORD('seres') - .4, WORD('vivos') + .6);
      if (pv > 0) { c.save(); c.globalAlpha = ss(pv); goat(c, 700, 950, 1.1, { t, graze: 1, seed: 179 }); goat(c, 790, 975, 1.0, { t, graze: 1, ph: 2, seed: 180, col: '#8a6a4a', flip: 1 }); c.restore();
        for (let i = 0; i < 5; i++) bird(c, 600 + (lt - 10) * 50 + i * 50, 300 + Math.sin(i * 2.3) * 40, .9, t, i); }
    });
    note(c, t, WORD('tierra') - .1, 137.6, 1000, 1000, 1130, 1050, 'la tierra', { size: 46 });
    note(c, t, WORD('vivos') - .2, 137.6, 740, 920, 520, 840, 'los seres vivos', { size: 46 });
    note(c, t, WORD('creencias') + .4, 137.6, 390, 330, 470, 230, 'el sol y la luna', { size: 46 });
    note(c, t, WORD('comunitaria', 1) + .2, 137.6, 1440, 740, 1560, 640, 'la comunidad', { size: 46 });
  }
};
// --- 13. ceremonia ---
SC.ceremonia = {
  build: () => buildFiesta(181),
  draw(c, lt, D, t) {
    const cam = { x: lerp(60, -60, lt / 15), y: lerp(40, -40, lt / 15), z: lerp(1.25, 1.12, lt / 15), cy: 820 };
    drawFiesta(c, lt, D, t, cam, { skyTop: '#2f3656', skyBot: '#c98262', stars: .6, rx: 260, ry: 70, spin: .12, dark: .4 });
  }
};
// --- 14. familias y nuevas generaciones ---
SC.familias = {
  build() {
    const mt = [mountainLayer({ y: 440, amp: 140, seed: 191, col: '#b4a6a0', a: .55, bottom: 900 }), mountainLayer({ y: 560, amp: 150, seed: 192, col: '#94927a', a: .62, bottom: 1000, trees: 60, treeSc: .3, treeCol: '#5d6448' })];
    const slope = withSeed(193, () => canvasSprite(-1000, 480, 3600, 1000, c => {
      const R = ridgeLine(-1000, 2600, 700, 60, .0016, 9, 20, 1);
      washGrad(c, [...R, [2600, 1480], [-1000, 1480]], '#c4a46c', .6, .5, 600, 1100, 3, 3);
      drawS(c, mk(qctrl(-1000, 960, 800, 900, 2600, 950, 40), 22, '#e0caa0', { prof: 'even', nb: 6, a: .7 }));
      for (let k = 0; k < 60; k++) { const T = rnd() < .55 ? pine(rnd(.5, 1)) : oak(rnd(.5, 1)); c.save(); c.translate(rnd(-900, 2500), rnd(700, 800)); for (const s of T) drawS(c, s); c.restore(); }
      for (let k = 0; k < 80; k++) { const T = rnd() < .4 ? shrub(rnd(.7, 1.3)) : grass(rnd(1, 1.6)); c.save(); c.translate(rnd(-900, 2500), rnd(820, 1100)); for (const s of T) drawS(c, s); c.restore(); }
    }));
    return { mt, slope, casa: sprite(house(1.6, 195, { stone: true })) };
  },
  draw(c, lt, D, t) {
    paper(c);
    const run = lt / 12, cam = { x: lerp(-260, 420, eio(run)), y: 0, z: 1.06 };
    layerCam(c, cam, .1, () => { skyGrad(c, '#d4bfa0', '#f6e3c0', -100, 640, .78); sun(c, 1500, 300, 40, '#f2c46a', .7); });
    D.mt.forEach((sp, i) => layerCam(c, cam, [.25, .45][i], () => { blit(c, sp); mistBand(c, [520, 660][i], 60, .4, '#f3dfbc'); }));
    layerCam(c, cam, .9, () => {
      blit(c, D.slope); blit(c, D.casa, 1500, 840); smoke(c, 1530, 750, 1.3, t, .3);
      person(c, 1330, 900, 1.9, { g: 'w', act: 'stand', t, seed: 196, skirt: C.violet, blouse: C.white, scarf: C.red });
      person(c, 1395, 905, 1.95, { g: 'm', act: 'wave', t, seed: 197, band: C.red });
      person(c, 1240, 895, 1.75, { g: 'w', act: 'stand', t, seed: 198, skirt: C.blue, blouse: C.gold, scarf: C.white });
      const x0 = lerp(-200, 1200, run);
      person(c, x0, 985, 2.7, { g: 'k', act: 'run', t, speed: 1.6, seed: 199, band: C.red });
      person(c, x0 - 140, 995, 2.7, { g: 'k', girl: true, act: 'run', t, speed: 1.6, ph: 2.2, seed: 200, skirt: C.red, blouse: C.pink, scarf: C.gold });
      person(c, x0 - 300, 990, 2.8, { g: 'k', act: 'run', t, speed: 1.5, ph: 1, seed: 201, band: C.blue });
      goat(c, 1700, 940, 1.1, { t, graze: 1, seed: 202 });
    });
  }
};
// --- 15. aérea al atardecer + fundido a negro ---
SC.aerialC = {
  build: () => buildAerial('sunset', 51),
  draw(c, lt, D, t) {
    const cam = { x: lerp(-120, 120, lt / 18), y: lerp(40, -40, eio(lt / 18)), z: lerp(1.0, 1.14, eio(lt / 18)) };
    drawAerial(c, lt, D, cam, { sky: c => { for (let i = 0; i < 5; i++) bird(c, 500 + lt * 34 + i * 48, 360 + Math.sin(i * 2) * 30 - lt * 4, .85, t, i); } });
  }
};

// ============ CAPÍTULOS ============
function chapter(c, t) {
  for (const ch of TLD.chapters) {
    const p = seg(t, ch.t0, ch.t0 + 1.2), out = 1 - seg(t, ch.t1 - .8, ch.t1); if (p <= 0 || out <= 0) continue;
    const night = ['fiesta'].includes(activeId(t));
    c.save(); c.globalAlpha = out;
    const col = night ? '#f3e2c8' : C.ink, hcol = night ? '#2b2520' : '#f1e9da';
    hand(c, ch.n.toUpperCase(), 92, 92, seg(t, ch.t0, ch.t0 + .5), { font: '"IBM Plex Mono"', weight: '400', size: 22, col: night ? '#f3e2c8' : '#8e2e1c', haloCol: hcol, haloA: .6 });
    hand(c, ch.txt, 88, 150, seg(t, ch.t0 + .2, ch.t0 + 1.3), { size: 56, col, haloCol: hcol, haloA: .6 });
    withSeed(9, () => drawS(c, mk(qcurve(92, 168, 92 + 18 * ch.txt.length, 166, -2, 14), 4, C.red, { prof: 'even', nb: 3, a: .75 }), seg(t, ch.t0 + .8, ch.t0 + 1.6)));
    c.restore();
  }
}
function activeId(t) { let id = null; for (const s of TLD.scenes) if (t >= s.t0 && t < s.t1) id = s.id; return id; }

// ============ RENDER ============
const CACHE = {};
function data(id) { if (!CACHE[id]) CACHE[id] = SC[id].build(); return CACHE[id]; }
function evict(t) { for (const s of TLD.scenes) if (CACHE[s.id] && (t > s.t1 + .5 || t < s.t0 - 2.5)) delete CACHE[s.id]; }
function maskFor(type, p, seed) {
  mctx.setTransform(1, 0, 0, 1, 0, 0); mctx.clearRect(0, 0, MK.width, MK.height); mctx.setTransform(.25, 0, 0, .25, 0, 0);
  mctx.filter = 'blur(6px)'; mctx.fillStyle = '#000'; mctx.beginPath();
  if (type === 'mist') { const Y = lerp(H + 200, -400, eio(p)); mctx.moveTo(-100, H + 300); for (let x = -100; x <= W + 100; x += 40) mctx.lineTo(x, Y + (fbm(x * .004 + seed) - .5) * 300); mctx.lineTo(W + 100, H + 300); }
  else { const X = lerp(-400, W + 400, eio(p)); mctx.moveTo(-100, -100); for (let y = -100; y <= H + 100; y += 40) mctx.lineTo(X + (fbm(y * .005 + seed) - .5) * 320, y); mctx.lineTo(-100, H + 100); }
  mctx.closePath(); mctx.fill(); mctx.filter = 'none';
}
function drawScene(c, s, t) { c.save(); SC[s.id].draw(c, t - s.t0, data(s.id), t); c.restore(); }
function render(t) {
  evict(t);
  const act = TLD.scenes.filter(s => t >= s.t0 && t < s.t1 + 1e-6);
  ctx.setTransform(RES, 0, 0, RES, 0, 0); ctx.globalAlpha = 1;
  if (!act.length) { paper(ctx); return; }
  drawScene(ctx, act[0], t);
  for (const s of act.slice(1)) {
    const prev = act[0], p = seg(t, s.t0, prev.t1);
    if (s.in === 'page') {
      const x = W * (1 - eio(p)); ctx.save(); ctx.shadowColor = 'rgba(40,30,20,.35)'; ctx.shadowBlur = 40; ctx.fillStyle = '#f1e9da'; ctx.fillRect(x, 0, W + 50, H); ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.rect(x, 0, W, H); ctx.clip(); ctx.translate(x, 0); drawScene(ctx, s, t); ctx.restore();
    } else {
      octx.setTransform(1, 0, 0, 1, 0, 0); octx.clearRect(0, 0, OFF.width, OFF.height); octx.setTransform(RES, 0, 0, RES, 0, 0);
      drawScene(octx, s, t);
      maskFor(s.in, p, s.t0 * .37); octx.setTransform(1, 0, 0, 1, 0, 0); octx.globalCompositeOperation = 'destination-in'; octx.drawImage(MK, 0, 0, OFF.width, OFF.height); octx.globalCompositeOperation = 'source-over';
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(OFF, 0, 0); ctx.setTransform(RES, 0, 0, RES, 0, 0);
    }
  }
  chapter(ctx, t);
  // fundido final a negro
  const fb = seg(t, 173.4, 179.6); if (fb > 0) { ctx.fillStyle = `rgba(0,0,0,${ss(fb)})`; ctx.fillRect(0, 0, W, H); }
}
window.render = render;
(async () => {
  PAPER_IMG = new Image(); PAPER_IMG.src = 'paper.jpg'; await PAPER_IMG.decode();
  await Promise.all(['500 128px "Cormorant Garamond"', '600 40px "Cormorant Garamond"', '400 40px "Cormorant Garamond"', '600 40px Caveat', '400 20px "IBM Plex Mono"'].map(f => document.fonts.load(f, 'ÁÉÍÓÚáéíóúñ0123')));
  window.READY = true; window.__ready = true;
})();
