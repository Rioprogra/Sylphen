// Navijuegos: la página (inicio, salas, modo tele y los 5 juegos).
'use strict';
const $app = document.getElementById('app'), $modal = document.getElementById('modal'), $toast = document.getElementById('toast');
const D = window.DATA, GAME = Object.fromEntries(D.GAMES.map(g => [g.id, g]));
const CUPHEX = { rojo: '#E63946', azul: '#3D5AFE', amarillo: '#FFC62B', verde: '#22B573', blanco: '#FFFFFF', morado: '#8E7CC3' };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const q = new URLSearchParams(location.search);
const IS_TV = location.pathname.startsWith('/tv') || q.has('tv');
if (IS_TV) document.documentElement.classList.add('tv');

const S = {
  pid: IS_TV ? (sessionStorage.nj_tvpid || (sessionStorage.nj_tvpid = 'tv' + Math.random().toString(36).slice(2, 10)))
    : (localStorage.nj_pid || (localStorage.nj_pid = 'p' + Math.random().toString(36).slice(2, 10))),
  name: localStorage.nj_name || '',
  room: null, priv: null, connected: false, nearby: [], dismissedNearby: false,
  ui: {},             // estado local de pantallas (timer, vasos, frente...)
};

/* ----------------------------- conexión ----------------------------- */
let ws, retry = 0;
function connect() {
  ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
  ws.onopen = () => { retry = 0; S.connected = true; send({ t: 'hello', pid: S.pid }); rejoin(); render(); };
  ws.onclose = () => { S.connected = false; render(); setTimeout(connect, Math.min(5000, 500 * 2 ** retry++)); };
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.t === 'state') { const prevGame = S.room?.game?.id; S.room = m.room; S.priv = m.priv; if (IS_TV) sessionStorage.nj_tvroom = m.room.code; else localStorage.nj_room = m.room.code;
      if (prevGame !== m.room.game?.id) S.ui = {};
      if (location.search.includes('sala=')) history.replaceState(null, '', IS_TV ? '/tv' : '/');
      render(); }
    if (m.t === 'error') { toast(m.msg); if (localStorage.nj_room) { delete localStorage.nj_room; } }
  };
}
const send = (m) => ws && ws.readyState === 1 && ws.send(JSON.stringify(m));
const act = (type, extra = {}) => send({ t: 'act', type, ...extra });
function rejoin() {
  const code = (q.get('sala') || (IS_TV ? sessionStorage.nj_tvroom : localStorage.nj_room) || '').toUpperCase();
  if (IS_TV) return code && send({ t: 'tv', code });
  if (code && S.name && (q.get('sala') || localStorage.nj_room)) send({ t: 'join', code, name: S.name });
}
function toast(msg) { $toast.innerHTML = `<div>${esc(msg)}</div>`; clearTimeout(toast.t); toast.t = setTimeout(() => $toast.innerHTML = '', 2600); }

