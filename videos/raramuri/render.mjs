// Render one part to video: node render.mjs <part> [--fps 24] [--workers 2] [--from s] [--to s] [--still t1,t2,...]
// Serves this folder over HTTP, opens index.html?part=N in headless Chromium (WebGL2; SwiftShader if there is no GPU),
// calls window.render(t) per frame and pipes JPEG screenshots to ffmpeg. --still writes PNGs to out/ instead.
import http from 'http'; import fs from 'fs'; import path from 'path'; import { spawn } from 'child_process'; import { fileURLToPath } from 'url';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || '', 'playwright'))); }
const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const PART = +args[0] || 1, FPS = +opt('--fps', 24), WK = +opt('--workers', 2), W = 1920, H = 1080;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.ttf': 'font/ttf', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => { const p = path.join(HERE, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!p.startsWith(HERE) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const URL0 = `http://127.0.0.1:${srv.address().port}/index.html?part=${PART}${process.env.TEST ? "&test=1" : ""}`;
const GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--proxy-server=direct://', '--proxy-bypass-list=*'];
async function open() {
  const browser = await chromium.launch({ args: GL });
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  page.on('pageerror', e => { console.error('[pageerror]', e.message); process.exit(1); });
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning' || m.text().startsWith('[log]')) console.error('[page]', m.text().slice(0, 300)); });
  await page.goto(URL0); await page.waitForFunction(() => window.READY === true, null, { timeout: 0 });
  return { browser, page };
}
fs.mkdirSync(path.join(HERE, 'out'), { recursive: true });
const still = opt('--still', null);
if (still) {
  const t0 = Date.now(); const { browser, page } = await open(); console.error(`setup ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  for (const t of still.split(',').map(Number)) {
    const a = Date.now(); await page.evaluate(t => window.render(t), t);
    await page.screenshot({ path: path.join(HERE, 'out', `p${PART}_${t.toFixed(2)}.png`) }); console.error(`t=${t} ${(Date.now() - a)} ms`);
  }
  await browser.close(); srv.close(); process.exit(0);
}
const from = +opt('--from', 0), to = +opt('--to', 60);
const F0 = Math.round(from * FPS), F1 = Math.round(to * FPS), per = Math.ceil((F1 - F0) / WK), t0 = Date.now();
const segs = [];
await Promise.all([...Array(WK)].map(async (_, w) => {
  const a = F0 + w * per, b = Math.min(F1, a + per); if (a >= b) return;
  const seg = path.join(HERE, 'out', `.p${PART}_seg${w}.mp4`); segs[w] = seg;
  const { browser, page } = await open();
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', seg], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = a; f < b; f++) {
    await page.evaluate(t => window.render(t), f / FPS);
    const buf = await page.screenshot({ type: 'jpeg', quality: 94 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (w === 0 && (f - a) % 24 === 0) { const done = f - a + 1, el = (Date.now() - t0) / 1000; console.error(`p${PART} ${done}/${b - a} (worker 0) ${(el / done).toFixed(2)} s/frame, ~${Math.round(el / done * (b - f))} s left`); }
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await browser.close();
}));
const list = path.join(HERE, 'out', `.p${PART}_list.txt`); fs.writeFileSync(list, segs.filter(Boolean).map(s => `file '${s}'`).join('\n'));
const out = opt('--out', path.join(HERE, 'out', `p${PART}_video.mp4`));
await new Promise((r, j) => spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', out], { stdio: 'inherit' }).on('close', c => c ? j(c) : r()));
segs.forEach(s => s && fs.rmSync(s, { force: true })); fs.rmSync(list, { force: true });
console.error(`done ${out} in ${((Date.now() - t0) / 1000).toFixed(0)} s`); srv.close(); process.exit(0);
