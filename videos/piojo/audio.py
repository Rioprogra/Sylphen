# Música dramática original + efectos, sincronizados con la narración (out/timeline.json).
# Exporta out/music.wav y out/sfx.wav; mix.sh los mezcla con out/voice.wav.
# Usa mgaudio de mg-styles-15 (MIT): MGAUDIO=/ruta/mg-styles-15/lib/audio
import json, os, sys
import numpy as np
sys.path.insert(0, os.environ.get('MGAUDIO', 'mg-styles-15/lib/audio'))
import mgaudio as mg
from mgaudio import sfx, synth, drums
from mgaudio import filters as F
from mgaudio.core import SR, Sound
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out')
TL = json.load(open(os.path.join(OUT, 'timeline.json'))); SEG = {s['key']: s for s in TL['segs']}; DUR = TL['dur']
def W(key, match, nth=0):
    ws = [w for w in SEG[key]['words'] if w['w'].lower().startswith(match.lower())]
    return ws[min(nth, len(ws) - 1)]['t'] if ws else SEG[key]['start']
ST = lambda k: SEG[k]['start']

# ---------- afición (ruido filtrado con oleaje) ----------
def crowd(dur, level=1.0, seed=1, swell=(0.3, 1.0), lo=250, hi=2600):
    n = int(dur * SR); r = np.random.default_rng(seed)
    x = r.standard_normal((2, n))
    y = F.bpf(x, lo, hi)
    t = np.arange(n) / SR
    mod = 1 + .25 * np.sin(2 * np.pi * .7 * t + r.random() * 6) + .15 * np.sin(2 * np.pi * 1.9 * t)
    env = np.interp(t, [0, swell[0], dur - swell[1], dur], [0, 1, 1, 0])
    return Sound((y * mod * env * level).astype(np.float32))
def roar(dur=3.2, seed=2):   # grito de gol
    n = int(dur * SR); t = np.arange(n) / SR; r = np.random.default_rng(seed)
    x = F.bpf(r.standard_normal((2, n)), 300, 3500) + .5 * F.bpf(r.standard_normal((2, n)), 120, 600)
    env = np.minimum(1, t / .12) * np.exp(-np.maximum(0, t - .9) / 1.4)
    return Sound((x * env).astype(np.float32))
def groan(dur=2.4, seed=3):  # lamento de la afición
    n = int(dur * SR); t = np.arange(n) / SR; r = np.random.default_rng(seed)
    x = r.standard_normal((2, n)); y = np.zeros_like(x)
    for lo, hi, g in [(180, 700, 1.0), (500, 1400, .5)]: y += F.bpf(x, lo, hi) * g
    env = np.minimum(1, t / .08) * np.exp(-t / .9)
    tone = sum(np.sin(2 * np.pi * np.cumsum(f * (1 - .25 * t / dur)) / SR) for f in (220, 262, 330)) * .05
    return Sound(((y + tone) * env).astype(np.float32))
def whistle(dur=.9):
    n = int(dur * SR); t = np.arange(n) / SR
    f = 2900 + 120 * np.sign(np.sin(2 * np.pi * 26 * t))
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, t / .02) * np.minimum(1, (dur - t) / .05) * .3
    return Sound(np.stack([y, y]).astype(np.float32))

# ================= MÚSICA =================
m = mg.Mix(duration=DUR, bpm=90)
pad = m.track('pad', level=-22, sends={'hall': -6}); low = m.track('low', level=-20, sends={'hall': -12})
str_ = m.track('str', level=-24, sends={'hall': -6}); drum = m.track('drum', level=-18, sends={'room': -10})
hits = m.track('hits', level=-16, sends={'hall': -10})
BEAT = 60 / 90
Dm, Bb, F_, C, Gm, A = ['D3', 'F3', 'A3'], ['A#2', 'D3', 'F3'], ['F3', 'A3', 'C4'], ['C3', 'E3', 'G3'], ['G2', 'A#2', 'D3'], ['A2', 'C#3', 'E3']
def chords(seq, t0, t1, kind='dark', track=pad, vel=.6):
    L = (t1 - t0) / len(seq)
    for i, ch in enumerate(seq): track.add(synth.pad(ch, L + .4, vel, kind), t0 + i * L)
