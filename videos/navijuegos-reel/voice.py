# Narración (voz neuronal es-MX con edge-tts) + tiempos por palabra -> out/voice.wav y timeline.js
import asyncio, json, os, ssl, subprocess, aiohttp, numpy as np, soundfile as sf, edge_tts
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out'); os.makedirs(OUT, exist_ok=True)
VOICE, RATE, PITCH = os.environ.get('VOICE', 'es-MX-JorgeNeural'), '+27%', '+12Hz'
SEGS = [
  ('hook',  '¿Todos pegados al celular en la cena de Navidad? Perfecto… porque así se juega esto.'),
  ('intro', 'Te presento Navijuegos: una página gratis con juegos virales para la cena. No descargas nada: abres el link, te unes a la sala de tu familia y el líder elige el juego. Tip: proyéctalo en la tele.'),
  ('secc',  'Hay juegos con celular, por equipos y todos contra todos. Estos son los cinco mejores, y el número uno es puro caos.'),
  ('g5', 'Número cinco: Detén el timer. Arranca un cronómetro, a los tres segundos se esconde, y tienes que pararlo justo en diez. El más cercano gana.'),
  ('g4', 'Número cuatro: Los vasos de colores. Alguien esconde los vasos en un orden secreto. Por turnos, acomodas los tuyos y solo te dicen cuántos tienes bien. ¡A ver quién lo descifra primero!'),
  ('g3', 'Número tres: La encuesta navideña, por equipos. Preguntas de Navidad con las respuestas más populares. Algo que se pone en el árbol… ¡Esferas! Y si fallan tres veces, el otro equipo les roba los puntos.'),
  ('g2', 'Número dos: Número en la frente. A cada quien le sale un número secreto y se pone el celular en la frente. Preguntas como: si mi número fuera mi edad, ¿podría comprar alcohol? Gana quien adivine primero.'),
  ('g1', 'Y el número uno: El impostor. A todos les sale la misma palabra secreta… menos a uno. Cada quien da una pista y votan desde el celular. Si el impostor se salva, gana. Y sí: aquí empiezan las peleas.'),
  ('cta', 'Se llama Navijuegos y el link está en mi perfil. Es gratis y sin descargar nada. Guarda este video y mándaselo a quien organiza la cena.'),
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
