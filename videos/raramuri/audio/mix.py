# Mezcla de cada parte: voz en sus tiempos (timeline.json) + música (baja ~8 dB bajo la voz) + ambiente -> out/mix_p{N}.wav
# y subtítulos out/subtitulos_p{N}.srt
import os, json, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); OUT = os.path.join(ROOT, 'out')
TL = json.load(open(os.path.join(ROOT, 'timeline.json'))); VZ = json.load(open(os.path.join(HERE, 'voz', 'voz.json')))
SR = 48000; N = int(TL['dur'] * SR)
def srt_t(s): ms = int(round(s * 1000)); return f'{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}'
for p in (1, 2, 3):
    key = f'p{p}'; voice = np.zeros(N, np.float32); subs = []
    for i, (t0, m) in enumerate(zip(TL['voice'][key], VZ[key])):
        x, _ = sf.read(os.path.join(HERE, 'voz', m['key'] + '.wav'), dtype='float32'); i0 = int(t0 * SR); voice[i0:i0 + len(x)] += x[: N - i0]
        subs.append((t0, t0 + m['dur'], m['text']))
    # ducking envelope: 1 where the voice speaks (smoothed), 0 elsewhere
    e = np.zeros(N, np.float32)
    for a, b, _ in subs: e[int((a - .35) * SR): int((b + .5) * SR)] = 1
    k = int(.4 * SR); c = np.cumsum(np.concatenate([np.zeros(k // 2 + 1), e, np.zeros(k)])); e = ((c[k:k + N] - c[:N]) / k).astype(np.float32)
    duck = 10 ** (-8.5 * e / 20)
    mus, _ = sf.read(os.path.join(HERE, f'music_p{p}.wav'), dtype='float32'); amb, _ = sf.read(os.path.join(HERE, f'amb_p{p}.wav'), dtype='float32')
    v = voice / max(1e-6, np.abs(voice).max()) * .9
    mix = np.stack([v, v], 1) * .95 + mus[:N] * duck[:, None] * .42 + amb[:N] * (duck[:, None] ** .5) * .3
    mix /= max(1., np.abs(mix).max() / .97)
    sf.write(os.path.join(OUT, f'mix_p{p}.wav'), mix, SR, subtype='PCM_24')
    with open(os.path.join(OUT, f'subtitulos_p{p}.srt'), 'w', encoding='utf-8') as f:
        for j, (a, b, tx) in enumerate(subs, 1): f.write(f'{j}\n{srt_t(a)} --> {srt_t(b)}\n{tx}\n\n')
    print(key, 'ok')
