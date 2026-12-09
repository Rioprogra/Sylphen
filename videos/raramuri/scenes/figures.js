// Personas, animales, fuego y humo, pintados como trazos de espátula cada cuadro (para que se muevan).
// Vestimenta según se documenta: mujeres con falda amplia de varias capas en colores vivos, blusa de manga amplia y pañoleta;
// hombres con camisa blanca de manga amplia, koyera (banda en la cabeza), tagora o pantalón, y huaraches. Sin rasgos de caricatura.
import { hex, mixc, shade, KNIFE, BRUSH, DAB, LINE } from '../engine/impasto.js';
import { hash, lerp, clamp } from './common.js';

const C = c => typeof c === 'string' ? hex(c) : c;
const K = (o, x, y, ang, len, wid, c, e = {}) => o.push({ x, y, ang, len, wid, c: C(c), c2: e.c2 ? C(e.c2) : shade(C(c), e.dk ?? .9), type: e.type ?? KNIFE, seed: e.seed ?? hash(x * .37 + y * .11) * 900, alpha: e.alpha ?? 1, hgt: e.hgt ?? .9, taper: e.taper ?? 0, skew: e.skew ?? 0, bend: e.bend ?? 0 });
const D = (o, x, y, r, c, e = {}) => K(o, x, y, e.ang ?? 0, r * 2 * (e.sx ?? 1), r * 2 * (e.sy ?? 1), c, { ...e, type: DAB });
// a limb / tube from (x0,y0) to (x1,y1)
const T = (o, x0, y0, x1, y1, w, c, e = {}) => K(o, (x0 + x1) / 2, (y0 + y1) / 2, Math.atan2(y1 - y0, x1 - x0), Math.hypot(x1 - x0, y1 - y0) + w * .3, w, c, { type: KNIFE, ...e });

export const SKIN = ['#8a5a3a', '#7a4e34', '#946444', '#6e4630'];
export const SKIRTS = [['#d8342c', '#f2b630', '#2a6ab8'], ['#e8762a', '#7a3a9a', '#2c9a7a'], ['#c43a7a', '#f0d04a', '#d8342c'], ['#2e8ac0', '#e85a3a', '#f2c64a'], ['#7a3a9a', '#e8a63a', '#3aa06a'], ['#f0c23a', '#c42e4e', '#2a5aa8']];
export const BLOUSE = ['#e8d84a', '#d85a8a', '#5aa0d8', '#f2efe6', '#e8823a', '#9a5ac0'];
export const SCARF = ['#d8342c', '#f2efe6', '#2a6ab8', '#f2b630', '#c43a7a', '#3aa06a'];
export const KOYERA = ['#c8302a', '#f2efe6', '#e8a03a', '#2a6ab8'];

