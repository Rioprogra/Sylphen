# Navijuegos soundtrack: original festive pop bed (C major, 120 BPM, I-vi-IV-V) + SFX locked to the picture cues.
# Uses mgaudio from mg-styles-15 (MIT): set MGAUDIO=/path/to/mg-styles-15/lib/audio
import os, sys
sys.path.insert(0, os.environ.get('MGAUDIO', 'mg-styles-15/lib/audio'))
import mgaudio as mg
from mgaudio import sfx, synth, drums, samples, fm

T_G, G_LEN = 9.5, 15.0
T_OUT = T_G + 5 * G_LEN
DUR = T_OUT + 8.5
STEP_T, TIP_T = [2.3, 5.2, 8.1], 11.0
BEAT = 0.5
m = mg.Mix(duration=DUR, bpm=120)

PROG = [('C', ['C4', 'E4', 'G4'], 'C2'), ('Am', ['A3', 'C4', 'E4'], 'A1'), ('F', ['F3', 'A3', 'C4'], 'F1'), ('G', ['G3', 'B3', 'D4'], 'G1')]
ARP = {'C': ['C5', 'E5', 'G5', 'C6'], 'Am': ['A4', 'C5', 'E5', 'A5'], 'F': ['F5', 'A5', 'C6', 'F6'], 'G': ['G5', 'B5', 'D6', 'G6']}
try:
    GL = samples.inst('glock'); glock = lambda n, d=.5, v=.7: GL.play(n, dur=d, vel=v)
except Exception:
    glock = lambda n, d=.5, v=.7: fm.bell(n, d, v, 'glock')

pad = m.track('pad', level=-27, sends={'hall': -8})
bass = m.track('bass', level=-22)
arp = m.track('arp', level=-24, sends={'plate': -14, 'delay': -20})
kick = m.track('kick', level=-21); clap = m.track('clap', level=-27, sends={'room': -12})
bells = m.track('bells', level=-29, pan=.2)   # sleigh-bell shaker
mel = m.track('melody', level=-21, sends={'plate': -10})

