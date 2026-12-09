// Generadores pintados para el documental (coordenadas lógicas 1920×1080; raíz de cada objeto en 0,0, y hacia arriba negativo).
// Todo se construye con el motor de pinceladas de engine.js; lo que se crea dentro de render(t) va siempre bajo withSeed.

const C = {
  sky: '#f3e2c8', skyB: '#c9d6dc', far: '#9fb0bd', far2: '#8a9cab', mid: '#7d8f7a', sage: '#93a07a',
  ochre: '#c49a6c', ochreL: '#dcc29a', pine: '#4e6e3c', pineD: '#3a5230', oak: '#6f7f45',
  rock: '#b8774f', rockD: '#9c5b3c', rockL: '#d1a47c', river: '#7fa3b5',
  ink: '#2b2520', ink2: '#3d3129', skin: '#8a5a3c', skinL: '#a06c48', hair: '#2b2018',
  wood: '#8b6a4a', woodD: '#6e5640', stone: '#a49a8c', red: '#c8442a', gold: '#e0a33a',
  blue: '#3f7fa8', violet: '#7a4a8c', pink: '#d86b8c', green: '#5f8f4a', white: '#efe8dc', cream: '#e9dcc3'
};

// ---------- aguadas ----------
function wash(c, pts, col, a = .6, passes = 3, jit = 2.5) {
  for (let p = 0; p < passes; p++) {
    c.beginPath();
    pts.forEach(([x, y], i) => { const X = x + rnd(-jit, jit), Y = y + rnd(-jit, jit); i ? c.lineTo(X, Y) : c.moveTo(X, Y); });
    c.closePath(); c.fillStyle = rgba(col, a / passes * 1.25); c.fill();
  }
}
// aguada con degradado vertical (se desvanece hacia el papel)
function washGrad(c, pts, col, a0, a1, y0, y1, passes = 3, jit = 2.5) {
  for (let p = 0; p < passes; p++) {
    const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, rgba(col, a0 / passes * 1.25)); g.addColorStop(1, rgba(col, a1 / passes * 1.25));
    c.beginPath(); pts.forEach(([x, y], i) => { const X = x + rnd(-jit, jit), Y = y + rnd(-jit, jit); i ? c.lineTo(X, Y) : c.moveTo(X, Y); });
    c.closePath(); c.fillStyle = g; c.fill();
  }
}
function ellipsePts(cx, cy, rx, ry, n = 28, a0 = 0, a1 = Math.PI * 2) { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return o; }

// línea de cresta con ruido (montañas): devuelve puntos [x,y]
function ridgeLine(x0, x1, y, amp, freq, seed, step = 14, sharp = 1) {
  const o = [];
  for (let x = x0; x <= x1 + step; x += step) {
    const u = x * freq + seed * 13.7;
    let v = fbm(u) * .7 + fbm(u * 2.7 + 5) * .3;
    if (sharp > 1.2) { const r = 1 - Math.abs(fbm(u * 1.6 + 9) * 2 - 1); v = v * .55 + r * r * .45; }
    v = Math.pow(v, sharp);
    o.push([x, y - v * amp]);
  }
  return o;
}
// capa de montaña como sprite: relleno degradado + borde oscurecido + árboles en la cresta
function mountainLayer(o) {
  const { x0 = -400, x1 = 2400, y, amp, freq = .0026, seed = 1, col, a = .7, bottom = 1300, trees = 0, treeCol = C.pineD, treeSc = .4, edge = true, fade = .7, sharp = 1.15 } = o;
  return withSeed(seed * 101 + 7, () => {
    const R = ridgeLine(x0, x1, y, amp, freq, seed, 12, sharp);
    let top = 1e9; for (const p of R) top = Math.min(top, p[1]);
    return canvasSprite(x0 - 20, top - 80 * treeSc - 20, x1 - x0 + 40, bottom - top + 100 * treeSc + 40, c => {
      washGrad(c, [...R, [x1, bottom], [x0, bottom]], col, a, a * fade, top, bottom, 3, 3);
      if (edge) { const S = mk(R.map(p => [p[0], p[1] + 3]), 5, mixc(col, C.ink, .35), { prof: 'even', nb: 4, a: .5, rough: .4 }); drawS(c, S); }
      // estrías de ladera
      for (let i = 0; i < (o.streaks ?? 26); i++) {
        const k = Math.floor(rnd(0, R.length)), [px, py] = R[k], L = rnd(40, 160) * (amp / 200 + .4);
        drawS(c, mk(qcurve(px, py + 8, px + rnd(-50, 50), py + L, rnd(-12, 12), 8), rnd(4, 10), mixc(col, C.ink, .25), { prof: 'tip', a: .22, nb: 3 }));
      }
      for (let i = 0; i < trees; i++) {
        const k = Math.floor(rnd(0, R.length)), [px, py] = R[k];
        const sc = treeSc * rnd(.6, 1.2), dy = rnd(-4, 30 + amp * .15);
        const T = withSeed(Math.floor(rnd(1, 1e6)), () => pine(sc, treeCol));
        c.save(); c.translate(px, py + dy); for (const s of T) drawS(c, s); c.restore();
      }
    });
  });
}

