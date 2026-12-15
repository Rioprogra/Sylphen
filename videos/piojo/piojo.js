// Retrato ilustrado del Piojo (caricatura respetuosa): mullet, nariz larga y aguileña, cara delgada.
// drawPiojo(ctx, x, y, s, {expr:'focus'|'shout'|'cry'|'smile', jersey:'chivas'|'mexico', key:'#hex' (luz principal), rim:'#hex', tears:0..1})
'use strict';
function drawPiojo(c, x, y, s, o = {}) {
  const expr = o.expr || 'focus', key = o.key || '#ffd9a8', rim = o.rim || '#ffb070';
  const SK = '#a8714a', SK_D = '#6e4428', SK_L = '#c99068', HAIR = '#140d08', HAIR_L = '#3a2a1c';
  c.save(); c.translate(x, y); c.scale(s, s); if (o.tilt) c.rotate(o.tilt);
  c.lineJoin = 'round'; c.lineCap = 'round';
  const P = (pts, close = true) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); if (close) c.closePath(); };
  const B = (cmds) => { c.beginPath(); for (const k of cmds) { if (k[0] === 'M') c.moveTo(k[1], k[2]); else if (k[0] === 'L') c.lineTo(k[1], k[2]); else if (k[0] === 'Q') c.quadraticCurveTo(k[1], k[2], k[3], k[4]); else if (k[0] === 'C') c.bezierCurveTo(k[1], k[2], k[3], k[4], k[5], k[6]); else if (k[0] === 'Z') c.closePath(); } };

  // ---- mullet trasero: rizos que salen detrás de la oreja hasta la nuca ----
  c.fillStyle = HAIR;
  B([['M', 70, -150], ['C', 140, -150, 165, -60, 158, 20], ['C', 172, 60, 150, 90, 168, 120], ['C', 178, 150, 150, 170, 160, 200],
     ['C', 130, 205, 120, 185, 105, 195], ['C', 95, 170, 80, 150, 70, 120], ['Z']]); c.fill();
  c.strokeStyle = HAIR_L; c.lineWidth = 3;
  for (let i = 0; i < 6; i++) { const yy = 20 + i * 30; c.beginPath(); c.arc(140 + (i % 2) * 10, yy, 14, 2.4, 5.6); c.stroke(); }

  // ---- cuerpo / jersey ----
  const jer = () => B([['M', -330, 620], ['L', -310, 380], ['C', -290, 300, -200, 270, -95, 250], ['L', 105, 250], ['C', 210, 270, 300, 300, 320, 380], ['L', 340, 620], ['Z']]);
  jer(); c.save(); c.clip();
  if ((o.jersey || 'chivas') === 'chivas') {
    for (let i = -6; i < 7; i++) { c.fillStyle = i % 2 ? '#f1eee6' : '#d1102e'; c.fillRect(i * 56 - 28, 240, 56, 400); }
  } else { c.fillStyle = '#0c6b3d'; c.fillRect(-340, 240, 690, 400); c.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 8; i++) c.fillRect(-340, 300 + i * 40, 690, 14); }
  // sombra del cuerpo
  const gb = c.createLinearGradient(-330, 0, 340, 0); gb.addColorStop(0, 'rgba(0,0,0,.05)'); gb.addColorStop(.6, 'rgba(0,0,0,.35)'); gb.addColorStop(1, 'rgba(0,0,0,.6)');
  c.fillStyle = gb; c.fillRect(-340, 240, 690, 400);
  c.fillStyle = 'rgba(0,0,0,.45)'; B([['M', -95, 250], ['L', 105, 250], ['L', 10, 360], ['Z']]); c.fill();
  c.restore();
  // cuello del jersey
  c.strokeStyle = (o.jersey || 'chivas') === 'chivas' ? '#0b1a3a' : '#0a2a18'; c.lineWidth = 16; B([['M', -100, 252], ['L', 8, 360], ['L', 110, 252]]); c.stroke();

  // ---- cuello ----
  c.fillStyle = SK_D; B([['M', -55, 130], ['L', 72, 110], ['L', 82, 255], ['L', 5, 340], ['L', -78, 255], ['Z']]); c.fill();
  c.fillStyle = 'rgba(0,0,0,.25)'; B([['M', -70, 140], ['C', -10, 190, 40, 190, 75, 150], ['L', 75, 120], ['L', -70, 120], ['Z']]); c.fill();

  // ---- oreja (lado derecho del dibujo) ----
  c.fillStyle = SK; B([['M', 112, -40], ['C', 150, -60, 160, 10, 140, 45], ['C', 132, 62, 118, 60, 112, 40], ['Z']]); c.fill();
  c.strokeStyle = SK_D; c.lineWidth = 4; B([['M', 125, -25], ['C', 145, -20, 142, 20, 128, 35]]); c.stroke();

  // ---- cara (3/4 mirando a la izquierda): delgada, pómulos marcados, mentón largo ----
  const face = () => B([['M', -10, -200], ['C', -90, -198, -138, -140, -142, -70], ['C', -146, -20, -136, 30, -120, 70],
    ['C', -100, 120, -70, 160, -30, 172], ['C', 10, 182, 60, 160, 92, 115], ['C', 118, 78, 122, 20, 120, -40], ['C', 118, -130, 80, -200, -10, -200], ['Z']]);
  face(); c.fillStyle = SK; c.fill();
  c.save(); face(); c.clip();
  // sombra lateral (luz desde la izquierda)
  const gs = c.createLinearGradient(-140, 0, 130, 0); gs.addColorStop(0, 'rgba(255,220,180,.18)'); gs.addColorStop(.45, 'rgba(0,0,0,0)'); gs.addColorStop(1, 'rgba(40,18,6,.55)');
  c.fillStyle = gs; c.fillRect(-160, -220, 300, 420);
  // hueco de la mejilla
  c.fillStyle = 'rgba(70,35,15,.28)'; B([['M', 30, 20], ['C', 70, 40, 80, 90, 60, 130], ['C', 90, 100, 110, 40, 100, -10], ['Z']]); c.fill();
  c.fillStyle = 'rgba(70,35,15,.22)'; B([['M', -128, 10], ['C', -115, 50, -110, 80, -95, 110], ['C', -125, 90, -138, 50, -138, 10], ['Z']]); c.fill();
  // barba de pocos días
  c.fillStyle = 'rgba(25,15,8,.28)'; B([['M', -122, 60], ['C', -95, 140, -40, 178, 0, 176], ['C', 50, 170, 90, 120, 112, 70], ['C', 80, 110, 40, 140, 0, 140], ['C', -50, 140, -95, 110, -122, 60], ['Z']]); c.fill();
  c.restore();

  // ---- pelo de arriba: corto y texturizado, copete despeinado hacia la frente; lados rebajados (fade) ----
  // fade de los lados
  c.fillStyle = 'rgba(30,22,16,.75)';
  B([['M', 82, -160], ['C', 120, -140, 128, -90, 122, -40], ['C', 112, -70, 100, -110, 80, -125], ['Z']]); c.fill();
  B([['M', -138, -120], ['C', -146, -100, -146, -80, -142, -62], ['C', -132, -80, -128, -100, -120, -118], ['Z']]); c.fill();
  // volumen de arriba
  c.fillStyle = HAIR;
  B([['M', -142, -112], ['C', -160, -190, -100, -262, -10, -266], ['C', 80, -268, 140, -220, 130, -150], ['C', 120, -146, 100, -150, 84, -158],
     ['Q', 66, -170, 52, -150], ['Q', 40, -176, 14, -142], ['Q', 4, -178, -24, -140], ['Q', -36, -176, -62, -136], ['Q', -76, -170, -98, -132], ['Q', -110, -160, -126, -124], ['Z']]); c.fill();
  // textura
  c.strokeStyle = 'rgba(70,52,36,.55)'; c.lineWidth = 3;
  for (let i = 0; i < 12; i++) { const x0 = -120 + i * 20; c.beginPath(); c.moveTo(x0 + 10, -250 + Math.abs(i - 6) * 4); c.quadraticCurveTo(x0 - 6, -215, x0 - 14, -175 + (i % 2) * 8); c.stroke(); }

  // ---- cejas: gruesas y rectas ----
  const browY = expr === 'cry' ? -6 : expr === 'shout' ? -12 : 0;
  c.strokeStyle = HAIR; c.lineWidth = 13;
  if (expr === 'cry') { B([['M', -112, -62], ['Q', -88, -72, -62, -82]]); c.stroke(); B([['M', -8, -84], ['Q', 30, -72, 72, -66]]); c.stroke(); }
  else { B([['M', -114, -72 + browY], ['Q', -88, -82 + browY, -58, -76 + browY]]); c.stroke(); B([['M', -6, -78 + browY], ['Q', 34, -88 + browY, 78, -76 + browY]]); c.stroke(); }

  // ---- ojos ----
  const eye = (cx, cy, w, h) => {
    if (expr === 'cry') { c.strokeStyle = '#1b0f08'; c.lineWidth = 6; B([['M', cx - w, cy + 2], ['Q', cx, cy + h * .9, cx + w, cy + 2]]); c.stroke();
      c.lineWidth = 3; B([['M', cx - w * .8, cy + 10], ['Q', cx, cy + h * 1.3, cx + w * .8, cy + 10]]); c.stroke(); return; }
    const hh = expr === 'shout' ? h * 1.25 : h;
    c.fillStyle = '#efe6da'; B([['M', cx - w, cy], ['Q', cx, cy - hh, cx + w, cy], ['Q', cx, cy + hh * .7, cx - w, cy], ['Z']]); c.fill();
    c.save(); c.clip(); c.fillStyle = '#2a1608'; c.beginPath(); c.arc(cx - w * .18, cy, hh * .78, 0, 7); c.fill();
    c.fillStyle = '#000'; c.beginPath(); c.arc(cx - w * .18, cy, hh * .38, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(cx - w * .3, cy - hh * .3, hh * .16, 0, 7); c.fill(); c.restore();
    c.strokeStyle = '#1b0f08'; c.lineWidth = 5; B([['M', cx - w, cy], ['Q', cx, cy - hh, cx + w, cy]]); c.stroke();
    c.strokeStyle = 'rgba(60,30,12,.5)'; c.lineWidth = 3; B([['M', cx - w * .8, cy + hh * .55], ['Q', cx, cy + hh * .9, cx + w * .8, cy + hh * .5]]); c.stroke();
  };
  eye(-86, -42, 22, 15); eye(28, -42, 30, 18);

  // ---- nariz: larga, puente alto y aguileño, punta que sobresale hacia la izquierda ----
  c.fillStyle = 'rgba(70,35,15,.45)';
  B([['M', -30, -60], ['C', -40, -20, -66, 20, -84, 56], ['C', -80, 70, -60, 76, -40, 70], ['C', -30, 40, -20, -10, -14, -55], ['Z']]); c.fill(); // sombra del puente
  c.fillStyle = SK_L; B([['M', -38, -58], ['C', -46, -20, -70, 18, -90, 54], ['C', -94, 62, -88, 70, -76, 70], ['C', -66, 40, -48, 0, -30, -58], ['Z']]); c.fill(); // luz del puente
  c.strokeStyle = SK_D; c.lineWidth = 5;
  B([['M', -34, -56], ['C', -44, -18, -72, 22, -94, 58], ['C', -100, 70, -86, 80, -70, 76]]); c.stroke(); // perfil del puente (giba)
  c.fillStyle = '#3d2212'; B([['M', -66, 70], ['C', -58, 62, -42, 62, -36, 70], ['C', -46, 76, -58, 76, -66, 70], ['Z']]); c.fill(); // fosa nasal
  c.strokeStyle = SK_D; c.lineWidth = 4; B([['M', -30, 74], ['C', -18, 70, -12, 58, -20, 46]]); c.stroke(); // ala
  c.fillStyle = 'rgba(255,230,200,.35)'; c.beginPath(); c.ellipse(-80, 56, 9, 6, -.5, 0, 7); c.fill(); // brillo de la punta

  // ---- bigote ligero ----
  c.fillStyle = 'rgba(25,15,8,.45)'; B([['M', -76, 92], ['C', -50, 82, -10, 82, 26, 92], ['C', -10, 98, -50, 98, -76, 92], ['Z']]); c.fill();

  // ---- boca ----
  if (expr === 'shout') {
    c.fillStyle = '#2a0c08'; B([['M', -80, 104], ['C', -60, 92, 10, 92, 40, 104], ['C', 34, 168, -50, 172, -80, 104], ['Z']]); c.fill();
    c.fillStyle = '#f3ece2'; B([['M', -72, 106], ['C', -50, 100, 10, 100, 34, 106], ['L', 30, 116], ['C', 0, 112, -50, 112, -70, 116], ['Z']]); c.fill();
    c.fillStyle = '#b5433f'; c.beginPath(); c.ellipse(-22, 150, 26, 10, 0, 0, 7); c.fill();
  } else if (expr === 'cry') {
    c.fillStyle = '#2a0c08'; B([['M', -72, 122], ['C', -50, 104, 0, 104, 22, 120], ['C', 0, 132, -50, 134, -72, 122], ['Z']]); c.fill();
    c.strokeStyle = '#5c2c18'; c.lineWidth = 4; B([['M', -78, 126], ['C', -60, 140, 6, 140, 26, 124]]); c.stroke();
  } else if (expr === 'smile') {
    c.fillStyle = '#2a0c08'; B([['M', -76, 104], ['C', -40, 128, 10, 124, 32, 100], ['C', 10, 112, -40, 114, -76, 104], ['Z']]); c.fill();
    c.fillStyle = '#f3ece2'; B([['M', -66, 107], ['C', -40, 116, 4, 114, 24, 104], ['C', 4, 108, -40, 110, -66, 107], ['Z']]); c.fill();
  } else {
    c.strokeStyle = '#4a2010'; c.lineWidth = 6; B([['M', -70, 112], ['C', -40, 106, 0, 106, 24, 110]]); c.stroke();
    c.strokeStyle = 'rgba(90,40,20,.6)'; c.lineWidth = 9; B([['M', -58, 126], ['C', -35, 132, -5, 132, 12, 124]]); c.stroke();
  }

  // ---- lágrimas ----
  if (o.tears) {
    const k = o.tears;
    c.fillStyle = 'rgba(200,230,255,.85)'; c.strokeStyle = 'rgba(220,240,255,.7)'; c.lineWidth = 6;
    B([['M', 34, -28], ['C', 40, 20, 38, 50 * k + 10, 30, 30 + 90 * k]]); c.stroke();
    B([['M', -92, -28], ['C', -100, 10, -106, 40, -104, 10 + 80 * k]]); c.stroke();
    c.beginPath(); c.ellipse(30, 34 + 90 * k, 6, 9, 0, 0, 7); c.fill();
  }
  if (o.sweat) { c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(90, -130, 6, 10, .3, 0, 7); c.fill(); c.beginPath(); c.ellipse(-130, -40, 5, 8, -.2, 0, 7); c.fill(); }

  // ---- luz de contorno (rim) ----
  c.save(); c.globalCompositeOperation = 'lighter';
  c.shadowColor = rim; c.shadowBlur = 24; c.strokeStyle = rim; c.lineWidth = 3; c.globalAlpha = .55;
  B([['M', 120, -60], ['C', 122, 20, 118, 78, 92, 115], ['C', 60, 160, 10, 182, -30, 172]]); c.stroke();
  B([['M', 130, -150], ['C', 140, -220, 80, -268, -10, -266]]); c.stroke();
  B([['M', 320, 380], ['L', 340, 620]]); c.stroke();
  // luz principal suave desde la izquierda
  c.shadowBlur = 0; c.globalAlpha = .18; c.fillStyle = key; face(); c.fill();
  c.restore();
  c.restore();
}
window.drawPiojo = drawPiojo;
