# Muestras de voz para elegir narrador: python3 muestras.py -> muestras-voz/*.mp3
import asyncio, os, ssl, subprocess, aiohttp, edge_tts
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'muestras-voz')
LINES = [('Nos devolvió la ilusión de la trece… y nos la quitó desde los once pasos.', '+6%', '+0Hz'),
         ('Minuto ciento siete. Castañeda la cruza… y aparece el Piojo… ¡Gol! ¡Tres a tres en el global!', '+14%', '+6Hz'),
         ('Penales. Le toca al Piojo… y la falla.', '+0%', '-2Hz')]
VOICES = [('1-Jorge-con-mas-energia', 'es-MX-JorgeNeural'), ('2-Alonso-latino-neutro', 'es-US-AlonsoNeural'),
          ('3-Andrew-grave-tipo-trailer', 'en-US-AndrewMultilingualNeural'), ('4-Tomas-argentino-narrador', 'es-AR-TomasNeural'),
          ('5-Gonzalo-colombiano', 'es-CO-GonzaloNeural'), ('6-Brian-multilingue', 'en-US-BrianMultilingualNeural')]
async def one(text, voice, rate, pitch, path):
    conn = aiohttp.TCPConnector(ssl=ssl.create_default_context(cafile='/root/.ccr/ca-bundle.crt'))
    c = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, proxy=os.environ.get('HTTPS_PROXY'), connector=conn)
    await c.save(path)
async def main():
    for name, v in VOICES:
        parts = []
        for i, (t, r, p) in enumerate(LINES):
            f = os.path.join(OUT, f'.{name}_{i}.mp3'); await one(t, v, r, p, f); parts.append(f)
        inputs = sum([['-i', f] for f in parts], [])
        fc = ''.join(f'[{i}:a]apad=pad_dur=0.6[a{i}];' for i in range(len(parts))) + ''.join(f'[a{i}]' for i in range(len(parts))) + f'concat=n={len(parts)}:v=0:a=1[o]'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', *inputs, '-filter_complex', fc, '-map', '[o]', '-b:a', '128k', os.path.join(OUT, name + '.mp3')], check=True)
        for f in parts: os.remove(f)
        print(name)
asyncio.run(main())
