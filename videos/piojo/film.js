// El Piojo: de héroe a villano — reel vertical 1080×1920, todo dibujado en canvas y sincronizado con timeline.js
'use strict';
const W = 1080, H = 1920, FPS = 30;
const cv = document.getElementById('c'), c = cv.getContext('2d');
window.DEMO = { fps: FPS, duration: TL.dur };

// ---------- utilidades ----------
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, k) => a + (b - a) * k;
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const eo = k => 1 - Math.pow(1 - k, 3);
const eio = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
const back = k => { const s = 1.9; return 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2); };
const hit = (t, t0, d = .5) => t < t0 ? 0 : Math.exp(-(t - t0) / d * 3);   // destello que decae
function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
const n1 = x => { const i = Math.floor(x), f = x - i, h = k => { const s = Math.sin(k * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }; const u = f * f * (3 - 2 * f); return lerp(h(i), h(i + 1), u) * 2 - 1; };

const SEG = Object.fromEntries(TL.segs.map(s => [s.key, s]));
function Wt(key, word, nth = 0) {
  const ws = SEG[key].words.filter(w => w.w.toLowerCase().startsWith(word.toLowerCase()));
  return ws.length ? ws[Math.min(nth, ws.length - 1)].t : SEG[key].start;
}
const ST = k => SEG[k].start;

// colores
const RED = '#E4002B', WHITE = '#F4F1EA', BLUE = '#1747C7', BLUE2 = '#2F6BFF', GOLD = '#F5C542', GREEN = '#0E7A45', INK = '#07070B';

// ---------- fotos (las dio el usuario) ----------
const IMG = {};
const loadImg = (k, src) => new Promise(r => { const im = new Image(); im.onload = () => { IMG[k] = im; r(); }; im.src = src; });
// la foto recortada del Piojo: centro de la cara en (582, 420) de img/piojo.png
function photo(cx, cy, s, o = {}) {
  const im = IMG.piojo; c.save();
  if (o.filter) c.filter = o.filter;
  if (o.glow) { c.shadowColor = o.glow; c.shadowBlur = 60; }
  c.drawImage(im, cx - 582 * s, cy - 420 * s, im.width * s, im.height * s);
  c.restore();
  if (o.tint) { // tinte solo sobre la figura
    const g = document.createElement('canvas'); g.width = W; g.height = H; const x = g.getContext('2d');
    x.drawImage(im, cx - 582 * s, cy - 420 * s, im.width * s, im.height * s);
    x.globalCompositeOperation = 'source-atop'; x.fillStyle = o.tint; x.fillRect(0, 0, W, H);
    c.save(); c.globalCompositeOperation = o.tintMode || 'overlay'; c.drawImage(g, 0, 0); c.restore();
  }
}

// ---------- grano ----------
const grain = [0, 1, 2, 3].map(i => {
  const g = document.createElement('canvas'); g.width = 540; g.height = 960;
  const x = g.getContext('2d'), d = x.createImageData(540, 960), r = rng(99 + i);
  for (let p = 0; p < d.data.length; p += 4) { const v = r() * 255; d.data[p] = d.data[p + 1] = d.data[p + 2] = v; d.data[p + 3] = 255; }
  x.putImageData(d, 0, 0); return g;
});

// ---------- texto ----------
function txt(s, x, y, size, o = {}) {
  c.save();
  c.font = `${size}px Anton`; c.textAlign = o.align || 'center'; c.textBaseline = 'alphabetic';
  if (o.ls) c.letterSpacing = o.ls + 'px';
  c.globalAlpha *= o.alpha ?? 1;
  if (o.glow) { c.shadowColor = o.glow; c.shadowBlur = o.blur ?? 40; }
  if (o.stroke) { c.lineJoin = 'round'; c.lineWidth = o.sw || size * .12; c.strokeStyle = o.stroke; c.strokeText(s, x, y); }
  c.fillStyle = o.color || WHITE; c.fillText(s, x, y);
  if (o.glow) { c.shadowBlur = 0; c.fillText(s, x, y); }
  c.restore();
}
function rr(x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }

// ---------- fondos ----------
function night(t, tint = '#1a0a10', glowCol = 'rgba(228,0,43,.35)', gy = 520) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#030306'); g.addColorStop(.55, tint); g.addColorStop(1, '#020203');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const rg = c.createRadialGradient(W / 2, gy, 20, W / 2, gy, 900); rg.addColorStop(0, glowCol); rg.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = rg; c.fillRect(0, 0, W, H);
}
// luces del estadio con rayos
function floodlights(t, a = 1, y = 330) {
  c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a;
  for (const [x, s] of [[150, 1], [930, 1], [-40, .7], [1120, .7]]) {
    const fl = .85 + .15 * n1(t * 3 + x);
    for (let k = 0; k < 7; k++) {
      const ang = Math.PI / 2 + (x < W / 2 ? -1 : 1) * (.15 + k * .07) + n1(t * .3 + k) * .02;
      const L = 1700 * s;
      const g = c.createLinearGradient(x, y, x + Math.cos(ang) * L, y + Math.sin(ang) * L);
      g.addColorStop(0, `rgba(255,245,225,${.07 * fl})`); g.addColorStop(1, 'rgba(255,245,225,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(x, y);
      c.lineTo(x + Math.cos(ang - .035) * L, y + Math.sin(ang - .035) * L); c.lineTo(x + Math.cos(ang + .035) * L, y + Math.sin(ang + .035) * L); c.fill();
    }
    const rg = c.createRadialGradient(x, y, 0, x, y, 190 * s); rg.addColorStop(0, `rgba(255,250,235,${.95 * fl})`); rg.addColorStop(.15, `rgba(255,240,210,${.5 * fl})`); rg.addColorStop(1, 'rgba(255,230,200,0)');
    c.fillStyle = rg; c.fillRect(x - 200 * s, y - 200 * s, 400 * s, 400 * s);
    // panel de focos
    c.fillStyle = `rgba(255,255,250,${.9 * fl})`;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) c.fillRect(x - 34 * s + i * 18 * s, y - 20 * s + j * 14 * s, 12 * s, 9 * s);
  }
  c.restore();
}
// gradas con gente (puntos) y el campo
function stands(t, cols = [RED, WHITE], y0 = 640, y1 = 1150, a = 1, cheer = 0) {
  c.save(); c.globalAlpha = a;
  const r = rng(7);
  c.fillStyle = '#0b0a0f'; c.beginPath(); c.moveTo(0, y0 - 80); c.quadraticCurveTo(W / 2, y0 - 180, W, y0 - 80); c.lineTo(W, y1); c.lineTo(0, y1); c.fill();
  for (let i = 0; i < 1500; i++) {
    const u = r(), v = r();
    const x = u * W, yb = y0 - 80 - Math.sin(u * Math.PI) * 95;
    const y = lerp(yb, y1, Math.pow(v, 1.15));
    const col = cols[Math.floor(r() * cols.length)];
    const jump = cheer * Math.max(0, Math.sin(t * 9 + i)) * 7 * v;
    c.globalAlpha = a * (.25 + .55 * r()) * (.5 + .5 * v);
    c.fillStyle = col; const s = 2 + v * 5;
    c.fillRect(x, y - jump, s, s * 1.3);
  }
  // flashes de celular
  c.globalAlpha = a;
  for (let i = 0; i < 40; i++) { const x = r() * W, y = lerp(y0 - 120, y1, r()), on = Math.sin(t * 2 + i * 13) > .93;
    if (on) { c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); } }
  c.restore();
}
function pitch(y0 = 1150, a = 1, hue = '#0d3b22') {
  c.save(); c.globalAlpha = a;
  const g = c.createLinearGradient(0, y0, 0, H); g.addColorStop(0, '#0a2a17'); g.addColorStop(1, hue);
  c.fillStyle = g; c.fillRect(0, y0, W, H - y0);
  for (let i = 0; i < 9; i++) { const ya = y0 + Math.pow(i / 9, 1.6) * (H - y0), yb = y0 + Math.pow((i + .5) / 9, 1.6) * (H - y0);
    c.fillStyle = 'rgba(255,255,255,.035)'; c.fillRect(0, ya, W, yb - ya); }
  c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(-200, y0 + 140); c.lineTo(W + 200, y0 + 140); c.stroke();
  c.restore();
}