// person standing on (x, y) = point between the feet, height h, facing f (1 right, -1 left, 0 front / back)
// o: { kind: 'w' | 'm' | 'g' | 'b' (girl / boy) | 'e' (elder man) | 'ew' (elder woman), id (palette seed), phase (dance), bob, back (seen from behind),
//      arm: [leftAngle, rightAngle] (radians from straight down, + = forward/up toward facing side), hold: 'violin'|'guitar'|'sonaja'|'basket'|'hoe'|null,
//      sit: 0..1, lit: light side (-1 left, 1 right), light: warm rim colour, dark: 0..1 (night silhouette), baby: bool (child carried in rebozo) }
export function person(o, x, y, h, p = {}) {
  const id = p.id ?? 0, kind = p.kind || 'w', woman = kind === 'w' || kind === 'g' || kind === 'ew', f = p.f ?? 0;
  const dk = 1 - (p.dark ?? 0) * .72, L = (c, k = dk) => shade(C(c), k);
  const lit = p.lit ?? -1, rimC = C(p.light || '#ffd8a0');
  const rim = (c, a) => mixc(shade(C(c), dk), rimC, a ?? .35);
  const ph = p.phase ?? 0, bob = (p.bob ?? 0) * Math.abs(Math.sin(ph)) * h * .03;
  const sit = p.sit ?? 0;
  y -= bob;
  if (!p.noShadow) D(o, x - lit * h * .06, y + h * .005, h * .17, [.12, .09, .09], { sy: .22, alpha: .3 * (1 - (p.dark ?? 0) * .5), hgt: .1 });
  const hy = y - h * lerp(.93, .64, sit);       // head centre
  const hr = h * .062;
  const sh = y - h * lerp(.8, .54, sit);        // shoulders
  const wst = y - h * lerp(.52, .3, sit);       // waist
  const skin = SKIN[id % SKIN.length];
  const sway = Math.sin(ph) * h * .035 * (p.bob ? 1 : 0);
  // ---------- legs / skirt
  if (woman) {
    const sk = p.skirt || SKIRTS[id % SKIRTS.length];
    const top = wst + h * .02, bot = y - h * lerp(.02, .05, sit), tiers = 3;
    // feet (huaraches)
    if (!sit) { K(o, x - h * .05, y - h * .012, 0, h * .07, h * .03, L('#3a2a22')); K(o, x + h * .05, y - h * .012, 0, h * .07, h * .03, L('#3a2a22')); }
    for (let k = 0; k < tiers; k++) {
      const a = k / tiers, b = (k + 1) / tiers, y0 = lerp(top, bot, a), y1 = lerp(top, bot, b);
      const wd = v => h * lerp(.17, .36, Math.pow(v, .9)) * lerp(1, 1.3, sit);
      const w0 = wd(a), w1 = wd(b);
      const sx = sway * (a + b) / 2;
      const col = sk[k % sk.length], n = 6;
      for (let i = 0; i < n; i++) {
        const u = (i + .5) / n - .5, xx = x + sx + u * (w0 + w1) * .5;
        const sh2 = lit * u > .25 ? rim(col, .2) : (lit * u < -.25 ? L(col, dk * .76) : L(col, dk * (.92 + hash(i + k * 7 + id) * .1)));
        K(o, xx, (y0 + y1) / 2 + h * .01, Math.PI / 2 + u * .3, (y1 - y0) * 1.3, (w0 + w1) / n * 1.05, sh2, { seed: id * 50 + k * 9 + i });
      }
      // ruffle band at the hem of each tier
      K(o, x + sx * 1.1, y1 - h * .006, 0, w1 * 1.04, h * .018, L(mixc(C(sk[(k + 1) % sk.length]), [1, 1, 1], .3)), { seed: id * 70 + k, alpha: .8 });
    }
  } else {
    const leg = kind === 'm' && id % 2 === 0 ? skin : '#efe8da';   // tagora (bare legs) or white trousers
    const step = p.phase !== undefined && p.bob ? Math.sin(ph) * h * .05 : 0;
    if (!sit) {
      T(o, x - h * .045, wst + h * .04, x - h * .05 - step, y - h * .02, h * .07, L(leg));
      T(o, x + h * .045, wst + h * .04, x + h * .05 + step, y - h * .02, h * .07, L(leg));
      K(o, x - h * .05 - step, y - h * .01, 0, h * .075, h * .03, L('#3a2a22')); K(o, x + h * .05 + step, y - h * .01, 0, h * .075, h * .03, L('#3a2a22'));
    } else {
      T(o, x - h * .04, wst + h * .02, x - h * .14 * (f || 1), wst + h * .05, h * .08, L(leg)); T(o, x - h * .14 * (f || 1), wst + h * .05, x - h * .15 * (f || 1), y - h * .02, h * .07, L(leg));
    }
    if (kind === 'm' && id % 2 === 0 || kind === 'b') {
      // tagora: white cloth hanging front and back from the waist
      K(o, x + sway * .5, wst + h * .1, Math.PI / 2, h * .22, h * .17, L('#f2ece0'), { seed: id * 13 });
      K(o, x + sway * .5, wst + h * .015, 0, h * .2, h * .04, L(KOYERA[id % KOYERA.length]), { seed: id * 17 });   // sash
    }
  }
  // ---------- torso
  const shirt = woman ? (p.blouse || BLOUSE[id % BLOUSE.length]) : (p.shirt || '#f2ede2');
  const tw = h * (woman ? .2 : .21);
  for (let i = 0; i < 3; i++) {
    const u = (i - 1) / 3, c = i === (lit > 0 ? 2 : 0) ? rim(shirt, .25) : (i === (lit > 0 ? 0 : 2) ? L(shirt, dk * .8) : L(shirt));
    K(o, x + sway * .3 + u * tw * .85, (sh + wst) / 2 + h * .01, Math.PI / 2 - u * .25, (wst - sh) * 1.15, tw * .4, c, { seed: id * 31 + i, taper: -.25 });
  }
  if (p.baby) { D(o, x - (f || 1) * tw * .45, sh + h * .08, h * .085, L(SCARF[(id + 2) % SCARF.length]), { sy: 1.3 }); D(o, x - (f || 1) * tw * .5, sh - h * .01, h * .035, L(skin)); D(o, x - (f || 1) * tw * .5, sh - h * .035, h * .033, L('#1e1614')); }
  // ---------- arms (wide sleeves)
  const arm = p.arm || [0.1, 0.1];
  const hands = [];
  for (const s of [-1, 1]) {
    const a = arm[s < 0 ? 0 : 1], ax = x + sway * .3 + s * tw * .5, ay = sh + h * .03;
    // angle from straight down; positive raises the arm outward on its own side
    const dir = Math.PI / 2 - s * a, ua = h * .17, la = h * .16;
    const ex = ax + Math.cos(dir) * ua, ey = ay + Math.sin(dir) * ua;
    const bend = -(p.elbow ?? .15) * s;
    const fx = ex + Math.cos(dir - bend) * la, fy = ey + Math.sin(dir - bend) * la;
    T(o, ax, ay, ex, ey, h * (woman ? .08 : .07), s === lit ? rim(shirt, .2) : L(shirt, dk * .88), { taper: -.3 });
    T(o, ex, ey, fx, fy, h * (woman ? .07 : .06), s === lit ? rim(shirt, .15) : L(shirt, dk * .85));
    D(o, fx + Math.cos(dir - bend) * h * .018, fy + Math.sin(dir - bend) * h * .018, h * .018, L(skin), { sy: .8, ang: dir - bend, sx: 1.4 });
    hands.push([fx + Math.cos(dir - bend) * h * .03, fy + Math.sin(dir - bend) * h * .03]);
  }
  // ---------- head
  const hx = x + sway * .4 + (p.back ? 0 : f * h * .006);
  K(o, hx, sh - h * .01, Math.PI / 2, h * .06, h * .05, L(skin));                       // neck
  if (p.back) D(o, hx, hy, hr, L(kind === 'e' || kind === 'ew' ? '#8a8480' : '#1c1614'), { sy: 1.15 });
  else {
    D(o, hx, hy + hr * .1, hr * .95, L(skin), { sy: 1.18 });
    D(o, hx + lit * hr * .35, hy, hr * .45, rim(skin, .3), { sy: 1.3, alpha: .8 });
    // hair
    const hair = kind === 'e' || kind === 'ew' ? '#9a948c' : '#1c1614';
    K(o, hx - f * hr * .3, hy - hr * .7, 0, hr * 2.0, hr * .75, L(hair), { seed: id * 3 });
    if (!f && !woman) for (const s2 of [-1, 1]) K(o, hx + s2 * hr * .95, hy + hr * .25, Math.PI / 2, hr * 1.3, hr * .45, L(hair), { seed: id * 4 + s2 });
    if (f) K(o, hx - f * hr * .75, hy + hr * .2, Math.PI / 2, hr * 1.6, hr * .8, L(hair), { seed: id * 5 });
  }
  if (woman) {
    // pañoleta: scarf over the head, falling behind
    const sc = p.scarf || SCARF[id % SCARF.length];
    K(o, hx - f * hr * .2, hy - hr * .55, 0, hr * 2.4, hr * 1.1, L(sc), { seed: id * 7 });
    if (f || p.back) K(o, hx - f * hr * 1.0, hy + hr * .9, Math.PI / 2 + f * .2, hr * 2.4, hr * 1.1, L(sc, dk * .85), { seed: id * 9, taper: -.4 });
    else for (const s2 of [-1, 1]) K(o, hx + s2 * hr * 1.05, hy + hr * .7, Math.PI / 2 - s2 * .15, hr * 2, hr * .55, L(sc, dk * .85), { seed: id * 9 + s2 });
  } else {
    // koyera: cloth band around the head, tied, ends falling behind
    const ky = p.koyera || KOYERA[id % KOYERA.length];
    K(o, hx, hy - hr * .35, (p.back ? 0 : f * .05), hr * 2.1, hr * .42, L(ky), { seed: id * 11 });
    if (f || p.back) K(o, hx - (f || .3) * hr * 1.05, hy + hr * .3, Math.PI / 2 - (f || .3) * .35, hr * 1.6, hr * .35, L(ky, dk * .85), { seed: id * 12 });
  }
  // ---------- what they hold
  const [hl, hrr] = hands;
  if (p.hold === 'violin') {
    K(o, hx + hr * 1.6, sh + h * .02, -.5, h * .16, h * .07, L('#8a4a22'), { type: DAB, c2: L('#c07a3a') });
    const bp = Math.sin((p.t ?? 0) * 5 + id) * h * .06;
    T(o, hrr[0] - h * .08 + bp, hrr[1] - h * .02, hrr[0] + h * .12 + bp, hrr[1] - h * .08, h * .008, L('#e8dcc0'), { type: LINE });
  } else if (p.hold === 'guitar') {
    K(o, x + h * .02, wst - h * .03, -.35, h * .2, h * .14, L('#9a5a2a'), { type: DAB, c2: L('#c88a4a') });
    T(o, x + h * .1, wst - h * .07, x + h * .32, wst - h * .17, h * .025, L('#4a2a18'), { type: KNIFE });
  } else if (p.hold === 'sonaja') {
    const sk = Math.sin((p.t ?? 0) * 14 + id) * h * .01;
    D(o, hrr[0] + sk, hrr[1] - h * .02, h * .03, L('#c8a05a'), { sy: .8 });
  } else if (p.hold === 'hoe') {
    T(o, hl[0], hl[1] - h * .1, hrr[0] + h * .25, hrr[1] + h * .25, h * .018, L('#6a4a2a'), { type: KNIFE });
    K(o, hrr[0] + h * .27, hrr[1] + h * .27, 1.9, h * .07, h * .04, L('#4a4a4e'));
  } else if (p.hold === 'basket') {
    D(o, (hl[0] + hrr[0]) / 2, (hl[1] + hrr[1]) / 2 + h * .02, h * .07, L('#c8a060'), { sx: 1.4, sy: .9, c2: L('#8a6a3a') });
  }
  return { head: [hx, hy], hands };
}

