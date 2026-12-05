// Ilustraciones de los 5 juegos virales (760 x 820). Cada una recibe T(palabra, n) = segundo de la escena
// en que la voz dice esa palabra, así que la animación sigue la narración.
'use strict';
const txt = (parent, x, y, s, size, fill, weight = 900, anchor = 'middle', fam = 'Inter Display') => {
  const e = sv('text', { x, y, 'text-anchor': anchor, 'font-family': fam, 'font-weight': weight, 'font-size': size, fill }, parent); e.textContent = s; return e;
};
const face = (parent, x, y, r, skin, mood = 'happy') => {
  const g = sv('g', {}, parent);
  sv('circle', { cx: x, cy: y, r, fill: skin }, g);
  const eyes = sv('g', {}, g);
  sv('circle', { cx: x - r * .32, cy: y - r * .05, r: r * .11, fill: C.ink }, eyes); sv('circle', { cx: x + r * .32, cy: y - r * .05, r: r * .11, fill: C.ink }, eyes);
  const mouth = sv('path', { d: `M${x - r * .3} ${y + r * .35} Q${x} ${y + r * .62} ${x + r * .3} ${y + r * .35}`, stroke: C.ink, 'stroke-width': r * .09, fill: 'none', 'stroke-linecap': 'round' }, g);
  sv('circle', { cx: x - r * .52, cy: y + r * .25, r: r * .14, fill: '#F29C8F', opacity: .6 }, g); sv('circle', { cx: x + r * .52, cy: y + r * .25, r: r * .14, fill: '#F29C8F', opacity: .6 }, g);
  return { g, eyes, mouth, x, y, r,
    setMouth(m) { const k = { happy: `M${x - r * .3} ${y + r * .35} Q${x} ${y + r * .62} ${x + r * .3} ${y + r * .35}`, o: `M${x - r * .12} ${y + r * .42} Q${x} ${y + r * .62} ${x + r * .12} ${y + r * .42} Q${x} ${y + r * .3} ${x - r * .12} ${y + r * .42}`,
      angry: `M${x - r * .3} ${y + r * .52} Q${x} ${y + r * .3} ${x + r * .3} ${y + r * .52}`, smirk: `M${x - r * .3} ${y + r * .42} Q${x + r * .05} ${y + r * .5} ${x + r * .32} ${y + r * .28}` }; mouth.setAttribute('d', k[m] || k.happy); } };
};
const SK = ['#F4C7A1', '#C98B62', '#F1D0B5', '#8D5A3B', '#E8B48F'];
const CUPC = { r: '#E63946', b: '#3D5AFE', y: '#FFC62B', g: '#22B573', w: '#FFFFFF' };
const cup = (parent, color) => {
  const g = sv('g', {}, parent);
  sv('path', { d: 'M-34 -110 L34 -110 L46 0 L-46 0Z', fill: color, stroke: 'rgba(21,20,51,.18)', 'stroke-width': 3 }, g);
  sv('rect', { x: -47, y: -16, width: 94, height: 16, rx: 3, fill: 'rgba(0,0,0,.12)' }, g);
  sv('path', { d: 'M-22 -100 L-16 -24', stroke: '#fff', 'stroke-width': 8, opacity: .45, 'stroke-linecap': 'round' }, g);
  return g;
};
const ILL2 = {};