/* ----------------------------- utilidades ----------------------------- */
const me = () => S.room?.players.find(p => p.pid === S.pid);
const isLeader = () => S.room?.leaderId === S.pid;
const player = (pid) => S.room?.players.find(p => p.pid === pid) || { name: '¿?', color: '#999' };
const leaderName = () => player(S.room.leaderId).name;
const av = (p, size) => `<span class="av" style="background:${p.color}${size ? `;width:${size}px;height:${size}px` : ''}">${esc((p.name || '?')[0].toUpperCase())}</span>`;
const pl = (p) => `<span class="pl ${p.online ? '' : 'off'}">${av(p)}${esc(p.name)}${p.pid === S.room.leaderId ? ' 👑' : ''}</span>`;
const players = () => S.room.players.filter(p => !p.isTV);
// Si la página se abrió como localhost, los celulares no pueden usar esa dirección: se usa la IP de la compu en el Wi-Fi.
const IS_LOCAL = /^(localhost|127\.\d+\.\d+\.\d+|\[::1\])$/.test(location.hostname);
let ORIGIN = location.origin;
if (IS_LOCAL) fetch('/api/info').then(r => r.json()).then(i => { if (i.lan && i.lan[0]) { ORIGIN = i.lan[0]; render.last = ''; render(); } }).catch(() => {});
const shownHost = () => ORIGIN.replace(/^https?:\/\//, '');
const roomLink = () => `${ORIGIN}/?sala=${S.room.code}`;
const qr = (text) => `/api/qr.svg?text=${encodeURIComponent(text)}`;
const cupEl = (c, sm) => `<span class="cup ${sm ? 'sm' : ''} ${c ? '' : 'empty'}" style="background:${CUPHEX[c] || '#eee'}${c === 'blanco' ? ';box-shadow:inset 0 0 0 2px #D8CCB6,inset 0 -8px 0 rgba(0,0,0,.08)' : ''}"></span>`;
const fmt = (ms) => (ms / 1000).toFixed(2);

/* ----------------------------- render ----------------------------- */
function render() {
  // conserva lo que el usuario está escribiendo
  const keep = {}; $app.querySelectorAll('input[id]').forEach(i => keep[i.id] = i.value);
  const focus = document.activeElement?.id;
  let html = '';
  if (!S.connected && !S.room) html = `<div class="wrap">${hero()}<div class="card center"><b>Conectando…</b></div></div>`;
  else if (IS_TV) html = tvView();
  else if (!S.room) html = homeView();
  else html = roomView();
  if (!S.connected && S.room) html = `<div class="conn">Reconectando…</div>` + html;
  if (html !== render.last) { $app.innerHTML = html; render.last = html; }
  Object.entries(keep).forEach(([id, v]) => { const i = document.getElementById(id); if (i && !i.value) i.value = v; });
  if (focus) document.getElementById(focus)?.focus();
}

/* ----------------------------- inicio ----------------------------- */
const hero = () => `<div class="hero"><div class="logo"><span class="orn"></span>Navijuegos</div>
  <h1>Juegos <em>virales</em> para tu cena de Navidad</h1>
  <p>Abre la página, únete a la sala de tu familia y el líder elige el juego. Gratis y sin descargar nada.</p>
  <div class="pills"><span class="pill">📱 Con celular</span><span class="pill">🏆 Por equipos</span><span class="pill">🔥 Todos contra todos</span><span class="pill">📺 Modo tele</span></div></div>`;
function homeView() {
  const n = S.nearby[0];
  return `<div class="wrap">${hero()}
  <div class="card">
    <h2>¿Cómo te llamas?</h2>
    <input class="field" id="name" maxlength="16" placeholder="Tu nombre" value="${esc(S.name)}" autocomplete="nickname">
    ${n ? `<button class="btn green" data-a="joinNearby" data-code="${n.code}">Unirme a la sala de ${esc(n.leader)} (${n.count})</button>` : ''}
    <button class="btn red" data-a="create">🎄 Crear sala</button>
    <div class="row" style="margin-top:10px"><input class="field" id="code" maxlength="4" placeholder="CÓDIGO" style="text-transform:uppercase;letter-spacing:6px;text-align:center"><button class="btn" data-a="joinCode" style="margin-top:0">Entrar</button></div>
    <p class="muted" style="margin-top:12px;font-size:14px">¿Tienes una tele o compu a la mano? <a class="link" href="/tv">Úsala como pantalla grande 📺</a></p>
  </div>
  ${catalog(false)}
  <p class="center" style="color:#CFE6DA;margin-top:30px;font-weight:600;font-size:14px">Hecho para jugar en familia · Navijuegos</p></div>`;
}
function catalog(pickable) {
  let h = '';
  for (const [sid, sec] of Object.entries(D.SECTIONS)) {
    const gs = D.GAMES.filter(g => g.section === sid);
    h += `<div class="sec-title"><span style="font-size:30px">${sec.emoji}</span><div>${sec.name}<small>${sec.desc}</small></div></div>`;
    h += gs.map(g => `<button class="game" style="background:${g.color}" data-a="${pickable ? 'pick' : 'rules'}" data-g="${g.id}"><span class="ge">${g.emoji}</span><div><b>${g.name}</b><span>${g.short}</span></div><span class="go">${pickable ? 'Jugar' : 'Reglas'}</span></button>`).join('');
  }
  h += `<div class="sec-title"><span style="font-size:30px">🎁</span><div>Más juegos sin celular<small>Instrucciones, materiales y cronómetro</small></div></div>`;
  h += D.MAS.map((g, i) => `<button class="game" style="background:${['#17714B', '#B5838D', '#9C6B4E', '#6D9DC5', '#7A9E3B', '#E07A5F'][i % 6]}" data-a="mas" data-i="${i}"><span class="ge">${g.emoji}</span><div><b>${g.name}</b><span>${g.players} · ${g.time}</span></div><span class="go">Ver</span></button>`).join('');
  return h;
}

/* ----------------------------- sala ----------------------------- */
function topBar() {
  return `<div class="top"><div class="logo" style="font-size:22px"><span class="orn" style="width:24px;height:24px"></span>${S.room.game && isLeader() ? '' : 'Navijuegos'}</div>
    ${S.room.game && isLeader() ? `<button class="x" data-a="lobby">⟵ Cambiar juego</button>` : ''}
    <span class="code">${S.room.code}</span><button class="x" data-a="leave">Salir</button></div>`;
}
function roomView() {
  if (!me()) return `<div class="wrap">${hero()}<div class="card center"><b>Entrando a la sala…</b></div></div>`;
  const g = S.room.game;
  if (!g) return `<div class="wrap">${topBar()}${lobby()}</div>`;
  return `<div class="wrap">${topBar()}${gameHead(g.id)}${GV[g.id](g)}</div>`;
}
function lobby() {
  const ps = players();
  return `<div class="card"><h2>Sala de ${esc(leaderName())} · ${ps.filter(p => p.online).length} 👥</h2><div class="players">${ps.map(pl).join('')}</div>
    <div class="invite" style="margin-top:14px"><img src="${qr(roomLink())}" alt="QR para unirse"><div><b>Invita a los demás</b><p class="muted" style="font-size:14px;margin-top:4px">Que escaneen el QR o abran la página en el mismo Wi-Fi. Código: <b>${S.room.code}</b></p>
    <button class="btn small ghost" data-a="share">Compartir enlace</button></div></div></div>
  <div class="tvtip"><span class="e">📺</span><div>Proyéctalo en la tele: abre <b>${esc(shownHost())}/tv</b> en la tele o compu y escribe <b>${S.room.code}</b>.</div></div>
  ${isLeader() ? `<div class="sec-title" style="margin-top:22px">👑 Tú eres el líder: elige el juego</div>${catalog(true)}`
    : `<div class="card center"><div class="status">Esperando a que ${esc(leaderName())} elija el juego… ⏳</div></div>${catalog(false)}`}`;
}
const gameHead = (id) => { const g = GAME[id]; return `<div class="gh"><span class="ge">${g.emoji}</span><h1>${g.name}</h1></div>
  ${IS_TV ? '' : `<details class="card rules" style="padding:12px 16px"><summary>¿Cómo se juega?</summary><ol>${g.rules.map(r => `<li>${esc(r)}</li>`).join('')}</ol></details>`}`; };

/* ----------------------------- juegos ----------------------------- */
const GV = {};
// ---- Detén el Timer
GV.timer = (g) => {
  const u = S.ui, mine = g.results[S.pid];
  const rank = Object.entries(g.results).map(([pid, ms]) => ({ pid, ms, d: Math.abs(ms - g.target * 1000) })).sort((a, b) => a.d - b.d);
  const board = `<div class="list">${rank.map((r, i) => `<div class="li ${i === 0 ? 'win' : ''}">${i === 0 ? '👑' : i + 1 + '.'} ${av(player(r.pid))}${esc(player(r.pid).name)}<span class="r">${fmt(r.ms)} <small class="muted">(${r.ms >= g.target * 1000 ? '+' : '−'}${fmt(r.d)})</small></span></div>`).join('')}</div>`;
  if (g.phase === 'results') return `<div class="card"><h2>🏆 Resultados · meta ${g.target}.00</h2>${board}${isLeader() ? `<button class="btn red" data-a="act" data-t="go">Otra ronda</button>` : ''}</div>`;
  if (g.phase === 'ready') return `<div class="card center"><div class="status">Meta: detener en <b>${g.target}.00</b></div>
    ${isLeader() ? `<div class="row" style="margin-top:10px">${[5, 10, 15, 20].map(t => `<button class="btn small ${t === g.target ? 'gold' : 'ghost'}" data-a="act" data-t="target" data-n="${t}">${t} s</button>`).join('')}</div><button class="btn red" data-a="act" data-t="go">¡Arrancar ronda!</button>` : `<p class="muted" style="margin-top:8px">Prepárate: el líder dará la salida.</p>`}</div>`;
  // jugando
  const done = Object.keys(g.results).length, total = players().filter(p => p.online).length;
  if (mine != null) return `<div class="card center"><div class="muted">Tu tiempo</div><div class="huge" style="color:${Math.abs(mine - g.target * 1000) < 150 ? 'var(--ok)' : 'var(--ink)'}">${fmt(mine)}</div>
    <div class="status" style="margin-top:6px">Esperando a los demás (${done}/${total})</div>${isLeader() ? `<button class="btn" data-a="act" data-t="reveal">Ver resultados ya</button>` : ''}</div>`;
  const running = u.start && !u.stopped;
  return `<div class="card center"><div class="muted">Meta: <b>${g.target}.00</b> · los números se esconden a los 3 s</div>
    <div class="huge" id="clock">${running ? '' : '0.00'}</div>
    ${running ? `<button class="btn red" data-a="stop" style="min-height:120px;font-size:40px;border-radius:60px">STOP</button>` : `<button class="btn green" data-a="startclock" style="min-height:120px;font-size:34px;border-radius:60px">INICIAR</button>`}
    <p class="muted" style="margin-top:10px">${done}/${total} ya jugaron</p></div>`;
};
function clockLoop() {
  const el = document.getElementById('clock');
  if (el && S.ui.start && !S.ui.stopped) { const t = (performance.now() - S.ui.start) / 1000; el.textContent = t < 3 ? t.toFixed(2) : '?.??'; el.style.color = t < 3 ? '' : '#B9B4D0'; }
  requestAnimationFrame(clockLoop);
}
// ---- Los Vasos de Colores
GV.vasos = (g) => {
  const turnPid = g.turnOrder[g.turn], myTurn = turnPid === S.pid && !g.solved;
  const sel = S.ui.sel || (S.ui.sel = []);
  const hist = `<div class="list">${g.history.map(h => `<div class="li">${av(player(h.pid))}<div class="cups" style="justify-content:flex-start">${h.order.map(c => cupEl(c, 1)).join('')}</div><span class="r">${h.correct} bien</span></div>`).join('') || '<p class="muted">Todavía nadie ha intentado.</p>'}</div>`;
  let h = '';
  if (g.solved) h += `<div class="card center"><div class="status">🎉 ¡${esc(player(g.solved).name)} lo descifró!</div><div class="cups" style="margin-top:12px">${g.secret.map(c => cupEl(c)).join('')}</div>
    ${isLeader() ? `<div class="row" style="margin-top:10px">${[4, 5, 6].map(n => `<button class="btn small ghost" data-a="pick" data-g="vasos" data-n="${n}">${n} vasos</button>`).join('')}</div>` : ''}</div>`;
  else if (myTurn) h += `<div class="card center"><div class="status">¡Tu turno! Acomoda los ${g.n} vasos</div>
    <div class="cups" style="margin-top:12px">${Array.from({ length: g.n }, (_, i) => `<span class="slot">${cupEl(sel[i])}</span>`).join('')}</div>
    <div class="palette">${g.colors.map(c => `<button data-a="cup" data-c="${c}" ${sel.includes(c) ? 'disabled' : ''}>${cupEl(c)}</button>`).join('')}</div>
    <div class="row"><button class="btn ghost" data-a="cupclear">Borrar</button><button class="btn green" data-a="cupsend" ${sel.length === g.n ? '' : 'disabled'}>¿Cuántos tengo bien?</button></div></div>`;
  else h += `<div class="card center"><div class="status">Turno de ${av(player(turnPid))} ${esc(player(turnPid).name)}</div><p class="muted" style="margin-top:6px">Acomoda tus vasos reales mientras esperas 😉</p>
    ${isLeader() ? `<button class="btn small ghost" data-a="act" data-t="skip" style="margin:10px auto 0">Saltar turno</button>` : ''}</div>`;
  if (isLeader() && !g.solved) h += S.priv?.secret ? `<div class="card center"><b>🤫 Orden secreto (solo tú lo ves)</b><div class="cups" style="margin-top:10px">${S.priv.secret.map(c => cupEl(c)).join('')}</div><p class="muted" style="margin-top:8px;font-size:14px">Escóndelo con vasos reales en una caja. Tú ya no juegas.</p></div>`
    : `<button class="btn ghost" data-a="peek">🥤 ¿Juegan con vasos reales? Ver el orden para esconderlo</button>`;
  return h + `<div class="card"><h2>Intentos</h2>${hist}</div>`;
};
// ---- La Encuesta Navideña
GV.encuesta = (g) => {
  const host = isLeader();
  const team = (k) => { const t = g.teams[k]; return `<div class="team ${g.control === k ? 'ctl' : ''}"><b>${esc(t.name)}</b><div class="sc">${t.score}</div><div class="players" style="gap:4px;margin-top:4px">${t.pids.map(pid => av(player(pid), 26)).join('')}</div>${host ? `<button class="btn small ${g.control === k ? 'gold' : 'ghost'}" data-a="act" data-t="control" data-team="${k}" style="width:100%">Tiene el turno</button>` : ''}</div>`; };
  const boardH = `<div class="board"><div class="q">${esc(g.question)}</div>
    ${g.answers.map((a, i) => `<div class="ans ${a ? 'on' : ''}"><span class="n">${i + 1}</span>${a ? `${esc(a[0])}<span class="p">${a[1]}</span>` : ''}</div>`).join('')}
    <div class="strikes">${'<i>✗</i>'.repeat(g.strikes)}</div>
    <div class="center" style="font-weight:900;margin-top:6px">En juego: ${g.bank} pts ${g.phase === 'steal' ? '· ¡ROBO! El otro equipo tiene una oportunidad' : ''}${g.phase === 'done' ? ` · Puntos para ${esc(g.teams[g.awarded].name)} 🎉` : ''}</div></div>`;
  const myTeam = ['A', 'B'].find(k => g.teams[k].pids.includes(S.pid));
  let h = `${host ? '<div class="card center" style="padding:12px"><b>🎤 Eres el presentador: lee la pregunta y destapa las respuestas que digan.</b></div>' : myTeam ? `<div class="card center" style="padding:12px"><b>Tu equipo: ${esc(g.teams[myTeam].name)}</b></div>` : ''}
    ${boardH}<div class="teams">${team('A')}${team('B')}</div>`;
  if (host) h += `<div class="card host"><h2>Respuestas (solo tú las ves)</h2>${S.priv.answers.map((a, i) => `<button class="ab ${g.answers[i] ? 'done' : ''}" data-a="act" data-t="reveal" data-i="${i}">${i + 1}. ${esc(a[0])}<span class="p">${a[1]}</span></button>`).join('')}
    <div class="row"><button class="btn red" data-a="act" data-t="strike">✗ Error</button><button class="btn ghost" data-a="act" data-t="revealAll">Destapar todo</button></div>
    <div class="row"><button class="btn gold" data-a="act" data-t="award" data-team="A">Puntos a ${esc(g.teams.A.name)}</button><button class="btn gold" data-a="act" data-t="award" data-team="B">Puntos a ${esc(g.teams.B.name)}</button></div>
    <button class="btn green" data-a="act" data-t="next">Siguiente pregunta ➜</button>
    <h3>Cambiar de equipo</h3><div class="players">${players().filter(p => p.pid !== S.room.leaderId).map(p => `<button class="pl" data-a="act" data-t="swap" data-pid="${p.pid}">${av(p)}${esc(p.name)} ⇄</button>`).join('')}</div></div>`;
  return h;
};
// ---- Número en la Frente
GV.frente = (g) => {
  const mineSolved = g.solved.includes(S.pid), dealt = g.dealt.includes(S.pid);
  const ideas = `<div class="card"><h2>💡 Ideas de preguntas</h2><ul class="ideas">${g.ideas.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div>`;
  const rank = `<div class="card"><h2>🏁 Ya lo adivinaron</h2><div class="list">${g.solved.map((pid, i) => `<div class="li ${i === 0 ? 'win' : ''}">${i === 0 ? '👑' : i + 1 + '.'} ${av(player(pid))}${esc(player(pid).name)}</div>`).join('') || '<p class="muted">Nadie todavía…</p>'}</div>
    ${isLeader() ? `<button class="btn red" data-a="act" data-t="again">Nueva ronda (números nuevos)</button>` : ''}</div>`;
  if (!dealt) return `<div class="card center"><div class="status">Entraste a media ronda: espera la siguiente 😉</div></div>${ideas}${rank}`;
  if (mineSolved) return `<div class="card center"><div class="status">🎉 ¡Lo adivinaste!</div><div class="huge" style="color:var(--ok)">${S.priv?.number ?? ''}</div></div>${rank}${ideas}`;
  return `<div class="card center"><div class="status">1) No veas tu número 🙈<br>2) Ponte el celular en la frente<br>3) Toca el botón</div>
    <button class="btn gold" data-a="forehead" style="min-height:90px;font-size:26px">🤳 Mostrar mi número en la frente</button>
    <h3 style="margin-top:18px">¿Ya sabes tu número?</h3><div class="row"><input class="field" id="fguess" type="number" min="1" max="100" inputmode="numeric" placeholder="1–100"><button class="btn green" data-a="fguess" style="margin-top:0">¡Es este!</button></div>
    ${S.ui.wrong ? '<p style="color:var(--red);font-weight:900;margin-top:8px">No es ese 😅 Sigue preguntando.</p>' : ''}</div>${ideas}${rank}`;
};
function showForehead() {
  const n = S.priv?.number; if (n == null) return;
  const d = document.createElement('div'); d.className = 'forehead';
  d.innerHTML = `<div class="num">${n}</div><small>Toca para ocultar</small>`;
  d.onclick = () => d.remove();
  document.body.appendChild(d);
  try { document.documentElement.requestFullscreen?.(); } catch {}
}
// ---- El Impostor
GV.impostor = (g) => {
  const p = S.priv, alive = g.alive.includes(S.pid);
  if (g.phase === 'words') return `<div class="card center"><div class="status">Ronda de pistas · ${g.nImpostors} impostor${g.nImpostors > 1 ? 'es' : ''}</div>
    ${p ? `<div class="hold" id="hold" style="margin-top:12px">👆 Mantén presionado para ver tu palabra</div>` : '<p class="muted">Estás viendo esta partida.</p>'}
    ${alive ? '' : '<p class="status" style="margin-top:10px">👻 Te expulsaron: ahora solo observa.</p>'}
    <p class="muted" style="margin-top:12px">Por turnos, cada quien dice UNA pista. ¡Sin decir la palabra!</p>
    ${isLeader() ? `<button class="btn red" data-a="act" data-t="vote_phase">🗳️ Empezar votación</button>` : ''}</div>${aliveList(g)}`;
  if (g.phase === 'vote') {
    const voted = g.votes[S.pid], n = Object.keys(g.votes).length;
    return `<div class="card"><h2>🗳️ ¿Quién es el impostor?</h2>${alive ? g.alive.filter(x => x !== S.pid).map(x => `<button class="vote ${voted === x ? 'sel' : ''}" data-a="vote" data-pid="${x}">${av(player(x))}${esc(player(x).name)}${voted === x ? ' ✓' : ''}</button>`).join('') : '<p class="muted">Estás fuera: no votas.</p>'}
      <p class="muted center" style="margin-top:10px">${n}/${g.alive.length} votos</p>${isLeader() ? `<button class="btn" data-a="act" data-t="tally">Contar votos ya</button>` : ''}</div>`;
  }
  // resultado
  let h = '<div class="card center">';
  if (g.tie) h += `<div class="status">🤝 Empate: nadie sale esta ronda</div>`;
  else h += `<div class="status">Expulsaron a ${av(player(g.out))} ${esc(player(g.out).name)}</div><div class="huge" style="font-size:44px;margin-top:10px;color:${g.outWasImpostor ? 'var(--ok)' : 'var(--red)'}">${g.outWasImpostor ? '¡ERA EL IMPOSTOR! 🎉' : 'ERA INOCENTE 😬'}</div>`;
  if (g.winner) h += `<div class="huge" style="font-size:38px;margin-top:14px">${g.winner === 'grupo' ? '🏆 ¡Gana el grupo!' : '🕵️ ¡Gana el impostor!'}</div>
    <p style="margin-top:10px;font-weight:800">La palabra era: <b>${esc(g.word)}</b> · Impostor: ${g.impostors.map(x => esc(player(x).name)).join(', ')}</p>`;
  if (isLeader()) h += g.winner ? `<button class="btn red" data-a="act" data-t="again">Nueva partida</button>` : `<button class="btn red" data-a="act" data-t="continue">Otra ronda de pistas</button>`;
  return h + '</div>';
};
const aliveList = (g) => `<div class="card"><h2>En juego</h2><div class="players">${g.alive.map(x => pl(player(x))).join('')}</div></div>`;

/* ----------------------------- modo tele ----------------------------- */
function tvView() {
  if (!S.room) return `<div class="wrap" style="max-width:720px">${hero()}<div class="card center"><h2>📺 Modo tele</h2><p class="muted">Escribe el código de la sala que aparece en los celulares.</p>
    <div class="row" style="margin-top:14px"><input class="field" id="tvcode" maxlength="4" placeholder="CÓDIGO" style="text-transform:uppercase;letter-spacing:8px;text-align:center;height:80px;font-size:40px"><button class="btn red" data-a="tvjoin" style="margin-top:0;min-height:80px">Conectar</button></div></div></div>`;
  const g = S.room.game, ps = players();
  if (!g) return `<div class="wrap"><div class="top"><div class="logo" style="font-size:44px"><span class="orn" style="width:44px;height:44px"></span>Navijuegos</div></div>
    <div class="grid2"><div class="card center"><h2>¡Únete a la sala!</h2><img src="${qr(roomLink())}" style="width:340px;height:340px;margin:16px auto;display:block"><div class="muted">Escanea el QR o entra a <b>${esc(shownHost())}</b> y escribe</div><div class="bigcode">${S.room.code}</div></div>
    <div class="card"><h2>👥 ${ps.filter(p => p.online).length} jugadores</h2><div class="players">${ps.map(pl).join('')}</div><p class="status" style="margin-top:24px">👑 ${esc(leaderName())} está eligiendo el juego…</p></div></div></div>`;
  return `<div class="wrap"><div class="top"><div class="logo" style="font-size:30px"><span class="orn"></span>Navijuegos</div><span class="code" style="font-size:28px">${S.room.code}</span></div>${gameHead(g.id)}${TV[g.id](g)}</div>`;
}
// en la tele las respuestas van en 2 columnas: 1-2-3 a la izquierda, 4-5-6 a la derecha
const colOrder = (n) => { const h = Math.ceil(n / 2), o = []; for (let r = 0; r < h; r++) { o.push(r); if (r + h < n) o.push(r + h); } return o; };
const TV = {
  timer: (g) => {
    const rank = Object.entries(g.results).map(([pid, ms]) => ({ pid, ms, d: Math.abs(ms - g.target * 1000) })).sort((a, b) => a.d - b.d);
    if (g.phase !== 'results') return `<div class="grid2"><div class="card center"><div class="status">Meta</div><div class="huge">${g.target}.00</div><p class="status">${g.phase === 'ready' ? 'Prepárense…' : '¡A jugar en sus celulares!'}</p></div>
      <div class="card"><h2>Ya jugaron</h2><div class="list">${players().filter(p => p.online).map(p => `<div class="li">${av(p)}${esc(p.name)}<span class="r">${g.results[p.pid] != null ? '✅' : '⏳'}</span></div>`).join('')}</div></div></div>`;
    return `<div class="card"><h2>🏆 Resultados · meta ${g.target}.00</h2><div class="list">${rank.map((r, i) => `<div class="li ${i === 0 ? 'win' : ''}">${i === 0 ? '👑' : i + 1 + '.'} ${av(player(r.pid))}${esc(player(r.pid).name)}<span class="r">${fmt(r.ms)}</span></div>`).join('')}</div></div>`;
  },
  vasos: (g) => `<div class="grid2"><div class="card center">${g.solved ? `<div class="status">🎉 ¡${esc(player(g.solved).name)} lo descifró!</div><div class="cups" style="margin-top:18px">${g.secret.map(c => cupEl(c)).join('')}</div>`
      : `<div class="status">Turno de</div><div style="margin-top:10px">${pl(player(g.turnOrder[g.turn]))}</div><div class="cups" style="margin-top:24px">${g.colors.map(() => cupEl(null)).join('')}</div><p class="muted" style="margin-top:12px">Orden secreto 🤫</p>`}</div>
    <div class="card"><h2>Intentos</h2><div class="list">${g.history.slice(0, 6).map(h => `<div class="li">${av(player(h.pid))}<div class="cups">${h.order.map(c => cupEl(c, 1)).join('')}</div><span class="r">${h.correct} bien</span></div>`).join('')}</div></div></div>`,
  encuesta: (g) => `<div class="board"><div class="q">${esc(g.question)}</div>${colOrder(g.answers.length).map(i => [g.answers[i], i]).map(([a, i]) => `<div class="ans ${a ? 'on' : ''}"><span class="n">${i + 1}</span>${a ? `${esc(a[0])}<span class="p">${a[1]}</span>` : ''}</div>`).join('')}
    <div class="strikes">${'<i>✗</i>'.repeat(g.strikes)}</div></div>
    <div class="teams">${['A', 'B'].map(k => `<div class="team ${g.control === k ? 'ctl' : ''}"><b>${esc(g.teams[k].name)}</b><div class="sc">${g.teams[k].score}</div></div>`).join('')}<div class="team"><b>En juego</b><div class="sc">${g.bank}</div></div></div>`,
  frente: (g) => `<div class="grid2"><div class="card"><h2>💡 Pregunten cosas como…</h2><ul class="ideas">${g.ideas.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div>
    <div class="card"><h2>🏁 Ya lo adivinaron</h2><div class="list">${g.solved.map((pid, i) => `<div class="li ${i === 0 ? 'win' : ''}">${i === 0 ? '👑' : i + 1 + '.'} ${av(player(pid))}${esc(player(pid).name)}</div>`).join('') || '<p class="muted">Nadie todavía…</p>'}</div></div></div>`,
  impostor: (g) => {
    if (g.phase === 'words') return `<div class="grid2"><div class="card center"><div class="huge" style="font-size:120px">🕵️</div><div class="status" style="font-size:40px">Cada quien dice UNA pista</div><p class="muted" style="margin-top:10px">Hay ${g.nImpostors} impostor${g.nImpostors > 1 ? 'es' : ''} entre ustedes…</p></div>${aliveList(g)}</div>`;
    if (g.phase === 'vote') return `<div class="card center"><div class="status" style="font-size:48px">🗳️ ¡Voten en sus celulares!</div><p class="status" style="margin-top:14px">${Object.keys(g.votes).length}/${g.alive.length} votos</p></div>`;
    return `<div class="card center">${g.tie ? '<div class="status" style="font-size:48px">🤝 Empate</div>' : `<div class="status" style="font-size:40px">Expulsaron a ${esc(player(g.out).name)}</div><div class="huge" style="font-size:90px;color:${g.outWasImpostor ? 'var(--ok)' : 'var(--red)'}">${g.outWasImpostor ? '¡ERA EL IMPOSTOR!' : 'ERA INOCENTE'}</div>`}
      ${g.winner ? `<div class="huge" style="font-size:70px;margin-top:20px">${g.winner === 'grupo' ? '🏆 ¡Gana el grupo!' : '🕵️ ¡Gana el impostor!'}</div><p class="status" style="margin-top:10px">La palabra era: ${esc(g.word)}</p>` : ''}</div>`;
  },
};

/* ----------------------------- modales ----------------------------- */
function modal(html) { $modal.innerHTML = html ? `<div class="mback" data-a="mclose"><div class="mbox" data-stop>${html}</div></div>` : ''; }
function nearbyModal() {
  const n = S.nearby[0]; if (!n || S.room || S.dismissedNearby || IS_TV) return;
  modal(`<div style="font-size:54px">🎄</div><h2>¿Quieres unirte a la sesión de ${esc(n.leader)}?</h2>
    <div class="avs">${Array.from({ length: Math.min(8, n.count) }, (_, i) => `<span class="av" style="background:${['#E63946', '#3D5AFE', '#FFC62B', '#22B573', '#8E7CC3', '#FF8A3D', '#2EE6A8', '#C2185B'][i]}"></span>`).join('')}</div>
    <p class="muted">${n.count} ${n.count === 1 ? 'persona' : 'personas'} en tu Wi-Fi</p>
    <input class="field" id="mname" maxlength="16" placeholder="Tu nombre" value="${esc(S.name)}" style="margin-top:14px">
    <button class="btn green" data-a="joinNearby" data-code="${n.code}">UNIRME</button><button class="btn ghost" data-a="mclose">Ahora no</button>`);
}
function masModal(i) {
  const g = D.MAS[i];
  modal(`<div style="font-size:54px">${g.emoji}</div><h2>${g.name}</h2><p class="muted">${g.players} · ${g.time}</p>
    <h3 style="text-align:left;margin-top:12px">🧰 Materiales</h3><ul>${g.materials.map(m => `<li>${esc(m)}</li>`).join('')}</ul>
    <h3 style="text-align:left;margin-top:12px">📋 Cómo se juega</h3><ol>${g.steps.map(m => `<li>${esc(m)}</li>`).join('')}</ol>
    <div class="huge" id="mtimer" style="margin-top:14px">60</div><div class="row"><button class="btn green" data-a="mt">▶ 60 s</button><button class="btn ghost" data-a="mclose">Cerrar</button></div>`);
}
function rulesModal(id) { const g = GAME[id]; modal(`<div style="font-size:54px">${g.emoji}</div><h2>${g.name}</h2><p class="muted" style="margin-top:4px">${D.SECTIONS[g.section].emoji} ${D.SECTIONS[g.section].name}</p><ol>${g.rules.map(r => `<li>${esc(r)}</li>`).join('')}</ol><p class="muted" style="margin-top:10px">Crea una sala para jugarlo con tu familia.</p><button class="btn" data-a="mclose">Entendido</button>`); }

/* ----------------------------- acciones ----------------------------- */
function readName(id = 'name') {
  const v = (document.getElementById(id)?.value || S.name || '').trim();
  if (!v) { toast('Escribe tu nombre primero ✍️'); document.getElementById(id)?.focus(); return null; }
  S.name = v.slice(0, 16); localStorage.nj_name = S.name; return S.name;
}
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-a]'); if (!el) return;
  if (el.dataset.a === 'mclose' && e.target.closest('[data-stop]') && el.classList.contains('mback')) return; // clic dentro del modal
  const a = el.dataset.a, d = el.dataset, g = S.room?.game;
  switch (a) {
    case 'create': { if (!readName()) return; send({ t: 'create', name: S.name }); break; }
    case 'joinCode': { if (!readName()) return; const c = (document.getElementById('code').value || '').trim().toUpperCase(); if (c.length !== 4) return toast('El código tiene 4 letras'); send({ t: 'join', code: c, name: S.name }); break; }
    case 'joinNearby': { if (!readName(document.getElementById('mname') ? 'mname' : 'name')) return; send({ t: 'join', code: d.code, name: S.name }); modal(''); break; }
    case 'tvjoin': { const c = (document.getElementById('tvcode').value || '').trim().toUpperCase(); if (c.length === 4) send({ t: 'tv', code: c }); break; }
    case 'leave': send({ t: 'leave' }); S.room = null; delete localStorage.nj_room; S.dismissedNearby = true; render(); break;
    case 'lobby': send({ t: 'lobby' }); break;
    case 'pick': send({ t: 'pick', game: d.g, opts: d.n ? { n: +d.n } : {} }); break;
    case 'rules': rulesModal(d.g); break;
    case 'mas': masModal(+d.i); break;
    case 'mclose': modal(''); S.dismissedNearby = true; clearInterval(masTimer); break;
    case 'mt': { clearInterval(masTimer); let s = 60; const el2 = () => document.getElementById('mtimer'); el2().textContent = s; masTimer = setInterval(() => { s--; if (el2()) el2().textContent = s; if (s <= 0) { clearInterval(masTimer); if (el2()) el2().textContent = '¡Tiempo! ⏰'; navigator.vibrate?.(400); } }, 1000); break; }
    case 'share': { const url = roomLink(); if (navigator.share) navigator.share({ title: 'Navijuegos', text: `¡Únete a mi sala de Navijuegos! Código ${S.room.code}`, url }).catch(() => {}); else navigator.clipboard?.writeText(url).then(() => toast('Enlace copiado ✅')); break; }
    case 'act': send({ t: 'act', type: d.t, i: d.i != null ? +d.i : undefined, team: d.team, pid: d.pid, target: d.n ? +d.n : undefined }); break;
    // timer
    case 'startclock': S.ui.start = performance.now(); S.ui.stopped = false; render.last = ''; render(); break;
    case 'stop': { const ms = performance.now() - S.ui.start; S.ui.stopped = true; act('submit', { ms }); navigator.vibrate?.(60); break; }
    // vasos
    case 'cup': { const sel = S.ui.sel || (S.ui.sel = []); if (sel.length < g.n && !sel.includes(d.c)) sel.push(d.c); render(); break; }
    case 'cupclear': S.ui.sel = []; render(); break;
    case 'cupsend': act('guess', { order: S.ui.sel }); S.ui.sel = []; break;
    case 'peek': if (confirm('Verás el orden secreto para esconder los vasos reales. Ya no podrás jugar esta partida. ¿Continuar?')) act('peek'); break;
    // frente
    case 'forehead': showForehead(); break;
    case 'fguess': { const n = +document.getElementById('fguess').value; if (!(n >= 1 && n <= 100)) return toast('Escribe un número del 1 al 100'); S.ui.wrong = n !== S.priv?.number; if (S.ui.wrong) navigator.vibrate?.(200); document.getElementById('fguess').value = ''; act('guess', { n }); render.last = ''; render(); break; }
    // impostor
    case 'vote': act('vote', { target: d.pid }); break;
  }
});
let masTimer;
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'code') document.querySelector('[data-a="joinCode"]')?.click(); if (e.key === 'Enter' && e.target.id === 'tvcode') document.querySelector('[data-a="tvjoin"]')?.click(); if (e.key === 'Enter' && e.target.id === 'fguess') document.querySelector('[data-a="fguess"]')?.click(); });
// tarjeta del impostor: mantener presionado
function holdShow(on) {
  const h = document.getElementById('hold'); if (!h || !S.priv) return;
  if (on) { h.className = 'hold show' + (S.priv.impostor ? ' imp' : ''); h.innerHTML = S.priv.impostor ? `<div class="w">¡ERES EL IMPOSTOR! 🤫</div><div style="margin-top:10px;font-size:18px">Categoría: ${esc(S.priv.category)}</div>` : `<div style="font-size:16px;opacity:.6">Tu palabra es</div><div class="w">${esc(S.priv.word)}</div>`; }
  else { h.className = 'hold'; h.innerHTML = '👆 Mantén presionado para ver tu palabra'; }
}
document.addEventListener('pointerdown', (e) => { if (e.target.closest('#hold')) { e.preventDefault(); holdShow(true); } });
['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => document.addEventListener(ev, () => holdShow(false)));

/* ----------------------------- arranque ----------------------------- */
async function findNearby() {
  try { S.nearby = await (await fetch('/api/nearby')).json(); } catch { S.nearby = []; }
  if (!S.room) { render(); nearbyModal(); }
}
connect(); render(); clockLoop();
if (!IS_TV) { findNearby(); setInterval(() => { if (!S.room) findNearby(); }, 8000); }
if (q.get('sala') && !S.name && !IS_TV) setTimeout(() => { const c = document.getElementById('code'); if (c) c.value = q.get('sala').toUpperCase(); toast('Escribe tu nombre y toca Entrar'); }, 300);
