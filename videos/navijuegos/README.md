# Navijuegos: Top 5 juegos para la cena de Navidad (video explicativo)

Video de 93 s (1920×1080, 30 fps, H.264 + AAC) que presenta la página **Navijuegos** (nombre inventado):
una web con más de 50 juegos creativos para la cena de Navidad. Explica los 5 mejores y cómo se juega cada uno:

1. **Mímica Navideña**: actuar sin hablar; el equipo tiene 60 s para adivinar.
2. **El Regalo Ladrón**: abrir un regalo o robar uno ya abierto (máximo 3 robos por regalo).
3. **Dibuja la Navidad**: dibujar una palabra secreta sin letras ni números; 45 s.
4. **Tararea el Villancico**: tararear sin letra; quien adivina primero gana el punto.
5. **Dos Verdades y una Mentira**: tres recuerdos navideños; los demás votan cuál es inventado.

Estilo *Flat Vector* tomado de [mg-styles-15](https://github.com/Vincentwei1021/mg-styles-15) (MIT), elegido
con la skill `animar-con-claude`. Todo es código: no hay imágenes ni video generados.

## Archivos
- `index.html`: la película. `window.renderAt(t)` dibuja cualquier instante. Para verla en vivo, abre `index.html?play`.
- `render.mjs`: captura los cuadros con Chromium headless (Playwright).
- `audio.py`: música original y efectos sincronizados con las animaciones (usa `mgaudio` de mg-styles-15).
- `navijuegos.mp4`: el video final.

## Volver a renderizar
```sh
NODE_PATH=$(npm root -g) node render.mjs --frames /tmp/frames --workers 4
MGAUDIO=/ruta/a/mg-styles-15/lib/audio python3 audio.py        # -> out/audio.wav
ffmpeg -framerate 30 -i /tmp/frames/f%05d.png -i out/audio.wav -c:v libx264 -crf 18 -pix_fmt yuv420p \
       -c:a aac -b:a 192k -shortest navijuegos.mp4
```
Stills de prueba: `node render.mjs --stills 3,20,45`.

Para cambiar textos, juegos o colores, edita el arreglo `GAMES` en `index.html`.