/* ---------- Detén el Timer en 10.00 ---------- */
ILL2.timer = (svg, T) => {
  const ph = sv('g', {}, svg);
  sv('rect', { x: 200, y: 70, width: 360, height: 650, rx: 54, fill: C.ink }, ph);
  sv('rect', { x: 222, y: 100, width: 316, height: 590, rx: 36, fill: '#fff' }, ph);
  sv('rect', { x: 330, y: 84, width: 100, height: 10, rx: 5, fill: '#2E2C55' }, ph);
  txt(ph, 380, 170, 'DETÉN EN', 30, '#7A7590', 800);
  sv('rect', { x: 300, y: 188, width: 160, height: 64, rx: 32, fill: C.gold }, ph); txt(ph, 380, 233, '10.00', 44, C.ink);
  const dig = txt(ph, 380, 430, '0.00', 128, C.ink);
  const hid = txt(ph, 380, 430, '?.??', 128, '#B9B4D0');
  const btn = sv('g', {}, ph);
  sv('circle', { cx: 380, cy: 580, r: 72, fill: C.red }, btn); txt(btn, 380, 594, 'STOP', 40, '#fff');
  const board = sv('g', {}, svg);
  sv('rect', { x: 60, y: 470, width: 640, height: 300, rx: 34, fill: C.ink }, board);
  const rows = [['👑 Tú', '9.97', C.gold], ['Ana', '10.21', '#fff'], ['Beto', '11.40', '#fff']];
  rows.forEach(([n, v, c], i) => { txt(board, 110, 545 + i * 82, n, 46, c, 900, 'start', i === 0 ? "'Inter Display','Noto Color Emoji'" : 'Inter Display'); txt(board, 650, 545 + i * 82, v, 46, c, 900, 'end'); });
  const tA = T('Arranca'), tH = T('esconde'), tS = T('diez'), tB = T('cercano');
  const k = 3 / Math.max(.5, tH - tA);
  return (u) => {
    stf(ph, { cx: 380, cy: 400, ...pop(u, .3), r: -3 + 2 * Math.sin(u * 2), y: -26 * inOutCubic(P(u, tB - .2, .5)) });
    const v = clamp((u - tA) * k, 0, 9.97);
    dig.textContent = v.toFixed(2);
    const hidden = u >= tH && u < tS;
    dig.setAttribute('opacity', hidden ? 0 : 1); dig.setAttribute('fill', u >= tS ? '#22B573' : C.ink);
    hid.setAttribute('opacity', hidden ? .5 + .5 * Math.abs(Math.sin(u * 6)) : 0);
    if (u >= tS) dig.textContent = '9.97';
    const press = P(u, tS - .12, .12) * (1 - P(u, tS + .05, .2));
    stf(btn, { cx: 380, cy: 580, s: 1 - .14 * press + .04 * Math.sin(u * 8) * (u > tH && u < tS ? 1 : 0) });
    stf(dig, { cx: 380, cy: 400, s: u >= tS ? outBack(P(u, tS, .35), 3) : 1 });
    stf(board, { cx: 380, cy: 620, ...pop(u, tB - .1, .5) });
  };
};

