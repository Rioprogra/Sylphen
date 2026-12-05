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
# gancho
S(sfx.boing(1.2), .05); S(sfx.pop('bubble'), W('hook', 'celular') + .05)
S(sfx.duang(1.1), W('hook', 'Perfecto') + .05, gain=-2)
S(sfx.stamp('rubber'), W('hook', 'así') + .05, gain=2)
# intro: página, sala, líder, tele
S(sfx.transition(.6, 'whoosh_hit'), SEG['intro']['start'] + .2)
S(sfx.sticker_slap(), W('intro', 'gratis') + .05, gain=1)
S(sfx.ui('notify'), W('intro', 'Abres') + .05)
for k in range(7): S(sfx.pop('mouth', .9 + .07 * k), W('intro', 'Abres') + .15 + k * .07, gain=-10)
S(sfx.ui('confirm'), W('intro', 'unes') + .1)
S(sfx.shimmer_hit('E5'), W('intro', 'líder'), gain=-3)
S(sfx.whoosh(.6, 'swoosh'), W('intro', 'Tip') - .1, gain=-3); S(sfx.ding('G6'), W('intro', 'tele') + .1, gain=-3)
# secciones
S(sfx.transition(.6, 'whoosh_hit'), SEG['secc']['start'] + .15)
for w in ('celular', 'equipos', 'contra'): S(sfx.pop('cork', 1.0), W('secc', w) - .1, gain=-2)
S(sfx.ding('C7'), W('secc', 'cinco'), gain=-4)
S(sfx.impact('punch'), W('secc', 'número') + .05, gain=1); S(sfx.duang(1.0), W('secc', 'caos'), gain=-3)
for key in ('g5', 'g4', 'g3', 'g2', 'g1'):
    st = SEG[key]['start']
    S(sfx.transition(.5, 'whoosh_hit'), st, gain=-1)
    S(sfx.text_hit('slam'), st + .12, gain=2)
# 5 timer
for k in range(4): S(sfx.tick('clock'), W('g5', 'Arranca') + k * .5, gain=-6)
S(sfx.ui('close'), W('g5', 'esconde'), gain=-3); S(sfx.click('hard'), W('g5', 'diez'), gain=2); S(sfx.chime(('C6', 'E6', 'G6', 'C7')), W('g5', 'cercano'), gain=-4)
# 4 vasos
for k in range(5): S(sfx.pop('soft', 1 + .1 * k), W('g4', 'esconde') - .25 + k * .1, gain=-8)
S(sfx.paper('slide'), W('g4', 'esconde') + .3, gain=-5)
S(sfx.ding('E6'), W('g4', 'cuántos') + .05, gain=-4); S(sfx.swish(.3), W('g4', 'cuántos') + .9, gain=-4)
S(sfx.ding('G6'), W('g4', 'cuántos') + 1.25, gain=-4); S(sfx.swish(.3), W('g4', 'cuántos') + 1.65, gain=-4)
S(sfx.coin(), W('g4', 'quién') + .05)
# 3 encuesta navideña
S(sfx.pop('bubble'), W('g3', 'Preguntas') - .1, gain=-4)
for k in range(6): S(sfx.pop('soft', 1 + .08 * k), W('g3', 'respuestas') - .15 + k * .09, gain=-9)
for k, d in enumerate((0, .55, .95)): S(sfx.ding(['E6', 'G6', 'C7'][k]), W('g3', 'Esferas') + d + .12, gain=-3)
S(sfx.coin(), W('g3', 'Esferas') + .15, gain=-4)
for k in range(3): S(sfx.ui('error'), W('g3', 'fallan') + k * .28, gain=-3)
S(sfx.whoosh(.6, 'swoosh'), W('g3', 'otro') - .1, gain=-5)
S(sfx.stamp('rubber'), W('g3', 'roba') + .1, gain=1); S(sfx.chime(('C6', 'E6', 'G6', 'C7')), W('g3', 'roba') + .3, gain=-6)
# 2 número en la frente
for k in range(6): S(sfx.tick('hi'), W('g2', 'número', 1) - .2 + k * .07, gain=-10)
S(sfx.ding('E6'), W('g2', 'secreto'), gain=-4); S(sfx.whoosh(.5, 'swish'), W('g2', 'frente', 1) - .3, gain=-4)
S(sfx.pop('bubble'), W('g2', 'Preguntas'), gain=-3); S(sfx.ui('confirm'), W('g2', 'alcohol') + .3, gain=-2)
S(sfx.stamp('rubber'), W('g2', 'adivine') + .15, gain=1)
# 1 impostor
for k in range(4): S(sfx.paper('flip'), W('g1', 'misma') - .1 + k * .1, gain=-6)
S(sfx.sub_drop(), W('g1', 'menos') + .1, gain=-2); S(sfx.hud_alert(), W('g1', 'menos') + .15, gain=-6)
for k in range(4): S(sfx.blip(['C6', 'E6', 'G6', 'C7'][k], 'tri'), W('g1', 'pista') - .1 + k * .22, gain=-8)
for k in range(4): S(sfx.swish(.25), W('g1', 'votan') + .2 + k * .18, gain=-7)
S(sfx.ui('error'), W('g1', 'salva') - .3, gain=-2); S(sfx.stamp('rubber'), W('g1', 'gana'), gain=2)
S(sfx.impact('punch'), W('g1', 'peleas'), gain=0)
# cta
S(sfx.transition(.6, 'whoosh_hit'), SEG['cta']['start'])
S(sfx.pop('bubble'), SEG['cta']['start'] + .2, gain=-3)
S(sfx.stamp('rubber'), W('cta', 'link') + .05, gain=0); S(sfx.shimmer_hit('E5'), W('cta', 'perfil'), gain=-3)
S(sfx.pop('mouth'), W('cta', 'gratis'), gain=-4); S(sfx.pop('mouth', 1.2), W('cta', 'Guarda'), gain=-4)
S(sfx.magic(1.2, 'C'), W('cta', 'mándaselo'), gain=-3)
x.export(os.path.join(OUT, 'sfx.wav'), lufs=-14, tp=-1)