// ---------- figuras (siluetas a contraluz) ----------
const POSE = {
  down:   { head: [0, -84], neck: [0, -76], sh: [[-13, -73], [13, -73]], el: [[-15, -57], [15, -57]], ha: [[-15, -43], [15, -43]], hip: [[-8, -45], [8, -45]], kn: [[-8, -24], [8, -24]], ft: [[-9, 0], [9, 0]] },
  stand:  { head: [0, -89], neck: [0, -78], sh: [[-13, -74], [13, -74]], el: [[-17, -58], [17, -58]], ha: [[-18, -44], [18, -44]], hip: [[-8, -45], [8, -45]], kn: [[-8, -24], [8, -24]], ft: [[-9, 0], [9, 0]] },
  hands:  { head: [0, -83], neck: [0, -76], sh: [[-13, -73], [13, -73]], el: [[-14, -84], [14, -84]], ha: [[-6, -88], [6, -88]], hip: [[-8, -45], [8, -45]], kn: [[-8, -24], [8, -24]], ft: [[-9, 0], [9, 0]] },
  up:     { head: [0, -91], neck: [0, -79], sh: [[-13, -75], [13, -75]], el: [[-24, -91], [24, -91]], ha: [[-30, -107], [30, -107]], hip: [[-8, -45], [8, -45]], kn: [[-10, -24], [10, -24]], ft: [[-14, 0], [14, 0]] },
  crouch: { head: [0, -50], neck: [0, -46], sh: [[-12, -44], [12, -44]], el: [[-20, -38], [20, -38]], ha: [[-7, -54], [7, -54]], hip: [[-8, -20], [8, -20]], kn: [[-14, -36], [14, -36]], ft: [[-12, 0], [12, 0]] },
  keeper: { head: [0, -82], neck: [0, -72], sh: [[-13, -68], [13, -68]], el: [[-27, -66], [27, -66]], ha: [[-38, -74], [38, -74]], hip: [[-9, -42], [9, -42]], kn: [[-18, -22], [18, -22]], ft: [[-20, 0], [20, 0]] },
};
function lerpPose(A, B, k) {
  const o = {}; for (const key in A) o[key] = Array.isArray(A[key][0]) ? A[key].map((p, i) => [lerp(p[0], B[key][i][0], k), lerp(p[1], B[key][i][1], k)]) : [lerp(A[key][0], B[key][0], k), lerp(A[key][1], B[key][1], k)];
  return o;
}
function walkPose(ph) {
  const P = JSON.parse(JSON.stringify(POSE.stand)), s = Math.sin(ph), q = Math.cos(ph);
  P.kn[0][1] += Math.max(0, s) * -5; P.kn[1][1] += Math.max(0, -s) * -5;
  P.ft[0][1] += Math.max(0, s) * -7; P.ft[1][1] += Math.max(0, -s) * -7;
  P.ha[0][0] += -s * 3; P.ha[1][0] += s * 3; const b = Math.abs(q) * 1.5;
  for (const k of ['head', 'neck']) P[k][1] -= b; for (const k of ['sh', 'el', 'ha']) P[k].forEach(p => p[1] -= b);
  return P;
}
// lateral: patada
function kickPose(k) { // k 0 = carrera, 1 = contacto
  const leg = lerp(-35, 55, eo(k));               // ángulo de la pierna que patea
  const rad = a => a * Math.PI / 180;
  const hip = [0, -45];
  return { side: true, head: [6, -88], neck: [3, -77], sh: [[0, -73], [2, -73]], el: [[-12, -62], [14, -64]], ha: [[-22, -56], [24, -60]],
    hip: [hip, hip], kn: [[-4, -24], [hip[0] + Math.sin(rad(leg)) * 22, hip[1] + Math.cos(rad(leg)) * 22]],
    ft: [[-6, 0], [hip[0] + Math.sin(rad(leg + 25 * (1 - k))) * 44, hip[1] + Math.cos(rad(leg + 25 * (1 - k))) * 44]] };
}
function figure(P, x, y, s, o = {}) {
  const X = p => x + p[0] * s, Y = p => y + p[1] * s;
  c.save();
  if (o.rot) { c.translate(x, y - 45 * s); c.rotate(o.rot); c.translate(-x, -(y - 45 * s)); }
  c.lineCap = 'round'; c.lineJoin = 'round';
  const body = o.fill || INK;
  c.shadowColor = o.rim || 'rgba(255,230,200,.8)'; c.shadowBlur = (o.blur ?? 26) * s / 10;
  const limb = (a, b, w, col) => { c.strokeStyle = col; c.lineWidth = w * s; c.beginPath(); c.moveTo(X(a), Y(a)); c.lineTo(X(b), Y(b)); c.stroke(); };
  for (let i = 0; i < 2; i++) { limb(P.hip[i], P.kn[i], 12.5, body); limb(P.kn[i], P.ft[i], 9.5, body); }
  for (let i = 0; i < 2; i++) { limb(P.sh[i], P.el[i], 8.5, body); limb(P.el[i], P.ha[i], 7, body); }
  // torso
  c.fillStyle = body; c.beginPath();
  const sw = P.side ? 9 : 2, sh0 = [P.sh[0][0] - sw, P.sh[0][1]], sh1 = [P.sh[1][0] + sw, P.sh[1][1]];
  c.moveTo(X(sh0), Y(sh0)); c.lineTo(X(sh1), Y(sh1)); c.lineTo(X([P.hip[1][0] + 4, P.hip[1][1] + 6]), Y([P.hip[1][0] + 4, P.hip[1][1] + 6]));
  c.lineTo(X([P.hip[0][0] - 4, P.hip[0][1] + 6]), Y([P.hip[0][0] - 4, P.hip[0][1] + 6])); c.closePath(); c.fill();
  // cabeza
  c.beginPath(); c.arc(X(P.head), Y(P.head), 8 * s, 0, 7); c.fill(); limb(P.neck, P.head, 6, body);
  if (o.mullet) { const hx = X(P.head), hy = Y(P.head); c.beginPath(); c.moveTo(hx - 8.5 * s, hy - 2 * s);
    c.quadraticCurveTo(hx - 9 * s, hy + 9 * s, hx - 6 * s, hy + 13 * s); c.quadraticCurveTo(hx, hy + 15 * s, hx + 6 * s, hy + 13 * s);
    c.quadraticCurveTo(hx + 9 * s, hy + 9 * s, hx + 8.5 * s, hy - 2 * s); c.closePath(); c.fill(); }
  c.shadowBlur = 0;
  // rayas del jersey (sutiles, se ven con la luz)
  if (o.stripes) {
    c.save(); c.beginPath();
    c.moveTo(X(sh0), Y(sh0)); c.lineTo(X(sh1), Y(sh1)); c.lineTo(X([P.hip[1][0] + 4, P.hip[1][1] + 6]), Y([P.hip[1][0] + 4, P.hip[1][1] + 6])); c.lineTo(X([P.hip[0][0] - 4, P.hip[0][1] + 6]), Y([P.hip[0][0] - 4, P.hip[0][1] + 6])); c.closePath(); c.clip();
    for (let i = -3; i <= 3; i++) { c.fillStyle = i % 2 ? o.stripes[1] : o.stripes[0]; c.fillRect(X([i * 5 - 2.5, 0]), Y([0, -80]), 5 * s, 45 * s); }
    c.restore();
  }
  if (o.solid) { // camiseta de un color (portero, rival)
    c.save(); c.globalAlpha = .55; c.fillStyle = o.solid; c.beginPath();
    c.moveTo(X(sh0), Y(sh0)); c.lineTo(X(sh1), Y(sh1)); c.lineTo(X([P.hip[1][0] + 4, P.hip[1][1] + 6]), Y([P.hip[1][0] + 4, P.hip[1][1] + 6])); c.lineTo(X([P.hip[0][0] - 4, P.hip[0][1] + 6]), Y([P.hip[0][0] - 4, P.hip[0][1] + 6])); c.closePath(); c.fill(); c.restore();
  }
  c.restore();
}
function ball(x, y, r, a = 1) {
  c.save(); c.globalAlpha = a; c.shadowColor = 'rgba(255,255,255,.7)'; c.shadowBlur = r;
  c.fillStyle = '#f2f2f2'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.shadowBlur = 0;
  c.fillStyle = '#1b1b1b'; c.beginPath(); for (let i = 0; i < 5; i++) { const a2 = i / 5 * Math.PI * 2 - Math.PI / 2; c.lineTo(x + Math.cos(a2) * r * .38, y + Math.sin(a2) * r * .38); } c.fill();
  c.restore();
}