// ---------- vegetación ----------
function pine(sc = 1, col = C.pine) {
  const S = [], h = 120 * sc;
  S.push(mk(qcurve(0, 0, rnd(-3, 3) * sc, -h, rnd(-2, 2), 8), 5 * sc, C.ink2, { prof: 'trunk', nb: 0, a: .8 }));
  const tiers = 6;
  for (let i = 0; i < tiers; i++) {
    const y = -h * (.18 + .8 * i / tiers), w = (1 - i / tiers) * 34 * sc + 6 * sc;
    clump(S, 0, y, w * .6, Math.round(9 + 6 * (1 - i / tiers)), [col, mixc(col, C.ink, .3), mixc(col, '#88a060', .25)],
      { sx: 1.5, sy: .35, dir: Math.PI / 2 + .1, spread: 1.4, l0: 8 * sc, l1: 20 * sc, w0: 5 * sc, w1: 10 * sc, a0: .6, a1: .9 });
  }
  return S;
}
function oak(sc = 1, col = C.oak) {
  const S = [], h = 70 * sc;
  S.push(mk(qcurve(0, 0, 4 * sc, -h * .6, -3, 8), 7 * sc, C.ink2, { prof: 'trunk', nb: 0, a: .8 }));
  S.push(mk(qcurve(2 * sc, -h * .45, 18 * sc, -h * .75, -4, 6), 3 * sc, C.ink2, { prof: 'tip', nb: 0, a: .7 }));
  clump(S, 0, -h * .85, 34 * sc, 30, [col, mixc(col, C.ink, .3), mixc(col, '#a8a060', .3)], { sx: 1.3, sy: .8, l0: 8 * sc, l1: 18 * sc, w0: 6 * sc, w1: 12 * sc });
  return S;
}
function shrub(sc = 1, col = C.sage) { const S = []; clump(S, 0, -8 * sc, 16 * sc, 14, [col, mixc(col, C.ink, .25)], { sx: 1.6, sy: .6, l0: 6 * sc, l1: 14 * sc, w0: 5 * sc, w1: 9 * sc }); return S; }
function grass(sc = 1, col = '#a89a5a') { const S = []; for (let i = 0; i < 7; i++) S.push(mk(polar(rnd(-6, 6) * sc, 0, -Math.PI / 2 + rnd(-.5, .5), rnd(10, 22) * sc, rnd(-4, 4), 5), 2.4 * sc, col, { prof: 'tip', nb: 0, a: .7 })); return S; }

