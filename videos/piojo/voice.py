# Narración dramática (edge-tts, es-MX-JorgeNeural) + tiempo de cada palabra -> out/voice.wav, out/timeline.json, timeline.js
import asyncio, json, os, ssl, subprocess, aiohttp, numpy as np, soundfile as sf, edge_tts
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out'); os.makedirs(OUT, exist_ok=True)
VOICE = os.environ.get('VOICE', 'es-AR-TomasNeural')
# (clave, texto, velocidad, tono, pausa después)
SEGS = [
  ('hook',  'Nos devolvió la ilusión de la trece… y nos la quitó desde los once pasos.', '+10%', '+8Hz', .55),
  ('mund',  'Venía de brillar en el Mundial: titular en los cinco partidos y tres asistencias. Récord de México en una Copa del Mundo.', '+16%', '+10Hz', .45),
  ('final', 'Final contra Cruz Azul… su ex equipo. En la ida, perdimos dos a uno.', '+10%', '+6Hz', .5),
  ('vta1',  'Vuelta en el Akron. Chivas gana uno a cero y empata el global. Gudiño lo tapa todo.', '+14%', '+8Hz', .3),
  ('vta2',  'Y al minuto noventa y dos… Paradela. Uno a uno. La trece se nos escapaba.', '+6%', '+4Hz', .55),
  ('gol1',  'Tiempo extra. Minuto ciento siete. Castañeda la cruza… y aparece el Piojo…', '+16%', '+8Hz', .12),
  ('gol2',  '¡Gol! ¡Tres a tres en el global!', '+24%', '+16Hz', .6),
  ('pen1',  'Penales. Uno a uno. Le toca al Piojo…', '+4%', '+4Hz', .9),
  ('pen2',  'Y la falla.', '+0%', '+2Hz', 1.0),
  ('fin',   'Cruz Azul metió los cinco. Cinco a cuatro. Su ex equipo, bicampeón. Y la trece… tendrá que esperar.', '+8%', '+4Hz', .9),
  ('poema', 'Qué larga debió ser esa noche para el Piojo. Toda la temporada cargó con el equipo… y en once pasos, todo el peso del campeonato cayó sobre sus hombros. Pero un penal no borra lo que nos dio: el gol que nos devolvió la vida, la ilusión de la trece. Los héroes también fallan… y los grandes, siempre vuelven.', '-2%', '+3Hz', .7),
  ('cta',   '¿Héroe o villano? Para nosotros… siempre héroe. Te leo en los comentarios.', '+6%', '+8Hz', 0),
]
LEAD, TAIL, SR = .6, 2.4, 48000

async def tts(text, rate, pitch, path):
    proxy = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
    ca = '/root/.ccr/ca-bundle.crt'
    conn = aiohttp.TCPConnector(ssl=ssl.create_default_context(cafile=ca)) if os.path.exists(ca) else None
    c = edge_tts.Communicate(text, VOICE, rate=rate, pitch=pitch, boundary='WordBoundary', proxy=proxy, connector=conn)
    words = []
    with open(path, 'wb') as f:
        async for ch in c.stream():
            if ch['type'] == 'audio': f.write(ch['data'])
            elif ch['type'] == 'WordBoundary': words.append({'t': ch['offset'] / 1e7, 'd': ch['duration'] / 1e7, 'w': ch['text']})
    return words

async def main():
    tl, chunks, t = [], [np.zeros((int(LEAD * SR), 1), np.float32)], LEAD
    for key, text, rate, pitch, gap in SEGS:
        mp3, wav = os.path.join(OUT, key + '.mp3'), os.path.join(OUT, key + '.wav')
        for attempt in range(5):
            try: words = await tts(text, rate, pitch, mp3); break
            except Exception as e: print('reintento', key, type(e).__name__); await asyncio.sleep(3 * (attempt + 1))
        else: raise SystemExit('TTS no disponible')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', mp3, '-ac', '1', '-ar', str(SR), wav], check=True)
        a, _ = sf.read(wav, dtype='float32', always_2d=True)
        nz = np.where(np.abs(a[:, 0]) > 1e-3)[0]
        s0 = max(0, nz[0] - int(.03 * SR)) if len(nz) else 0
        a = a[s0:(nz[-1] + int(.06 * SR)) if len(nz) else len(a)]; off = s0 / SR
        d = len(a) / SR
        tl.append({'key': key, 'text': text, 'start': round(t, 3), 'end': round(t + d, 3),
                   'words': [{'t': round(t + w['t'] - off, 3), 'd': round(w['d'], 3), 'w': w['w']} for w in words]})
        chunks += [a, np.zeros((int(gap * SR), 1), np.float32)]
        t += d + gap
        print(f'{key:6s} {d:5.2f}s  {len(words)} palabras')
    dur = t + TAIL
    v = np.concatenate(chunks); v = np.pad(v, ((0, int(dur * SR) - len(v)), (0, 0)))
    sf.write(os.path.join(OUT, 'voice.wav'), v, SR, subtype='PCM_24')
    data = {'dur': round(dur, 3), 'segs': tl}
    json.dump(data, open(os.path.join(OUT, 'timeline.json'), 'w'), ensure_ascii=False, indent=1)
    open(os.path.join(HERE, 'timeline.js'), 'w').write('window.TL = ' + json.dumps(data, ensure_ascii=False) + ';\n')
    print('total', round(dur, 2), 's')

asyncio.run(main())