// ---------- marcadores ----------
function teamTag(x, y, w, h, team) {
  c.save(); rr(x, y, w, h, 10); c.clip();
  if (team === 'CHV') { for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? WHITE : RED; c.fillRect(x + i * w / 6, y, w / 6 + 1, h); } }
  else { c.fillStyle = BLUE; c.fillRect(x, y, w, h); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(x, y + h * .42, w, h * .16); }
  c.restore();
  txt(team, x + w / 2, y + h * .74, h * .62, { color: '#fff', stroke: 'rgba(0,0,0,.6)', sw: 7 });
}
// marcador: [golesCHV, golesCAZ], global opcional
function scorebug(x, y, sc, glob, a = 1, label = '', flash = 0) {
  if (a <= 0) return;
  c.save(); c.globalAlpha = a; const w = 720, h = 118;
  c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 30; c.fillStyle = 'rgba(10,10,14,.92)'; rr(x - w / 2, y, w, h, 18); c.fill(); c.shadowBlur = 0;
  teamTag(x - w / 2 + 16, y + 16, 170, h - 32, 'CHV'); teamTag(x + w / 2 - 186, y + 16, 170, h - 32, 'CAZ');
  txt(`${sc[0]}  -  ${sc[1]}`, x, y + 88, 84, { color: flash > 0 ? `rgb(255,${255 - 60 * flash},${255 - 200 * flash})` : '#fff' });
  if (glob) { c.fillStyle = 'rgba(10,10,14,.92)'; rr(x - 200, y + h - 4, 400, 66, 14); c.fill();
    txt(`GLOBAL  ${glob[0]} - ${glob[1]}`, x, y + h + 46, 44, { color: GOLD, ls: 2 }); }
  if (label) txt(label, x, y - 22, 40, { color: 'rgba(255,255,255,.8)', ls: 4 });
  c.restore();
}
function shootout(x, y, chv, caz, a = 1, s = 1) {
  if (a <= 0) return;
  c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(s, s);
  c.fillStyle = 'rgba(8,8,12,.9)'; rr(-420, -20, 840, 250, 22); c.fill();
  const row = (yy, team, arr) => {
    teamTag(-400, yy - 46, 170, 76, team);
    for (let i = 0; i < 5; i++) { const cx = -150 + i * 112, v = arr[i];
      c.lineWidth = 6; c.strokeStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(cx, yy - 8, 38, 0, 7); c.stroke();
      if (v === 1) { c.fillStyle = '#22c55e'; c.beginPath(); c.arc(cx, yy - 8, 38, 0, 7); c.fill();
        c.strokeStyle = '#fff'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx - 16, yy - 8); c.lineTo(cx - 4, yy + 6); c.lineTo(cx + 18, yy - 22); c.stroke(); }
      if (v === 0) { c.fillStyle = RED; c.shadowColor = RED; c.shadowBlur = 30; c.beginPath(); c.arc(cx, yy - 8, 38, 0, 7); c.fill(); c.shadowBlur = 0;
        c.strokeStyle = '#fff'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx - 15, yy - 23); c.lineTo(cx + 15, yy + 7); c.moveTo(cx + 15, yy - 23); c.lineTo(cx - 15, yy + 7); c.stroke(); }
    } };
  row(70, 'CHV', chv); row(180, 'CAZ', caz);
  c.restore();
}

// ---------- subtítulos ----------
const CAPS = [];
for (const s of TL.segs) {
  let cur = [];
  s.words.forEach((w, i) => {
    cur.push(w);
    const raw = s.text, end = i === s.words.length - 1;
    // corta en puntuación o cada 3 palabras
    const after = raw.slice(raw.indexOf(w.w) + w.w.length, raw.indexOf(w.w) + w.w.length + 1);
    if (end || cur.length >= 3 || /[.,…:?!]/.test(after)) { CAPS.push(cur); cur = []; }
  });
}
CAPS.forEach((ch, i) => { ch.t0 = ch[0].t - .05; const nx = CAPS[i + 1]; const last = ch[ch.length - 1]; ch.t1 = Math.min(nx ? nx[0].t - .05 : 1e9, last.t + last.d + .6); });
function captions(t, y = 1480) {
  const ch = CAPS.find(k => t >= k.t0 && t < k.t1); if (!ch) return;
  const k = eo(ramp(t, ch.t0, ch.t0 + .12));
  c.save(); c.font = '96px Anton';
  const words = ch.map(w => w.w.toUpperCase()), gap = 26;
  const ws = words.map(w => c.measureText(w).width), tot = ws.reduce((a, b) => a + b, 0) + gap * (words.length - 1);
  const sc = Math.min(1, 960 / tot); let x = W / 2 - tot * sc / 2;
  c.translate(0, y); c.scale(1, 1);
  ch.forEach((w, i) => {
    const on = t >= w.t - .03;
    const pop = on ? 1 + .12 * hit(t, w.t, .25) : 1;
    c.save(); c.translate(x + ws[i] * sc / 2, (1 - k) * 30); c.scale(sc * pop, sc * pop);
    c.globalAlpha = k * (on ? 1 : .55);
    c.lineJoin = 'round'; c.lineWidth = 16; c.strokeStyle = '#000'; c.textAlign = 'center';
    c.strokeText(words[i], 0, 0); c.fillStyle = on ? (CAPCOL(t)) : '#fff'; c.fillText(words[i], 0, 0);
    c.restore(); x += (ws[i] + gap) * sc;
  });
  c.restore();
}
let CAPCOL = () => GOLD;

// ---------- escenas ----------
function sHook(t) {
  const tV = Wt('hook', 'quitó');
  night(t, '#14070b', 'rgba(228,0,43,.22)', 900);
  floodlights(t, .7, 250);
  const z = 1.5 + t * .025, red = ramp(t, tV - .1, tV + .3);
  photo(W / 2 + 20, 1080, .9 * z / 1.5 * 1.45, { glow: red > .5 ? 'rgba(255,40,70,.8)' : 'rgba(255,200,120,.7)', filter: `saturate(${1 - red * .5}) contrast(1.1)` });
  // luz partida: oro a la izquierda, rojo a la derecha (el rojo gana al decir "quitó")
  c.save(); c.globalCompositeOperation = 'overlay';
  const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, `rgba(245,197,66,${.75 * (1 - red * .7)})`); g.addColorStop(.5, 'rgba(128,128,128,0)'); g.addColorStop(1, `rgba(228,0,43,${.35 + .5 * red})`);
  c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore();
  const a1 = eo(ramp(t, Wt('hook', 'ilusión') - .1, Wt('hook', 'ilusión') + .35));
  txt('DE HÉROE', W / 2, 430 - (1 - a1) * 40, 180, { color: GOLD, alpha: a1, glow: 'rgba(245,197,66,.6)', stroke: '#000', sw: 10 });
  const a2 = ramp(t, tV - .05, tV + .05), sh = hit(t, tV, .4) * 18;
  txt('A VILLANO', W / 2 + n1(t * 40) * sh, 620 + n1(t * 37 + 5) * sh, 180, { color: RED, alpha: a2, glow: 'rgba(228,0,43,.8)', stroke: '#000', sw: 10 });
  if (a2 > 0) crack(W / 2 + 60, 550, a2, 3);
  txt('ROBERTO "PIOJO" ALVARADO', W / 2, 715, 46, { color: '#fff', alpha: ramp(t, 3.9, 4.3), ls: 6, stroke: '#000', sw: 6 });
}
// grieta
function crack(x, y, a, seed) {
  c.save(); c.globalAlpha = a; c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 4; c.shadowColor = '#fff'; c.shadowBlur = 10;
  const r = rng(seed);
  for (let b = 0; b < 6; b++) { c.beginPath(); let px = x, py = y, ang = r() * Math.PI * 2; c.moveTo(px, py);
    for (let i = 0; i < 6; i++) { ang += (r() - .5) * 1.1; const L = 28 + r() * 40; px += Math.cos(ang) * L; py += Math.sin(ang) * L * .6; c.lineTo(px, py); } c.stroke(); }
  c.restore();
}