// maíz: g ∈ [0,1] crecimiento
function corn(sc = 1, g = 1, seed = 1) {
  return withSeed(seed, () => {
    const S = [], h = 150 * sc * (.25 + .75 * g), lean = rnd(-6, 6) * sc;
    S.push(mk(qcurve(0, 0, lean, -h, rnd(-4, 4), 10), 4.5 * sc, '#7a8a3a', { prof: 'trunk', nb: 2, a: .85 }));
    const n = 7;
    for (let i = 0; i < n; i++) {
      const f = .15 + .75 * i / n; if (f > g + .1) break;
      const y = -h * f, side = i % 2 ? 1 : -1, L = (60 - i * 4) * sc * (.5 + .5 * g);
      const pts = qctrl(lean * f, y, side * L * .6, y - L * .55, side * L, y + L * .25 * rnd(.2, 1), 8);
      S.push(mk(pts, 7 * sc, mixc('#8ea24a', '#5d7a32', rnd()), { prof: 'leaf', nb: 2, a: .82 }));
    }
    if (g > .8) {
      const ty = -h; for (let k = 0; k < 5; k++) S.push(mk(polar(lean, ty, -Math.PI / 2 + rnd(-.7, .7), 16 * sc, rnd(-3, 3), 4), 2.2 * sc, '#c8a24a', { prof: 'tip', nb: 0, a: .85 }));
      const ey = -h * .45; S.push(mk(qcurve(lean * .45 + 3 * sc, ey, lean * .45 + 12 * sc, ey - 24 * sc, 2, 6), 7 * sc, '#c9b46a', { prof: 'leaf', nb: 2, a: .9 }));
    }
    return S;
  });
}
function bean(sc = 1, g = 1, seed = 1) {
  return withSeed(seed, () => {
    const S = []; const n = Math.round(10 * g) + 2;
    for (let i = 0; i < n; i++) {
      const x = rnd(-18, 18) * sc, y = -rnd(2, 26) * sc * (.5 + .5 * g);
      S.push(mk(qcurve(x * .3, 0, x, y, rnd(-3, 3), 4), 1.6 * sc, '#5d7a32', { prof: 'tip', nb: 0, a: .7 }));
      S.push(mk(polar(x, y, rnd(0, 6.28), 9 * sc, 2, 4), 8 * sc, mixc('#6f9a3e', '#4f7030', rnd()), { prof: 'leaf', nb: 0, a: .85 }));
    }
    if (g > .7) for (let k = 0; k < 3; k++) { const x = rnd(-12, 12) * sc, y = -rnd(6, 16) * sc; S.push(mk(qcurve(x, y, x + 3 * sc, y + 12 * sc, 2, 4), 3 * sc, '#7a6a3a', { prof: 'even', nb: 0, a: .85 })); }
    return S;
  });
}

// ---------- casa rarámuri (troncos y piedra, techo de tablas) ----------
function house(sc = 1, seed = 1, o = {}) {
  return withSeed(seed, () => {
    const S = [], w = 90 * sc, h = 46 * sc, rh = 18 * sc;
    const stone = o.stone ?? rnd() < .4;
    // muros
    const wall = []; for (let i = 0; i < 6; i++) { const y = -4 * sc - i * h / 6; wall.push(mk(qcurve(-w / 2 + rnd(-2, 2), y, w / 2 + rnd(-2, 2), y + rnd(-1.5, 1.5), rnd(-1.5, 1.5), 8), h / 6 + 1.5 * sc, stone ? mixc(C.stone, '#8e8373', rnd()) : mixc(C.wood, C.woodD, rnd()), { prof: 'even', nb: 3, a: .85, rough: .35 })); }
    S.push(...wall);
    if (stone) for (let i = 0; i < 14; i++) { const x = rnd(-w / 2 + 4, w / 2 - 4), y = -rnd(4, h - 4); S.push(mk(polar(x, y, rnd(-.3, .3), rnd(5, 10) * sc, 1, 3), 3 * sc, '#6f6658', { prof: 'leaf', nb: 0, a: .45 })); }
    // puerta
    S.push(mk(qcurve(-w * .12, -2, -w * .12, -h * .72, 0, 4), 14 * sc, C.ink2, { prof: 'even', nb: 0, a: .85 }));
    // techo de tablas a dos aguas, bajo
    const rw = w / 2 + 10 * sc, ry = -h - rh;
    for (let i = 0; i < 7; i++) { const u = i / 6, yy = -h - 2 * sc - u * rh, xx = rw * (1 - u * .92);
      S.push(mk(qcurve(-xx, yy + rnd(-1, 1), xx, yy + rnd(-1, 1), 0, 8), rh / 5 + 2 * sc, mixc(C.woodD, '#8e7a5e', rnd()), { prof: 'even', nb: 3, a: .82, rough: .3 })); }
    S.push(mk([[-rw - 2 * sc, -h - 1 * sc], [0, ry - 2 * sc], [rw + 2 * sc, -h - 1 * sc]], 2.6 * sc, C.ink2, { prof: 'even', nb: 0, a: .75 }));
    S.push(mk(qcurve(-w / 2 - 8 * sc, -h - 1, w / 2 + 8 * sc, -h - 1, 0, 8), 2.4 * sc, C.ink2, { prof: 'even', nb: 0, a: .8 }));
    return S;
  });
}

