# Voz en su lugar + mezcla final: voz al frente, música que baja sola bajo la voz, ambiente debajo. -16 LUFS integrados.
import os, json, subprocess, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out')
TL = json.load(open(os.path.join(HERE, 'timeline.json'))); SR = 48000; N = int(TL['dur'] * SR)
v = np.zeros(N, np.float32)
for k, t0 in TL['vo'].items():
    a, _ = sf.read(os.path.join(OUT, 'vo', k + '.wav'), dtype='float32'); i = int(t0 * SR); v[i:i + len(a)] += a[:N - i]
sf.write(os.path.join(OUT, 'voice.wav'), v, SR, subtype='PCM_24')
cmd = ['ffmpeg', '-v', 'error', '-y', '-i', 'voice.wav', '-i', 'music.wav', '-i', 'amb.wav', '-filter_complex',
  '[0:a]acompressor=threshold=-20dB:ratio=3:attack=5:release=120:makeup=3dB,aformat=channel_layouts=stereo,asplit=2[v][sc];'
  '[1:a]volume=-7dB[mu];[mu][sc]sidechaincompress=threshold=0.02:ratio=5:attack=40:release=600[mud];'
  '[2:a]volume=-17dB[am];'
  '[v][mud][am]amix=inputs=3:normalize=0[out]', '-map', '[out]', '-ar', '48000', '-c:a', 'pcm_f32le', 'premix.wav']
subprocess.run(cmd, cwd=OUT, check=True)
# normalización lineal (dos pasos): sin bombeo de ganancia
r = subprocess.run(['ffmpeg', '-hide_banner', '-i', 'premix.wav', '-af', 'ebur128', '-f', 'null', '-'], cwd=OUT, capture_output=True, text=True).stderr
I = float(r.split('Summary:')[1].split('I:')[1].split('LUFS')[0])
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', 'premix.wav', '-af', f'volume={-16 - I:.2f}dB,alimiter=limit=0.84:attack=3:release=60:level=disabled', '-ar', '48000', '-c:a', 'pcm_s24le', 'mix.wav'], cwd=OUT, check=True)
print('premezcla', I, 'LUFS')
print('mix.wav listo')
