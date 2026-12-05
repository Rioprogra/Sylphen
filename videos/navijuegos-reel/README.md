# Navijuegos: Reel / TikTok / YouTube Short (vertical, narrado)

Video vertical **1080×1920, 30 fps, ~85 s**, con narración en voz neuronal (Jorge, es-MX, versión alegre), subtítulos
palabra por palabra con emojis y una cuenta regresiva del 5 al 1. Presenta **Navijuegos**: una página de juegos virales
de TikTok para la cena de Navidad, con juegos con celular, por equipos y todos contra todos.

## Estructura viral
| Parte | Qué pasa |
|---|---|
| **Gancho** | "¿Todos pegados al celular en la cena de Navidad? Perfecto… porque así se juega esto." La familia dormida con el celular despierta y sale "¡A JUGAR!". |
| **Cómo funciona** | Abres la página, sale "¿Quieres unirte a la sesión de Rio? 7 personas en tu Wi-Fi", el líder elige el juego y se proyecta en la tele. |
| **Secciones + bucle abierto** | Con celular · Por equipos · Todos contra todos, y "⚠️ EL #1 ES PURO CAOS". |
| **Cuenta regresiva** | #5 Detén el Timer (celular) · #4 Los Vasos de Colores (todos contra todos) · #3 Minuto para Ganar (equipos) · #2 Número en la Frente (celular) · #1 El Impostor (celular). |
| **Llamado a la acción** | "¿Cuál juegas primero? Comenta tu favorito y mándale este video a quien organiza la cena." |

Los subtítulos y los encabezados respetan las zonas seguras de TikTok, Reels y Shorts (arriba y abajo).

## Archivos
- `voice.py`: guion + narración con `edge-tts` (voz `es-MX-JorgeNeural`, +20 % de velocidad, tono +12 Hz para sonar más alegre), con el tiempo de cada palabra. Genera `out/voice.wav`, `out/timeline.json` y `timeline.js`.
- `index.html` + `ill.js` + `ill2.js` (ilustraciones de los 5 juegos): la película. Todo se sincroniza con `timeline.js`. Para verla en vivo, abre `index.html?play`.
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