/* ---------- Los Vasos de Colores ---------- */
ILL2.vasos = (svg, T) => {
  const SECRET = ['b', 'r', 'g', 'y', 'w'];
  const X = [130, 255, 380, 505, 630];
  // caja secreta
  const boxCups = SECRET.map((c, i) => { const g = cup(svg, CUPC[c]); return { g, x: X[i] }; });
  const box = sv('g', {}, svg);
  sv('rect', { x: 50, y: 180, width: 660, height: 170, rx: 14, fill: '#B07A4A' }, box);
  sv('rect', { x: 50, y: 180, width: 660, height: 26, rx: 8, fill: '#C98F5C' }, box);
  txt(box, 380, 296, 'ORDEN SECRETO', 50, '#5A3A1E');
  const flapG = sv('g', {}, svg);
  sv('rect', { x: 50, y: 180, width: 660, height: 170, rx: 14, fill: '#9A6A3E' }, flapG); txt(flapG, 380, 290, '¿ ? ? ? ?', 64, '#F3D9B5');
  // vasos del jugador (sobre la mesa)
  sv('rect', { x: 0, y: 690, width: 760, height: 130, fill: 'rgba(0,0,0,.14)' }, svg);
  const GUESS = [['b', 'w', 'g', 'r', 'y'], ['b', 'r', 'g', 'w', 'y'], ['b', 'r', 'g', 'y', 'w']];
  const mine = {}; ['b', 'w', 'g', 'r', 'y'].forEach(c => { mine[c] = cup(svg, CUPC[c]); });
  const fb = sv('g', {}, svg);
  sv('rect', { x: 230, y: 410, width: 300, height: 96, rx: 48, fill: C.ink }, fb);
  const fbt = txt(fb, 380, 474, '2 bien', 50, '#fff');
  const win = stamp(svg, 380, 458, '¡LO DESCIFRÓ!', '#22B573', -5);
  const tHide = T('esconde'), tPlace = T('acomodas'), tCount = T('cuántos'), tQ = T('quién'), tD = T('descifra');
  const s1 = tCount + .7, s2 = s1 + .75;
  return (u) => {
    // los vasos secretos caen en la caja y la tapa los esconde
    const lid = P(u, tHide + .25, .4), reveal = P(u, Math.max(s2 + .5, tD - .1), .5);
    boxCups.forEach((c, i) => { const p = P(u, tHide - .6 + i * .1, .45), up = outBack(P(u, Math.max(s2 + .5, tD - .1) + .1 + i * .06, .45)); stf(c.g, { cx: 0, cy: 0, x: c.x, y: lerp(-140, 330, outCubic(p)) - 160 * up, o: p > 0 ? 1 : 0 }); });
    stf(flapG, { cx: 380, cy: 180, sy: lid * (1 - reveal) < .01 ? .01 : lid * (1 - reveal), o: lid * (1 - reveal) > .01 ? 1 : 0 });
    stf(box, { cx: 380, cy: 265, ...pop(u, .3) });
    // mis vasos: entran, luego dos intercambios
    let order = GUESS[0];
    const place = (c, idx) => X[idx];
    Object.entries(mine).forEach(([c, g], k) => {
      const p = P(u, tPlace - .3 + k * .1, .4);
      const i0 = GUESS[0].indexOf(c), i1 = GUESS[1].indexOf(c), i2 = GUESS[2].indexOf(c);
      const e1 = inOutCubic(P(u, s1, .5)), e2 = inOutCubic(P(u, s2, .5));
      let x = lerp(place(c, i0), place(c, i1), e1); x = lerp(x, place(c, i2), e2);
      const moving = (i0 !== i1 && e1 > 0 && e1 < 1) || (i1 !== i2 && e2 > 0 && e2 < 1);
      const arc = (i0 !== i1 ? Math.sin(Math.PI * e1) : 0) + (i1 !== i2 ? Math.sin(Math.PI * e2) : 0);
      stf(g, { cx: 0, cy: 0, x, y: 690 - 110 * arc - (1 - outBack(p)) * 200, o: p > 0 ? 1 : 0, r: moving ? 8 : 0 });
    });
    const n = u < s1 + .5 ? '2 bien' : u < s2 + .5 ? '3 bien' : '¡5 bien!';
    fbt.textContent = n; fbt.setAttribute('fill', n === '¡5 bien!' ? C.gold : '#fff');
    const fp = pop(u, tCount, .4), bump = u > s1 + .5 && u < s1 + .8 || u > s2 + .5 && u < s2 + .8 ? 1.08 : 1;
    const wo = 1 - P(u, Math.max(s2 + .6, tQ), .2);
    stf(fb, { cx: 380, cy: 458, s: fp.s * bump * wo, o: fp.o * wo });
    win.set(pop(u, Math.max(s2 + .6, tQ), .45));
  };
};

