// Shared helpers + flat-vector illustrations (from ../navijuegos/index.html)
'use strict';
/* ---------- helpers ---------- */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, p) => a + (b - a) * p;
const P = (u, a, d) => clamp((u - a) / d);
const outCubic = p => 1 - Math.pow(1 - p, 3);
const inOutCubic = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
const inCubic = p => p * p * p;
const outBack = (p, s = 1.70158) => { const c3 = s + 1; return 1 + c3 * Math.pow(p - 1, 3) + s * Math.pow(p - 1, 2); };
const outElastic = p => p === 0 ? 0 : p === 1 ? 1 : Math.pow(2, -10 * p) * Math.sin((p * 10 - .75) * (2 * Math.PI / 3)) + 1;
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const el = (tag, cls, parent, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (parent) parent.appendChild(e); return e; };
const SVGNS = 'http://www.w3.org/2000/svg';
const sv = (tag, attrs, parent) => { const e = document.createElementNS(SVGNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
function tf(e, o) {
  const x = o.x || 0, y = o.y || 0, s = o.s == null ? 1 : o.s, sx = o.sx == null ? 1 : o.sx, sy = o.sy == null ? 1 : o.sy, r = o.r || 0;
  e.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${r.toFixed(2)}deg) scale(${(s * sx).toFixed(4)},${(s * sy).toFixed(4)})`;
  if (o.o != null) e.style.opacity = clamp(o.o).toFixed(3);
}
function stf(e, o) { // SVG transform about (cx,cy)
  const x = o.x || 0, y = o.y || 0, s = o.s == null ? 1 : o.s, sx = o.sx == null ? 1 : o.sx, sy = o.sy == null ? 1 : o.sy, r = o.r || 0, cx = o.cx || 0, cy = o.cy || 0;
  e.setAttribute('transform', `translate(${(x + cx).toFixed(2)} ${(y + cy).toFixed(2)}) rotate(${r.toFixed(2)}) scale(${(s * sx).toFixed(4)} ${(s * sy).toFixed(4)}) translate(${-cx} ${-cy})`);
  if (o.o != null) e.setAttribute('opacity', clamp(o.o).toFixed(3));
}
// entrances
const pop = (u, a, d = .55) => { const p = P(u, a, d); return { s: p <= 0 ? 0 : outBack(p, 2.2), o: clamp(p * 5) }; };
const rise = (u, a, d = .6, dist = 60) => { const p = P(u, a, d); return { y: (1 - outCubic(p)) * dist, o: clamp(p * 2.2) }; };
const slideX = (u, a, d = .6, dist = 80) => { const p = P(u, a, d); return { x: (1 - outBack(p, 1.4)) * dist, o: clamp(p * 2.2) }; };

/* ---------- palette & content ---------- */
const C = { ink: '#151433', cream: '#FFF6E9', red: '#E63946', green: '#0E4D35', pine: '#17714B', gold: '#FFC62B', mint: '#2EE6A8', blue: '#3D5AFE', coral: '#FF5A4E', white: '#FFFFFF', skin: '#F4C7A1', skin2: '#C98B62' };

const GAMES = [
  { name: 'Mímica Navideña', color: C.red, bg: '#FFE4E1', chips: ['6+ jugadores, 2 equipos', '20 min', 'Papelitos y reloj'],
    steps: ['Escriban en papelitos películas, villancicos y personajes navideños.',
            'Un jugador saca uno y lo actúa sin hablar ni hacer sonidos.',
            'Su equipo tiene 60 segundos para adivinar. ¡Cada acierto suma 1 punto!'],
    tip: 'Para los más pequeños: usen solo cosas de la cena, como el pavo o el árbol.' },
  { name: 'El Regalo Ladrón', color: '#E0A100', bg: '#FFF2C9', chips: ['5 a 20 jugadores', '30 min', 'Un regalo envuelto por persona'],
    steps: ['Cada quien trae un regalo envuelto y se sortean números.',
            'En tu turno, abres un regalo nuevo o le robas uno ya abierto a alguien.',
            'Un regalo solo se puede robar 3 veces. ¡Después queda a salvo!'],
    tip: 'Fijen el mismo presupuesto para todos los regalos y nadie sale perdiendo.' },
  { name: 'Dibuja la Navidad', color: C.pine, bg: '#D8F5E7', chips: ['4+ jugadores, en equipos', '20 min', 'Papel, marcador y reloj'],
    steps: ['Un jugador saca en secreto una palabra navideña.',
            'La dibuja para su equipo: prohibido escribir letras o números.',
            'Si adivinan antes de 45 segundos, el equipo gana 1 punto.'],
    tip: 'Versión loca: dibujen con la mano contraria o con los ojos cerrados.' },
  { name: 'Tararea el Villancico', color: C.blue, bg: '#E2E7FF', chips: ['3+ jugadores', '15 min', 'Solo ganas de cantar'],
    steps: ['Alguien elige en secreto un villancico.',
            'Lo tararea sin decir ni una sola palabra de la letra.',
            'Quien lo adivine primero gana el punto y tararea el siguiente.'],
    tip: '¿Muy fácil? Tarareen la canción el doble de lenta.' },
  { name: 'Dos Verdades y una Mentira', color: '#C2185B', bg: '#FFE0EC', chips: ['4+ jugadores', '20 min', 'Buena memoria'],
    steps: ['Cuenta tres recuerdos de tus Navidades pasadas.',
            'Dos son verdad y uno es inventado.',
            'Los demás votan cuál es la mentira. ¡Si los engañas, ganas 1 punto!'],
    tip: 'Ideal para la sobremesa: salen las mejores historias de abuelos y tíos.' },
];
const STEP_T = [2.3, 5.2, 8.1], TIP_T = 11.0;  // local times inside each 15 s game scene

/* ---------- icons ---------- */
const ICON = {
  people: c => `<svg width="34" height="34" viewBox="0 0 34 34"><circle cx="12" cy="11" r="6" fill="${c}"/><circle cx="24" cy="12" r="5" fill="${c}" opacity=".55"/><path d="M2 30c0-7 4-11 10-11s10 4 10 11z" fill="${c}"/><path d="M20 30c0-5 1-9 5-10 5 0 8 4 8 10z" fill="${c}" opacity=".55"/></svg>`,
  clock: c => `<svg width="34" height="34" viewBox="0 0 34 34"><circle cx="17" cy="17" r="15" fill="${c}"/><path d="M17 8v10l7 4" stroke="#fff" stroke-width="3.5" stroke-linecap="round" fill="none"/></svg>`,
  bag: c => `<svg width="34" height="34" viewBox="0 0 34 34"><rect x="3" y="12" width="28" height="20" rx="4" fill="${c}"/><rect x="3" y="12" width="28" height="6" fill="#fff" opacity=".35"/><rect x="15" y="12" width="4" height="20" fill="#fff" opacity=".5"/><path d="M17 12c-3-7-11-6-8-1M17 12c3-7 11-6 8-1" stroke="${c}" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`,
};

/* ======================= build ======================= */
const stage = document.getElementById('stage');
const scenes = []; // {start, end, root, accent, origin, accentColor, update(u)}

/* ---------- snow (closed form) ---------- */
const snow = el('canvas', '', null); snow.id = 'snow'; snow.width = W; snow.height = H;
const rnd = mulberry32(7); const FLAKES = [];
for (let i = 0; i < 110; i++) FLAKES.push({ x: rnd() * W, y: rnd() * (H + 100), v: 40 + rnd() * 70, r: 2 + rnd() * 5, ph: rnd() * 6.28, a: .35 + rnd() * .5 });
function drawSnow(t, alpha) {
  const g = snow.getContext('2d'); g.clearRect(0, 0, W, H); if (alpha <= 0) return;
  g.fillStyle = '#fff';
  for (const f of FLAKES) {
    const y = ((f.y + f.v * t) % (H + 100)) - 50, x = f.x + 24 * Math.sin(t * .7 + f.ph);
    g.globalAlpha = f.a * alpha; g.beginPath(); g.arc(x, y, f.r, 0, 6.2832); g.fill();
  }
  g.globalAlpha = 1;
}

/* ---------- reusable: countdown ring ---------- */
function ring(parent, cx, cy, r, color, from) {
  const g = sv('g', {}, parent);
  sv('circle', { cx, cy, r: r + 14, fill: '#fff' }, g);
  sv('circle', { cx, cy, r, fill: 'none', stroke: 'rgba(21,20,51,.12)', 'stroke-width': 14 }, g);
  const arc = sv('circle', { cx, cy, r, fill: 'none', stroke: color, 'stroke-width': 14, 'stroke-linecap': 'round', transform: `rotate(-90 ${cx} ${cy})` }, g);
  const L = 2 * Math.PI * r; arc.setAttribute('stroke-dasharray', L);
  const txt = sv('text', { x: cx, y: cy + 17, 'text-anchor': 'middle', 'font-family': 'Inter Display', 'font-weight': 900, 'font-size': 50, fill: C.ink }, g);
  return { g, set(sec) { const s = clamp(sec / from); arc.setAttribute('stroke-dashoffset', L * (1 - s)); txt.textContent = Math.ceil(sec); } };
}
function stamp(parent, x, y, text, color, rot) {
  const g = sv('g', {}, parent);
  const w = text.length * 30 + 60;
  sv('rect', { x: x - w / 2, y: y - 42, width: w, height: 84, rx: 16, fill: color }, g);
  sv('rect', { x: x - w / 2 + 8, y: y - 34, width: w - 16, height: 68, rx: 11, fill: 'none', stroke: '#fff', 'stroke-width': 4, opacity: .7 }, g);
  const tx = sv('text', { x, y: y + 15, 'text-anchor': 'middle', 'font-family': 'Inter Display', 'font-weight': 900, 'font-size': 44, fill: '#fff', 'letter-spacing': 1 }, g);
  tx.textContent = text;
  return { g, set(o) { stf(g, { cx: x, cy: y, r: rot, ...o }); } };
}
function bubble(parent, x, y, text, color) {
  const g = sv('g', {}, parent);
  const w = text.length * 23 + 70;
  sv('rect', { x: x - w / 2, y: y - 46, width: w, height: 92, rx: 46, fill: '#fff' }, g);
  sv('path', { d: `M${x - 30} ${y + 40} L${x - 50} ${y + 80} L${x} ${y + 44}Z`, fill: '#fff' }, g);
  const tx = sv('text', { x, y: y + 14, 'text-anchor': 'middle', 'font-family': 'Inter Display', 'font-weight': 900, 'font-size': 40, fill: color }, g);
  tx.textContent = text;
  return { g, set(o) { stf(g, { cx: x - 40, cy: y + 70, ...o }); } };
}
function check(parent, x, y, ok) {
  const g = sv('g', {}, parent);
  sv('circle', { cx: x, cy: y, r: 40, fill: ok ? '#22B573' : C.red }, g);
  sv('path', { d: ok ? `M${x - 18} ${y} l12 13 l24 -26` : `M${x - 15} ${y - 15} l30 30 M${x + 15} ${y - 15} l-30 30`, stroke: '#fff', 'stroke-width': 9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' }, g);
  return g;
}

/* ---------- illustrations (760 x 820 card) ---------- */
const ILL = [];
// 1 — Mímica: Santa-hat character acting "reindeer antlers" in silence, 60 s timer
ILL[0] = (svg) => {
  sv('ellipse', { cx: 340, cy: 735, rx: 210, ry: 26, fill: 'rgba(0,0,0,.12)' }, svg);
  const body = sv('g', {}, svg);
  sv('rect', { x: 290, y: 600, width: 40, height: 140, rx: 18, fill: C.ink }, body);
  sv('rect', { x: 350, y: 600, width: 40, height: 140, rx: 18, fill: C.ink }, body);
  const armL = sv('g', {}, body), armR = sv('g', {}, body);
  sv('rect', { x: 241, y: 430, width: 36, height: 150, rx: 18, fill: C.green }, armL); sv('circle', { cx: 259, cy: 580, r: 24, fill: C.skin }, armL);
  sv('rect', { x: 403, y: 430, width: 36, height: 150, rx: 18, fill: C.green }, armR); sv('circle', { cx: 421, cy: 580, r: 24, fill: C.skin }, armR);
  sv('rect', { x: 250, y: 410, width: 180, height: 220, rx: 60, fill: C.green }, body);
  sv('rect', { x: 250, y: 500, width: 180, height: 26, fill: C.gold }, body);
  const head = sv('g', {}, body);
  sv('circle', { cx: 340, cy: 330, r: 82, fill: C.skin }, head);
  const eyes = sv('g', {}, head);
  sv('ellipse', { cx: 312, cy: 320, rx: 9, ry: 12, fill: C.ink }, eyes); sv('ellipse', { cx: 368, cy: 320, rx: 9, ry: 12, fill: C.ink }, eyes);
  sv('circle', { cx: 300, cy: 350, r: 12, fill: '#F29C8F', opacity: .7 }, head); sv('circle', { cx: 380, cy: 350, r: 12, fill: '#F29C8F', opacity: .7 }, head);
  // zipped mouth = no talking
  sv('path', { d: 'M312 368 H368', stroke: C.ink, 'stroke-width': 6, 'stroke-linecap': 'round' }, head);
  for (let k = 0; k < 4; k++) sv('path', { d: `M${320 + k * 14} 360 v16`, stroke: C.ink, 'stroke-width': 4, 'stroke-linecap': 'round' }, head);
  sv('path', { d: 'M252 300 Q340 200 428 300 Z', fill: '#9E1B2A' }, head);
  sv('path', { d: 'M262 268 Q330 150 470 200 L428 300Z', fill: '#9E1B2A' }, head);
  sv('rect', { x: 246, y: 284, width: 188, height: 34, rx: 17, fill: '#fff' }, head);
  sv('circle', { cx: 476, cy: 204, r: 24, fill: '#fff' }, head);
  // antlers (appear on hands)
  const ant = sv('g', {}, svg);
  [[-1, 259], [1, 421]].forEach(([d, x]) => {
    sv('path', { d: `M${x} 200 q${-d * 10} -60 ${d * 10} -110 M${x + d * 3} 160 q${d * 30} -10 ${d * 45} -40 M${x} 185 q${-d * 30} -10 ${-d * 42} -38`, stroke: '#9C6B4E', 'stroke-width': 14, 'stroke-linecap': 'round', fill: 'none' }, ant);
  });
  // no-talking icon
  const noTalk = sv('g', {}, svg);
  sv('rect', { x: 520, y: 120, width: 150, height: 104, rx: 30, fill: '#fff' }, noTalk);
  sv('path', { d: 'M640 220 L650 255 L610 222Z', fill: '#fff' }, noTalk);
  [560, 595, 630].forEach(x => sv('circle', { cx: x, cy: 172, r: 10, fill: C.ink }, noTalk));
  sv('line', { x1: 530, y1: 230, x2: 664, y2: 112, stroke: C.red, 'stroke-width': 12, 'stroke-linecap': 'round' }, noTalk);
  const rg = ring(svg, 610, 650, 72, C.red, 60);
  return (u) => {
    // gesture loop: arms go up to the head as antlers, bounce
    const act = inOutCubic(P(u, 4.6, .6));
    const wig = Math.sin(u * 6.5);
    const aL = lerp(18 + 8 * Math.sin(u * 3), 160 + 12 * wig, act), aR = lerp(-18 - 8 * Math.sin(u * 3 + 1), -160 - 12 * wig, act);
    stf(armL, { cx: 259, cy: 445, r: aL }); stf(armR, { cx: 421, cy: 445, r: aR });
    const bob = act * 10 * Math.abs(Math.sin(u * 6.5)) + 4 * Math.sin(u * 2.2);
    stf(body, { cx: 340, cy: 740, y: -bob, sy: 1 + .02 * Math.sin(u * 6.5) * act });
    stf(head, { cx: 340, cy: 400, r: 6 * Math.sin(u * 3.2) * (1 - act) + 4 * wig * act });
    const blink = (u % 2.7) < .1 ? .1 : 1;
    stf(eyes, { cx: 340, cy: 320, sy: blink });
    stf(ant, { cx: 340, cy: 200, y: -bob + 10, s: act <= 0 ? 0 : outBack(act, 2), o: act });
    stf(noTalk, { cx: 595, cy: 172, ...pop(u, 5.4), r: 6 + 3 * Math.sin(u * 2) });
    stf(rg.g, { cx: 610, cy: 650, ...pop(u, 8.1) });
    rg.set(clamp(60 - Math.max(0, u - 8.3) * 7, 0, 60));
  };
};
// 2 — Regalo Ladrón: three players, numbered tickets, one gift stolen 3 times then safe
ILL[1] = (svg) => {
  const X = [170, 380, 590], COL = [C.red, C.blue, C.pine];
  sv('rect', { x: 0, y: 650, width: 760, height: 170, fill: 'rgba(0,0,0,.08)' }, svg);
  const ppl = X.map((x, i) => {
    const g = sv('g', {}, svg);
    sv('path', { d: `M${x - 95} 820 Q${x - 95} 590 ${x} 590 Q${x + 95} 590 ${x + 95} 820Z`, fill: COL[i] }, g);
    sv('circle', { cx: x, cy: 520, r: 70, fill: i === 1 ? C.skin2 : C.skin }, g);
    sv('circle', { cx: x - 22, cy: 515, r: 8, fill: C.ink }, g); sv('circle', { cx: x + 22, cy: 515, r: 8, fill: C.ink }, g);
    sv('path', { d: `M${x - 20} 548 Q${x} 566 ${x + 20} 548`, stroke: C.ink, 'stroke-width': 6, fill: 'none', 'stroke-linecap': 'round' }, g);
    const tk = sv('g', {}, svg);
    sv('rect', { x: x - 40, y: 610, width: 80, height: 60, rx: 10, fill: '#fff' }, tk);
    const n = sv('text', { x, y: 655, 'text-anchor': 'middle', 'font-family': 'Inter Display', 'font-weight': 900, 'font-size': 40, fill: C.ink }, tk); n.textContent = i + 1;
    return { g, tk, x };
  });
  const gift = (x, y, w, c1, c2) => {
    const g = sv('g', {}, svg);
    sv('rect', { x: x - w / 2, y: y - w / 2, width: w, height: w, rx: 10, fill: c1 }, g);
    sv('rect', { x: x - w / 2 - 8, y: y - w / 2 - 6, width: w + 16, height: w * .28, rx: 8, fill: c1 }, g);
    sv('rect', { x: x - 10, y: y - w / 2 - 6, width: 20, height: w + 6, fill: c2 }, g);
    sv('path', { d: `M${x} ${y - w / 2 - 6} q-40 -50 -50 -6 q20 14 50 6 q40 -50 50 -6 q-20 14 -50 6`, fill: c2 }, g);
    return g;
  };
  const gA = gift(X[0], 330, 120, C.mint, C.red), gB = gift(X[2], 330, 120, C.coral, C.gold);
  const star = gift(X[1], 330, 140, '#fff', C.red); // the coveted gift
  const counter = sv('g', {}, svg);
  sv('rect', { x: 230, y: 70, width: 300, height: 90, rx: 45, fill: C.ink }, counter);
  const ct = sv('text', { x: 380, y: 130, 'text-anchor': 'middle', 'font-family': 'Inter Display', 'font-weight': 900, 'font-size': 42, fill: '#fff' }, counter);
  const st = stamp(svg, 380, 230, '¡ROBADO!', C.red, -8);
  const safe = stamp(svg, 380, 230, '¡A SALVO!', '#22B573', 6);
  const STEALS = [[6.0, 1, 0], [7.9, 0, 2], [9.8, 2, 0]]; // time, from, to
  return (u) => {
    ppl.forEach((p, i) => { stf(p.g, { cx: p.x, cy: 820, ...pop(u, .5 + i * .12), y: 3 * Math.sin(u * 2.5 + i) }); stf(p.tk, { cx: p.x, cy: 640, ...pop(u, 2.4 + i * .15), r: (i - 1) * 6 }); });
    stf(gA, { cx: X[0], cy: 330, ...pop(u, 1.0) }); stf(gB, { cx: X[2], cy: 330, ...pop(u, 1.2) });
    // gifts swap owners on each steal: the thief takes the coveted gift, the victim gets the thief's gift
    const gifts = [star, gA, gB], home = [1, 0, 2];
    let own = [1, 0, 2], n = 0; const pos = [[X[1], 330], [X[0], 330], [X[2], 330]];
    for (let g = 0; g < 3; g++) { pos[g] = [X[own[g]], 330]; }
    for (const [ts, a, b] of STEALS) {
      const p = P(u, ts, .7); if (p <= 0) break; n++;
      const e = inOutCubic(p), thiefGift = own.indexOf(b);
      const nx0 = X[own[0]], ox0 = X[own[thiefGift]];
      pos[0] = [lerp(nx0, X[b], e), 330 - 190 * Math.sin(Math.PI * e)];
      pos[thiefGift] = [lerp(ox0, X[a], e), 330 + 40 * Math.sin(Math.PI * e)];
      if (p >= 1) { own[0] = b; own[thiefGift] = a; }
    }
    [1.1, 1.0, 1.2].forEach((a, g) => { const pp = pop(u, a); const hx = X[home[g]];
      stf(gifts[g], { cx: hx, cy: 330, x: pos[g][0] - hx, y: pos[g][1] - 330 - (g === 0 ? 4 * Math.sin(u * 3) : 0), s: pp.s, o: pp.o }); });
    ct.textContent = `Robos: ${n}/3`;
    stf(counter, { cx: 380, cy: 115, ...pop(u, 5.6) });
    const lastSteal = n > 0 ? STEALS[n - 1][0] + .7 : 1e9;
    const stp = n > 0 && n < 3 ? pop(u, lastSteal, .4) : { s: 0, o: 0 };
    const sOut = n > 0 && n < 3 ? 1 - P(u, lastSteal + 1.1, .2) : 0;
    st.set({ s: stp.s * sOut, o: stp.o * sOut });
    safe.set(pop(u, STEALS[2][0] + .9, .5));
  };
};
// 3 — Dibuja la Navidad: a tree drawn stroke by stroke, no letters allowed, 45 s
ILL[2] = (svg) => {
  const paper = sv('g', {}, svg);
  sv('rect', { x: 120, y: 150, width: 480, height: 560, rx: 18, fill: '#fff' }, paper);
  sv('rect', { x: 120, y: 150, width: 480, height: 40, rx: 18, fill: '#E8E1D4' }, paper);
  const D = 'M360 230 L280 360 L320 360 L240 480 L290 480 L200 610 L520 610 L430 480 L480 480 L400 360 L440 360 Z M330 610 L330 670 L390 670 L390 610';
  const path = sv('path', { d: D, fill: 'none', stroke: C.ink, 'stroke-width': 10, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
  const balls = [[300, 450, C.red], [420, 540, C.blue], [340, 560, C.gold], [380, 400, C.red]].map(([x, y, c]) => sv('circle', { cx: x, cy: y, r: 16, fill: c }, svg));
  const pencil = sv('g', {}, svg);
  sv('rect', { x: -14, y: -150, width: 28, height: 130, rx: 4, fill: C.gold }, pencil);
  sv('rect', { x: -14, y: -170, width: 28, height: 24, rx: 4, fill: '#F29C8F' }, pencil);
  sv('path', { d: 'M-14 -20 L14 -20 L0 0Z', fill: '#F4D6B0' }, pencil);
  sv('path', { d: 'M-5 -7 L5 -7 L0 0Z', fill: C.ink }, pencil);
  const noABC = sv('g', {}, svg);
  sv('circle', { cx: 640, cy: 620, r: 76, fill: '#fff' }, noABC);
  const abc = sv('text', { x: 640, y: 636, 'text-anchor': 'middle', 'font-family': 'Inter Display', 'font-weight': 900, 'font-size': 46, fill: C.ink }, noABC); abc.textContent = 'ABC';
  sv('circle', { cx: 640, cy: 620, r: 62, fill: 'none', stroke: C.red, 'stroke-width': 11 }, noABC);
  sv('line', { x1: 596, y1: 664, x2: 684, y2: 576, stroke: C.red, 'stroke-width': 11 }, noABC);
  const rg = ring(svg, 620, 150, 66, C.pine, 45);
  const guess = bubble(svg, 360, 110, '¡Un árbol!', C.pine);
  const ok = check(svg, 560, 110, true);
  let L = 0;
  return (u) => {
    if (!L) { L = path.getTotalLength(); path.setAttribute('stroke-dasharray', L); }
    stf(paper, { cx: 360, cy: 430, ...pop(u, .4), r: -2 });
    const dp = P(u, 2.4, 6.0);
    path.setAttribute('stroke-dashoffset', L * (1 - dp)); path.setAttribute('opacity', u < 2.4 ? 0 : 1);
    const pt = path.getPointAtLength(L * dp);
    const pen = P(u, 1.6, .5) * (1 - P(u, 8.6, .4));
    stf(pencil, { x: pt.x, y: pt.y, r: 28 + 6 * Math.sin(u * 9), o: pen });
    balls.forEach((b, i) => stf(b, { cx: +b.getAttribute('cx'), cy: +b.getAttribute('cy'), ...pop(u, 8.4 + i * .12) }));
    stf(noABC, { cx: 640, cy: 620, ...pop(u, 5.4), r: 8 * Math.sin(u * 2) });
    stf(rg.g, { cx: 620, cy: 150, ...pop(u, 2.2) }); rg.set(clamp(45 - (Math.min(u, 9.2) - 2.4) * 4.5, 0, 45));
    guess.set(pop(u, 9.2)); stf(ok, { cx: 560, cy: 110, ...pop(u, 9.5) });
  };
};
// 4 — Tararea: humming face, notes flying, a guess
ILL[3] = (svg) => {
  const face = sv('g', {}, svg);
  sv('path', { d: 'M150 820 Q150 600 330 600 Q510 600 510 820Z', fill: C.gold }, face);
  sv('circle', { cx: 330, cy: 430, r: 150, fill: C.skin }, face);
  sv('path', { d: 'M180 400 Q200 250 330 260 Q470 260 482 400 Q440 330 330 330 Q230 330 180 400Z', fill: '#6B3E26' }, face);
  sv('path', { d: 'M265 440 q20 18 40 0 M355 440 q20 18 40 0', stroke: C.ink, 'stroke-width': 8, fill: 'none', 'stroke-linecap': 'round' }, face);
  sv('circle', { cx: 250, cy: 490, r: 18, fill: '#F29C8F', opacity: .7 }, face); sv('circle', { cx: 410, cy: 490, r: 18, fill: '#F29C8F', opacity: .7 }, face);
  const mouth = sv('ellipse', { cx: 330, cy: 515, rx: 22, ry: 16, fill: '#8C2F39' }, face);
  const notes = [];
  for (let k = 0; k < 7; k++) {
    const g = sv('g', {}, svg);
    const dbl = k % 2;
    sv('ellipse', { cx: 0, cy: 0, rx: 20, ry: 15, fill: [C.blue, C.red, C.pine][k % 3], transform: 'rotate(-20)' }, g);
    sv('rect', { x: 14, y: -70, width: 7, height: 70, fill: [C.blue, C.red, C.pine][k % 3] }, g);
    if (dbl) { sv('ellipse', { cx: 50, cy: -10, rx: 20, ry: 15, fill: [C.blue, C.red, C.pine][k % 3], transform: 'translate(50 -10) rotate(-20) translate(-50 10)' }, g); sv('rect', { x: 64, y: -80, width: 7, height: 70, fill: [C.blue, C.red, C.pine][k % 3] }, g); sv('rect', { x: 14, y: -80, width: 57, height: 14, fill: [C.blue, C.red, C.pine][k % 3] }, g); }
    else sv('path', { d: 'M21 -70 q30 10 22 40 q-4 -20 -22 -22z', fill: [C.blue, C.red, C.pine][k % 3] }, g);
    notes.push(g);
  }
  const hum = sv('text', { x: 400, y: 600, 'font-family': 'Inter Display', 'font-weight': 800, 'font-style': 'italic', 'font-size': 40, fill: '#fff' }, svg); hum.textContent = 'mmm mm mmm…';
  const noLyr = sv('g', {}, svg);
  sv('rect', { x: 470, y: 640, width: 250, height: 90, rx: 24, fill: '#fff' }, noLyr);
  const lt = sv('text', { x: 595, y: 698, 'text-anchor': 'middle', 'font-family': 'Inter Display', 'font-weight': 900, 'font-size': 36, fill: C.ink }, noLyr); lt.textContent = 'sin letra';
  sv('line', { x1: 485, y1: 700, x2: 705, y2: 670, stroke: C.red, 'stroke-width': 8, 'stroke-linecap': 'round' }, noLyr);
  const q = bubble(svg, 210, 120, '¡Ya sé cuál es!', C.blue);
  const point = sv('g', {}, svg);
  sv('circle', { cx: 600, cy: 120, r: 60, fill: C.gold }, point);
  const pt = sv('text', { x: 600, y: 138, 'text-anchor': 'middle', 'font-family': 'Inter Display', 'font-weight': 900, 'font-size': 48, fill: C.ink }, point); pt.textContent = '+1';
  return (u) => {
    const beat = Math.abs(Math.sin(u * Math.PI * 1.9));
    stf(face, { cx: 330, cy: 820, ...pop(u, .4), r: 3 * Math.sin(u * 1.9 * Math.PI / 2), sy: 1 + .012 * beat });
    const humOn = P(u, 2.0, .4) * (1 - P(u, 9.6, .4));
    mouth.setAttribute('ry', 10 + 10 * beat * humOn); mouth.setAttribute('rx', 18 + 6 * beat * humOn);
    notes.forEach((g, k) => {
      const ph = ((u * .42 + k / notes.length) % 1);
      const x = 380 + ph * 330, y = 480 - ph * 360 + 34 * Math.sin(ph * 9 + k);
      const o = humOn * Math.sin(Math.PI * ph);
      stf(g, { x, y, r: 12 * Math.sin(u * 3 + k), s: .6 + .6 * Math.sin(Math.PI * ph), o });
    });
    stf(hum, { cx: 500, cy: 590, ...rise(u, 2.6, .6, 30), o: humOn });
    stf(noLyr, { cx: 595, cy: 685, ...pop(u, 5.4), r: -4 });
    q.set(pop(u, 8.5)); stf(point, { cx: 600, cy: 120, ...pop(u, 9.0), r: 10 * Math.sin(u * 4) });
  };
};
// 5 — Dos verdades y una mentira: three memory cards, votes, the lie flips
ILL[4] = (svg) => {
  const X = [150, 380, 610], Y = 380, LIE = 1;
  const PICS = [
    g => { sv('circle', { cx: 0, cy: 20, r: 40, fill: '#fff' }, g); sv('circle', { cx: 0, cy: -40, r: 28, fill: '#fff' }, g); sv('path', { d: 'M-2 -40 l26 6 -26 6z', fill: C.coral }, g); sv('circle', { cx: -9, cy: -46, r: 4, fill: C.ink }, g); sv('circle', { cx: 9, cy: -46, r: 4, fill: C.ink }, g); },
    g => { sv('path', { d: 'M-60 10 L60 -20 L30 0 L60 30 Z', fill: '#fff' }, g); sv('path', { d: 'M-10 0 L-40 -40 L-20 -40 L20 -6Z', fill: '#fff' }, g); },
    g => { sv('rect', { x: -40, y: -30, width: 80, height: 70, rx: 8, fill: '#fff' }, g); sv('rect', { x: -6, y: -30, width: 12, height: 70, fill: C.gold }, g); sv('rect', { x: -46, y: -42, width: 92, height: 20, rx: 6, fill: '#fff' }, g); },
  ];
  const LABEL = ['Hice un muñeco de nieve gigante', 'Viajé en avión el 24 de diciembre', 'Me regalaron un perrito'];
  const cards = X.map((x, i) => {
    const g = sv('g', {}, svg);
    const front = sv('g', {}, g);
    sv('rect', { x: x - 105, y: Y - 150, width: 210, height: 300, rx: 24, fill: [C.blue, '#FF8A3D', C.pine][i] }, front);
    const pic = sv('g', { transform: `translate(${x} ${Y - 40})` }, front); PICS[i](pic);
    const n = sv('text', { x, y: Y + 110, 'text-anchor': 'middle', 'font-family': 'Inter Display', 'font-weight': 900, 'font-size': 56, fill: '#fff' }, front); n.textContent = i + 1;
    const back = sv('g', {}, g);
    sv('rect', { x: x - 105, y: Y - 150, width: 210, height: 300, rx: 24, fill: C.red }, back);
    const b1 = sv('text', { x, y: Y + 10, 'text-anchor': 'middle', 'font-family': 'Inter Display', 'font-weight': 900, 'font-size': 38, fill: '#fff' }, back); b1.textContent = 'MENTIRA';
    sv('path', { d: `M${x - 30} ${Y - 90} l60 60 M${x + 30} ${Y - 90} l-60 60`, stroke: '#fff', 'stroke-width': 14, 'stroke-linecap': 'round' }, back);
    const votes = [0, 1, 2, 3].map(k => sv('circle', { cx: x - 54 + k * 36, cy: Y + 200, r: 14, fill: [C.gold, C.coral, C.mint, C.blue][k] }, svg));
    return { g, front, back, x, votes };
  });
  const speaker = sv('g', {}, svg);
  sv('rect', { x: 110, y: 640, width: 540, height: 110, rx: 30, fill: '#fff' }, speaker);
  const sp = sv('text', { x: 380, y: 705, 'text-anchor': 'middle', 'font-family': 'Inter', 'font-weight': 700, 'font-size': 29, fill: C.ink }, speaker);
  const oks = [0, 2].map(i => check(svg, X[i] + 80, Y - 140, true));
  const VOTE = [[0, 1], [1, 2], [2, 1], [3, 1]]; // voter -> card
  return (u) => {
    const sayIdx = u < 4.2 ? -1 : Math.min(2, Math.floor((u - 4.2) / 1.2));
    cards.forEach((c, i) => {
      const p = pop(u, 2.2 + i * .25);
      const fp = i === LIE ? P(u, 10.6, .6) : 0;
      const sx = Math.cos(Math.PI * fp);
      const lift = sayIdx === i && u < 8 ? -16 : 0;
      stf(c.g, { cx: c.x, cy: Y, s: p.s, o: p.o, sx: Math.abs(sx) < .02 ? .02 : Math.abs(sx), y: lift + 4 * Math.sin(u * 2 + i) });
      c.front.setAttribute('opacity', sx >= 0 ? 1 : 0); c.back.setAttribute('opacity', sx < 0 ? 1 : 0);
    });
    VOTE.forEach(([k, card]) => {
      const p = P(u, 8.6 + k * .3, .5);
      const v = cards[card].votes[k];
      const tx = cards[card].x - 54 + k * 36;
      stf(v, { cx: +v.getAttribute('cx'), cy: +v.getAttribute('cy'), x: tx - (+v.getAttribute('cx')), y: (1 - outBack(p, 2)) * -120, o: p > 0 ? 1 : 0 });
    });
    cards.forEach((c, i) => c.votes.forEach((v, k) => { if (VOTE[k][1] !== i) v.setAttribute('opacity', 0); }));
    sp.textContent = sayIdx < 0 ? '' : '“' + LABEL[sayIdx] + '”';
    stf(speaker, { cx: 380, cy: 695, ...pop(u, 4.0), o: pop(u, 4.0).o * (1 - P(u, 8.2, .3)) });
    oks.forEach((g, j) => stf(g, { cx: X[[0, 2][j]] + 80, cy: Y - 140, ...pop(u, 10.4 + j * .15) }));
  };
};

