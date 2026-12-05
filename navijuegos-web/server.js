// Navijuegos: servidor de salas en tiempo real (HTTP + WebSocket).
// - Sirve la página (public/) y un WebSocket en /ws.
// - Salas en memoria con código de 4 letras; el creador es el líder.
// - "Cerca de ti": quien abre la página en la misma red ve las salas abiertas en esa red
//   (misma IP pública en internet; misma subred /24 en una red local).
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { WebSocketServer } = require('ws');
const QRCode = require('qrcode');
const DATA = require('./public/data.js');

const PORT = +process.env.PORT || 3000;
const PUB = path.join(__dirname, 'public');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const COLORS = ['#E63946', '#3D5AFE', '#FFC62B', '#22B573', '#8E7CC3', '#FF8A3D', '#2EE6A8', '#C2185B', '#6D9DC5', '#9C6B4E', '#7A9E3B', '#B5838D'];
const CUPS = ['rojo', 'azul', 'amarillo', 'verde', 'blanco', 'morado'];
const ROOM_TTL = 1000 * 60 * 60 * 8; // 8 h sin actividad

const rooms = new Map();
const rnd = (n) => Math.floor(Math.random() * n);
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a) => a[rnd(a.length)];

function clientIp(req) {
  const xf = (req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  let ip = xf || req.socket.remoteAddress || '';
  return ip.replace(/^::ffff:/, '');
}
const isPrivate = (ip) => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|127\.|::1$|fe80:|fc|fd)/i.test(ip);
// IPs de esta compu en la red local, la del Wi-Fi primero (se descartan adaptadores virtuales, VPN, WSL, etc.)
function lanIps() {
  return Object.entries(os.networkInterfaces())
    .flatMap(([name, list]) => (list || []).filter(i => i.family === 'IPv4' && !i.internal).map(i => ({ name, ip: i.address })))
    .map(x => ({ ...x, score: (/wi-?fi|wlan|wireless|inal[aá]mbrica|^en0$/i.test(x.name) ? 4 : 0) + (/^eth|ethernet|^en\d|local/i.test(x.name) ? 2 : 0)
      + (isPrivate(x.ip) ? 1 : 0) - (/vethernet|virtual|vbox|vmware|docker|wsl|hyper-?v|tailscale|zerotier|utun|tun|tap|bridge|br-/i.test(x.name) || x.ip.startsWith('192.168.56.') ? 10 : 0) }))
    .sort((a, b) => b.score - a.score).map(x => x.ip);
}
const netKey = (ip) => {
  // quien abre la página en esta misma compu (localhost) cuenta como parte de su Wi-Fi
  if (ip === '::1' || ip.startsWith('127.')) { const lan = lanIps()[0]; return lan ? netKey(lan) : 'loopback'; }
  if (isPrivate(ip) && ip.includes('.')) return 'lan:' + ip.split('.').slice(0, 3).join('.');
  return 'ip:' + ip;
};
function newCode() {
  const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let c; do { c = Array.from({ length: 4 }, () => L[rnd(L.length)]).join(''); } while (rooms.has(c));
  return c;
}

/* ------------------------------ salas ------------------------------ */
function createRoom(owner, ip) {
  const code = newCode();
  const room = { code, net: netKey(ip), createdAt: Date.now(), touched: Date.now(), leaderId: owner.pid, players: new Map(), game: null, sockets: new Set() };
  rooms.set(code, room);
  return room;
}
function addPlayer(room, pid, name, isTV) {
  let p = room.players.get(pid);
  if (!p) {
    const used = new Set([...room.players.values()].map(x => x.color));
    p = { pid, name: (name || 'Jugador').slice(0, 16), color: COLORS.find(c => !used.has(c)) || pick(COLORS), isTV: !!isTV, online: true, joinedAt: Date.now() };
    room.players.set(pid, p);
  } else { if (name) p.name = name.slice(0, 16); p.online = true; p.isTV = !!isTV; }
  return p;
}
const playing = (room) => [...room.players.values()].filter(p => !p.isTV);
const online = (room) => playing(room).filter(p => p.online);

function publicRoom(room) {
  return {
    code: room.code, leaderId: room.leaderId,
    players: [...room.players.values()].map(({ pid, name, color, isTV, online }) => ({ pid, name, color, isTV, online })),
    game: room.game ? publicGame(room) : null,
  };
}

