// Capturas reales de la página (navijuegos-web) para el video.
// Uso: (cd ../../navijuegos-web && PORT=3123 npm start) y luego: NODE_PATH=$(npm root -g) node capturas.cjs
const { chromium } = require('playwright');
const URL = 'http://localhost:3123'
// en pantalla, la dirección local de prueba se muestra como la que vería la familia
const HOST = 'navijuegos.local';
const clean = (p) => p.evaluate((h) => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) n.nodeValue = n.nodeValue.replace(location.host, h); }, HOST);
const OUT = __dirname + '/shots/';
require('fs').mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const phone = async () => (await b.newContext({ viewport: { width: 390, height: 696 }, deviceScaleFactor: 2 })).newPage();
  const settle = async (p) => { await p.waitForTimeout(700); await clean(p); };
  const L = await phone();
  await L.goto(URL); await settle(L); await L.screenshot({ path: OUT + 'home.png' });
  await L.fill('#name', 'Rio'); await L.click('[data-a=create]'); await L.waitForSelector('.top .code');
  for (const n of ['Ana', 'Beto', 'Caro', 'Dani', 'Eli', 'Fer']) {
    const p = await phone(); await p.goto(URL); await p.waitForSelector('.mbox'); await p.fill('#mname', n);
    if (n === 'Fer') { await settle(p); await p.screenshot({ path: OUT + 'unirme.png' }); }
    await p.click('.mbox [data-a=joinNearby]'); await p.waitForSelector('.top .code');
  }
  await settle(L); await L.screenshot({ path: OUT + 'sala.png' });
  const TV = await (await b.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
  await TV.goto(URL + '/tv'); await TV.fill('#tvcode', await L.textContent('.top .code')); await TV.click('[data-a=tvjoin]'); await TV.waitForSelector('.bigcode'); await settle(TV);
  await TV.screenshot({ path: OUT + 'tele.png' });
  await L.click('[data-a=pick][data-g=encuesta]'); await L.waitForSelector('.host');
  for (const i of [0, 1, 3]) { await L.click(`.ab[data-i="${i}"]`); await L.waitForTimeout(120); }
  await L.click('[data-a=act][data-t=strike]'); await settle(TV); await TV.screenshot({ path: OUT + 'tele-encuesta.png' });
  await b.close();
})();