// ---------- personas ----------
// x,y = pies; s = escala (altura ≈ 100*s); o.g 'w' mujer | 'm' hombre | 'k' niño/niña; o.act; o.ph fase
function person(c, x, y, s, o) {
  const t = o.t ?? 0, ph = o.ph ?? 0, act = o.act || 'stand', g = o.g || 'w', sc = s * (g === 'k' ? .62 : 1);
  withSeed(o.seed ?? 1, () => {
    c.save(); c.translate(x, y); c.scale(sc * (o.flip ? -1 : 1), sc);
    // brazos: [ángulo del hombro (0 = colgando, + hacia delante), flexión del codo]
    let bob = 0, lean = 0, armL = [.12, .15], armR = [-.1, .15], legL = 0, legR = 0, headTilt = 0;
    const cyc = t * (o.speed ?? 1) * Math.PI * 2 + ph;
    if (act === 'walk') { legL = Math.sin(cyc) * .38; legR = -legL; armL = [-legL * .8, .3]; armR = [legL * .8, .3]; bob = Math.abs(Math.cos(cyc)) * 2; }
    if (act === 'run') { legL = Math.sin(cyc) * .75; legR = -legL; armL = [-legL * 1.1, 1.4]; armR = [legL * 1.1, 1.4]; bob = Math.abs(Math.cos(cyc)) * 5; lean = .2; }
    if (act === 'dance') { const b = Math.sin(cyc); bob = Math.abs(b) * 4; legL = b * .3; legR = -b * .15; armL = [.5 + b * .25, .8]; armR = [-.4 + b * .2, .8]; lean = b * .05; }
    if (act === 'hoe') { const k = (Math.sin(cyc) + 1) / 2; lean = .3 + (1 - k) * .2; armL = [.9 + k * 1.7, .2]; armR = [.8 + k * 1.7, .3]; legL = .25; legR = -.2; }
    if (act === 'violin') { const k = Math.sin(cyc * 2); armL = [2.0, .4]; armR = [1.1 + k * .2, 1.2 + k * .5]; headTilt = .25; }
    if (act === 'drum') { const k = Math.max(0, Math.sin(cyc * 2)); armL = [.9, .9]; armR = [.5 + k * .6, 1.3]; }
    if (act === 'reach') { armL = [1.2, .3]; armR = [1.0, .4]; }
    if (act === 'weave') { const k = Math.sin(cyc); armL = [.7, 1.2 + k * .2]; armR = [.6 + k * .15, 1.1]; }
    if (act === 'wave') { armR = [2.7 + Math.sin(cyc * 2) * .3, .3]; }
    const pelvis = [0, -48 - bob], neck = [Math.sin(lean) * 32, -80 - bob];
    const P = (a, l, from) => [from[0] + Math.sin(a) * l, from[1] + Math.cos(a) * l];
    const skin = o.skin || C.skin;
    const limb = (from, a1, a2, l1, l2, w, col) => { const k = P(a1, l1, from), e = P(a1 + a2, l2, k); drawS(c, mk([from, k, e], w, col, { prof: 'even', nb: 0, a: .9, rough: .15 })); return e; };
    // piernas
    if (!o.seated) {
    const hipL = [pelvis[0] - 4, pelvis[1]], hipR = [pelvis[0] + 4, pelvis[1]];
    const footL = limb(hipL, legL, -.15 - Math.max(0, -legL) * .9, 24, 24, 6, skin), footR = limb(hipR, legR, -.15 - Math.max(0, -legR) * .9, 24, 24, 6, skin);
    // sandalias
    drawS(c, mk(qcurve(footL[0] - 2, footL[1], footL[0] + 7, footL[1], 0, 3), 3.5, C.ink2, { prof: 'even', nb: 0, a: .8 }));
    drawS(c, mk(qcurve(footR[0] - 2, footR[1], footR[0] + 7, footR[1], 0, 3), 3.5, C.ink2, { prof: 'even', nb: 0, a: .8 }));
    }
    // ropa
    if (o.seated) { wash(c, [[pelvis[0] - 10, -54 - bob], [pelvis[0] + 10, -54 - bob], [neck[0] + 11, neck[1] + 1], [neck[0] - 11, neck[1] + 1]], o.blouse || C.gold, .9, 3, 1); }
    else if (g === 'w' || (g === 'k' && o.girl)) {
      const sk = o.skirt || C.red, sw = act === 'dance' ? Math.sin(cyc) * 4 : 0;
      const top = [[neck[0] * .55 - 10, -56 - bob], [neck[0] * .55 + 10, -56 - bob]];
      const pts = [top[0], top[1], [24 + sw, -8 - bob * .3], [-24 + sw, -8 - bob * .3]];
      wash(c, pts, sk, .9, 3, 1.2);
      for (let k = 0; k < 6; k++) { const u = (k + .5) / 6; drawS(c, mk([[lerp(top[0][0], top[1][0], u), -54 - bob], [lerp(-24, 24, u) + sw, -9 - bob * .3]], 1.4, mixc(sk, C.ink, .4), { prof: 'even', nb: 0, a: .5 })); }
      if (o.skirt2) drawS(c, mk(qcurve(-22 + sw, -16 - bob * .3, 22 + sw, -16 - bob * .3, -2, 6), 4, o.skirt2, { prof: 'even', nb: 0, a: .85 }));
      // blusa
      wash(c, [[pelvis[0] - 10, -54 - bob], [pelvis[0] + 10, -54 - bob], [neck[0] + 11, neck[1] + 1], [neck[0] - 11, neck[1] + 1]], o.blouse || C.gold, .9, 3, 1);
    } else {
      // camisa y taparrabo blancos
      wash(c, [[pelvis[0] - 11, -44 - bob], [pelvis[0] + 11, -44 - bob], [neck[0] + 11, neck[1] + 1], [neck[0] - 11, neck[1] + 1]], o.shirt || C.white, .95, 3, 1);
      drawS(c, mk([[pelvis[0] + 11, -44 - bob], [neck[0] + 11, neck[1] + 1]], 1.6, C.ink2, { prof: 'even', nb: 0, a: .5 }));
      drawS(c, mk([[pelvis[0] - 11, -44 - bob], [neck[0] - 11, neck[1] + 1]], 1.6, C.ink2, { prof: 'even', nb: 0, a: .5 }));
      wash(c, [[pelvis[0] - 9, -46 - bob], [pelvis[0] + 9, -46 - bob], [pelvis[0] + 7 + legL * 10, -24 - bob], [pelvis[0] - 7 + legL * 10, -22 - bob]], C.white, .9, 2, 1);
      drawS(c, mk(qcurve(pelvis[0] - 11, -47 - bob, pelvis[0] + 11, -47 - bob, 1, 4), 3, o.sash || C.red, { prof: 'even', nb: 0, a: .9 }));
    }
    // brazos
    const shL = [neck[0] - 11, neck[1] + 4], shR = [neck[0] + 11, neck[1] + 4];
    const sleeve = g === 'm' || (g === 'k' && !o.girl) ? (o.shirt || C.white) : (o.blouse || C.gold);
    const arm = (sh, [a, b]) => { const el = P(a, 15, sh), hd = P(a + b, 15, el);
      drawS(c, mk([sh, el], 7, sleeve, { prof: 'even', nb: 0, a: .92, rough: .1 })); drawS(c, mk([el, hd], 4.6, skin, { prof: 'even', nb: 0, a: .92, rough: .1 })); return hd; };
    const handR = arm(shR, armR), handL = arm(shL, armL);
    // cabeza
    const hd = [neck[0] + Math.sin(headTilt) * 4, neck[1] - 10];
    // pelo largo a los lados, luego la cara, luego gorro de pelo o pañuelo
    const fem = g === 'w' || (g === 'k' && o.girl);
    wash(c, [[hd[0] - 8.5, hd[1] - 3], [hd[0] + 8.5, hd[1] - 3], [hd[0] + 9, hd[1] + (fem ? 16 : 9)], [hd[0] - 9, hd[1] + (fem ? 16 : 9)]], C.hair, .92, 2, .5);
    wash(c, ellipsePts(hd[0], hd[1] + .5, 6.6, 7.6, 16), skin, .97, 2, .4);
    if (fem) {
      const sc2 = o.scarf || C.hair;
      wash(c, [...ellipsePts(hd[0], hd[1] - 1.5, 9.5, 10, 14, Math.PI, Math.PI * 2)], sc2, .94, 2, .4);
      wash(c, [[hd[0] - 9.8, hd[1] - 2], [hd[0] - 6.4, hd[1] - 2], [hd[0] - 7.2, hd[1] + 9], [hd[0] - 11, hd[1] + 18]], sc2, .94, 2, .4);
      wash(c, [[hd[0] + 9.8, hd[1] - 2], [hd[0] + 6.4, hd[1] - 2], [hd[0] + 7.2, hd[1] + 9], [hd[0] + 11, hd[1] + 18]], sc2, .94, 2, .4);
    } else {
      wash(c, [...ellipsePts(hd[0], hd[1] - 1, 8, 8.5, 10, Math.PI * .95, Math.PI * 2.05), [hd[0] + 7, hd[1] - 2], [hd[0] - 7, hd[1] - 2]], C.hair, .92, 2, .5);
      if (g === 'm') drawS(c, mk(qcurve(hd[0] - 8.5, hd[1] - 3.5, hd[0] + 8.5, hd[1] - 3.5, -1, 4), 3.4, o.band || C.red, { prof: 'even', nb: 0, a: .95 }));
    }
    c.restore();
    if (o.out) { o.out.handL = handL; o.out.handR = handR; o.out.sc = sc; }
  });
}

