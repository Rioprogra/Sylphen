// Captura determinista HTML -> cuadros JPEG 4K (Playwright).
//   node render.mjs --stills 3,10,25          -> out/stills/t*.jpg (1920 de ancho, para revisar)
//   node render.mjs --frames DIR [--from 0 --to 180] [--workers 4]
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = Object.fromEntries(process.argv.slice(2).reduce((a, k, i, arr) => (k.startsWith('--') && a.push([k.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]), a), []));
const url = pathToFileURL(path.join(HERE, 'index.html')).href;
const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
async function open(scale) {
  const p = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: scale });
  p.on('pageerror', e => { console.log('[page error]', e.message); process.exitCode = 2; });
  p.on('console', m => m.type() === 'error' && console.log('[console]', m.text()));
  await p.goto(url); await p.waitForFunction('window.READY === true', null, { timeout: 120000 }); return p;
}
const shot = async (p, t, file) => { await p.evaluate(t => window.render(t), t); await p.screenshot({ path: file, type: 'jpeg', quality: 93 }); };
if (args.stills) {
  const p = await open(1); const dir = path.join(HERE, 'out', 'stills'); fs.mkdirSync(dir, { recursive: true });
  for (const t of String(args.stills).split(',').map(Number)) { const t0 = Date.now(); await shot(p, t, path.join(dir, `t${t.toFixed(2).padStart(6, '0')}.jpg`)); console.log(t, Date.now() - t0, 'ms'); }
} else {
  const dir = args.frames; fs.mkdirSync(dir, { recursive: true });
  const fps = 30, a = Math.round(+(args.from ?? 0) * fps), b = Math.round(+(args.to ?? 180) * fps), WK = +(args.workers || 4);
  // cada trabajador toma un tramo contiguo: así la caché de escenas se reutiliza
  const per = Math.ceil((b - a) / WK); let done = 0; const t0 = Date.now();
  await Promise.all(Array.from({ length: WK }, async (_, w) => {
    const p = await open(+(args.scale || 2));
    for (let f = a + w * per; f < Math.min(b, a + (w + 1) * per); f++) {
      const file = path.join(dir, `f${String(f).padStart(5, '0')}.jpg`);
      if (!fs.existsSync(file)) await shot(p, f / fps, file);
      if (++done % 150 === 0) console.log(`${done}/${b - a} cuadros, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    }
  }));
  console.log('cuadros:', b - a);
}
await browser.close();
