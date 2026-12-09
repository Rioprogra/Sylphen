# Música (un mismo tema para las tres partes) + ambiente, con samples CC0 (VSCO 2 CE, FreePats, VCSL) y ruido filtrado.
# Uso: python3 audio/music.py <dir con las carpetas vsco2ce/ freepats/ vcsl/>   -> audio/music_p{1,2,3}.wav, audio/amb_p{1,2,3}.wav
import sys, os, re, glob, json, numpy as np, soundfile as sf
from scipy.signal import resample_poly, butter, sosfilt, fftconvolve
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
LIB = sys.argv[1]; SR = 48000; DUR = 60.0; N = int(DUR * SR)
TL = json.load(open(os.path.join(ROOT, 'timeline.json'))); BPM = TL['bpm']; B = 60 / BPM
rng = np.random.default_rng(7)
PC = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def midi(n): m = re.fullmatch(r'([A-G])(#?)(-?\d)', n); return 12 * (int(m[3]) + 1) + PC[m[1]] + (1 if m[2] else 0)

_cache = {}
def load(path):
    if path not in _cache:
        x, sr = sf.read(path, dtype='float32', always_2d=True); x = x.mean(1)
        _cache[path] = resample_poly(x, 160, 147).astype(np.float32) if sr == 44100 else x
    return _cache[path]
def bank(pattern, rx):
    out = {}
    for f in glob.glob(os.path.join(LIB, pattern)):
        m = re.search(rx, os.path.basename(f))
        if m: out.setdefault(midi(m[1]), []).append(f)
    return out
VLN_P = bank('vsco2ce/Strings/Solo Violin/Arco Vib/*_p.flac', r'_([A-G]#?\d)_'); VLN_F = bank('vsco2ce/Strings/Solo Violin/Arco Vib/*_f.flac', r'_([A-G]#?\d)_')
FLU = bank('vsco2ce/Woodwinds/Flute/susvib/*.flac', r'_([A-G]#?\d)_v')
GTR = bank('freepats/spanish_guitar/samples/*.flac', r'^([A-G]#?\d)\.flac')
DRUM = sorted(glob.glob(os.path.join(LIB, 'vcsl/Membranophones/Struck Membranophones/Frame Drum/HDrumL_Hit_v*')))
DRUM_M = sorted(glob.glob(os.path.join(LIB, 'vcsl/Membranophones/Struck Membranophones/Frame Drum/HDrumL_HitMuted_*')))
SHAK = sorted(glob.glob(os.path.join(LIB, 'vcsl/*/*/Shaker, Small/*')))
assert VLN_P and FLU and GTR and DRUM and SHAK, 'samples not found'

def pitched(b, note, dur, rel=.35):
    m = midi(note); k = min(b, key=lambda q: abs(q - m)); x = load(b[k][rng.integers(len(b[k]))])
    r = 2 ** ((m - k) / 12)
    if abs(r - 1) > 1e-4: x = np.interp(np.arange(0, len(x) - 1, r), np.arange(len(x)), x).astype(np.float32)
    n = min(len(x), int((dur + rel) * SR)); x = x[:n].copy()
    a = int(min(rel, dur) * SR); e = np.ones(n, np.float32)
    if n > int(dur * SR): e[int(dur * SR):] = np.linspace(1, 0, n - int(dur * SR))
    return x * e
def hit(files, i=None): return load(files[rng.integers(len(files))] if i is None else files[i % len(files)])

class Track:
    def __init__(s): s.L = np.zeros(N + SR * 4, np.float32); s.R = np.zeros_like(s.L)
    def add(s, t, x, g=1., pan=0.):
        i = int(t * SR); x = x[: len(s.L) - i] * g
        s.L[i:i + len(x)] += x * np.sqrt((1 - pan) / 2); s.R[i:i + len(x)] += x * np.sqrt((1 + pan) / 2)
    def out(s): return np.stack([s.L[:N], s.R[:N]], 1)