// cabra (pastoreo): cabeza abajo si graze
function goat(c, x, y, s, o = {}) {
  withSeed(o.seed ?? 3, () => {
    const t = o.t ?? 0, gz = o.graze ? (Math.sin(t * 1.3 + (o.ph ?? 0)) > -.2 ? 1 : 0) : 0, col = o.col || C.cream;
    c.save(); c.translate(x, y); c.scale(s * (o.flip ? -1 : 1), s);
    for (const lx of [-16, -10, 12, 17]) drawS(c, mk([[lx, -22], [lx + rnd(-1, 1), 0]], 3, mixc(col, C.ink, .45), { prof: 'even', nb: 0, a: .9 }));
    wash(c, ellipsePts(0, -28, 22, 10, 18), col, .95, 3, .8);
    drawS(c, mk(qcurve(-20, -35, 20, -35, -3, 6), 3, mixc(col, C.ink, .4), { prof: 'even', nb: 0, a: .35 }));
    const hx = 22, hy = gz ? -14 : -42;
    drawS(c, mk([[16, -32], [hx, hy + 4]], 8, col, { prof: 'even', nb: 0, a: .95 }));
    wash(c, ellipsePts(hx + 4, hy, 7, 5, 12, 0, 6.3).map(p => [p[0] + (gz ? 2 : 0), p[1]]), col, .95, 2, .5);
    drawS(c, mk(qcurve(hx, hy - 4, hx - 8, hy - 10, 2, 4), 2.4, C.ink2, { prof: 'tip', nb: 0, a: .85 }));
    drawS(c, mk(qcurve(-21, -32, -26, -26, 0, 3), 2.2, mixc(col, C.ink, .4), { prof: 'tip', nb: 0, a: .8 }));
    c.restore();
  });
}

