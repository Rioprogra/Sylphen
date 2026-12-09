import { Impasto, Strokes } from './engine/impasto.js';
import { person, goat, fire, smoke } from './scenes/figures.js';
export async function setup(canvas) {
  const E = new Impasto(canvas, { W: 1920, H: 1080, ss: 2 }); const d = new Strokes(4096);
  window.DUR = 1;
  return t => { E.begin([.5, .55, .5]);
    person(d, 200, 900, 600, { kind: 'w', id: 0, f: 1, lit: 1 }); person(d, 520, 900, 600, { kind: 'm', id: 0, f: -1, hold: 'violin', arm: [.3, 1.2] });
    person(d, 840, 900, 600, { kind: 'm', id: 1, f: 0, hold: 'guitar', arm: [.6, .9] }); person(d, 1160, 900, 600, { kind: 'w', id: 2, phase: 1, bob: 1, hold: 'sonaja', arm: [.2, 1.5], baby: true, f: 1 });
    person(d, 1420, 900, 380, { kind: 'g', id: 3, f: -1 }); person(d, 1700, 900, 600, { kind: 'e', id: 1, back: true }); for (let i = 0; i < 8; i++) person(d, 120 + i * 60, 1060, 150, { kind: i % 2 ? 'm' : 'w', id: i, f: i % 3 - 1 });
    goat(d, 300, 1050, 120, { id: 1 }); fire(d, 1100, 1040, 140, t); smoke(d, 1100, 950, 80, t);
    E.drawNow(d.data(), { grey: 0, t, run: .12 }); d.clear(); E.finish({}); };
}