/* ------------------------------ juegos ------------------------------ */
// Cada juego: start(room, opts) -> estado; act(room, p, msg) ; publicGame / privateFor personalizan lo que ve cada quien.
const GAMES = {
  timer: {
    start: (room, o = {}) => ({ id: 'timer', target: o.target || 10, round: 1, phase: 'ready', results: {} }),
    act(room, g, p, m, isLeader) {
      if (m.type === 'go' && isLeader) { g.phase = 'play'; g.results = {}; g.round++; }
      if (m.type === 'submit' && g.phase === 'play' && !p.isTV && typeof m.ms === 'number') {
        g.results[p.pid] = Math.max(0, Math.min(60000, Math.round(m.ms)));
        if (online(room).every(x => g.results[x.pid] != null)) g.phase = 'results';
      }
      if (m.type === 'reveal' && isLeader) g.phase = 'results';
      if (m.type === 'target' && isLeader && [5, 10, 15, 20].includes(m.target)) g.target = m.target;
    },
  },
  vasos: {
    start(room, o = {}) {
      const n = Math.min(6, Math.max(3, o.n || 5));
      const order = shuffle(online(room).map(p => p.pid));
      return { id: 'vasos', n, colors: CUPS.slice(0, n), secret: shuffle(CUPS.slice(0, n)), turnOrder: order, turn: 0, history: [], solved: null, peeked: false };
    },
    act(room, g, p, m, isLeader) {
      if (m.type === 'peek' && isLeader) { g.peeked = true; g.turnOrder = g.turnOrder.filter(x => x !== room.leaderId); if (g.turn >= g.turnOrder.length) g.turn = 0; }
      if (m.type === 'guess' && !g.solved && g.turnOrder[g.turn] === p.pid && Array.isArray(m.order) && m.order.length === g.n && new Set(m.order).size === g.n && m.order.every(c => g.colors.includes(c))) {
        const correct = m.order.reduce((s, c, i) => s + (c === g.secret[i] ? 1 : 0), 0);
        g.history.unshift({ pid: p.pid, order: m.order, correct });
        if (correct === g.n) g.solved = p.pid; else g.turn = (g.turn + 1) % g.turnOrder.length;
      }
      if (m.type === 'skip' && isLeader && !g.solved) g.turn = (g.turn + 1) % g.turnOrder.length;
    },
  },
  encuesta: {
    start(room) {
      const ps = shuffle(online(room).filter(p => p.pid !== room.leaderId).map(p => p.pid));
      const [nA, nB] = shuffle(DATA.TEAM_NAMES).slice(0, 2);
      const g = { id: 'encuesta', teams: { A: { name: nA, pids: ps.filter((_, i) => i % 2 === 0), score: 0 }, B: { name: nB, pids: ps.filter((_, i) => i % 2 === 1), score: 0 } }, used: [] };
      nextQuestion(g); return g;
    },
    act(room, g, p, m, isLeader) {
      if (!isLeader) return;
      const q = DATA.SURVEY[g.qi];
      if (m.type === 'reveal' && g.revealed[m.i] === false && g.phase !== 'done') { g.revealed[m.i] = true; g.bank += q.answers[m.i][1]; if (g.revealed.every(Boolean)) g.phase = 'cleared'; }
      if (m.type === 'strike' && g.phase === 'play') { g.strikes = Math.min(3, g.strikes + 1); g.flash = Date.now(); if (g.strikes === 3) g.phase = 'steal'; }
      if (m.type === 'control' && (m.team === 'A' || m.team === 'B')) g.control = m.team;
      if (m.type === 'award' && (m.team === 'A' || m.team === 'B') && g.phase !== 'done') { g.teams[m.team].score += g.bank; g.awarded = m.team; g.phase = 'done'; }
      if (m.type === 'next') nextQuestion(g);
      if (m.type === 'revealAll') { g.revealed = g.revealed.map(() => true); }
      if (m.type === 'swap' && m.pid) { for (const k of ['A', 'B']) { const t = g.teams[k]; const i = t.pids.indexOf(m.pid); if (i >= 0) { t.pids.splice(i, 1); g.teams[k === 'A' ? 'B' : 'A'].pids.push(m.pid); break; } } }
    },
  },
  frente: {
    start(room) {
      const nums = shuffle(Array.from({ length: 100 }, (_, i) => i + 1));
      const numbers = {}; online(room).forEach((p, i) => numbers[p.pid] = nums[i]);
      return { id: 'frente', numbers, solved: [], tries: {}, round: 1, ideas: shuffle(DATA.FRENTE_IDEAS).slice(0, 6) };
    },
    act(room, g, p, m, isLeader) {
      if (m.type === 'guess' && g.numbers[p.pid] != null && !g.solved.includes(p.pid)) {
        const n = +m.n; g.tries[p.pid] = (g.tries[p.pid] || 0) + 1;
        if (n === g.numbers[p.pid]) g.solved.push(p.pid);
        else g.lastWrong = { pid: p.pid, at: Date.now() };
      }
      if (m.type === 'again' && isLeader) Object.assign(g, GAMES.frente.start(room), { round: g.round + 1 });
    },
  },
  impostor: {
    start(room, o = {}) {
      const ps = online(room);
      const k = Math.min(Math.max(1, o.impostors || (ps.length >= 7 ? 2 : 1)), Math.max(1, ps.length - 2));
      const cat = pick(DATA.IMPOSTOR);
      return { id: 'impostor', category: cat.cat, word: pick(cat.words), impostors: shuffle(ps.map(p => p.pid)).slice(0, k), players: ps.map(p => p.pid), alive: ps.map(p => p.pid), phase: 'words', votes: {}, out: null, round: 1, showCat: o.showCat !== false };
    },
    act(room, g, p, m, isLeader) {
      if (m.type === 'vote_phase' && isLeader && g.phase === 'words') { g.phase = 'vote'; g.votes = {}; }
      if (m.type === 'vote' && g.phase === 'vote' && g.alive.includes(p.pid) && g.alive.includes(m.target) && m.target !== p.pid) {
        g.votes[p.pid] = m.target;
        if (g.alive.filter(x => room.players.get(x)?.online).every(x => g.votes[x])) tally(g);
      }
      if (m.type === 'tally' && isLeader && g.phase === 'vote') tally(g);
      if (m.type === 'continue' && isLeader && g.phase === 'result' && !g.winner) { g.phase = 'words'; g.votes = {}; g.out = null; }
      if (m.type === 'again' && isLeader) room.game = GAMES.impostor.start(room, { impostors: g.impostors.length, showCat: g.showCat });
    },
  },
};
function nextQuestion(g) {
  let pool = DATA.SURVEY.map((_, i) => i).filter(i => !g.used.includes(i));
  if (!pool.length) { g.used = []; pool = DATA.SURVEY.map((_, i) => i); }
  g.qi = pick(pool); g.used.push(g.qi);
  Object.assign(g, { revealed: DATA.SURVEY[g.qi].answers.map(() => false), strikes: 0, bank: 0, control: null, phase: 'play', awarded: null });
}
function tally(g) {
  const count = {}; Object.values(g.votes).forEach(t => count[t] = (count[t] || 0) + 1);
  const max = Math.max(0, ...Object.values(count));
  const top = Object.keys(count).filter(k => count[k] === max);
  g.count = count;
  if (top.length !== 1) { g.out = null; g.tie = true; }
  else { g.tie = false; g.out = top[0]; g.alive = g.alive.filter(x => x !== g.out); }
  const impLeft = g.impostors.filter(x => g.alive.includes(x)).length;
  if (impLeft === 0) g.winner = 'grupo';
  else if (g.alive.length - impLeft <= impLeft) g.winner = 'impostor';
  else g.winner = null;
  g.phase = 'result';
}
function publicGame(room) {
  const g = room.game; if (!g) return null;
  const c = JSON.parse(JSON.stringify(g));
  if (g.id === 'vasos') { if (!g.solved) delete c.secret; }
  if (g.id === 'frente') { delete c.numbers; c.dealt = Object.keys(g.numbers); }
  if (g.id === 'impostor') { delete c.word; delete c.impostors; c.nImpostors = g.impostors.length; if (g.phase === 'result') { c.outWasImpostor = g.out ? g.impostors.includes(g.out) : null; if (g.winner) { c.word = g.word; c.impostors = g.impostors; } } }
  if (g.id === 'encuesta') { const q = DATA.SURVEY[g.qi]; c.question = q.q; c.answers = q.answers.map((a, i) => g.revealed[i] ? a : null); c.total = q.answers.length; }
  return c;
}
function privateFor(room, pid) {
  const g = room.game; if (!g) return null;
  const isLeader = pid === room.leaderId;
  if (g.id === 'impostor' && g.players.includes(pid)) {
    const imp = g.impostors.includes(pid);
    return { impostor: imp, word: imp ? null : g.word, category: g.category };
  }
  if (g.id === 'frente' && g.numbers[pid] != null) return { number: g.numbers[pid] };
  if (g.id === 'vasos' && isLeader && g.peeked) return { secret: g.secret };
  if (g.id === 'encuesta' && isLeader) return { answers: DATA.SURVEY[g.qi].answers };
  return null;
}

