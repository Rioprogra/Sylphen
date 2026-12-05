// Deterministic HTML -> frames renderer (Playwright). Usage:
//   node render.mjs --stills 1,5,12      -> out/stills/*.png
//   node render.mjs --frames DIR [--workers 4] [--scale 1]
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = Object.fromEntries(process.argv.slice(2).reduce((a, k, i, arr) => (k.startsWith('--') && a.push([k.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]), a), []));
const url = pathToFileURL(path.join(HERE, 'index.html')).href;
const browser = await chromium.launch();
async function open() {
  const p = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: +(args.scale || 1) });
  p.on('pageerror', e => console.log('[page error]', e.message));
  p.on('console', m => m.type() === 'error' && console.log('[console]', m.text()));
  await p.goto(url); await p.waitForFunction('window.__ready === true'); return p;
}
const shot = async (p, t, file) => { await p.evaluate(t => window.renderAt(t), t); await p.screenshot({ path: file, type: 'png' }); };
if (args.stills) {
  const p = await open(); const dir = path.join(HERE, 'out', 'stills'); fs.mkdirSync(dir, { recursive: true });
  for (const t of String(args.stills).split(',').map(Number)) await shot(p, t, path.join(dir, `t${t.toFixed(2)}.png`));
} else {
  const dir = args.frames; fs.mkdirSync(dir, { recursive: true });
  const probe = await open(); const { fps, duration } = await probe.evaluate(() => window.DEMO); await probe.close();
  const N = Math.round(fps * duration), WK = +(args.workers || 4); let next = 0, done = 0; const t0 = Date.now();
  await Promise.all(Array.from({ length: WK }, async () => {
    const p = await open();
    while (true) { const f = next++; if (f >= N) break;
      await shot(p, f / fps, path.join(dir, `f${String(f).padStart(5, '0')}.png`));
      if (++done % 150 === 0) console.log(`${done}/${N} frames, ${((Date.now() - t0) / 1000).toFixed(0)}s`); }
  }));
  console.log('frames:', N);
}
await browser.close();
