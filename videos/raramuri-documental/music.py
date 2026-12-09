# Música original (violín, guitarra, tambor, sonajas, flauta, chelos) + ambiente y foley, sincronizados con timeline.json.
# Muestras CC0 (VSCO 2 CE, VCSL, FreePats) mediante el sampler de lemo-opuscar (MIT): LEMO=/ruta/lemo-opuscar python3 music.py
# Salida: out/music.wav, out/amb.wav (180 s, 48 kHz, estéreo)
import os, sys, json, numpy as np, soundfile as sf
LEMO = os.environ.get('LEMO', '/tmp/lemo-opuscar'); sys.path.insert(0, LEMO); os.environ.setdefault('LEMO_FETCH', '0')
from core.audio import sampler as S
from core.audio.sfx import SR, add, noise, bp, lp, hp, norm, t_, env_exp, limit
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out'); os.makedirs(OUT, exist_ok=True)
TL = json.load(open(os.path.join(HERE, 'timeline.json'))); DUR = TL['dur']
S.seed(7)
BPM = 72; B = 60 / BPM; BAR = 4 * B          # 18 compases = 60 s exactos por parte
CH = {'Dm': (['D3', 'A3', 'D4', 'F4'], 'D2'), 'C': (['C3', 'G3', 'C4', 'E4'], 'C2'), 'G': (['G2', 'D3', 'G3', 'B3'], 'G1'),
      'F': (['F2', 'C3', 'F3', 'A3'], 'F1'), 'Am': (['A2', 'E3', 'A3', 'C4'], 'A1'), 'Bb': (['Bb2', 'F3', 'Bb3', 'D4'], 'Bb1')}
PROG = ['Dm', 'C', 'G', 'Dm', 'Dm', 'F', 'C', 'Dm', 'F', 'C', 'Am', 'Dm', 'Dm', 'C', 'G', 'Dm', 'F', 'Dm']
# frases del violín: (tiempo en pulsos, nota, duración en pulsos)
PH_A = [(0, 'D5', 2), (2, 'E5', 1), (3, 'F5', 1), (4, 'E5', 2), (6, 'C5', 2), (8, 'D5', 1.5), (9.5, 'C5', .5), (10, 'A4', 2), (12, 'D5', 4)]
PH_B = [(0, 'F5', 1), (1, 'G5', 1), (2, 'A5', 2), (4, 'G5', 1), (5, 'F5', 1), (6, 'E5', 2), (8, 'F5', 1), (9, 'E5', 1), (10, 'D5', 1), (11, 'C5', 1), (12, 'D5', 4)]
PH_C = [(0, 'A4', 3), (3, 'C5', 1), (4, 'D5', 4), (8, 'F5', 2), (10, 'E5', 2), (12, 'D5', 4)]
DANCE = [(i * .5, n, .5) for i, n in enumerate('A4 D5 E5 F5 E5 D5 C5 D5 A4 D5 E5 F5 G5 F5 E5 D5 F5 E5 D5 C5 A4 C5 D5 E5 D5 C5 A4 C5 D5 D5 D5 D5'.split())]
ev, amb = [], np.zeros((int(DUR * SR) + SR, 2), np.float32)

def guitar(t0, bars, vel=.5, start=0):
    for b in range(bars):
        name = PROG[(start + b) % len(PROG)]; notes, root = CH[name]; t = t0 + b * BAR
        pat = [notes[0], notes[1], notes[2], notes[3], notes[2], notes[1], notes[2], notes[3]]
        for k, n in enumerate(pat): ev.append((t + k * B / 2, 'guitar_nylon', n, B * 1.2, vel * (1 if k % 4 == 0 else .75), -.25))
def drone(t0, bars, vel=.35, start=0):
    for b in range(0, bars, 2):
        name = PROG[(start + b) % len(PROG)]; notes, root = CH[name]
        ev.append(dict(t=t0 + b * BAR, inst='cellos', pitch=notes[0], dur=BAR * 2 + .3, vel=vel, pan=.1, attack=.8))
def phrase(t0, ph, inst='violin', vel=.5, pan=.2):
    for b, n, d in ph: ev.append(dict(t=t0 + b * B, inst=inst, pitch=n, dur=d * B * .98, vel=vel, pan=pan, attack=.06))