/* ---------- Minuto para Ganar (equipos) ---------- */
ILL2.encuesta = (svg, T) => {
  // tablero tipo encuesta: pregunta, 6 respuestas ocultas, ✗✗✗ y marcador de equipos
  const NAVY = '#2F43A8';
  const q = sv('g', {}, svg);
  sv('rect', { x: 30, y: 30, width: 700, height: 126, rx: 28, fill: '#fff' }, q);
  txt(q, 380, 84, 'ALGO QUE SE PONE', 40, C.ink); txt(q, 380, 132, 'EN EL ÁRBOL 🎄', 40, C.ink);
  const ANS = [['Esferas', 34], ['Luces', 25], ['Estrella', 16], ['Escarcha', 9], ['Moños', 6], ['Bastones', 4]];
  const bars = ANS.map(([name, pts], i) => {
    const y = 178 + i * 86, g = sv('g', {}, svg);
    const hid = sv('g', {}, g); sv('rect', { x: 30, y, width: 700, height: 74, rx: 18, fill: NAVY }, hid);
    sv('circle', { cx: 380, cy: y + 37, r: 25, fill: C.gold }, hid); txt(hid, 380, y + 49, String(i + 1), 32, C.ink);
    const rev = sv('g', {}, g); sv('rect', { x: 30, y, width: 700, height: 74, rx: 18, fill: '#fff' }, rev);
    sv('circle', { cx: 74, cy: y + 37, r: 25, fill: C.gold }, rev); txt(rev, 74, y + 49, String(i + 1), 32, C.ink);
    txt(rev, 116, y + 52, name, 42, C.ink, 900, 'start');
    sv('rect', { x: 600, y: y + 11, width: 112, height: 52, rx: 14, fill: C.ink }, rev); txt(rev, 656, y + 50, String(pts), 38, C.gold);
    return { g, hid, rev, y };
  });
  const xs = [0, 1, 2].map(k => { const g = sv('g', {}, svg); const x = 190 + k * 190;
    sv('rect', { x: x - 72, y: 330, width: 144, height: 144, rx: 26, fill: C.red, stroke: '#fff', 'stroke-width': 8 }, g);
    sv('path', { d: `M${x - 34} 368 L${x + 34} 436 M${x + 34} 368 L${x - 34} 436`, stroke: '#fff', 'stroke-width': 22, 'stroke-linecap': 'round' }, g); return { g, x }; });
  const teams = [['Los Renos Locos', 40], ['Los Ponches', 390]].map(([n, x]) => { const g = sv('g', {}, svg);
    const box = sv('rect', { x, y: 704, width: 330, height: 92, rx: 22, fill: '#fff', stroke: C.gold, 'stroke-width': 0 }, g);
    txt(g, x + 22, 742, n, 28, C.ink, 900, 'start'); const sc = txt(g, x + 22, 784, '0', 38, C.ink, 900, 'start'); return { g, box, sc, x }; });
  const robo = stamp(svg, 555, 640, '¡ROBAN!', C.red, -8);
  const tP = T('Preguntas'), tR = T('respuestas'), tE = T('Esferas'), tF = T('fallan'), tO = T('otro'), tRb = T('roba');
  const revAt = [tE, tE + .55, tE + .95, 1e9, 1e9, 1e9];
  return (u) => {
    stf(q, { cx: 380, cy: 93, ...pop(u, Math.min(.55, tP - .15), .45) });
    bars.forEach((b, i) => {
      const e = pop(u, Math.min(.7, tR - .2) + i * .08, .35), glow = Math.max(0, Math.sin(Math.PI * P(u, tR + i * .06, .35)));
      e.s *= 1 + .06 * glow; const p = P(u, revAt[i], .3);
      stf(b.g, { cx: 380, cy: b.y + 37, ...e });
      stf(b.hid, { cx: 380, cy: b.y + 37, sy: p < .5 ? 1 - 2 * p : 0, o: p < .5 ? 1 : 0 });
      stf(b.rev, { cx: 380, cy: b.y + 37, sy: p < .5 ? 0 : 2 * p - 1, o: p < .5 ? 0 : 1 });
    });
    xs.forEach((x, k) => { const pp = pop(u, tF + k * .28, .3); stf(x.g, { cx: x.x, cy: 402, s: pp.s * (1 - P(u, tRb + .6, .3)), o: pp.o, r: (k - 1) * 6 }); });
    const tp = rise(u, tO - .2, .45, 90);
    teams.forEach((t, k) => { stf(t.g, { cx: 0, cy: 0, y: tp.y, o: tp.o }); });
    const steal = P(u, tRb, .9);
    teams[1].sc.textContent = String(Math.round(75 * outCubic(steal)));
    teams[1].box.setAttribute('stroke-width', steal > 0 ? 8 : 0);
    robo.set(pop(u, tRb + .05, .45));
  };
};