def reverb(st, secs=2.2, wet=.25, seed=3):
    r = np.random.default_rng(seed); n = int(secs * SR); t = np.arange(n) / SR
    ir = np.stack([r.standard_normal(n) * np.exp(-t * 6.9 / secs), r.standard_normal(n) * np.exp(-t * 6.9 / secs)], 1).astype(np.float32)
    ir[:, 0] = sosfilt(butter(2, 5000, 'low', fs=SR, output='sos'), ir[:, 0]); ir[:, 1] = sosfilt(butter(2, 5000, 'low', fs=SR, output='sos'), ir[:, 1])
    ir /= np.sqrt((ir ** 2).sum(0)); w = np.stack([fftconvolve(st[:, c], ir[:, c])[: len(st)] for c in range(2)], 1)
    return st * (1 - wet) + w * wet * 1.6

# ---------------------------------------------------------------- the theme (D dorian) and its chords, one bar = 4 beats
A = [('D5', 2), ('E5', 1), ('F5', 1), ('A5', 2), ('G5', 1), ('F5', 1), ('E5', 2), ('D5', 1), ('C5', 1), ('D5', 4)]
Bp = [('F5', 2), ('G5', 1), ('A5', 1), ('C6', 2), ('A5', 1), ('G5', 1), ('F5', 1), ('E5', 1), ('D5', 1), ('E5', 1), ('D5', 4)]
CH_A = ['Dm', 'F', 'C', 'Dm']; CH_B = ['F', 'C', 'G', 'Dm']
CHORD = {'Dm': ['D3', 'A3', 'D4', 'F4'], 'F': ['F2', 'C3', 'F3', 'A3'], 'C': ['C3', 'G3', 'C4', 'E4'], 'G': ['G2', 'D3', 'G3', 'B3'], 'Am': ['A2', 'E3', 'A3', 'C4']}

def melody(tr, b, t0, phrase, vel=.5, oct=0, pan=.15, legato=1.05, beat=B):
    t = t0
    for n, d in phrase:
        if oct: n = n[:-1] + str(int(n[-1]) + oct)
        tr.add(t, pitched(b, n, d * beat * legato, rel=.4), vel, pan); t += d * beat
    return t
def guitar(tr, t0, t1, prog, vel=.4, mode='arp', beat=B):
    t, i = t0, 0
    while t < t1 - .01:
        c = CHORD[prog[i % len(prog)]]
        if mode == 'arp':
            for k, n in enumerate([c[0], c[2], c[1], c[3], c[2], c[1], c[3], c[2]]):
                if t + k * beat / 2 < t1: tr.add(t + k * beat / 2, pitched(GTR, n, beat * 1.6, .3), vel * (1 if k % 2 == 0 else .7), -.25)
        else:   # strum: down on every beat, light up-strokes between
            for k in range(8):
                tk = t + k * beat / 2
                if tk >= t1: break
                for j, n in enumerate(c if k % 2 == 0 else c[1:][::-1]): tr.add(tk + j * .012, pitched(GTR, n, beat * .7, .15), vel * (.9 if k % 2 == 0 else .5) * .55, -.3)
        t += 4 * beat; i += 1
def drum(tr, t0, t1, vel=.5, every=4, beat=B, muted=True):
    t, k = t0, 0
    while t < t1 - .01:
        tr.add(t, hit(DRUM if k % every == 0 else (DRUM_M if muted else DRUM)), vel * (1 if k % every == 0 else .55), .1); t += beat; k += 1
def shaker(tr, t0, t1, vel=.25, beat=B):
    t, k = t0, 0
    while t < t1 - .01: tr.add(t, hit(SHAK), vel * (1 if k % 2 == 0 else .6), .35); t += beat / 2; k += 1

def fade(st, a, b, g0, g1):
    i0, i1 = int(a * SR), int(b * SR); e = np.ones(len(st), np.float32)
    e[:i0] = g0; e[i0:i1] = np.linspace(g0, g1, i1 - i0); e[i1:] = g1; return st * e[:, None]

