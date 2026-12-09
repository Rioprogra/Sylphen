# Narración: voz neuronal es-MX (edge-tts, en línea) -> out/vo/<id>.wav + out/vo/lines.json con la duración y los tiempos de cada palabra.
# La colocación en el tiempo la decide timeline.py.
import asyncio, json, os, ssl, subprocess, aiohttp, numpy as np, soundfile as sf, edge_tts
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out', 'vo'); os.makedirs(OUT, exist_ok=True)
VOICE, RATE, PITCH, SR = os.environ.get('VOICE', 'es-MX-JorgeNeural'), '-6%', '-3Hz', 48000
LINES = json.load(open(os.path.join(HERE, 'guion.json')))['lineas']

async def tts(text, path):
    proxy = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
    ca = '/root/.ccr/ca-bundle.crt'
    conn = aiohttp.TCPConnector(ssl=ssl.create_default_context(cafile=ca)) if os.path.exists(ca) else None
    c = edge_tts.Communicate(text, VOICE, rate=RATE, pitch=PITCH, boundary='WordBoundary', proxy=proxy, connector=conn)
    words = []
    with open(path, 'wb') as f:
        async for ch in c.stream():
            if ch['type'] == 'audio': f.write(ch['data'])
            elif ch['type'] == 'WordBoundary': words.append({'t': ch['offset'] / 1e7, 'd': ch['duration'] / 1e7, 'w': ch['text']})
    return words

async def main():
    meta = {}
    for L in LINES:
        mp3, wav = os.path.join(OUT, L['id'] + '.mp3'), os.path.join(OUT, L['id'] + '.wav')
        for k in range(5):
            try: words = await tts(L['texto'], mp3); break
            except Exception as e: print('reintento', L['id'], type(e).__name__); await asyncio.sleep(3 * (k + 1))
        else: raise SystemExit('TTS no disponible')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', mp3, '-ac', '1', '-ar', str(SR), wav], check=True)
        a, _ = sf.read(wav, dtype='float32')
        nz = np.where(np.abs(a) > 2e-3)[0]; s0 = max(0, nz[0] - int(.02 * SR)); a = a[s0: nz[-1] + int(.08 * SR)]
        sf.write(wav, a, SR, subtype='PCM_24')
        meta[L['id']] = {'dur': round(len(a) / SR, 3), 'words': [{'t': round(w['t'] - s0 / SR, 3), 'd': round(w['d'], 3), 'w': w['w']} for w in words]}
        print(f"{L['id']:4s} {len(a)/SR:5.2f}s")
    json.dump(meta, open(os.path.join(OUT, 'lines.json'), 'w'), ensure_ascii=False, indent=1)
asyncio.run(main())