// goat: body centred on (x, y - s*.45), s = height at the shoulder
export function goat(o, x, y, s, p = {}) {
  const f = p.f ?? 1, col = p.col || '#e8e0d0', dk = 1 - (p.dark ?? 0) * .7, L = c => shade(C(c), dk), gr = p.graze ?? 0;
  const by = y - s * .62;
  for (const [dx, k] of [[-.32, 0], [-.18, 1], [.2, 2], [.34, 3]]) T(o, x + dx * s * f, by + s * .1, x + dx * s * f + Math.sin((p.t ?? 0) * 3 + k) * s * .02 * (p.walk ?? 0), y, s * .07, L('#4a3a30'));
  K(o, x, by, 0, s * .9, s * .42, L(col), { seed: (p.id ?? 0) * 9, c2: L(mixc(C(col), [.5, .4, .35], .3)) });
  K(o, x - f * s * .05, by - s * .12, 0, s * .6, s * .12, L(mixc(C(col), [1, .95, .85], .3)), { alpha: .8 });
  const nx = x + f * s * .45, ny = by - s * lerp(.22, -.18, gr);
  T(o, x + f * s * .3, by - s * .05, nx, ny, s * .16, L(col));
  K(o, nx + f * s * .1, ny + s * .02, f > 0 ? .5 + gr : Math.PI - .5 - gr, s * .26, s * .13, L(col));
  T(o, nx - f * s * .02, ny - s * .08, nx - f * s * .14, ny - s * .2, s * .03, L('#3a2e28'), { type: KNIFE });
  T(o, nx - f * s * .02, ny, nx - f * s * .12, ny + s * .1, s * .05, L(mixc(C(col), [.3, .25, .2], .5)));
  if (p.spot) D(o, x - f * s * .1, by, s * .16, L(p.spot), { sx: 1.4 });
}