# gancho: dron oscuro
chords([Dm], 0, ST('mund') - .1, 'dark'); low.add(synth.bass('D1', ST('mund'), .7, 'analog'), 0)
# mundial: épico ascendente
t0, t1 = ST('mund') - .15, ST('final') - .1
chords([Dm, Bb, F_, C], t0, t1, 'strings', str_, .55); chords([Dm, Bb, F_, C], t0, t1, 'warm', pad, .5)
b = t0
while b < t1 - .1: drum.add(drums.taiko('taiko', .8), b); drum.add(drums.taiko('taiko', .45), b + BEAT * 1.5); b += BEAT * 2
# final: tensión
t0, t1 = ST('final') - .1, ST('vta1') - .15
chords([Gm, A], t0, t1, 'dark'); low.add(synth.bass('G1', t1 - t0, .7, 'analog'), t0)
# vuelta: ritmo
t0, t1 = ST('vta1') - .15, ST('vta2') - .1
chords([Dm, C, Bb, A], t0, t1, 'strings', str_, .5)
b = t0
while b < t1 - .1:
    for k, v in ((0, .9), (.75, .5), (1.5, .7)): drum.add(drums.taiko('taiko', v), b + k * BEAT)
    drum.add(drums.tom('low', .6), b + BEAT * 1.75); b += BEAT * 2
# 92': dron + latido
t0, t1 = ST('vta2') - .1, ST('gol1') - .15
chords([Dm, Dm], t0, t1, 'dark', pad, .7); low.add(synth.bass('D1', t1 - t0, .8, 'analog'), t0)
# tiempo extra: acelera hacia el gol
t0, t1 = ST('gol1') - .15, ST('gol2')
chords([Bb, C, A], t0, t1, 'strings', str_, .55)
b, step = t0, BEAT
while b < t1 - .05: drum.add(drums.taiko('taiko', .55 + .4 * (b - t0) / (t1 - t0)), b); step = max(.12, step * .9); b += step
# gol: acorde mayor triunfal
t0 = ST('gol2'); chords([['F3', 'A3', 'C4', 'F4']], t0, ST('pen1') - .2, 'strings', str_, .8); chords([['F2', 'C3', 'F3', 'A3']], t0, ST('pen1') - .2, 'warm', pad, .7)
for k in range(4): drum.add(drums.taiko('taiko', 1.0), t0 + k * BEAT)
# penales: casi silencio, dron grave
t0, t1 = ST('pen1') - .2, W('pen2', 'falla')
low.add(synth.pad(['D2', 'A2'], t1 - t0 + .3, .5, 'dark'), t0)
# derrota: cuerdas tristes
t0, t1 = W('pen2', 'falla') + .6, ST('poema') - .1
chords([Dm, Bb, Gm, A], t0, t1, 'strings', str_, .55); chords([Dm, Bb, Gm, A], t0, t1, 'warm', pad, .45)
# parte poética: cuerdas cálidas que se van abriendo (Fa mayor)
t0, t1 = ST('poema') - .1, ST('cta') - .1
seq = [F_, C, Dm, Bb, F_, C, Bb, ['C3', 'F3', 'A3']]
chords(seq, t0, t1, 'strings', str_, .5); chords(seq, t0, t1, 'warm', pad, .4)
L = (t1 - t0) / len(seq)
for i, nt in enumerate(['F1', 'C2', 'D2', 'A#1', 'F1', 'C2', 'A#1', 'F1']): low.add(synth.bass(nt, L, .5, 'analog'), t0 + i * L)
# cierre: acorde mayor que se queda
t0 = ST('cta') - .1; chords([['F2', 'C3', 'F3', 'A3', 'C4']], t0, DUR - .3, 'strings', str_, .55); chords([['F2', 'A2', 'C3']], t0, DUR - .3, 'warm', pad, .5)
for k in ('pad', 'str'): m[k].duck(by='drum', depth=2.5, release=.2)
m.export(os.path.join(OUT, 'music.wav'), lufs=-16, tp=-1.5)