function fire(c, x, y, s, t) {
  const g = c.createRadialGradient(x, y - 20 * s, 5, x, y - 20 * s, 260 * s);
  g.addColorStop(0, 'rgba(255,190,90,.55)'); g.addColorStop(.35, 'rgba(240,140,60,.18)'); g.addColorStop(1, 'rgba(240,140,60,0)');
  c.fillStyle = g; c.fillRect(x - 300 * s, y - 320 * s, 600 * s, 600 * s);
  withSeed(1000 + Math.floor(t * 12), () => {
    for (const [dx, a] of [[-14, -.2], [12, .25], [-4, .1], [16, -.3]]) drawS(c, mk(qcurve(x + dx * s, y + 2, x + dx * s * 1.4, y - 14 * s, 3, 3), 6 * s, '#5a4030', { prof: 'even', nb: 0, a: .9 }));
    for (let i = 0; i < 6; i++) {
      const h = rnd(30, 70) * s, dx = rnd(-14, 14) * s;
      drawS(c, mk(qctrl(x + dx, y - 4 * s, x + dx + rnd(-14, 14) * s, y - h * .6, x + dx * .4 + rnd(-8, 8) * s, y - h, 8), rnd(10, 18) * s, pick(['#e8902e', '#f0b23c', '#d9632e', '#f6d06a']), { prof: 'tip', nb: 2, a: .8 }));
    }
    for (let i = 0; i < 4; i++) { const k = (t * .6 + i * .25 + hash(i)) % 1; c.fillStyle = rgba('#f6c45a', (1 - k) * .9); c.beginPath(); c.arc(x + Math.sin(t * 3 + i * 2) * 20 * s * k, y - 60 * s - k * 140 * s, 2.2 * s, 0, 7); c.fill(); }
  });
}