def part1():
    tr = Track(); c = TL['cuts']['p1']; bar = 4 * B
    guitar(tr, .3, 60, CH_A, .32)
    tr.add(1.0, pitched(VLN_P, 'D5', 5.5, 1.2), .35, .15)
    melody(tr, VLN_P, 8.0 + bar * 0, A, .28)
    drum(tr, c[2], c[3] + bar, .35, every=4)
    melody(tr, VLN_P, 26.9, Bp, .42)
    shaker(tr, c[3], c[4], .12)
    t = melody(tr, VLN_F, 50.2, A, .5)
    drum(tr, 50.2, 60, .45)
    return reverb(tr.out(), 2.4, .3)
def part2():
    tr = Track(); c = TL['cuts']['p2']; bar = 4 * B
    guitar(tr, .2, c[3], CH_A, .3)
    melody(tr, VLN_P, 2.4, A, .26); melody(tr, VLN_P, 15.6, Bp, .26, oct=-1)
    # the fiesta: strummed guitar, frame drum on the beat, sonajas (shaker), the violin plays the theme at full voice
    guitar(tr, c[3], c[5], CH_A + CH_B, .5, 'strum')
    drum(tr, c[3], c[5], .55, every=2); shaker(tr, c[3], c[5], .3)
    t = melody(tr, VLN_F, c[3] + .05, A, .55); t = melody(tr, VLN_F, t, Bp, .55); t = melody(tr, VLN_F, t, A, .55, oct=1)
    # the night sierra: everything recedes to one long violin line over a slow guitar
    guitar(tr, c[5], 60, ['Dm', 'C'], .28)
    tr.add(c[5] + .2, pitched(VLN_P, 'A4', 3.0, 1.0), .3, .2); tr.add(c[5] + 3.1, pitched(VLN_P, 'D5', 3.4, 1.4), .3, .2)
    st = reverb(tr.out(), 2.6, .3)
    return fade(st, c[5] - .5, c[5] + 1.5, 1, .8)
def part3():
    tr = Track(); c = TL['cuts']['p3']; bar = 4 * B
    guitar(tr, .3, 56.5, CH_A, .28)
    melody(tr, FLU, 2.2, A, .32, pan=-.1, beat=B * 1.15)
    melody(tr, VLN_P, 12.0, Bp, .28, oct=-1, beat=B * 1.15)
    drum(tr, c[2], c[3], .35, every=4, beat=B * 2)
    melody(tr, FLU, 29.0, A, .3, pan=-.1)
    t = melody(tr, VLN_P, 39.4, A, .36); melody(tr, FLU, 39.4 + 4 * B, [('A5', 2), ('C6', 2), ('A5', 4), ('G5', 2), ('F5', 2), ('A5', 4)], .26, pan=-.2)
    # finale: theme in full, then the last chord rings while the light goes out
    t = melody(tr, VLN_F, 47.7, Bp, .5); drum(tr, 47.7, 56.4, .42)
    for n in CHORD['Dm']: tr.add(56.4, pitched(GTR, n, 3.0, .5), .4, -.25)
    tr.add(56.4, pitched(VLN_P, 'D5', 3.2, .4), .38, .15); tr.add(56.4, pitched(FLU, 'A5', 3.2, .4), .26, -.15)
    st = reverb(tr.out(), 2.8, .32)
    return fade(st, 56.6, 59.9, 1, 0)