// fire at (x, y): flames rise from the embers, flicker with t; s = flame height
export function fire(o, x, y, s, t, p = {}) {
  for (let i = 0; i < 7; i++) K(o, x + (i - 3) * s * .13, y + s * .03, (hash(i) - .5) * .6, s * .32, s * .06, i % 2 ? '#3a2418' : '#5a3a22', { seed: i });
  D(o, x, y, s * .26, '#ff8a30', { sx: 1.6, sy: .45, alpha: .9 });
  const n = 9;
  for (let i = 0; i < n; i++) {
    const u = (i / (n - 1) - .5), fl = .65 + .35 * Math.sin(t * (9 + i * 1.7) + i * 2.1) * Math.sin(t * 5.3 + i);
    const hh = s * (1 - Math.abs(u) * 1.2) * fl, cx = x + u * s * .55 + Math.sin(t * 7 + i) * s * .03;
    const col = i % 3 === 0 ? '#ffd860' : (i % 3 === 1 ? '#ff9a30' : '#f06a20');
    K(o, cx, y - hh * .45, Math.PI / 2 + u * .5 + Math.sin(t * 6 + i * 3) * .12, hh, s * .26 * (1 - Math.abs(u) * .8), col, { c2: '#ffe8a0', taper: .9, hgt: .5, seed: i * 7 + Math.floor(t * 12) });
  }
  // sparks
  for (let i = 0; i < 6; i++) { const ph = (t * .6 + hash(i * 3.7)) % 1; D(o, x + (hash(i) - .5) * s * .6 + Math.sin(t * 3 + i) * s * .1, y - s * (.4 + ph * 1.6), s * .012, '#ffd070', { alpha: 1 - ph }); }
}