function sMundial(t) {
  const t0 = ST('mund');
  // fondo verde estadio
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#02100a'); g.addColorStop(.6, '#073b22'); g.addColorStop(1, '#010604');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  floodlights(t, .6);
  // confeti verde/blanco/rojo
  confetti(t, t0, ['#0E7A45', '#ffffff', '#E4002B'], .7);
  const kT = Wt('mund', 'titular'), kA = Wt('mund', 'tres'), kR = Wt('mund', 'Récord');
  txt('MUNDIAL 2026', W / 2, 470, 150, { color: '#fff', alpha: eo(ramp(t, t0, t0 + .4)), glow: 'rgba(14,122,69,.9)', stroke: '#000', sw: 8 });
  // tarjetas de datos
  const card = (y, big, small, tA, col) => {
    const k = back(clamp(ramp(t, tA - .1, tA + .35))); if (k <= 0) return;
    c.save(); c.translate(W / 2, y); c.scale(k, k);
    c.fillStyle = 'rgba(0,0,0,.65)'; rr(-430, -120, 860, 220, 26); c.fill();
    c.strokeStyle = col; c.lineWidth = 6; rr(-430, -120, 860, 220, 26); c.stroke();
    txt(big, -250, 55, 170, { color: col, glow: col, blur: 30 });
    txt(small, 130, 28, 62, { color: '#fff', align: 'center' });
    c.restore();
  };
  card(720, '5/5', 'PARTIDOS DE TITULAR', kT, '#fff');
  // contador de asistencias 1-2-3
  const n = t < kA ? 0 : Math.min(3, 1 + Math.floor((t - kA) / .32));
  card(1000, String(Math.max(1, n)), 'ASISTENCIAS', kA, GOLD);
  // récord: sello
  const kk = ramp(t, kR - .1, kR + .15);
  if (kk > 0) {
    c.save(); c.translate(W / 2, 1270); c.rotate(-.06); const s = lerp(1.8, 1, eo(kk)); c.scale(s, s); c.globalAlpha = kk;
    c.strokeStyle = GOLD; c.lineWidth = 10; rr(-380, -80, 760, 140, 16); c.stroke();
    txt('RÉCORD DE MÉXICO', 0, 38, 96, { color: GOLD, glow: 'rgba(245,197,66,.7)' });
    c.restore();
  }
}
function confetti(t, t0, cols, a = 1, n = 160, seed = 3) {
  const r = rng(seed); c.save();
  for (let i = 0; i < n; i++) {
    const x0 = r() * W, sp = 120 + r() * 220, ph = r() * 10, w = 10 + r() * 14, col = cols[i % cols.length];
    const y = ((t - t0) * sp + r() * H * 1.2) % (H + 100) - 50, x = x0 + Math.sin((t + ph) * 2) * 30;
    c.globalAlpha = a * (.6 + .4 * r()); c.fillStyle = col; c.save(); c.translate(x, y); c.rotate(t * 3 + ph); c.scale(1, Math.sin(t * 5 + ph)); c.fillRect(-w / 2, -w / 4, w, w / 2); c.restore();
  }
  c.restore();
}

function sFinal(t) {
  const t0 = ST('final'), tEx = Wt('final', 'su'), tIda = Wt('final', 'En');
  // pantalla dividida: arriba Chivas, abajo Cruz Azul
  const k = eo(ramp(t, t0, t0 + .5));
  c.save(); c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0); c.lineTo(W, 860); c.lineTo(0, 1060); c.closePath(); c.clip();
  c.fillStyle = '#12050a'; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? 'rgba(244,241,234,.13)' : 'rgba(228,0,43,.35)'; c.fillRect(i * 120 - (1 - k) * 300 + t * 8, 0, 120, 1100); }
  figure(POSE.stand, 300, 1000, 6, { stripes: ['rgba(228,0,43,.7)', 'rgba(255,255,255,.25)'], rim: 'rgba(255,90,110,.9)' });
  txt('CHIVAS', 690, 560, 170, { color: '#fff', glow: 'rgba(228,0,43,.9)', stroke: '#000', sw: 8 });
  c.restore();
  c.save(); c.beginPath(); c.moveTo(0, 1060); c.lineTo(W, 860); c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.clip();
  const g = c.createLinearGradient(0, 860, 0, H); g.addColorStop(0, '#06123a'); g.addColorStop(1, '#020614'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(47,107,255,.25)'; c.fillRect(0, 1180 + (1 - k) * 200, W, 60);
  figure(POSE.stand, 780, 1640, 6, { solid: BLUE2, rim: 'rgba(90,140,255,.95)' });
  txt('CRUZ AZUL', 390, 1230, 150, { color: '#fff', glow: 'rgba(47,107,255,.9)', stroke: '#000', sw: 8 });
  c.restore();
  // VS
  const kv = back(clamp(ramp(t, t0 + .25, t0 + .65)));
  c.save(); c.translate(W / 2, 960); c.rotate(-.18); c.scale(kv, kv);
  txt('VS', 0, 55, 170, { color: GOLD, stroke: '#000', sw: 14, glow: 'rgba(245,197,66,.8)' }); c.restore();
  // "su ex equipo"
  const ke = back(clamp(ramp(t, tEx - .05, tEx + .3)));
  if (ke > 0) { c.save(); c.translate(390, 1320); c.scale(ke, ke); c.rotate(-.04);
    c.fillStyle = GOLD; rr(-230, -55, 460, 90, 12); c.fill(); txt('SU EX EQUIPO', 0, 22, 66, { color: '#000' }); c.restore(); }
  // ida
  const ki = eo(ramp(t, tIda - .2, tIda + .3));
  if (ki > 0) { c.save(); c.globalAlpha = ki; c.fillStyle = 'rgba(0,0,0,.85)'; c.fillRect(0, 0, W, H); c.restore();
    scorebug(W / 2, 760 + (1 - ki) * 60, [1, 2], null, ki, 'IDA · PIERDE CHIVAS');
    txt('CASTILLO 11\'  ·  EL GOL DE CHIVAS', W / 2, 960, 44, { color: 'rgba(255,255,255,.75)', alpha: ramp(t, tIda + .4, tIda + .8), ls: 2 }); }
}