# ---------------------------------------------------------------- ambience: wind, river, fire (all filtered noise)
def noise(n, lo, hi, seed): r = np.random.default_rng(seed); x = r.standard_normal(n).astype(np.float32); return sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x).astype(np.float32)
def lfo(n, f, seed, depth=.5): r = np.random.default_rng(seed); t = np.arange(n) / SR; ph = r.random(3) * 6.28; return (1 - depth + depth * (.5 + .5 * (np.sin(2 * np.pi * f * t + ph[0]) * .6 + np.sin(2 * np.pi * f * 2.3 * t + ph[1]) * .4))).astype(np.float32)
def smooth(e, k):
    c = np.cumsum(np.concatenate([np.zeros(k // 2 + 1), e, np.zeros(k)])); return ((c[k:k + len(e)] - c[:len(e)]) / k).astype(np.float32)
def env(a, b, f=.8):
    e = np.zeros(N, np.float32); i0, i1 = int(max(0, a - f) * SR), int(min(DUR, b + f) * SR); e[i0:i1] = 1
    k = int(f * SR); return smooth(e, k)
def wind(seed): return noise(N, 150, 900, seed) * lfo(N, .08, seed, .7) * .9
def river(seed): return noise(N, 600, 5000, seed) * lfo(N, .7, seed, .25) * .45
def fire(seed):
    x = noise(N, 300, 3000, seed) * .1; r = np.random.default_rng(seed)
    for t in np.cumsum(r.exponential(.09, 900)):
        i = int(t * SR)
        if i >= N - 2000: break
        c = r.standard_normal(1200).astype(np.float32) * np.exp(-np.arange(1200) / 120).astype(np.float32) * r.uniform(.2, 1)
        x[i:i + 1200] += sosfilt(butter(2, 1500, 'high', fs=SR, output='sos'), c).astype(np.float32) * .5
    return x
def birds(times, seed):
    x = np.zeros(N, np.float32); r = np.random.default_rng(seed)
    for t0 in times:
        for k in range(r.integers(2, 5)):
            d = .07 + r.random() * .06; n = int(d * SR); tt = np.arange(n) / SR; f0 = 2600 + r.random() * 1600
            ch = np.sin(2 * np.pi * np.cumsum(f0 + 900 * np.sin(np.pi * tt / d)) / SR) * np.sin(np.pi * tt / d) ** 2
            i = int((t0 + k * (.12 + r.random() * .08)) * SR); x[i:i + n] += ch.astype(np.float32) * .12
    return x
def amb(part):
    c = TL['cuts'][f'p{part}']; L = np.zeros(N, np.float32); Rr = np.zeros(N, np.float32)
    def put(sig, e, g, pan=0): nonlocal L, Rr; s = sig * e * g; L += s * np.sqrt((1 - pan) / 2); Rr += s * np.sqrt((1 + pan) / 2)
    if part == 1:
        put(wind(1), env(0, c[1]) + env(c[4], 60), .5, -.2); put(wind(2), env(c[2], c[3]), .45, .2)
        put(river(3), env(c[2], c[3]), .18); put(wind(4), env(c[3], c[4]), .2)
        put(birds([2.5, 5.8, 36.5, 41, 52.5, 56], 5), 1, 1, .3)
    elif part == 2:
        put(wind(11), env(0, c[1]), .25); put(birds([3, 7.5, 11.5], 12), 1, 1, -.3)
        put(fire(13), env(c[2], c[3]), .55, .1); put(fire(14), env(c[4], c[5]), .6)
        put(wind(15), env(c[5], 60), .45)
    else:
        put(river(21), env(0, c[1]), .6, .1); put(birds([1.5, 4.5, 8, 9.5], 22), 1, 1, -.3)
        put(wind(23), env(c[1], c[2]) + env(c[3], c[4]), .35); put(fire(24), env(c[2], c[3]), .6)
        put(birds([40, 43.5], 25), 1, 1, .4); put(wind(26), env(c[5], 60) * np.clip((59.6 - np.arange(N) / SR) / 4, 0, 1), .5)
    return np.stack([L, Rr], 1)

if __name__ == '__main__':
    for p, f in [(1, part1), (2, part2), (3, part3)]:
        m = f(); m /= max(1e-6, np.abs(m).max()) / .8
        sf.write(os.path.join(HERE, f'music_p{p}.wav'), m, SR, subtype='PCM_24')
        a = amb(p); sf.write(os.path.join(HERE, f'amb_p{p}.wav'), a, SR, subtype='PCM_24'); print('part', p, 'ok')