/* ---------- Número en la Frente ---------- */
ILL2.frente = (svg, T) => {
  const body = sv('path', { d: 'M200 820 Q200 560 380 560 Q560 560 560 820Z', fill: C.blue }, svg);
  const hero = face(svg, 380, 430, 130, SK[0]);
  const arm = sv('g', {}, svg);
  sv('rect', { x: 470, y: 400, width: 46, height: 200, rx: 23, fill: C.blue }, arm);
  const phone = sv('g', {}, svg);
  sv('rect', { x: -110, y: -62, width: 220, height: 124, rx: 22, fill: C.ink }, phone);
  sv('rect', { x: -96, y: -50, width: 192, height: 100, rx: 14, fill: '#fff' }, phone);
  const num = txt(phone, 0, 30, '00', 84, C.red);
  const others = [[110, SK[3]], [650, SK[1]]].map(([x, sk]) => { const f = face(svg, x, 720, 72, sk); return f; });
  const q = sv('g', {}, svg);
  sv('rect', { x: 120, y: 60, width: 520, height: 150, rx: 40, fill: '#fff' }, q); sv('path', { d: 'M330 205 L360 250 L380 205Z', fill: '#fff' }, q);
  const q1 = txt(q, 380, 122, '¿Con mi número de edad', 34, C.ink, 800), q2 = txt(q, 380, 170, 'podría comprar alcohol?', 34, C.ink, 800);
  const yes = sv('g', {}, svg);
  sv('rect', { x: 20, y: 540, width: 180, height: 80, rx: 40, fill: '#22B573' }, yes); txt(yes, 110, 594, '¡SÍ!', 44, '#fff');
  const yes2 = sv('g', {}, svg);
  sv('rect', { x: 560, y: 540, width: 180, height: 80, rx: 40, fill: '#22B573' }, yes2); txt(yes2, 650, 594, '¡SÍ!', 44, '#fff');
  const ok = stamp(svg, 380, 640, '¡ES EL 47!', C.red, -6);
  const tN = T('número'), tS = T('secreto'), tF = T('frente', 1), tP = T('Preguntas'), tA = T('alcohol'), tG = T('adivine');
  return (u) => {
    stf(body, { cx: 380, cy: 820, ...pop(u, .3) });
    stf(hero.g, { cx: 380, cy: 520, ...pop(u, .4), r: 3 * Math.sin(u * 2) });
    hero.setMouth(u > tP && u < tA ? 'o' : 'happy');
    stf(hero.eyes, { cx: 380, cy: 420, sy: (u % 2.6) < .1 ? .1 : 1, y: u > tF - .3 ? -8 : 0 });
    // número tipo tragamonedas hasta "secreto"
    num.textContent = u < tS ? String(10 + Math.floor(Math.abs(Math.sin(u * 37)) * 89)) : '47';
    // celular: en la mano -> a la frente
    const up = inOutCubic(P(u, tF - .6, .6));
    const pp = pop(u, tN - .2, .4);
    stf(phone, { x: lerp(560, 380, up), y: lerp(560, 300, up), s: pp.s * lerp(.8, 1, up), o: pp.o, r: lerp(-20, 0, up) });
    stf(arm, { cx: 493, cy: 590, r: lerp(10, -40, up), o: pp.o, y: lerp(0, -60, up) });
    others.forEach((f, i) => { stf(f.g, { cx: f.x, cy: 720, ...pop(u, .6 + i * .1), y: 3 * Math.sin(u * 2.4 + i) }); f.setMouth(u > tA ? 'o' : 'happy'); });
    const qp = pop(u, tP, .45);
    stf(q, { cx: 380, cy: 210, s: qp.s, o: qp.o * (1 - P(u, tG - .3, .2)) });
    stf(yes, { cx: 110, cy: 580, ...pop(u, tA + .25, .4), r: -6 }); stf(yes2, { cx: 650, cy: 580, ...pop(u, tA + .4, .4), r: 6 });
    ok.set(pop(u, tG + .1, .45));
  };
};