# ================= EFECTOS =================
x = mg.Mix(duration=DUR, bpm=90)
fx = x.track('fx', level=-14, sends={'hall': -12}); amb = x.track('amb', level=-24)
fx.add(sfx.impact('trailer', 1.0), .55)
fx.add(sfx.riser(1.6, 'hybrid', 'D3'), W('hook', 'quitó')); fx.add(sfx.impact('cinematic', 1.0), W('hook', 'quitó')); fx.add(sfx.glitch(.3), W('hook', 'quitó') + .02)
for w, n in (('titular', 0), ('tres', 0), ('Récord', 0)): fx.add(sfx.text_hit('slam'), W('mund', w, n))
fx.add(sfx.whoosh(.7), ST('final') - .2); fx.add(sfx.impact('punch', .9), ST('final') + .3); fx.add(sfx.text_hit('slam'), W('final', 'su'))
fx.add(sfx.impact('thud', 1.0), W('final', 'En') - .1)
fx.add(sfx.whoosh(.7), ST('vta1') - .3); amb.add(crowd(ST('vta2') - ST('vta1') + .3, .6, 4), ST('vta1') - .15)
fx.add(roar(2.6, 5), W('vta1', 'Chivas'), gain=-4); fx.add(whistle(.6), W('vta1', 'Chivas') - .5, gain=-10)
fx.add(sfx.impact('punch', 1.0), W('vta1', 'Gudiño') + .1)
# 92: reloj y latido
t = ST('vta2'); 
while t < W('vta2', 'Paradela') - .2: fx.add(sfx.tick('clock'), t, gain=-2); t += .5
fx.add(sfx.heartbeat(96, 3), ST('vta2') + .2)
fx.add(sfx.riser(2.2, 'hybrid', 'A2'), W('vta2', 'Paradela'))
fx.add(sfx.impact('trailer', 1.0), W('vta2', 'Paradela')); fx.add(sfx.sub_drop(1.4), W('vta2', 'Paradela')); fx.add(groan(2.4, 6), W('vta2', 'Paradela') + .2, gain=-4)
fx.add(sfx.downlifter(1.8, 'A2'), W('vta2', 'La'))
# tiempo extra
fx.add(sfx.whoosh(.8), ST('gol1') - .3); fx.add(sfx.text_hit('slam'), W('gol1', 'Minuto'))
amb.add(crowd(ST('gol2') - ST('gol1') + .5, .5, 7), ST('gol1') - .2)
fx.add(sfx.riser(2.6, 'hybrid', 'F3', 1.2), ST('gol2'))
# GOL
fx.add(sfx.impact('trailer', 1.2), ST('gol2')); fx.add(drums.crash(1.0), ST('gol2')); fx.add(roar(3.6, 8), ST('gol2'), gain=-3)
amb.add(crowd(3.4, .6, 9), ST('gol2') + .3)
fx.add(sfx.text_hit('slam'), W('gol2', 'Tres'))
# penales
fx.add(sfx.whoosh(.8, direction=-1), ST('pen1') - .3); fx.add(sfx.impact('cinematic', .8), ST('pen1'))
amb.add(crowd(W('pen2', 'falla') - ST('pen1') + .2, .35, 10, lo=180, hi=900), ST('pen1') - .1)
fx.add(sfx.heartbeat(78, 6), W('pen1', 'Uno') + .3, gain=2)
fx.add(sfx.text_hit('pop'), W('pen1', 'Uno') + .05, gain=-6); fx.add(sfx.text_hit('pop'), W('pen1', 'Uno') + .4, gain=-6)
fx.add(whistle(.5), W('pen2', 'Y') - .35, gain=-8)
fx.add(drums.kick('punchy', .9), W('pen2', 'Y') + .1); fx.add(sfx.whoosh(.4), W('pen2', 'Y') + .12)
fx.add(sfx.impact('trailer', 1.1), W('pen2', 'falla')); fx.add(sfx.glitch(.35), W('pen2', 'falla')); fx.add(groan(3.0, 11), W('pen2', 'falla') + .1)
# Cruz Azul campeón (afición lejana) y foto final
amb.add(crowd(5.5, .7, 12, swell=(1.0, 2.0)), W('fin', 'Su') - .6)
for i in range(5): fx.add(sfx.text_hit('pop'), ST('fin') + i * (W('fin', 'Cinco') - ST('fin')) / 6, gain=-10)
fx.add(sfx.impact('cinematic', .9), W('fin', 'Cinco')); fx.add(sfx.shutter('dslr'), W('fin', 'Su') - .2)
fx.add(sfx.whoosh(1.0), W('fin', 'Y') - .3)
fx.add(sfx.impact('soft', .8), ST('cta')); fx.add(sfx.swish(.3), W('cta', 'Para') + .1); fx.add(sfx.shimmer_hit('A5'), W('cta', 'siempre'))
for w in ('Toda', 'y', 'Pero', 'Los'): fx.add(sfx.whoosh(.9, peak=.4), W('poema', w) - .2, gain=-8)
x.export(os.path.join(OUT, 'sfx.wav'), lufs=-18, tp=-1.5)
print('ok')