function sun(c, x, y, r, col = '#f2c46a', a = .8) {
  const g = c.createRadialGradient(x, y, r * .2, x, y, r * 3.2);
  g.addColorStop(0, rgba(col, a * .45)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 3.2, 0, 7); c.fill();
  withSeed(77, () => wash(c, ellipsePts(x, y, r, r, 30), col, a, 3, 1.5));
}
function moon(c, x, y, r, a = .9) {
  withSeed(78, () => { wash(c, ellipsePts(x, y, r, r, 30), '#f4ecd8', a, 3, 1); wash(c, ellipsePts(x + r * .42, y - r * .12, r * .86, r * .9, 30), '#3c4a6a', a * .9, 2, 1); });
}
function bird(c, x, y, s, t, ph = 0) {
  const f = Math.sin(t * 9 + ph) * .5;
  withSeed(900 + Math.floor(ph * 10), () => { drawS(c, mk(qcurve(x - 12 * s, y - 4 * s * f, x, y + 2 * s, 3 * s, 5), 2.6 * s, C.ink2, { prof: 'even', nb: 0, a: .8 })); drawS(c, mk(qcurve(x, y + 2 * s, x + 12 * s, y - 4 * s * f, 3 * s, 5), 2.6 * s, C.ink2, { prof: 'even', nb: 0, a: .8 })); });
}
function smoke(c, x, y, s, t, a = .35) {
  for (let i = 0; i < 6; i++) {
    const k = ((t * .12 + i / 6) % 1), yy = y - k * 160 * s, xx = x + Math.sin(k * 4 + t * .5) * 18 * s * k;
    c.fillStyle = rgba('#b9b2a6', a * Math.sin(k * Math.PI)); c.beginPath(); c.ellipse(xx, yy, (8 + k * 26) * s, (6 + k * 14) * s, 0, 0, 7); c.fill();
  }
}

// ---------- textos ----------
function hand(c, txt, x, y, p = 1, o = {}) {
  if (p <= 0) return;
  const size = o.size || 38, col = o.col || C.ink, al = o.align || 'left';
  c.save(); c.font = `${o.weight || 600} ${size}px ${o.font || 'Caveat'}`; c.textAlign = al; c.textBaseline = 'alphabetic';
  const w = c.measureText(txt).width, x0 = al === 'center' ? x - w / 2 : al === 'right' ? x - w : x;
  c.beginPath(); c.rect(x0 - 10, y - size * 1.3, (w + 20) * clamp(p), size * 1.9); c.clip();
  if (o.halo !== false) { c.lineWidth = size * .28; c.lineJoin = 'round'; c.strokeStyle = rgba(o.haloCol || '#f1e9da', o.haloA ?? .75); c.strokeText(txt, x, y); }
  c.fillStyle = rgba(col, (o.a ?? .9)); c.fillText(txt, x, y);
  c.restore();
}
function leader(c, x0, y0, x1, y1, p, col = C.ink2) {
  if (p <= 0) return;
  withSeed(Math.floor(x0 * 7 + y0 * 3), () => drawS(c, mk(qcurve(x0, y0, x1, y1, (x1 - x0) * .08, 10), 2.4, col, { prof: 'tip', nb: 0, a: .75 }), p));
  if (p > .95) { c.fillStyle = rgba(col, .8); c.beginPath(); c.arc(x1, y1, 3.6, 0, 7); c.fill(); }
}
// etiqueta con línea guía: aparece en t0, se va en t1
function note(c, t, t0, t1, ax, ay, lx, ly, txt, o = {}) {
  const pin = seg(t, t0, t0 + .7), out = 1 - seg(t, t1 - .6, t1);
  if (pin <= 0 || out <= 0) return;
  c.save(); c.globalAlpha *= out;
  if (ax !== null) leader(c, lx + (o.lox ?? 0), ly + (o.loy ?? 8), ax, ay, eo(pin), o.lcol);
  hand(c, txt, lx, ly, seg(t, t0 + .25, t0 + 1.1), o);
  c.restore();
}