/* ---------- El Impostor ---------- */
ILL2.impostor = (svg, T) => {
  const X = [110, 290, 470, 650], IMP = 2, WRONG = 0;
  const phones = X.map((x, i) => {
    const g = sv('g', {}, svg);
    sv('rect', { x: x - 72, y: 70, width: 144, height: 250, rx: 22, fill: '#0B0A20' }, g);
    const scr = sv('rect', { x: x - 62, y: 82, width: 124, height: 226, rx: 14, fill: '#fff' }, g);
    const w = txt(g, x, 210, 'PAVO', 36, C.ink);
    const w2 = txt(g, x, 236, '', 22, '#fff', 900);
    return { g, scr, w, w2, x };
  });
  const faces = X.map((x, i) => face(svg, x, 540, 72, SK[i]));
  const bodies = X.map((x, i) => sv('path', { d: `M${x - 80} 820 Q${x - 80} 630 ${x} 630 Q${x + 80} 630 ${x + 80} 820Z`, fill: [C.red, C.blue, '#8E7CC3', C.pine][i] }, svg));
  faces.forEach(f => svg.appendChild(f.g));
  const CLUES = ['Horno', 'Relleno', '¿Pollo?', 'Cena'];
  const clues = X.map((x, i) => { const g = sv('g', {}, svg); sv('rect', { x: x - 82, y: 372, width: 164, height: 70, rx: 35, fill: '#fff' }, g); txt(g, x, 418, CLUES[i], 30, C.ink, 800); return g; });
  const VOTES = [[1, WRONG], [2, WRONG], [3, IMP], [0, IMP]]; // votante -> acusado (2 contra el inocente)
  const vdots = VOTES.map(([v], k) => sv('circle', { cx: 0, cy: 0, r: 16, fill: [C.gold, C.coral, C.mint, '#fff'][k] }, svg));
  const out = stamp(svg, X[WRONG] + 40, 560, '¡INOCENTE!', C.ink, -8);
  const win = stamp(svg, 380, 250, '¡GANA EL IMPOSTOR!', C.red, -4);
  const tW = T('misma'), tMe = T('menos'), tPi = T('pista'), tV = T('votan'), tSa = T('salva'), tPe = T('peleas');
  return (u) => {
    phones.forEach((p, i) => {
      const fl = P(u, tW - .2 + i * .1, .4), sx = Math.abs(Math.cos(Math.PI * fl)) < .03 ? .03 : Math.abs(Math.cos(Math.PI * fl));
      const showWord = fl >= .5;
      const isImp = i === IMP && u >= tMe;
      p.w.textContent = !showWord ? '?' : isImp ? 'IMPOSTOR' : 'PAVO';
      p.w.setAttribute('font-size', isImp ? 25 : 40); p.w.setAttribute('fill', isImp ? '#fff' : C.ink);
      p.scr.setAttribute('fill', isImp ? C.red : '#fff');
      p.w2.textContent = isImp ? 'shhh…' : '';
      const ip = i === IMP ? P(u, tMe, .3) : 0;
      stf(p.g, { cx: p.x, cy: 195, ...pop(u, .3 + i * .08), sx: fl < 1 ? sx : 1, s: (1 + .12 * Math.sin(Math.PI * ip)) * pop(u, .3 + i * .08).s, y: 3 * Math.sin(u * 2 + i) });
    });
    faces.forEach((f, i) => {
      const angry = u > tPe - .1;
      f.setMouth(angry ? 'angry' : i === IMP && u > tMe ? 'smirk' : u > tV && i === WRONG ? 'o' : 'happy');
      const sh = angry ? 6 * Math.sin(u * 40 + i) : 0;
      stf(f.g, { cx: f.x, cy: 540, ...pop(u, .5 + i * .07), x: sh, r: i === IMP && u > tMe && !angry ? 8 * Math.sin(u * 3) : 0 });
      stf(bodies[i], { cx: f.x, cy: 820, ...pop(u, .45 + i * .07), x: sh });
    });
    clues.forEach((g, i) => stf(g, { cx: X[i], cy: 407, s: pop(u, tPi - .2 + i * .22, .4).s * (1 - P(u, tV + .9, .25)), o: pop(u, tPi - .2 + i * .22).o }));
    VOTES.forEach(([vi, acc], k) => {
      const p = inOutCubic(P(u, tV + .1 + k * .18, .55));
      const x0 = X[vi], x1 = X[acc] - 30 + (acc === WRONG ? (k * 30) : (k - 2) * 30), y1 = 455;
      stf(vdots[k], { x: lerp(x0, x1, p), y: lerp(470, y1, p) - 120 * Math.sin(Math.PI * p), o: p > 0 && u < tPe ? 1 : 0 });
    });
    out.set(pop(u, tSa - .4, .45));
    win.set(pop(u, T('gana') - .05, .5));
  };
};