// smoke column from (x, y): soft drifting dabs, wind w
export function smoke(o, x, y, s, t, p = {}) {
  const n = p.n ?? 14, w = p.wind ?? .6, col = C(p.col || '#d8d4d0');
  for (let i = 0; i < n; i++) {
    const ph = ((t * (p.speed ?? .12) + hash(i * 3.3) * .7 + i / n * .3) % 1), r = s * (.2 + ph * .7) * (.7 + hash(i) * .6);
    D(o, x + ph * s * 2.2 * w + (hash(i * 7.1) - .5) * s * (.3 + ph) + Math.sin(ph * 4 + i * 2.3) * s * .1, y - ph * s * 3, r, col, { alpha: (p.alpha ?? .35) * Math.sin(ph * Math.PI) * .8, sx: 1.2 + hash(i * 2) * .5, ang: hash(i * 5) * 3, hgt: .15, seed: i * 13 });
  }
}

// a small flock of birds far away (two thin strokes each), flying along +x
export function birds(o, x, y, s, t, n = 4, col = '#2a2430') {
  for (let i = 0; i < n; i++) {
    const bx = x + i * s * 3.1 + t * s * 2.2 + hash(i) * s * 2, by = y + Math.sin(i * 1.7) * s * 1.4 + Math.sin(t * 1.3 + i) * s * .2, fl = Math.sin(t * 9 + i * 2) * .5;
    K(o, bx - s * .45, by, -.4 - fl, s, s * .14, col, { type: LINE }); K(o, bx + s * .45, by, .4 + fl, s, s * .14, col, { type: LINE });
  }
}
export { K, D, T };
