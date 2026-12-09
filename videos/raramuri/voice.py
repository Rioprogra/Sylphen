# Narración: una sola voz (edge-tts es-US-AlonsoNeural) para las tres partes.
# Cada frase se sintetiza por separado -> audio/voz/<parte>_<n>.wav + duración y tiempos por palabra en audio/voz/voz.json
# La colocación en el tiempo (a qué segundo entra cada frase) la decide timeline.js / mix.py.
import asyncio, json, os, ssl, subprocess, aiohttp, numpy as np, soundfile as sf, edge_tts
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'audio', 'voz'); os.makedirs(OUT, exist_ok=True)
VOICE, RATE, PITCH, SR = 'es-US-AlonsoNeural', '-4%', '-2Hz', 48000

FRASES = {
  'p1': [
    'En el norte de México, dentro del estado de Chihuahua, habita el pueblo indígena rarámuri, también conocido como tarahumara.',
    'Su territorio se encuentra principalmente en la Sierra Tarahumara,',
    'una región de grandes montañas, barrancas y bosques.',
    'De acuerdo con datos censales, miles de personas conservan esta identidad cultural y su lengua,',
    'distribuidas en numerosas comunidades de la región.',
  ],
  'p2': [
    'La vida cotidiana de los rarámuri está relacionada con la naturaleza y el trabajo comunitario.',
    'Muchas familias practican la agricultura, cultivando principalmente maíz y frijol.',
    'También elaboran artesanías y preparan alimentos tradicionales.',
    'Entre sus costumbres destacan las celebraciones comunitarias, las danzas, la música y el uso de vestimentas tradicionales.',
    'Estas prácticas fortalecen su identidad y permiten transmitir sus conocimientos de generación en generación.',
  ],
  'p3': [
    'Para el pueblo rarámuri, la naturaleza tiene un significado fundamental en su manera de comprender el mundo.',
    'Su cosmovisión está relacionada con la tierra, los seres vivos, sus creencias y la vida comunitaria.',
    'Sus ceremonias y tradiciones expresan el respeto por su entorno y mantienen vivos los conocimientos heredados de sus antepasados.',
    'Esta forma de ver el mundo es una parte esencial de su identidad cultural.',
    'Conocer al pueblo rarámuri es reconocer la riqueza cultural de México y la importancia de respetar y preservar nuestras culturas indígenas.',
  ],
}

async def tts(text, path):
    proxy = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
    ca = '/root/.ccr/ca-bundle.crt'
    conn = aiohttp.TCPConnector(ssl=ssl.create_default_context(cafile=ca)) if os.path.exists(ca) else None
    c = edge_tts.Communicate(text, VOICE, rate=RATE, pitch=PITCH, boundary='WordBoundary', proxy=proxy, connector=conn)
    words = []
    with open(path, 'wb') as f:
        async for ch in c.stream():
            if ch['type'] == 'audio': f.write(ch['data'])
            elif ch['type'] == 'WordBoundary': words.append({'t': round(ch['offset'] / 1e7, 3), 'd': round(ch['duration'] / 1e7, 3), 'w': ch['text']})
    return words

async def main():
    meta = {}
    for part, frases in FRASES.items():
        meta[part] = []
        for i, text in enumerate(frases):
            key = f'{part}_{i}'; mp3, wav = os.path.join(OUT, key + '.mp3'), os.path.join(OUT, key + '.wav')
            for attempt in range(5):
                try: words = await tts(text, mp3); break
                except Exception as e: print('reintento', key, type(e).__name__); await asyncio.sleep(3 * (attempt + 1))
            else: raise SystemExit('TTS no disponible')
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', mp3, '-ac', '1', '-ar', str(SR), wav], check=True)
            a, _ = sf.read(wav, dtype='float32', always_2d=True)
            nz = np.where(np.abs(a[:, 0]) > 1e-3)[0]
            a0 = max(0, nz[0] - int(.02 * SR)) if len(nz) else 0
            a = a[a0:(nz[-1] + int(.06 * SR)) if len(nz) else len(a)]
            sf.write(wav, a, SR, subtype='PCM_24'); os.remove(mp3)
            sh = a0 / SR
            meta[part].append({'key': key, 'text': text, 'dur': round(len(a) / SR, 3), 'words': [{**w, 't': round(w['t'] - sh, 3)} for w in words]})
            print(f'{key} {len(a) / SR:5.2f}s')
    json.dump(meta, open(os.path.join(OUT, 'voz.json'), 'w'), ensure_ascii=False, indent=1)

asyncio.run(main())
