# Narración (voz neuronal es-MX con edge-tts) + tiempos por palabra -> out/voice.wav y timeline.js
import asyncio, json, os, ssl, subprocess, aiohttp, numpy as np, soundfile as sf, edge_tts
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out'); os.makedirs(OUT, exist_ok=True)
VOICE, RATE, PITCH = os.environ.get('VOICE', 'es-MX-JorgeNeural'), '+20%', '+12Hz'
SEGS = [
  ('hook',  'Si en tu cena de Navidad todos terminan pegados al celular… guarda este video.'),
  ('intro', 'Encontré una página con más de cincuenta juegos para la cena, y te traigo los cinco mejores. Ojo: el número uno causa peleas.'),
  ('g5', 'Número cinco: Tararea el villancico. Alguien tararea una canción navideña sin decir ni una palabra. El primero que la adivina gana el punto.'),
  ('g4', 'Número cuatro: Dos verdades y una mentira. Cuentas tres recuerdos navideños: dos son reales y uno es inventado. Si nadie descubre la mentira, ganas.'),
  ('g3', 'Número tres: Dibuja la Navidad. Sacas una palabra secreta y la dibujas para tu equipo. Prohibido escribir letras, y tienen cuarenta y cinco segundos.'),
  ('g2', 'Número dos: Mímica navideña. Actúas una película o un villancico sin hablar, y tu equipo tiene un minuto para adivinar. Ver a la abuela haciendo de reno no tiene precio.'),
  ('g1', 'Y el número uno: El regalo ladrón. Cada uno trae un regalo envuelto. En tu turno, abres uno nuevo… o le robas el suyo a alguien, hasta tres veces por regalo. Y sí: aquí empiezan las peleas.'),
  ('cta', '¿Cuál vas a jugar esta Navidad? Comenta tu favorito y mándale este video a quien organiza la cena.'),
]
GAP, LEAD, TAIL, SR = .22, .15, 2.2, 48000

async def tts(text, path):
    # en la nube, la salida pasa por un proxy HTTPS con su propia CA
    proxy = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
    ca = os.environ.get('TTS_CA', '/root/.ccr/ca-bundle.crt')
    conn = aiohttp.TCPConnector(ssl=ssl.create_default_context(cafile=ca)) if os.path.exists(ca) else None
    c = edge_tts.Communicate(text, VOICE, rate=RATE, pitch=PITCH, boundary='WordBoundary', proxy=proxy, connector=conn)
    words = []
    with open(path, 'wb') as f:
        async for ch in c.stream():
            if ch['type'] == 'audio': f.write(ch['data'])
            elif ch['type'] == 'WordBoundary': words.append({'t': ch['offset'] / 1e7, 'd': ch['duration'] / 1e7, 'w': ch['text']})
    return words

async def main():
    tl, chunks, t = [], [], LEAD
    chunks.append(np.zeros((int(LEAD * SR), 1), np.float32))
    for key, text in SEGS:
        mp3, wav = os.path.join(OUT, key + '.mp3'), os.path.join(OUT, key + '.wav')
        for attempt in range(5):
            try: words = await tts(text, mp3); break
            except Exception as e: print('reintento', key, type(e).__name__); await asyncio.sleep(3 * (attempt + 1))
        else: raise SystemExit('TTS no disponible')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', mp3, '-ac', '1', '-ar', str(SR), wav], check=True)
        a, _ = sf.read(wav, dtype='float32', always_2d=True)
        # recorta silencio final del TTS
        nz = np.where(np.abs(a[:, 0]) > 1e-3)[0]; a = a[: (nz[-1] + int(.05 * SR)) if len(nz) else len(a)]
        d = len(a) / SR
        tl.append({'key': key, 'text': text, 'start': round(t, 3), 'end': round(t + d, 3),
                   'words': [{'t': round(t + w['t'], 3), 'd': round(w['d'], 3), 'w': w['w']} for w in words]})
        chunks += [a, np.zeros((int(GAP * SR), 1), np.float32)]
        t += d + GAP
        print(f'{key:6s} {d:5.2f}s  {len(words)} palabras')
    dur = t + TAIL
    v = np.concatenate(chunks); v = np.pad(v, ((0, int(dur * SR) - len(v)), (0, 0)))
    sf.write(os.path.join(OUT, 'voice.wav'), v, SR, subtype='PCM_24')
    json.dump({'dur': round(dur, 3), 'segs': tl}, open(os.path.join(OUT, 'timeline.json'), 'w'), ensure_ascii=False, indent=1)
    open(os.path.join(HERE, 'timeline.js'), 'w').write('window.TL = ' + json.dumps({'dur': round(dur, 3), 'segs': tl}, ensure_ascii=False) + ';\n')
    print('total', round(dur, 2), 's')

asyncio.run(main())