def drum(t0, bars, vel=.4, pattern=(0, 2), var='large'):
    for b in range(bars):
        for k in pattern: ev.append((t0 + b * BAR + k * B, 'frame_drum', var, None, vel * (1 if k == 0 else .7), 0))
def rattle(t0, bars, vel=.25):
    for b in range(bars):
        for k in range(8): ev.append((t0 + b * BAR + k * B / 2, 'shaker', 'down' if k % 2 == 0 else 'up', None, vel * (1 if k % 2 == 0 else .6), .35))
def end_chord(t, name='Dm', vel=.5, ring=3.5):
    notes, root = CH[name]
    for i, n in enumerate(notes): ev.append((t + i * .06, 'guitar_nylon', n, ring, vel, -.2))
    ev.append(dict(t=t, inst='cellos', pitch=notes[0], dur=ring, vel=.3, pan=.1, attack=.3))

# ---------- Parte 1 (0–60): ubicación y habitantes ----------
P = 0
guitar(P, 17, .42); drone(P, 16, .3)
phrase(P + 4 * BAR, PH_C, vel=.34)                          # bajo la voz, suave
drum(P + 6 * BAR, 10, .22, (0,))
phrase(P + 11 * BAR, PH_A, vel=.36)                         # tema 2, bajo la voz
phrase(P + 15 * BAR, PH_B[:-1] + [(12, 'D5', 3)], vel=.5)   # aérea final: el tema se abre
rattle(P + 15 * BAR, 2, .14)
end_chord(P + 17 * BAR, 'Dm', .45, 3.0)
# ---------- Parte 2 (60–120): formas de vida y tradiciones ----------
P = 60
guitar(P, 8, .46, 4); drone(P, 8, .3, 4); drum(P + 2 * BAR, 6, .2, (0, 2))
phrase(P + 4 * BAR, PH_A, vel=.36)
# fiesta (≈ 88 s → compás 8.4): danza con tambor y sonajas
F0 = P + 8 * BAR
guitar(F0, 3, .5, 8); drum(F0, 3, .5, (0, 1, 2, 3)); rattle(F0, 3, .3)
phrase(F0 + BAR, DANCE[:16], vel=.55); phrase(F0 + 2 * BAR, DANCE[16:], vel=.55)
# vestimenta y tejer: calma
guitar(P + 11 * BAR, 4, .4, 11); drone(P + 11 * BAR, 4, .28, 11)
phrase(P + 12 * BAR, PH_C, inst='recorder', vel=.3, pan=-.1)
# celebración nocturna y la sierra
guitar(P + 15 * BAR, 2, .46, 15); drum(P + 15 * BAR, 2, .3, (0, 2)); rattle(P + 15 * BAR, 2, .16)
phrase(P + 15 * BAR, PH_B[:-1] + [(12, 'D5', 3)], vel=.48)
end_chord(P + 17 * BAR, 'Dm', .45, 3.0)
# ---------- Parte 3 (120–180): cosmovisión y cierre ----------
P = 120
drone(P, 12, .32); guitar(P + 2 * BAR, 10, .38, 2)
phrase(P + 1 * BAR, PH_C, inst='recorder', vel=.32, pan=-.15)
drum(P + 5 * BAR, 4, .32, (0, 2)); rattle(P + 5 * BAR, 4, .14)          # ceremonia
phrase(P + 9 * BAR, PH_A, vel=.36)
guitar(P + 12 * BAR, 4, .42, 12); drone(P + 12 * BAR, 4, .34, 12)
phrase(P + 12 * BAR, PH_B, vel=.5)                                       # gran aérea al atardecer
phrase(P + 14 * BAR + 2 * B, PH_C[-3:], inst='recorder', vel=.28, pan=-.2)
end_chord(P + 16 * BAR, 'Dm', .42, 6.5)
ev.append(dict(t=P + 16 * BAR, inst='violin', pitch='A4', dur=5.5, vel=.32, pan=.2, attack=.4))

mus = S.render(ev, dur=DUR + 1)
mus = S.room(mus, size=.55, mix=.22)
# cada parte termina limpia: fundido corto antes de cada corte
for a, b in TL['parts']:
    i0, i1 = int((b - .8) * SR), int(b * SR); mus[i0:i1] *= np.linspace(1, 0, i1 - i0)[:, None] ** 2; mus[i1:i1 + int(.02 * SR)] *= np.linspace(0, 1, int(.02 * SR))[:, None]