/* ------------------------------ red ------------------------------ */
function send(ws, obj) { if (ws.readyState === 1) ws.send(JSON.stringify(obj)); }
function broadcast(room) {
  room.touched = Date.now();
  const pub = publicRoom(room);
  for (const ws of room.sockets) send(ws, { t: 'state', room: pub, you: ws.pid, priv: privateFor(room, ws.pid) });
}
function leave(ws) {
  const room = ws.room; if (!room) return;
  room.sockets.delete(ws); ws.room = null;
  const stillHere = [...room.sockets].some(s => s.pid === ws.pid);
  const p = room.players.get(ws.pid);
  if (p && !stillHere) {
    p.online = false;
    if (room.leaderId === ws.pid) { // pasa el liderazgo a quien sigue conectado
      const next = online(room)[0]; if (next) room.leaderId = next.pid;
    }
  }
  broadcast(room);
}

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/api/nearby') {
    const key = netKey(clientIp(req));
    const list = [...rooms.values()].filter(r => r.net === key && online(r).length).sort((a, b) => b.touched - a.touched).slice(0, 5)
      .map(r => ({ code: r.code, leader: r.players.get(r.leaderId)?.name || '', count: online(r).length }));
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); return res.end(JSON.stringify(list));
  }
  if (u.pathname === '/api/qr.svg') {
    const text = (u.searchParams.get('text') || '').slice(0, 300);
    const svg = await QRCode.toString(text || 'navijuegos', { type: 'svg', margin: 1, color: { dark: '#151433', light: '#FFFFFF' } });
    res.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'max-age=3600' }); return res.end(svg);
  }
  if (u.pathname === '/api/info') { // direcciones para que los celulares entren cuando la página se abrió como localhost
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify({ lan: lanIps().map(ip => `http://${ip}${PORT === 80 ? '' : ':' + PORT}`) }));
  }
  if (u.pathname === '/healthz') { res.writeHead(200); return res.end('ok'); }
  let file = path.normalize(path.join(PUB, decodeURIComponent(u.pathname)));
  if (!file.startsWith(PUB)) { res.writeHead(403); return res.end(); }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(PUB, 'index.html'); // SPA: /tv, /sala/ABCD...
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  fs.createReadStream(file).pipe(res);
});

