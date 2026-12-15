# El Piojo: de héroe a villano (reel vertical)

Video **1080×1920, 30 fps, 68 s**, narrado con voz neuronal (Jorge, es-MX, tono dramático), sobre la final del Apertura 2026
Chivas vs Cruz Azul. Salida: `piojo-heroe-villano.mp4` (no se sube a git por tamaño).

## Archivos
- `voice.py`: guion y narración con `edge-tts`; genera `out/voice.wav`, `out/timeline.json` y `timeline.js` (tiempo de cada palabra).
- `index.html` + `film.js`: la animación en canvas, sincronizada con `timeline.js`. `index.html?play` la reproduce en vivo.
- `stylize.py`: recorta del fondo la foto del Piojo (`img/ref-piojo.png` → `img/piojo.png`, con `rembg`).
- `img/final-llanto.png`: foto del final. Las dos fotos las dio el usuario; son de prensa y pueden tener derechos de autor.
- `audio.py`: música y efectos originales (mgaudio de mg-styles-15). `mix.sh`: mezcla a −14 LUFS.
- `render.mjs`: captura los cuadros. `sheet.py`: hoja de cuadros para revisar.
- `fonts/`: Anton (OFL).

## Volver a generarlo
```sh
python3 voice.py
python3 stylize.py
MGAUDIO=/ruta/mg-styles-15/lib/audio python3 audio.py && ./mix.sh
node render.mjs --frames out/frames --workers 3
ffmpeg -framerate 30 -i out/frames/f%05d.png -i out/mix.wav -c:v libx264 -crf 19 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest piojo-heroe-villano.mp4
```