bar = 2.0
nbars = int(DUR // bar) + 1
for b in range(nbars):
    t0 = b * bar
    if t0 >= DUR - .5: break
    name, ch, root = PROG[b % 4]
    last = t0 >= T_OUT + 4.0
    pad.add(synth.pad(ch, 2.1 if not last else 4.5, .55, 'warm'), t0)
    if last:
        break
    for k, bt in enumerate([0, 1, 1.5, 2, 3, 3.5]):
        bass.add(synth.bass(root, .4, .8 if k in (0, 3) else .55, 'pluck'), t0 + bt * BEAT)
    for k in range(8):
        n = ARP[name][[0, 1, 2, 3, 2, 1, 2, 1][k]]
        arp.add(glock(n, .4, .55 if k % 2 else .7), t0 + k * BEAT / 2)
    busy = T_G - 1 <= t0 < T_OUT
    for bt in (0, 2):
        kick.add(drums.kick('punchy' if busy else 'soft'), t0 + bt * BEAT)
    if t0 >= 1.5:
        for bt in (1, 3):
            clap.add(drums.clap('snap'), t0 + bt * BEAT)
    for k in range(8):
        bells.add(drums.shaker(.9 if k % 2 == 0 else .5), t0 + k * BEAT / 2)
for k in ('pad', 'arp', 'bass'):
    m[k].duck(by='kick', depth=4, release=.16)

# original glock melody for intro and outro (2 phrases of 4 bars)
PHR = [('E5', 0, 1), ('G5', 1, .5), ('A5', 1.5, .5), ('G5', 2, 1), ('E5', 3, 1),
       ('A5', 4, 1), ('C6', 5, 1), ('B5', 6, .5), ('A5', 6.5, .5), ('E5', 7, 1),
       ('F5', 8, 1), ('A5', 9, .5), ('C6', 9.5, .5), ('D6', 10, 1), ('C6', 11, 1),
       ('B5', 12, 1), ('D6', 13, 1), ('G6', 14, 2)]
for start in (0.0, T_OUT):
    for n, bt, d in PHR:
        if start + bt * BEAT < DUR - .3: mel.add(glock(n, d * BEAT * 1.5, .85), start + bt * BEAT)
mel.automate('gain', [(0, 0), (7.5, 0), (9.5, -9), (T_OUT - .5, -9), (T_OUT + .5, 0)])
m.group('music').automate('gain', [(0, 0), (T_G, -1.5), (T_OUT, -1.5), (T_OUT + .5, 0)])

# ---------------- SFX ----------------
S = m.sfx
# intro
S(sfx.whoosh(.6, 'air', direction=-1), .55, gain=-6)
S(sfx.boing(1.0), .72)
S(sfx.pop('cork'), 1.6)
for i in range(12):
    S(sfx.pop('bubble', 1.0 + .06 * i), 2.0 + ((i // 4) + (i % 4)) * .09 + .1, gain=-9)
S(sfx.sticker_slap(), 3.42)
for k, i in enumerate([0, 2, 5, 7, 10]):
    S(sfx.ding(['C6', 'E6', 'G6', 'C7', 'E7'][k]), 4.85 + i * .07, gain=-6)
S(sfx.stamp('rubber'), 5.7)
S(sfx.whoosh(1.1, 'swoosh'), 8.3)
# game scenes
for g in range(5):
    s = T_G + g * G_LEN
    S(sfx.transition(.8, 'whoosh_hit'), s + .4, gain=-2)
    S(sfx.pop('soft', 1.2), s + .75, gain=-4)
    for k in range(3): S(sfx.pop('mouth', .9 + .15 * k), s + 1.38 + k * .14, gain=-8)
    for k, a in enumerate(STEP_T):
        S(sfx.swish(.28), s + a + .1, gain=-6)
        S(sfx.ding(['E6', 'G6', 'C7'][k]), s + a + .2, gain=-8)
    S(sfx.chime(('C6', 'E6', 'G6', 'C7')), s + TIP_T + .15, gain=-5)
s = T_G                      # 1 mímica
S(sfx.boing(1.3), s + 4.9); S(sfx.pop('bubble'), s + 5.5); S(sfx.pop('cork'), s + 8.2, gain=-4)
for k in range(10): S(sfx.tick('clock'), s + 8.6 + k * .5, gain=-12)
s = T_G + G_LEN              # 2 regalo ladrón
for k in range(3): S(sfx.pop('mouth', 1 + .2 * k), s + 2.45 + k * .15, gain=-6)
for k, ts in enumerate([6.0, 7.9, 9.8]):
    S(sfx.whoosh(.7, 'swish'), s + ts + .35, gain=-3)
    if k < 2: S(sfx.stamp('rubber'), s + ts + .72, gain=-2)
S(sfx.coin(), s + 10.75, gain=-3)
s = T_G + 2 * G_LEN          # 3 dibuja
S(sfx.pen('marker', 6.0), s + 2.4, gain=-6)
S(sfx.pop('bubble'), s + 5.5)
for k in range(4): S(sfx.bubble(.8 + .1 * k), s + 8.45 + k * .12, gain=-8)
S(sfx.chime(('G5', 'C6', 'E6')), s + 9.3); S(sfx.ding('C7'), s + 9.6, gain=-4)
s = T_G + 3 * G_LEN          # 4 tararea
for k in range(10): S(sfx.blip(['E5', 'G5', 'A5', 'G5', 'E5', 'C5', 'D5', 'E5', 'G5', 'C6'][k], 'sine'), s + 2.2 + k * .6, gain=-12)
S(sfx.pop('bubble'), s + 5.5); S(sfx.pop('soft'), s + 8.6); S(sfx.coin(), s + 9.1, gain=-2)
s = T_G + 4 * G_LEN          # 5 dos verdades
for k in range(3): S(sfx.paper('flip'), s + 2.3 + k * .25, gain=-5)
S(sfx.pop('soft'), s + 4.1, gain=-4)
for k in range(4): S(sfx.blip(['C6', 'E6', 'G6', 'C7'][k], 'tri'), s + 8.7 + k * .3, gain=-8)
S(sfx.ding('G6'), s + 10.5, gain=-5); S(sfx.swish(.3), s + 10.8); S(sfx.ui('error'), s + 11.0, gain=-3)
s = T_OUT                    # outro
S(sfx.transition(.9, 'whoosh_hit'), s + .4)
for k in range(3): S(sfx.pop('mouth', .8 + .2 * k), s + .7 + k * .16, gain=-5)
S(sfx.shimmer_hit('E5'), s + 2.0); S(sfx.magic(1.2, 'C'), s + 3.7, gain=-3)

res = m.export(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out', 'audio.wav'), lufs=-14, tp=-1)
print({k: res[k] for k in list(res)[:12]} if isinstance(res, dict) else res)