const wss = new WebSocketServer({ server, path: '/ws' });
wss.on('connection', (ws, req) => {
  ws.ip = clientIp(req); ws.alive = true;
  ws.on('pong', () => ws.alive = true);
  ws.on('message', (raw) => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (typeof m !== 'object' || !m) return;
    if (m.t === 'hello') { ws.pid = String(m.pid || '').slice(0, 40) || Math.random().toString(36).slice(2); return send(ws, { t: 'hello', pid: ws.pid }); }
    if (!ws.pid) return;
    const name = typeof m.name === 'string' ? m.name.trim().slice(0, 16) : '';
    if (m.t === 'create') {
      leave(ws);
      const room = createRoom(ws, ws.ip); addPlayer(room, ws.pid, name, false);
      ws.room = room; room.sockets.add(ws); return broadcast(room);
    }
    if (m.t === 'join' || m.t === 'tv') {
      const room = rooms.get(String(m.code || '').toUpperCase());
      if (!room) return send(ws, { t: 'error', msg: 'No encontramos esa sala. Revisa el código.' });
      if (ws.room !== room) leave(ws);
      addPlayer(room, ws.pid, m.t === 'tv' ? 'Tele' : name, m.t === 'tv');
      if (!room.players.get(room.leaderId)?.online && m.t !== 'tv') room.leaderId = ws.pid;
      ws.room = room; room.sockets.add(ws); return broadcast(room);
    }
    const room = ws.room; if (!room) return;
    const p = room.players.get(ws.pid); if (!p) return;
    const isLeader = room.leaderId === ws.pid;
    if (m.t === 'leave') { room.players.delete(ws.pid); return leave(ws); }
    if (m.t === 'rename' && name) { p.name = name; return broadcast(room); }
    if (m.t === 'lead' && isLeader && room.players.get(m.pid) && !room.players.get(m.pid).isTV) { room.leaderId = m.pid; return broadcast(room); }
    if (m.t === 'pick' && isLeader && GAMES[m.game]) { room.game = GAMES[m.game].start(room, m.opts || {}); return broadcast(room); }
    if (m.t === 'lobby' && isLeader) { room.game = null; return broadcast(room); }
    if (m.t === 'act' && room.game && GAMES[room.game.id]) { GAMES[room.game.id].act(room, room.game, p, m, isLeader); return broadcast(room); }
  });
  ws.on('close', () => leave(ws));
});
setInterval(() => {
  for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); }
  for (const [code, r] of rooms) if (!r.sockets.size && Date.now() - r.touched > 1000 * 60 * 10 || Date.now() - r.touched > ROOM_TTL) rooms.delete(code);
}, 20000);

server.listen(PORT, () => {
  const ips = lanIps();
  console.log(`Navijuegos listo en http://localhost:${PORT}`);
  if (ips[0]) console.log(`\n  Para los celulares (mismo Wi-Fi): http://${ips[0]}:${PORT}\n`);
  ips.slice(1).forEach(ip => console.log(`  Otra dirección de esta compu: http://${ip}:${PORT}`));
});