function stadiumNight(t, glow, cheer = 0, cols = [RED, WHITE]) {
  night(t, '#0b0710', glow, 700);
  floodlights(t, 1, 300);
  stands(t, cols, 620, 1120, .85, cheer);
  pitch(1120);
}
function sVuelta(t) {
  const t0 = ST('vta1'), tCh = Wt('vta1', 'Chivas'), tG = Wt('vta1', 'Gudiño');
  stadiumNight(t, 'rgba(228,0,43,.18)', hit(t, tCh, 1.2));
  txt('ESTADIO AKRON', W / 2, 470, 120, { color: '#fff', alpha: eo(ramp(t, t0, t0 + .4)) * (1 - ramp(t, tCh - .3, tCh)), ls: 6, glow: 'rgba(255,255,255,.4)' });
  txt('VUELTA · 13 DIC 2026', W / 2, 560, 52, { color: GOLD, alpha: eo(ramp(t, t0 + .2, t0 + .6)) * (1 - ramp(t, tCh - .3, tCh)), ls: 6 });
  const kp = ramp(t, tCh - .1, tG - .2);
  if (kp > 0 && t < tG - .1) { const j = Math.abs(Math.sin(t * 6)) * 14;
    for (const [x, y, sc] of [[330, 1420, 5.2], [560, 1460, 6], [780, 1410, 5]]) figure(POSE.up, x, y - j, sc, { stripes: ['rgba(228,0,43,.75)', 'rgba(255,255,255,.3)'], rim: 'rgba(255,220,190,.9)', blur: 28 }); }
  const ks = eo(ramp(t, tCh - .1, tCh + .3));
  scorebug(W / 2, 330, [1, 0], [2, 2], ks, 'VUELTA', hit(t, tCh, .6));
  // Gudiño: portero volando
  const kg = ramp(t, tG - .15, tG + .7);
  if (kg > 0) {
    const x = lerp(260, 760, eio(kg)), y = 1210 - Math.sin(kg * Math.PI) * 120;
    figure(POSE.keeper, x, y + 120, 8.5, { solid: '#c9d3e0', rot: lerp(-.3, -1.3, eio(kg)), rim: 'rgba(90,140,255,.95)', blur: 30 });
    ball(lerp(900, 790, kg), lerp(1000, 960, kg) - 40, 26, 1 - ramp(t, tG + .55, tG + .8));
    const kb = back(clamp(ramp(t, tG + .1, tG + .45)));
    c.save(); c.translate(W / 2, 760); c.scale(kb, kb);
    c.fillStyle = 'rgba(8,16,48,.9)'; rr(-410, -95, 820, 170, 22); c.fill(); c.strokeStyle = BLUE2; c.lineWidth = 6; rr(-410, -95, 820, 170, 22); c.stroke();
    txt('GUDIÑO: 4 ATAJADAS CLAVE', 0, 22, 80, { color: '#fff' }); c.restore();
  }
}

function sParadela(t) {
  const t0 = ST('vta2'), tP = Wt('vta2', 'Paradela'), tU = Wt('vta2', 'Uno'), tL = Wt('vta2', 'La');
  const after = t >= tP;
  stadiumNight(t, after ? 'rgba(47,107,255,.35)' : 'rgba(228,0,43,.2)', 0, after ? [BLUE2, '#9fb8ff', RED] : [RED, WHITE]);
  // reloj 89:xx -> 92:00
  const clk = t < tP ? lerp(89 * 60 + 40, 92 * 60, eio(ramp(t, t0, tP))) : 92 * 60;
  const mm = Math.floor(clk / 60), ss = Math.floor(clk % 60);
  const pul = .5 + .5 * Math.sin(t * 12);
  c.save(); c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(0, 0, W, H); c.restore();
  txt(`${mm}:${String(ss).padStart(2, '0')}`, W / 2, 760, 300, { color: t < tP ? '#fff' : BLUE2, glow: t < tP ? `rgba(228,0,43,${.4 + .5 * pul})` : 'rgba(47,107,255,.9)', stroke: '#000', sw: 10 });
  // golpe Paradela
  if (after) {
    const k = hit(t, tP, .35);
    c.save(); c.globalAlpha = k * .8; c.fillStyle = '#9fc0ff'; c.fillRect(0, 0, W, H); c.restore();
    const kb = back(clamp(ramp(t, tP, tP + .3)));
    c.save(); c.translate(W / 2, 1000); c.rotate(-.05); c.scale(kb, kb); c.globalAlpha = 1 - ramp(t, tL - .3, tL);
    c.fillStyle = BLUE; rr(-430, -95, 860, 165, 14); c.fill();
    txt('GOL DE PARADELA', 0, 30, 104, { color: '#fff' }); c.restore();
    scorebug(W / 2, 300, [1, 1], [2, 3], eo(ramp(t, tU - .1, tU + .3)), 'CRUZ AZUL ADELANTE EN EL GLOBAL', hit(t, tU, .6));
    // la 13 se escapa
    const k13 = ramp(t, tL - .1, tL + 1.4);
    if (k13 > 0) {
      c.save(); c.globalAlpha = (1 - k13 * .85);
      txt('13', W / 2 + k13 * 160, 1250 - k13 * 140, 460, { color: 'rgba(0,0,0,0)', stroke: GOLD, sw: 6, glow: 'rgba(245,197,66,.8)' });
      c.restore();
    }
  }
}

