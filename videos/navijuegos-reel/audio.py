# Música (bed navideño original) + efectos, sincronizados con la narración (out/timeline.json).
# Exporta out/music.wav y out/sfx.wav; mix.sh los mezcla con out/voice.wav.
# Usa mgaudio de mg-styles-15 (MIT): MGAUDIO=/ruta/mg-styles-15/lib/audio
import json, os, sys
sys.path.insert(0, os.environ.get('MGAUDIO', 'mg-styles-15/lib/audio'))
import mgaudio as mg
from mgaudio import sfx, synth, drums, samples, fm
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out')
TL = json.load(open(os.path.join(OUT, 'timeline.json'))); SEG = {s['key']: s for s in TL['segs']}; DUR = TL['dur']
def W(key, match, nth=0):
    ws = [w for w in SEG[key]['words'] if w['w'].lower().startswith(match.lower())]
    return ws[min(nth, len(ws) - 1)]['t'] if ws else SEG[key]['start']

# ---------------- music ----------------
m = mg.Mix(duration=DUR, bpm=124); BEAT = 60 / 124; BAR = 4 * BEAT
PROG = [('C', ['C4', 'E4', 'G4'], 'C2'), ('Am', ['A3', 'C4', 'E4'], 'A1'), ('F', ['F3', 'A3', 'C4'], 'F1'), ('G', ['G3', 'B3', 'D4'], 'G1')]
ARP = {'C': ['C5', 'E5', 'G5', 'C6'], 'Am': ['A4', 'C5', 'E5', 'A5'], 'F': ['F5', 'A5', 'C6', 'F6'], 'G': ['G5', 'B5', 'D6', 'G6']}
try:
    GL = samples.inst('glock'); glock = lambda n, d=.4, v=.7: GL.play(n, dur=d, vel=v)
except Exception:
    glock = lambda n, d=.4, v=.7: fm.bell(n, d, v, 'glock')
pad = m.track('pad', level=-26, sends={'hall': -8}); bass = m.track('bass', level=-20)
arp = m.track('arp', level=-23, sends={'plate': -14}); kick = m.track('kick', level=-19)
clap = m.track('clap', level=-25, sends={'room': -12}); bells = m.track('bells', level=-27, pan=.2)
end = SEG['cta']['end'] + .6
b = 0
while b * BAR < DUR - .3:
    t0 = b * BAR; name, ch, root = PROG[b % 4]
    if t0 >= end:
        pad.add(synth.pad(PROG[0][1], 2.5, .6, 'warm'), t0); arp.add(glock('C6', 1.5, .8), t0); break
    pad.add(synth.pad(ch, BAR + .1, .55, 'warm'), t0)
    for k, bt in enumerate([0, 1, 1.5, 2, 3, 3.5]): bass.add(synth.bass(root, .35, .8 if k in (0, 3) else .55, 'pluck'), t0 + bt * BEAT)
    for k in range(8): arp.add(glock(ARP[name][[0, 1, 2, 3, 2, 1, 2, 1][k]], .35, .55 if k % 2 else .7), t0 + k * BEAT / 2)
    for bt in (0, 1, 2, 3): kick.add(drums.kick('punchy'), t0 + bt * BEAT)   # four-on-the-floor = energía TikTok
    for bt in (1, 3): clap.add(drums.clap('snap'), t0 + bt * BEAT)
    for k in range(8): bells.add(drums.shaker(.9 if k % 2 == 0 else .5), t0 + k * BEAT / 2)
    b += 1
for k in ('pad', 'arp', 'bass'): m[k].duck(by='kick', depth=5, release=.14)
m.export(os.path.join(OUT, 'music.wav'), lufs=-14, tp=-1)

# ---------------- sfx ----------------
x = mg.Mix(duration=DUR, bpm=124); S = x.sfx
S(sfx.boing(1.2), .05); S(sfx.pop('bubble'), W('hook', 'celular') + .05)
S(sfx.stamp('rubber'), W('hook', 'guarda') + .1, gain=2)
S(sfx.transition(.6, 'whoosh_hit'), SEG['intro']['start'] + .2)
S(sfx.sticker_slap(), W('intro', 'cincuenta') + .1, gain=2)
for k in range(5): S(sfx.ding(['C6', 'E6', 'G6', 'C7', 'E7'][k]), W('intro', 'cinco') + .12 + k * .05, gain=-5)
S(sfx.impact('punch'), W('intro', 'Ojo') + .05, gain=1); S(sfx.duang(1.0), W('intro', 'peleas'), gain=-3)
for key in ('g5', 'g4', 'g3', 'g2', 'g1'):
    st = SEG[key]['start']
    S(sfx.transition(.5, 'whoosh_hit'), st, gain=-1)
    S(sfx.text_hit('slam'), st + .12, gain=2)
    S(sfx.pop('soft', 1.1), SEG[key]['words'][3]['t'], gain=-4)
S(sfx.blip('E5', 'sine'), W('g5', 'tararea', 1), gain=-6); S(sfx.coin(), W('g5', 'punto') + .1)
S(sfx.paper('flip'), W('g4', 'Cuentas') + .1, gain=-3); S(sfx.ui('error'), W('g4', 'ganas') + .1, gain=-1)
S(sfx.pen('marker', 2.5), W('g3', 'dibujas'), gain=-5); S(sfx.pop('bubble'), W('g3', 'letras') + .1)
S(sfx.tick('clock'), W('g3', 'segundos') + .1, gain=-3)
S(sfx.boing(1.3), W('g2', 'Actúas'), gain=-2); S(sfx.rimshot_joke(), W('g2', 'precio') + .35, gain=-3)
S(sfx.whoosh(.6, 'swish'), W('g1', 'robas') + .3, gain=-1); S(sfx.whoosh(.6, 'swish'), W('g1', 'tres') + .3, gain=-2)
S(sfx.stamp('rubber'), W('g1', 'peleas') + .2, gain=2)
S(sfx.transition(.6, 'whoosh_hit'), SEG['cta']['start'])
S(sfx.pop('mouth'), W('cta', 'Comenta')); S(sfx.magic(1.2, 'C'), W('cta', 'mándale'), gain=-3)
x.export(os.path.join(OUT, 'sfx.wav'), lufs=-14, tp=-1)