mus = mus[:int(DUR * SR)]
sf.write(os.path.join(OUT, 'music.wav'), mus.astype(np.float32), SR, subtype='PCM_24')

# ---------- ambiente y foley ----------
def bed(kind, d):
    n = noise(d)
    if kind == 'wind': x = lp(n, 500) * (.6 + .4 * np.sin(2 * np.pi * .07 * t_(d) + 1)) ; return norm(x) * .5
    if kind == 'river': return norm(bp(n, 300, 2500) * (.8 + .2 * np.sin(2 * np.pi * .3 * t_(d)))) * .35
    if kind == 'night': x = np.zeros(len(n))                                         # grillos
    if kind == 'night':
        for k in range(int(d * 3)):
            s = int(np.random.default_rng(k).uniform(0, d - .2) * SR); tt = t_(.12); ch = np.sin(2 * np.pi * 4400 * tt) * (np.sin(2 * np.pi * 45 * tt) > 0) * np.hanning(len(tt)); x[s:s + len(ch)] += ch * .25
        return x + lp(n, 300) * .1
def chirp(t0, rng):
    d = rng.uniform(.08, .16); tt = t_(d); f = rng.uniform(2800, 4200)
    return np.sin(2 * np.pi * (f + 1800 * np.sin(np.pi * tt / d)) * tt) * np.hanning(len(tt)) * .35
def crackle(d, rng):
    x = np.zeros(int(round(d * SR)))
    for k in range(int(d * 14)):
        s = int(rng.uniform(0, d - .02) * SR); c = hp(noise(.012), 1500) * env_exp(.012, .002) * rng.uniform(.2, 1); x[s:s + len(c)] += c
    return x + lp(noise(d), 200) * .15
def brush(d=.9):
    tt = t_(d); n = noise(d); return norm(bp(n, 1500, 6000) * np.sin(np.pi * tt / d) ** 2 * (1 + .3 * np.sin(2 * np.pi * 11 * tt))) * .3
BEDS = {'aerialA': ['wind'], 'map': [], 'canyon': ['wind', 'river'], 'pueblo': ['wind'], 'aerialB': ['wind'], 'milpa': ['wind'], 'objetos': [], 'cabras': ['wind'],
        'fiesta': ['night'], 'ropa': [], 'tejer': [], 'fiestaB': ['night'], 'cosmos': ['wind', 'river'], 'ceremonia': ['night'], 'familias': ['wind'], 'aerialC': ['wind']}
BIRDS = {'aerialA', 'canyon', 'pueblo', 'aerialB', 'milpa', 'cabras', 'cosmos', 'familias', 'tejer'}
FIRE = {'fiesta', 'fiestaB', 'ceremonia'}
rng = np.random.default_rng(11)
for sc in TL['scenes']:
    t0, t1 = sc['t0'], sc['t1']; d = t1 - t0
    tt = t_(d); env = np.minimum(1, np.minimum(tt / 1.2, (d - tt) / 1.2)).clip(0, 1)
    for k in BEDS[sc['id']]:
        x = bed(k, d)[:len(env)]; add(amb, (x * env).astype(np.float32), t0, .5 if k != 'night' else .35, rng.uniform(-.3, .3))
    if sc['id'] in BIRDS:
        for _ in range(int(d / 2.5)):
            tb = rng.uniform(t0 + .5, t1 - .5)
            for j in range(rng.integers(1, 4)): add(amb, chirp(tb, rng).astype(np.float32), tb + j * .14, .25, rng.uniform(-.7, .7))
    if sc['id'] in FIRE: add(amb, (crackle(d, rng) * env).astype(np.float32), t0, .5, 0)
    if sc['in'] != 'none': add(amb, brush(1.0).astype(np.float32), t0 + .1, .6, rng.uniform(-.4, .4))
# las partes también cortan limpio en el ambiente
for a, b in TL['parts']:
    i0, i1 = int((b - .8) * SR), int(b * SR); amb[i0:i1] *= np.linspace(1, 0, i1 - i0)[:, None]
sf.write(os.path.join(OUT, 'amb.wav'), amb[:int(DUR * SR)], SR, subtype='PCM_24')
print('instrumentos:', sorted({(e['inst'] if isinstance(e, dict) else e[1]) for e in ev}))