function sGolBuild(t) {
  const t0 = ST('gol1'), tM = Wt('gol1', 'Minuto'), tC = Wt('gol1', 'Castañeda'), tP = Wt('gol1', 'Piojo');
  // tiempo extra: pizarra táctica vista desde arriba
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#04140c'); g.addColorStop(1, '#020805'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const zoom = 1 + eio(ramp(t, tC, tP + .5)) * .45;
  c.save(); c.translate(W / 2, 1100); c.scale(zoom, zoom); c.translate(-W / 2, -1100);
  // campo (mitad de ataque)
  c.fillStyle = '#0b4a2a'; c.fillRect(90, 560, 900, 1100);
  for (let i = 0; i < 8; i++) { c.fillStyle = 'rgba(255,255,255,.03)'; if (i % 2) c.fillRect(90, 560 + i * 137, 900, 137); }
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 5; c.strokeRect(90, 560, 900, 1100);
  c.strokeRect(290, 560, 500, 300); c.strokeRect(410, 560, 260, 110); c.beginPath(); c.arc(540, 1660, 150, Math.PI, 0); c.stroke();
  c.fillStyle = '#fff'; c.fillRect(470, 545, 140, 15);
  const dot = (x, y, col, lab, a = 1) => { c.save(); c.globalAlpha = a; c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 25; c.beginPath(); c.arc(x, y, 26, 0, 7); c.fill(); c.shadowBlur = 0;
    c.strokeStyle = '#fff'; c.lineWidth = 5; c.stroke(); if (lab) txt(lab, x, y + 80, 44, { color: '#fff', stroke: '#000', sw: 8 }); c.restore(); };
  // defensa celeste
  for (const [x, y] of [[360, 830], [480, 800], [600, 810], [720, 840]]) dot(x, y, BLUE2, '', .9);
  dot(540, 610, '#d9d9d9', '', .9);
  const kc = ramp(t, tC, tC + 1.1);
  dot(790, 1180, RED, 'CASTAÑEDA');
  const run = eio(ramp(t, tC - .3, tP));
  const px = lerp(420, 470, run), py = lerp(1080, 720, run);
  dot(px, py, RED, t > tP - .2 ? 'PIOJO' : '', 1);
  // pase cruzado detrás de la defensa
  if (kc > 0) {
    c.save(); c.strokeStyle = GOLD; c.lineWidth = 8; c.setLineDash([24, 18]); c.lineDashOffset = -t * 60; c.shadowColor = GOLD; c.shadowBlur = 20;
    c.beginPath(); const N = 40; for (let i = 0; i <= N * eio(kc); i++) { const u = i / N; const x = lerp(790, 480, u), y = lerp(1180, 730, u) - Math.sin(u * Math.PI) * 120; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.restore();
    const u = eio(kc); ball(lerp(790, 480, u), lerp(1180, 730, u) - Math.sin(u * Math.PI) * 120, 18);
  }
  c.restore();
  // encabezado
  const kh = eo(ramp(t, t0, t0 + .35));
  c.save(); c.fillStyle = 'rgba(0,0,0,.7)'; c.fillRect(0, 230, W, 260); c.restore();
  txt('TIEMPO EXTRA', W / 2, 340, 110, { color: '#fff', alpha: kh, ls: 4 });
  const km = ramp(t, tM - .1, tM + .25);
  txt('MINUTO 107', W / 2, 460, 100, { color: GOLD, alpha: km, glow: 'rgba(245,197,66,.8)' });
  scorebug(W / 2, 1720 - 140, [1, 1], [2, 3], kh * .9);
}

function sGol(t) {
  const t0 = ST('gol2'), tT = Wt('gol2', 'Tres');
  stadiumNight(t, 'rgba(228,0,43,.55)', 1, [RED, WHITE, RED]);
  confetti(t, t0, [RED, WHITE], 1, 220, 8);
  const sh = hit(t, t0, .7) * 26;
  c.save(); c.translate(n1(t * 50) * sh, n1(t * 47 + 3) * sh);
  photo(W / 2 + 40, 1060 - eo(ramp(t, t0, t0 + .4)) * 30, 1.3 + (t - t0) * .04, { glow: 'rgba(255,240,210,.9)', filter: 'saturate(1.2) contrast(1.1)' });
  const k = back(clamp(ramp(t, t0 - .05, t0 + .3)));
  c.save(); c.translate(W / 2, 400); c.rotate(-.06); c.scale(k, k);
  txt('¡GOOOL!', 0, 80, 230, { color: '#fff', stroke: RED, sw: 22, glow: 'rgba(255,255,255,.9)' }); c.restore();
  txt('DEL PIOJO', W / 2, 600, 110, { color: GOLD, alpha: ramp(t, t0 + .2, t0 + .5), stroke: '#000', sw: 10 });
  c.restore();
  scorebug(W / 2, 1590, [2, 1], [3, 3], eo(ramp(t, tT - .15, tT + .2)), '', hit(t, tT, .7));
  // flash inicial
  c.save(); c.globalAlpha = hit(t, t0 - .02, .5); c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.restore();
}

function penaltyView(t, kick, kickT, miss) {
  // detrás del cobrador: portería al fondo
  night(t, '#08060c', 'rgba(255,255,255,.08)', 700);
  floodlights(t, .7, 260);
  stands(t, [RED, WHITE, BLUE2], 560, 900, .5);
  // campo en perspectiva
  const g = c.createLinearGradient(0, 900, 0, H); g.addColorStop(0, '#0b2e1a'); g.addColorStop(1, '#06160d'); c.fillStyle = g; c.fillRect(0, 900, W, H);
  c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 5;
  c.beginPath(); c.moveTo(0, 905); c.lineTo(W, 905); c.stroke();
  c.beginPath(); c.moveTo(150, 905); c.lineTo(-200, 1500); c.moveTo(930, 905); c.lineTo(1280, 1500); c.lineTo(-200, 1500); c.stroke();
  // portería
  c.strokeStyle = '#f5f5f5'; c.lineWidth = 12; c.shadowColor = '#fff'; c.shadowBlur = 20;
  c.beginPath(); c.moveTo(300, 905); c.lineTo(300, 690); c.lineTo(780, 690); c.lineTo(780, 905); c.stroke(); c.shadowBlur = 0;
  c.strokeStyle = 'rgba(255,255,255,.15)'; c.lineWidth = 2;
  for (let i = 1; i < 16; i++) { c.beginPath(); c.moveTo(300 + i * 30, 690); c.lineTo(300 + i * 30, 905); c.stroke(); }
  for (let i = 1; i < 7; i++) { c.beginPath(); c.moveTo(300, 690 + i * 30); c.lineTo(780, 690 + i * 30); c.stroke(); }
  // portero que se mueve
  const sway = Math.sin(t * 3.2) * 30;
  figure(POSE.keeper, 540 + sway, 905, 2.3, { solid: '#d9d9d9', rim: 'rgba(90,140,255,.9)', blur: 18 });
  // balón en el punto
  const bx = 540, by = 1330;
  if (!kick) ball(bx, by, 30);
  else {
    const u = ramp(t, kickT, kickT + .35);
    if (u < 1) ball(lerp(bx, 840, eo(u)), lerp(by, 600, eo(u)), lerp(30, 10, u));
  }
}
function sPenales(t) {
  const t0 = ST('pen1'), tU = Wt('pen1', 'Uno'), tT = Wt('pen1', 'Le'), tF = Wt('pen2', 'falla'), tY = Wt('pen2', 'Y');
  const kickT = tY + .1;
  const kick = t >= kickT;
  penaltyView(t, kick, kickT);
  // cobrador de espaldas: camina al balón y patea
  if (t >= SEG.pen1.end) {
    const kw = ramp(t, SEG.pen1.end - .2, kickT);
    const y = lerp(1700, 1520, eio(kw)), x = lerp(620, 600, kw);
    const P = t < kickT - .25 ? walkPose(t * 5.5) : lerpPose(POSE.stand, POSE.down, 0);
    figure(P, x, y + 200, lerp(8.4, 7.6, kw), { stripes: ['rgba(228,0,43,.7)', 'rgba(255,255,255,.3)'], rim: 'rgba(255,220,190,.95)', blur: 36, mullet: true });
  }
  // viñeta y latido
  const beat = Math.pow(Math.max(0, Math.sin((t - t0) * Math.PI * 2 * 1.2)), 12);
  const vg = c.createRadialGradient(W / 2, 1000, 300, W / 2, 1000, 1100); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(60,0,8,${.75 + .2 * beat})`);
  c.fillStyle = vg; c.fillRect(0, 0, W, H);
  txt('PENALES', W / 2, 340, 130, { color: '#fff', alpha: eo(ramp(t, t0, t0 + .35)) * (1 - ramp(t, tU - .2, tU)), ls: 10, glow: 'rgba(255,255,255,.5)' });
  shootout(W / 2, 250, [t > tU ? 1 : -1, -1, -1, -1, -1], [t > tU + .35 ? 1 : -1, -1, -1, -1, -1], eo(ramp(t, tU - .2, tU + .2)), .9);
  if (t > tT - .15 && t < SEG.pen1.end) { // primer plano: tenso, sudando
    c.save(); c.globalAlpha = ramp(t, tT - .15, tT + .05); c.fillStyle = '#050307'; c.fillRect(0, 0, W, H);
    photo(W / 2, 1180, 2.9 + (t - tT) * .25, { filter: 'grayscale(.75) contrast(1.35) brightness(.85)', tint: 'rgba(228,0,43,.55)' });
    const vg2 = c.createLinearGradient(0, 1250, 0, 1500); vg2.addColorStop(0, 'rgba(5,3,7,0)'); vg2.addColorStop(1, 'rgba(5,3,7,1)'); c.fillStyle = vg2; c.fillRect(0, 1250, W, 700);
    c.restore(); }
  if (t > tT - .1 && t < SEG.pen1.end) txt('LE TOCA AL PIOJO', W / 2, 400, 92, { color: GOLD, alpha: ramp(t, tT - .1, tT + .2), stroke: '#000', sw: 10 });
  // corte a negro en el disparo, luego FALLA
  if (kick) {
    const kb = ramp(t, kickT + .18, kickT + .3);
    c.save(); c.globalAlpha = kb; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.restore();
    if (t > tF) {
      const k = back(clamp(ramp(t, tF, tF + .25)));
      c.save(); c.translate(W / 2, 980); c.scale(k, k);
      txt('FALLA', 0, 90, 300, { color: RED, glow: 'rgba(228,0,43,1)', blur: 60, stroke: '#000', sw: 10 }); c.restore();
      crack(W / 2 - 80, 900, ramp(t, tF, tF + .1), 11);
      shootout(W / 2, 250, [1, 0, -1, -1, -1], [1, 1, -1, -1, -1], 1, .9);
    }
  }
}

function sFin(t) {
  const t0 = ST('fin'), t5 = Wt('fin', 'Cinco'), tSu = Wt('fin', 'Su'), tB = Wt('fin', 'bicampeón'), tY = Wt('fin', 'Y'), tE = Wt('fin', 'esperar');
  const blue = ramp(t, tSu - .3, tSu + .5);
  night(t, blue > 0 ? '#060b22' : '#0a0608', `rgba(47,107,255,${.15 + .3 * blue})`, 700);
  floodlights(t, .6, 280);
  stands(t, [BLUE2, '#9fb8ff', '#ffffff'], 640, 1150, .6, blue);
  pitch(1150, 1, '#07190f');
  if (blue > 0) confetti(t, tSu - .3, [BLUE2, '#ffffff', '#9fb8ff'], blue, 200, 21);
  // jugador solo, de espaldas, manos a la cabeza
  const P = lerpPose(POSE.down, POSE.hands, eio(ramp(t, t0, t0 + 1.2)));
  figure(P, 330, 1820, 8.2, { stripes: ['rgba(228,0,43,.6)', 'rgba(255,255,255,.18)'], rim: 'rgba(255,120,120,.75)', blur: 30 });
  // tanda completa: CHV ✓ ✗ ✓ ✓ ✓  /  CAZ ✓ ✓ ✓ ✓ ✓
  const steps = Math.floor(clamp((t - t0) / ((t5 - t0) / 8), 0, 8));
  const chv = [1, 0, -1, -1, -1], caz = [1, 1, -1, -1, -1]; const order = ['z', 'c', 'z', 'c', 'z', 'c', 'z', 'Z'];
  let ci = 2, zi = 2; for (let s = 0; s < Math.min(steps, 6); s++) { if (order[s] === 'c') chv[ci++] = 1; else if (order[s] === 'z') caz[zi++] = 1; }
  if (steps >= 7) caz[4] = 1;
  const ka = 1 - ramp(t, tSu - .4, tSu);
  shootout(W / 2, 250, chv, caz, ka, .9);
  const k5 = back(clamp(ramp(t, t5 - .1, t5 + .3)));
  if (k5 > 0 && ka > 0) { c.save(); c.globalAlpha = ka; c.translate(W / 2, 720); c.scale(k5, k5);
    txt('4 - 5', 0, 90, 260, { color: '#fff', stroke: '#000', sw: 12, glow: 'rgba(47,107,255,.9)' }); c.restore(); }
  // la foto real del final: Cruz Azul festejando (izquierda) y el llanto de Chivas (derecha)
  const tPh = tSu - .2, kp = ramp(t, tPh, tPh + .25);
  if (kp > 0) {
    const im = IMG.llanto, sc = 3.1 + (t - tPh) * .03, pan = eio(ramp(t, tY - .5, tY + .3));
    const ox = lerp(540 - 168 * sc, 540 - 505 * sc, pan), oy = 980 - 228 * sc;
    c.save(); c.globalAlpha = kp;
    c.filter = 'blur(28px) brightness(.45)'; c.drawImage(im, -400, -200, W + 800, H + 400); c.filter = 'none';
    c.filter = `contrast(1.08) saturate(${lerp(1.1, .75, pan)})`; c.drawImage(im, ox, oy, im.width * sc, im.height * sc); c.filter = 'none';
    const vg3 = c.createLinearGradient(0, 0, 0, H); vg3.addColorStop(0, 'rgba(0,0,0,.75)'); vg3.addColorStop(.2, 'rgba(0,0,0,0)'); vg3.addColorStop(.72, 'rgba(0,0,0,0)'); vg3.addColorStop(1, 'rgba(0,0,0,.85)');
    c.fillStyle = vg3; c.fillRect(0, 0, W, H);
    c.restore();
    c.save(); c.globalAlpha = hit(t, tPh, .35); c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.restore();
    const kb = back(clamp(ramp(t, tB - .25, tB + .15))) * (1 - ramp(t, tY - .6, tY - .3));
    if (kb > 0) { c.save(); c.translate(W / 2, 330); c.scale(kb, kb);
      txt('CRUZ AZUL BICAMPEÓN', 0, 40, 104, { color: '#fff', glow: 'rgba(47,107,255,1)', stroke: '#000', sw: 8 }); c.restore(); }
    txt('LA 13 TENDRÁ QUE ESPERAR', W / 2, 330, 84, { color: '#fff', alpha: ramp(t, tY - .1, tY + .3), stroke: '#000', sw: 9, glow: 'rgba(228,0,43,.8)' });
  }
}

// la parte poética: empatía con el Piojo
function caption2(line, y, a, size = 74, col = '#fff', glow = 'rgba(245,197,66,.7)') {
  if (a <= 0) return; txt(line, W / 2, y + (1 - eo(a)) * 24, size, { color: col, alpha: a, stroke: '#000', sw: 8, glow });
}
function sPoema(t) {
  const t0 = ST('poema'), tT = Wt('poema', 'Toda'), tY = Wt('poema', 'y'), tP = Wt('poema', 'Pero'), tG = Wt('poema', 'gol'), tL = Wt('poema', 'Los'), tGr = Wt('poema', 'grandes');
  const fadeIn = (a, d = .4) => clamp((t - a) / d), part = t < tT - .2 ? 0 : t < tY - .15 ? 1 : t < tP - .2 ? 2 : t < tL - .2 ? 3 : 4;
  if (part === 0) { // la noche más larga: la foto del llanto, lenta y fría
    const im = IMG.llanto, sc = 3.2 + (t - t0) * .05, ox = 540 - 505 * sc, oy = 980 - 228 * sc;
    c.save(); c.filter = 'blur(28px) brightness(.35)'; c.drawImage(im, -400, -200, W + 800, H + 400); c.filter = 'grayscale(.55) brightness(.8) contrast(1.05)';
    c.drawImage(im, ox, oy, im.width * sc, im.height * sc); c.restore();
    c.save(); c.globalCompositeOperation = 'overlay'; c.fillStyle = 'rgba(40,70,160,.45)'; c.fillRect(0, 0, W, H); c.restore();
    caption2('LA NOCHE MÁS LARGA', 330, fadeIn(t0 + .2, .8), 92, '#dfe8ff', 'rgba(120,160,255,.7)');
  } else if (part === 1) { // toda la temporada al hombro: él, con luz cálida
    night(t, '#140b06', 'rgba(245,170,70,.35)', 800); floodlights(t, .45, 260);
    const k = fadeIn(tT - .2, .5);
    c.save(); c.globalAlpha = k; photo(W / 2 + 20, 1060, 1.12 + (t - tT) * .03, { glow: 'rgba(255,200,120,.8)', filter: 'sepia(.25) saturate(1.1)' }); c.restore();
    caption2('TODA LA TEMPORADA', 300, fadeIn(tT, .4), 84, GOLD);
    caption2('CARGÓ CON EL EQUIPO', 400, fadeIn(Wt('poema', 'cargó'), .4), 84, '#fff');
  } else if (part === 2) { // once pasos, todo el peso: solo, bajo un foco
    c.fillStyle = '#030304'; c.fillRect(0, 0, W, H);
    const g = c.createRadialGradient(W / 2, 1280, 20, W / 2, 1100, 820); g.addColorStop(0, 'rgba(255,240,215,.38)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.save(); c.globalCompositeOperation = 'lighter'; const cone = c.createLinearGradient(0, 0, 0, 1500); cone.addColorStop(0, 'rgba(255,245,225,.0)'); cone.addColorStop(1, 'rgba(255,245,225,.16)');
    c.fillStyle = cone; c.beginPath(); c.moveTo(470, 0); c.lineTo(610, 0); c.lineTo(860, 1560); c.lineTo(220, 1560); c.fill(); c.restore();
    c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(W / 2, 1555, 260, 30, 0, 0, 7); c.fill();
    const sink = eio(ramp(t, Wt('poema', 'todo'), tP - .3));
    figure(lerpPose(POSE.stand, POSE.down, sink), W / 2, 1550, 9, { stripes: ['rgba(228,0,43,.7)', 'rgba(255,255,255,.3)'], rim: 'rgba(255,235,205,.95)', blur: 40, mullet: true });
    ball(W / 2 + 120, 1545, 26);
    caption2('ONCE PASOS', 330, fadeIn(Wt('poema', 'once'), .35), 96, '#fff');
    caption2('TODO EL PESO DEL CAMPEONATO', 440, fadeIn(Wt('poema', 'peso'), .4), 66, GOLD);
    caption2('SOBRE SUS HOMBROS', 520, fadeIn(Wt('poema', 'hombros'), .4), 66, GOLD);
  } else if (part === 3) { // lo que nos dio: el gol, en dorado
    stadiumNight(t, 'rgba(245,170,70,.4)', .4, [RED, WHITE, GOLD]);
    confetti(t, tP, [RED, WHITE, GOLD], .55, 140, 44);
    photo(W / 2 + 40, 1040, 1.25 + (t - tP) * .025, { glow: 'rgba(255,220,150,.9)', filter: 'sepia(.2) saturate(1.15)' });
    caption2('UN PENAL NO BORRA', 300, fadeIn(tP, .4), 84, '#fff');
    caption2('LO QUE NOS DIO', 400, fadeIn(Wt('poema', 'dio'), .4), 84, GOLD);
    const kg = fadeIn(tG - .1, .3);
    if (kg > 0) { c.save(); c.globalAlpha = kg; c.translate(W / 2, 1600); c.scale(.9 + .1 * kg, .9 + .1 * kg);
      c.fillStyle = 'rgba(10,10,14,.9)'; rr(-330, -70, 660, 130, 18); c.fill(); txt("107'  ·  GLOBAL 3 - 3", 0, 22, 70, { color: GOLD }); c.restore(); }
  } else { // los grandes siempre vuelven: amanecer dorado
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#120a04'); g.addColorStop(.55, '#5a2e0c'); g.addColorStop(1, '#0a0503'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const sun = c.createRadialGradient(W / 2, 1150, 10, W / 2, 1150, 900); sun.addColorStop(0, `rgba(255,205,120,${.55 + .15 * ramp(t, tL, tGr + 1)})`); sun.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = sun; c.fillRect(0, 0, W, H);
    photo(W / 2 + 20, 1030 - (t - tL) * 6, 1.18 + (t - tL) * .02, { glow: 'rgba(255,215,140,1)', filter: 'saturate(1.1)' });
    caption2('LOS HÉROES TAMBIÉN FALLAN', 300, fadeIn(tL, .4), 76, '#fff');
    caption2('Y LOS GRANDES', 410, fadeIn(Wt('poema', 'y', 1) - .05, .35), 90, GOLD);
    caption2('SIEMPRE VUELVEN', 520, fadeIn(Wt('poema', 'siempre'), .35), 110, GOLD, 'rgba(255,200,90,1)');
  }
  // destello suave entre partes
  for (const tb of [tT - .2, tY - .15, tP - .2, tL - .2]) { const f = hit(t, tb, .3); if (f > .01) { c.save(); c.globalAlpha = f * .35; c.fillStyle = '#fff3dc'; c.fillRect(0, 0, W, H); c.restore(); } }
}

function sCta(t) {
  const t0 = ST('cta'), tV = Wt('cta', 'villano'), tPa = Wt('cta', 'Para'), tS = Wt('cta', 'siempre'), tC = Wt('cta', 'Te');
  c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
  const k = eo(ramp(t, t0 - .1, t0 + .4)), kv = eo(ramp(t, tV - .15, tV + .25)), kx = ramp(t, tPa, tPa + .5), kh = back(clamp(ramp(t, tS - .1, tS + .4)));
  // al final "villano" se tacha y "héroe" brilla
  c.save(); c.globalAlpha = k; const g1 = c.createRadialGradient(W / 2, 520, 10, W / 2, 520, 700 + 300 * kh); g1.addColorStop(0, `rgba(245,197,66,${.45 + .25 * kh})`); g1.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g1; c.fillRect(0, 0, W, H);
  c.translate(W / 2, 600); const sc = 1 + .25 * kh; c.scale(sc, sc);
  txt(kh > .5 ? 'HÉROE' : '¿HÉROE', 0, 0, 230, { color: GOLD, glow: 'rgba(245,197,66,.9)', stroke: '#000', sw: 10 }); c.restore();
  c.save(); c.globalAlpha = kv * (1 - .75 * kx); const g2 = c.createRadialGradient(W / 2, 1060, 10, W / 2, 1060, 700); g2.addColorStop(0, 'rgba(228,0,43,.45)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g2; c.fillRect(0, 760, W, 900);
  txt('O VILLANO?', W / 2, 1060, 210, { color: RED, glow: 'rgba(228,0,43,1)', stroke: '#000', sw: 10 });
  if (kx > 0) { c.strokeStyle = '#fff'; c.lineWidth = 18; c.lineCap = 'round'; c.beginPath(); c.moveTo(130, 990); c.lineTo(130 + 820 * eo(kx), 990 - 40 * eo(kx)); c.stroke(); }
  c.restore();
  txt('PARA NOSOTROS, SIEMPRE', W / 2, 820, 64, { color: '#fff', alpha: ramp(t, tPa, tPa + .4), stroke: '#000', sw: 8 });
  const kc = back(clamp(ramp(t, tC - .1, tC + .3)));
  if (kc > 0) { c.save(); c.translate(W / 2, 1270); c.scale(kc, kc); c.fillStyle = '#fff'; rr(-330, -70, 660, 120, 60); c.fill();
    txt('COMENTA  ⬇', 0, 25, 76, { color: '#000' }); c.restore(); }
  c.save(); c.globalAlpha = ramp(t, TL.dur - 1.2, TL.dur - .1); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.restore();
}

// orden y cortes
const SCENES = [
  [0, sHook], [ST('mund') - .15, sMundial], [ST('final') - .1, sFinal], [ST('vta1') - .15, sVuelta], [ST('vta2') - .1, sParadela],
  [ST('gol1') - .15, sGolBuild], [ST('gol2') - .02, sGol], [ST('pen1') - .2, sPenales], [ST('fin') - .25, sFin], [ST('poema') - .25, sPoema], [ST('cta') - .15, sCta],
];
function renderAt(t) {
  c.save(); c.clearRect(0, 0, W, H);
  let i = SCENES.length - 1; while (i > 0 && t < SCENES[i][0]) i--;
  const [ts, fn] = SCENES[i];
  // pequeño "punch-in" de cámara al entrar
  const pk = 1 + .06 * (1 - eo(ramp(t, ts, ts + .5)));
  c.save(); c.translate(W / 2, H / 2); c.scale(pk, pk); c.translate(-W / 2, -H / 2);
  fn(t); c.restore();
  // destello de transición (blanco corto)
  if (i > 0) { const f = hit(t, ts, .25); if (f > .01) { c.save(); c.globalAlpha = f * .55; c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.restore(); } }
  // fundido de entrada
  if (t < .5) { c.save(); c.globalAlpha = 1 - t / .5; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.restore(); }
  // etiqueta superior (zona segura)
  if (t < ST('poema') - .2) {
    c.save(); c.globalAlpha = .9; c.fillStyle = 'rgba(0,0,0,.55)'; rr(W / 2 - 250, 150, 500, 58, 29); c.fill();
    txt('FINAL · APERTURA 2026', W / 2, 192, 36, { color: '#fff', ls: 4 }); c.restore();
  }
  CAPCOL = () => (t > Wt('pen2', 'falla') - .1 && t < ST('poema') - .2) ? '#ff4d5e' : GOLD;
  captions(t);
  // grano + viñeta
  c.save(); c.globalAlpha = .07; c.globalCompositeOperation = 'overlay'; c.drawImage(grain[Math.floor(t * FPS) % 4], 0, 0, W, H); c.restore();
  const vg = c.createRadialGradient(W / 2, H / 2, 500, W / 2, H / 2, 1250); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)');
  c.fillStyle = vg; c.fillRect(0, 0, W, H);
  c.restore();
}
window.renderAt = renderAt;

Promise.all([document.fonts.load('100px Anton'), loadImg('piojo', 'img/piojo.png'), loadImg('llanto', 'img/final-llanto.png')]).then(() => {
  window.__ready = true;
  if (location.search.includes('play')) { const t0 = performance.now(); const loop = () => { renderAt(((performance.now() - t0) / 1000) % TL.dur); requestAnimationFrame(loop); }; loop(); }
  else renderAt(+(new URLSearchParams(location.search).get('t') || 2));
});
