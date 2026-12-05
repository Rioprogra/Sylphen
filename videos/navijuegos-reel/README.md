# Navijuegos: Reel / TikTok / YouTube Short (vertical, narrado)

Video vertical **1080×1920, 30 fps, ~71 s**, con narración en voz neuronal (es-MX), subtítulos palabra por
palabra con emojis y una cuenta regresiva del 5 al 1. Presenta la página **Navijuegos** (nombre inventado) y sus
5 mejores juegos para la cena de Navidad.

## Estructura viral
| Tiempo | Parte | Qué pasa |
|---|---|---|
| 0–4 s | **Gancho** | "Si en tu cena de Navidad todos terminan pegados al celular… guarda este video." Familia dormida con celulares y sello "GUÁRDALO". |
| 4–12 s | **Promesa + bucle abierto** | La página con "+50 juegos", el top 5 marcado y "⚠️ EL #1 CAUSA PELEAS" (para que se queden hasta el final). |
| 12–63 s | **Cuenta regresiva** | #5 Tararea el Villancico → #4 Dos Verdades y una Mentira → #3 Dibuja la Navidad → #2 Mímica Navideña → #1 El Regalo Ladrón. Cada uno con número de impacto, sacudida de pantalla y animación que sigue la narración. |
| 63–71 s | **Llamado a la acción** | "¿Cuál vas a jugar? Comenta tu favorito y mándale este video a quien organiza la cena." |

Los subtítulos y los encabezados respetan las zonas seguras de TikTok, Reels y Shorts (arriba y abajo).

## Archivos
- `voice.py`: guion + narración con `edge-tts` (voz `es-MX-JorgeNeural`, +20 % de velocidad, tono +12 Hz para sonar más alegre), con el tiempo de cada palabra. Genera `out/voice.wav`, `out/timeline.json` y `timeline.js`.
- `index.html` + `ill.js`: la película. Todo se sincroniza con `timeline.js`. Para verla en vivo, abre `index.html?play`.
- `audio.py`: música navideña original y efectos (mgaudio de mg-styles-15). `mix.sh`: mezcla voz + música (que baja sola cuando hay voz) + efectos a −14 LUFS.
- `render.mjs`: captura los cuadros. `navijuegos-reel.mp4`: el video final.

## Volver a generarlo
```sh
pip install edge-tts                       # necesita acceso a speech.platform.bing.com
python3 voice.py                           # VOICE=es-CO-SalomeNeural para otra voz
MGAUDIO=/ruta/mg-styles-15/lib/audio python3 audio.py && ./mix.sh
NODE_PATH=$(npm root -g) node render.mjs --frames /tmp/reel --workers 4
ffmpeg -framerate 30 -i /tmp/reel/f%05d.png -i out/mix.wav -c:v libx264 -crf 19 -pix_fmt yuv420p \
       -c:a aac -b:a 192k -shortest -movflags +faststart navijuegos-reel.mp4
```
Para cambiar el guion, edita `SEGS` en `voice.py`. Todo lo demás (escenas, subtítulos y efectos) se vuelve a sincronizar solo.
