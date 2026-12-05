# Navijuegos: Reel / TikTok / YouTube Short (vertical, narrado)

Video vertical **1080×1920, 30 fps, ~89 s**, con narración en voz neuronal (Jorge, es-MX, versión alegre), subtítulos
palabra por palabra con emojis y una cuenta regresiva del 5 al 1. Es la promo de **Navijuegos**, la página de
`../../navijuegos-web/`: juegos virales para la cena de Navidad, con juegos con celular, por equipos y todos contra todos.
Las pantallas de la página que salen en el video son capturas reales (`shots/`, generadas con `capturas.cjs`).

## Estructura viral
| Parte | Qué pasa |
|---|---|
| **Gancho** | "¿Todos pegados al celular en la cena de Navidad? Perfecto… porque así se juega esto." La familia dormida con el celular despierta y sale "¡A JUGAR!". |
| **La página** | "Te presento Navijuegos: una página gratis…". Capturas reales: inicio, "¿Quieres unirte a la sesión de Rio?", la sala del líder y el modo tele. |
| **Secciones + bucle abierto** | Con celular · Por equipos · Todos contra todos, y "⚠️ EL #1 ES PURO CAOS". |
| **Cuenta regresiva** | #5 Detén el Timer (celular) · #4 Los Vasos de Colores (todos contra todos) · #3 La Encuesta Navideña (equipos) · #2 Número en la Frente (celular) · #1 El Impostor (celular). |
| **Cómo conseguirla** | "Se llama Navijuegos y el link está en mi perfil. Es gratis y sin descargar nada. Guarda este video y mándaselo a quien organiza la cena." Pantalla final: LINK EN MI PERFIL 👆. |

Los subtítulos y los encabezados respetan las zonas seguras de TikTok, Reels y Shorts (arriba y abajo).

## Archivos
- `voice.py`: guion + narración con `edge-tts` (voz `es-MX-JorgeNeural`, +27 % de velocidad, tono +12 Hz para sonar más alegre), con el tiempo de cada palabra. Genera `out/voice.wav`, `out/timeline.json` y `timeline.js`.
- `index.html` + `ill.js` + `ill2.js` (ilustraciones de los 5 juegos): la película. Todo se sincroniza con `timeline.js`. Para verla en vivo, abre `index.html?play`.
- `audio.py`: música navideña original y efectos (mgaudio de mg-styles-15). `mix.sh`: mezcla voz + música (que baja sola cuando hay voz) + efectos a −14 LUFS.
- `capturas.cjs`: saca las capturas reales de la página (con el servidor de `navijuegos-web` corriendo en el puerto 3123).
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
